#!/usr/bin/env python3
import base64
import fcntl
import json
import re
import math
import os
from pathlib import Path
import signal
import sqlite3
import sys
import time
from functools import lru_cache

import cairo
import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("JavaScriptCore", "4.1")
from gi.repository import Gdk, GdkPixbuf, Gio, GLib, Gtk, JavaScriptCore as JS, Pango

try:
    gi.require_version("GtkLayerShell", "0.1")
    from gi.repository import GtkLayerShell as Layer
except (ValueError, ImportError):
    Layer = None

ROOT = Path(__file__).resolve().parent
PROFILE = ROOT / ".runtime" / "profile"
DATA = ROOT / ".runtime" / "desktop"
KEY = "codefoundry.v1"
APP_ID = "io.codefoundry.Desktop"
ICON = ROOT / "code-foundry.png"
os.umask(0o077)


def read_old_game(profile):
    path = profile / "localstorage" / "file__0.localstorage"
    if not path.exists():
        return None
    db = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)
    try:
        db.execute("BEGIN")
        def value(key):
            row = db.execute("SELECT value FROM ItemTable WHERE key=?", (key,)).fetchone()
            if not row:
                return None
            raw = row[0]
            return raw.decode("utf-16-le") if isinstance(raw, bytes) else raw
        raw = value(KEY)
        if not raw:
            return None
        game = json.loads(raw)
        pages = [value(f"{KEY}.{game['epoch']}.{i}") for i in range((game["count"] + 47)//48)]
        return {"game": game, "archive": pages}
    finally:
        db.close()


def atomic(path, content):
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as fp:
        fp.write(content)
        fp.flush()
        os.fsync(fp.fileno())
    tmp.replace(path)


class Game:
    def __init__(self, directory, legacy):
        directory.mkdir(parents=True, exist_ok=True)
        self.file = directory / "save.json"
        self.context = JS.Context.new()
        self.context.evaluate((ROOT / "engine.js").read_text(), -1)
        self.check()
        self.functions = {}
        if self.file.exists():
            data = json.loads(self.file.read_text())
        else:
            data = read_old_game(legacy) if legacy else None
            if data:
                backup = directory / "before-migration.json"
                if not backup.exists():
                    atomic(backup, json.dumps(data, separators=(",", ":")))
        self.invoke("loadGame", data)
        self.save()

    def check(self):
        exc = self.context.get_exception()
        if exc:
            desc = exc.report()
            self.context.clear_exception()
            raise ValueError(desc)

    def invoke(self, name, *args):
        if name not in self.functions:
            self.functions[name] = self.context.get_value(name)
        params = [JS.Value.new_from_json(self.context, json.dumps(v, allow_nan=False)) for v in args]
        out = self.functions[name].function_call(params)
        self.check()
        return out

    def get(self, name, *args):
        return json.loads(self.invoke(name, *args).to_json(0))

    def save(self):
        content = self.invoke("checkpoint").to_json(0)
        atomic(self.file, content)
        return content

    def export(self):
        return base64.b64encode(self.save().encode()).decode()

    def import_data(self, encoded):
        data = json.loads(base64.b64decode(encoded.strip(), validate=True))
        self.invoke("validateSave", data)
        atomic(self.file.with_name("before-import.json"), self.save())
        self.invoke("loadGame", data, True)
        self.save()


MINT, CYAN, GOLD, PINK, LILAC = "#88b891", "#d97757", "#e0b06e", "#df8080", "#b8a4cc"
TEXT, DIM, BORDER = "#f4efe6", "#b2ab9f", "#181613"

@lru_cache(maxsize=256)
def rgba(color):
    digits=color[1:]
    if len(digits) in (3,4):
        digits="".join(k*2 for k in digits)
    data = bytes.fromhex(digits)
    if len(data) == 3:
        data += b'\xff'
    return tuple(n/255 for n in data)


def color(ctx, value, alpha=1):
    if isinstance(value, dict):
        points = value["a"]
        grad = (cairo.LinearGradient if len(points)==4 else cairo.RadialGradient)(*points)
        for pos, ink in value["stops"]:
            grad.add_color_stop_rgba(pos, *rgba(ink))
        ctx.set_source(grad)
    else:
        r,g,b,a = rgba(value)
        ctx.set_source_rgba(r,g,b,a*alpha)


def rounded(ctx, x,y,w,h, radius, fill, border=None, line=1):
    radius = min(radius, w/2,h/2)
    ctx.new_sub_path()
    for i,(cx,cy) in enumerate(((x+w-radius,y+radius),(x+w-radius,y+h-radius),
                                (x+radius,y+h-radius),(x+radius,y+radius))):
        ctx.arc(cx,cy,radius,(i-1)*math.pi/2,i*math.pi/2)
    ctx.close_path()
    color(ctx,fill)
    if border:
        ctx.fill_preserve()
        color(ctx,border)
        ctx.set_line_width(line)
        ctx.stroke()
    else:
        ctx.fill()


language=0
phrases={}
pattern=None

@lru_cache(maxsize=512)
def tr(value):
    if not language or not isinstance(value,str):
        return value
    if re.fullmatch(r"\d+ bugs?",value):
        n=int(value.split()[0])
        suffix="помилок" if 11<=n%100<=14 else "помилка" if n%10==1 else "помилки" if n%10 in (2,3,4) else "помилок"
        return f"{n} {suffix}"
    if value in phrases:
        return phrases[value]
    return pattern.sub(lambda m:phrases[m.group()],value)


def text(ctx, value, x, y, size=12, ink=TEXT, width=0, bold=False, align=0):
    value=tr(value)
    ctx.save()
    ctx.select_font_face("Liberation Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(size)
    color(ctx,ink)
    advance = ctx.text_extents(value).x_advance
    ctx.translate(x + (width-min(width,advance))*align, y)
    if width and advance > width:
        ctx.scale(width/advance,1)
    ctx.move_to(0,0)
    ctx.show_text(value)
    ctx.restore()


def meter(ctx,x,y,w,fraction,ink,h=6):
    rounded(ctx,x,y,w,h,h/2,"#181613")
    rounded(ctx,x+1,y+1,w-2,h-2,(h-2)/2,"#35322c")
    if fraction>0:
        rounded(ctx,x+1,y+1,max(h-2,(w-2)*fraction),h-2,(h-2)/2,ink)


def surface(w,h):
    return cairo.ImageSurface(cairo.FORMAT_ARGB32, w,h)


def blit(ctx,img,x,y,w=None,h=None,alpha=1):
    ctx.save()
    ctx.translate(x,y)
    if w is not None:
        ctx.scale(w/img.get_width(),h/img.get_height())
    ctx.set_source_surface(img,0,0)
    ctx.get_source().set_filter(cairo.FILTER_NEAREST)
    if alpha<1:
        ctx.paint_with_alpha(alpha)
    else:
        ctx.paint()
    ctx.restore()


class Artwork:
    def __init__(self):
        self.cache = {}
        self.bot = surface(202,158)
        self.game = surface(180,71)
        self.x = 2

    def paint(self, img, commands):
        c = cairo.Context(img)
        c.set_operator(cairo.OPERATOR_CLEAR)
        c.paint()
        c.set_operator(cairo.OPERATOR_OVER)
        c.set_antialias(cairo.ANTIALIAS_NONE)
        for cmd in commands:
            op = cmd[0]
            if op < 2:
                _,x,y,w,h,col,a = cmd
                color(c,col,a)
                c.rectangle(x,y,w,h)
                if op:
                    c.set_line_width(1)
                    c.stroke()
                else:
                    c.fill()
            elif op == 2:
                _,k,x,y,w,h,a = cmd
                blit(c,self.cache[k],x,y,w,h,a)
            else:
                _,value,x,y,col,a = cmd
                c.save()
                c.set_antialias(cairo.ANTIALIAS_DEFAULT)
                color(c,col,a)
                c.select_font_face("Liberation Mono",cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD)
                c.set_font_size(11 if img is self.bot else 9)
                c.move_to(x-c.text_extents(value).x_advance/2 if img is self.bot else x,y)
                if op==4:
                    c.text_path(value)
                    c.set_line_width(2)
                    c.stroke()
                else:
                    c.show_text(value)
                c.restore()

    def render(self, packet):
        new, scene, preview, self.x = packet
        if new:
            self.cache.clear()
            for k,w,h,commands in new:
                self.cache[k] = surface(w,h)
                self.paint(self.cache[k],commands)
        self.paint(self.bot,scene)
        self.paint(self.game,preview)


class Strip(Gtk.DrawingArea):
    W,H=924,200
    CW,CH=300,74
    def __init__(self, host, floating=False):
        super().__init__()
        self.host=host
        self.floating=floating
        self.buttons=[]
        self.hover=None
        self.mask=None
        self.factor=1
        self.x0=self.y0=0
        self.drag_origin=None
        self.drag_pending=None
        self.dragging=False
        self.set_app_paintable(True)
        self.add_events(
            Gdk.EventMask.BUTTON_PRESS_MASK
            |Gdk.EventMask.BUTTON_RELEASE_MASK
            |Gdk.EventMask.POINTER_MOTION_MASK
            |Gdk.EventMask.LEAVE_NOTIFY_MASK
            |Gdk.EventMask.SCROLL_MASK
        )
        self.connect("draw",self.paint)
        self.connect("button-press-event",self.pressed)
        self.connect("button-release-event",self.released)
        self.connect("motion-notify-event",self.motion)
        self.connect("leave-notify-event",self.leave)
        self.connect("scroll-event",self.scrolled)
        self.set_size_request(400,200)

    def resolve(self, evt):
        x=(evt.x-self.x0)/self.factor
        y=(evt.y-self.y0)/self.factor
        for action,u,v,w,h in reversed(self.buttons):
            if u<=x<u+w and v<=y<v+h:
                return action

    def pressed(self, w,evt):
        if evt.button==3 and self.floating:
            self.host.open_overlay_menu(evt)
            return True
        if evt.button==1 and evt.type==Gdk.EventType.BUTTON_PRESS:
            key=self.resolve(evt)
            if self.floating:
                self.drag_pending=(evt.x,evt.y,evt.x_root,evt.y_root,key)
                self.drag_origin=self.host.overlay_pos
                self.dragging=False
                if not key:
                    self.host.wake()
                return True
            if key:
                self.host.act(key)
        return True

    def released(self, w,evt):
        if evt.button==1 and self.floating:
            was_dragging=self.dragging
            pending=self.drag_pending
            self.drag_pending=None
            self.drag_origin=None
            self.dragging=False
            if was_dragging:
                self.host.save_layout()
                key=self.resolve(evt)
                self.get_window().set_cursor(self.host.cursor if key else None)
            elif pending and pending[4]:
                if pending[4]=="upgrades":
                    self.host.open_upgrade_menu(evt)
                else:
                    self.host.act(pending[4])
            return True
        return False

    def scrolled(self, w,evt):
        if not self.floating:
            return False
        if not (evt.state & Gdk.ModifierType.CONTROL_MASK):
            return False
        if evt.direction==Gdk.ScrollDirection.UP:
            self.host.step_overlay_scale(1)
        elif evt.direction==Gdk.ScrollDirection.DOWN:
            self.host.step_overlay_scale(-1)
        return True

    def motion(self,w,evt):
        if self.floating and self.drag_pending is not None:
            sx,sy,rx,ry,_=self.drag_pending
            if not self.dragging and math.hypot(evt.x-sx,evt.y-sy)>=5:
                self.dragging=True
                self.get_window().set_cursor(Gdk.Cursor.new_from_name(self.host.display,"grabbing"))
            if self.dragging:
                if self.host.layer:
                    self.host.move_overlay_by(round(evt.x-sx),round(evt.y-sy))
                else:
                    ox,oy=self.drag_origin or (0,0)
                    self.host.move_overlay(round(ox+(evt.x_root-rx)),round(oy+(evt.y_root-ry)))
                return True
        key=self.resolve(evt)
        if key!=self.hover:
            self.hover=key
            self.get_window().set_cursor(self.host.cursor if key else None)
            self.host.wake()
            self.queue_draw()

    def leave(self,*args):
        if not self.dragging:
            self.hover=None
            self.queue_draw()

    def paint(self,w,c):
        st=self.host.state
        art=self.host.art
        W,H=self.get_allocated_width(),self.get_allocated_height()
        c.save()

        c.set_operator(cairo.OPERATOR_SOURCE)
        color(c,"#00000000" if self.floating else "#1c1b18")
        c.paint()
        c.set_operator(cairo.OPERATOR_OVER)
        is_mini=self.floating and getattr(self.host,"collapsed",True)
        logical_w=self.CW if is_mini else self.W
        logical_h=self.CH if is_mini else self.H
        self.factor=f=min(W/logical_w,H/logical_h)
        self.x0=round((W-logical_w*f)/2)
        self.y0=H-logical_h*f
        c.translate(self.x0,self.y0)
        c.scale(f,f)
        self.buttons=[]
        def hit(action,x,y,width,height):
            self.buttons.append((action,x,y,width,height))
        def card(x,y,width,height,radius=14,fill="#2a2824",outline="#181613"):
            rounded(c,x+3,y+4,width,height,radius,"#12100db0")
            rounded(c,x,y,width,height,radius,fill,outline,2.2)
            rounded(c,x+2,y+2,width-4,height-5,max(2,radius-2),fill,"#3f3c35",1)
        def button(key,caption,x,y,width,ink,height=28,solid=False):
            hit(key,x,y,width,height)
            is_hover=self.hover==key
            dy=-1 if is_hover else 0

            rounded(c,x,y+2,width,height,9,"#14120f")
            fill=(ink if is_hover else "#c86a4b") if solid else ("#3d3a33" if is_hover else "#32302b")
            edge="#14120f"
            rounded(c,x,y+dy,width,height-1,9,fill,edge,1.8)
            lip="#9e4e34" if solid else "#22201c"
            rounded(c,x+2,y+dy+height-5,width-4,3,1.5,lip)
            fg="#fbf8f3" if solid else (TEXT if is_hover else ink)
            text(c,caption,x+6,y+dy+(height-2)/2+4,11,fg,width-12,True,.5)

        if is_mini:

            card(4,4,290,62,18,"#282622")

            rounded(c,12,10,56,50,12,"#1e1d1a","#14120f",1.6)
            blit(c,art.bot,11,11,59,46)
            hit("debug",12,10,56,50)
            dot_col=PINK if st["bugs"] else (MINT if st["done"] else (CYAN if st["funded"] else MINT))
            rounded(c,58,12,10,10,5,dot_col,"#14120f",1.4)
            text(c,st["cash"],76,32,14.5,TEXT,118,True)
            mini_bar_col=GOLD if st["funded"] else (MINT if st["done"] else CYAN)
            meter(c,76,42,118,st["progress"],mini_bar_col,6)
            can_up=bool(st["funded"] or any(p[3] for p in st.get("perks",[])))
            button("upgrades","↑",202,21,38,CYAN if can_up else DIM,28,can_up)
            button("toggle","▸",246,21,36,TEXT,28,False)
            c.restore()
            bounds=((round(self.x0+4*f),round(self.y0+4*f),math.ceil(294*f),math.ceil(67*f)),)
            if bounds!=self.mask:
                self.mask=bounds
                region=cairo.Region()
                for rect in bounds:
                    region.union(cairo.RectangleInt(*rect))
                self.get_toplevel().input_shape_combine_region(region)
            return True


        blit(c,art.bot,0,42)
        hit("debug",art.x,80,92,115)
        hit("cool",121,108,71,87)


        hit("project",202,68,190,114)
        card(202,68,190,114,13,"#282622")
        text(c,st["title"],213,84,10.5,TEXT,150,True)
        text(c,"↗",371,84,11,CYAN,12,True)
        blit(c,art.game,207,89)
        meter(c,212,163,134,st["progress"],CYAN,6)
        pct_proj=f"{min(100,round(st['progress']*100))}%"
        text(c,pct_proj,350,169,9.5,DIM,33,True,1)


        card_x,card_y,card_w,card_h=408,68,448,114
        card(card_x,card_y,card_w,card_h,14,"#282622")


        hit("models",420,76,275,28)
        rounded(c,424,84,9,9,4.5,MINT,"#14120f",1.2)
        compact_model=f"T{st['t']} · {st['active']}"
        text(c,compact_model,439,93,12.5,TEXT,218,True)
        text(c,st["cash"],666,95,16,MINT,172,True,1)


        bar_w=246 if st["funded"] else 306
        meter(c,424,112,bar_w,st["pct"]/100,GOLD if st["funded"] else CYAN,7)
        if st["funded"]:
            button("buy","Upgrade",678,101,72,CYAN,26,True)
            info_x,info_w=758,82
        else:
            info_x,info_w=740,100
        status_note=(f"{st['bugs']} bug" if st['bugs']==1 else f"{st['bugs']} bugs") if st['bugs'] else st['afk']
        status_col=PINK if st['bugs'] else DIM
        text(c,status_note,info_x,119,10.5,status_col,info_w,True,1)


        rounded(c,424,132,416,1.5,0.75,"#3a3731")


        btn_y=142
        button("debug","Debug",424,btn_y,76,GOLD,28)
        button("promote","Promote",508,btn_y,86,LILAC,28)
        if st["done"]:
            button("publish","Publish",602,btn_y,74,MINT,28,True)
            button("more","Details" if self.floating else "Overlay",682,btn_y,84,CYAN,28)
        else:
            button("more","Details" if self.floating else "Overlay",602,btn_y,164,CYAN,28)
        if self.floating:
            button("toggle","−",772,btn_y,30,DIM,28)
            button("settings","•••",808,btn_y,32,DIM,28)
        else:
            button("settings","•••",772,btn_y,68,DIM,28)


        if st["event"]:
            button("event",st["event"],6,10,360,GOLD,30)
        if st["message"]:
            button("dismiss",st["message"],374,10,482,TEXT,30)
        c.restore()
        if self.floating:
            bounds=tuple((round(self.x0+x*f),round(self.y0+y*f),math.ceil(w*f),math.ceil(h*f))
                         for _,x,y,w,h in self.buttons[:3]+[("",card_x,card_y,card_w+4,card_h+5)]+[b for b in self.buttons if b[2]<40])
            if bounds!=self.mask:
                self.mask=bounds
                region=cairo.Region()
                for rect in bounds:
                    region.union(cairo.RectangleInt(*rect))
                self.get_toplevel().input_shape_combine_region(region)
        return True


STYLE = b"""
window.foundry { background: #1a1917; color:#ebe8e0; font: 13px "Noto Sans", "Liberation Sans", sans-serif; }
window.foundry label { color:#ebe8e0; }
window.foundry .mast { background:#21201d; border-bottom:1px solid #35332e; padding: 12px 20px; }
window.foundry .brand { font-family: "Liberation Serif", "Georgia", serif; font-weight:700; font-size:21px; color:#f5f3ee; letter-spacing:-0.2px; }
window.foundry .section { font-size:10px; letter-spacing:1.4px; font-weight:700; color:#9c978c; }
window.foundry .big { font-family: "Liberation Serif", "Georgia", serif; font-size:21px; font-weight:600; color:#f5f3ee; }
window.foundry .key { font-size:13px; font-weight:600; color:#f0eee6; }
window.foundry .secondary { color:#a5a095; font-size:12px; }
window.foundry .mint { color:#86ad8e; font-weight:600; }
window.foundry .cyan { color:#d97757; font-weight:600; }
window.foundry .gold { color:#d8a66a; font-size:12px; font-weight:600; }
window.foundry .panel { background:#282622; border: 2px solid #181613; border-radius: 14px; padding:15px; box-shadow: 0 3px 0 #14120f; }
window.foundry .tile { background:#22201c; border:2px solid #181613; border-radius:11px; padding:10px 12px; box-shadow: 0 2px 0 #14120f; }
window.foundry .terminal { padding:12px; border:2px solid #181613; border-radius:11px; background:#171613; color:#c1ceb8; font:12px "Liberation Mono", monospace; }
window.foundry separator { background:#3a3731; min-height:2px; border-radius:1px; }
window.foundry button { border-radius:10px; background-image:none; background:#32302b; border:2px solid #181613; padding:6px 13px; min-height:18px; min-width:10px; box-shadow: 0 2px 0 #181613; text-shadow:none; font-size:12px; font-weight:600; color:#f4efe6; }
window.foundry button:hover { background:#3d3a33; border-color:#14120f; }
window.foundry button:active { background:#262420; box-shadow:none; }
window.foundry button:disabled, window.foundry checkbutton:disabled { opacity:.42; }
window.foundry button.primary { background:#d97757; border-color:#181613; box-shadow: 0 2px 0 #181613; }
window.foundry button.primary label { color:#fbf8f3; font-weight:700; }
window.foundry button.primary:hover { background:#e28567; border-color:#14120f; }
window.foundry button.warm { background:#453929; border-color:#181613; box-shadow: 0 2px 0 #181613; }
window.foundry button.warm label { color:#e8be84; font-weight:700; }
window.foundry button.warm:hover { background:#544532; border-color:#14120f; }
window.foundry button.tab { background:transparent; border:0; box-shadow:none; border-radius:0; border-bottom:3px solid transparent; padding:7px 8px 10px; }
window.foundry button.tab label { color:#a5a095; font-weight:500; }
window.foundry button.tab:hover { background:#262522; }
window.foundry button.tab.selected { border-bottom-color:#d97757; }
window.foundry button.tab.selected label { color:#f5f3ee; font-weight:600; }
window.foundry progressbar trough { background:#36342f; border:none; min-height:5px; border-radius:3px; }
window.foundry progressbar progress { background:#d97757; border:none; min-height:5px; border-radius:3px; }
window.foundry progressbar.funding progress { background:#d8a66a; }
window.foundry checkbutton { padding:3px; }
window.foundry checkbutton check { background:#181715; border:1px solid #59554d; color:#f5f3ee; min-width:15px; min-height:15px; border-radius:4px; }
window.foundry checkbutton:checked check { background:#d97757; border-color:#d97757; color:#faf8f5; }
window.foundry combobox button { background:#1e1d1a; font-weight:400; border-color:#3f3c37; }
window.foundry menu, menu { background:#242320; color:#f0eee6; border:1px solid #43403a; border-radius:8px; padding:4px; }
window.foundry menuitem, menuitem { border-radius:5px; padding:5px 10px; }
window.foundry menuitem:hover, menuitem:hover { background:#36342f; color:#f5f3ee; }
window.foundry .subtle { background:#1d1c19; border-top:1px solid #33312c; padding:6px 18px; }
window.foundry scrolledwindow, window.foundry viewport { background:transparent; border:none; }
window.foundry .number { font-weight:600; font-size:15px; color:#d97757; }
window.strip-only, window.strip-only drawingarea {background:transparent; border:0; padding:0; margin:0; box-shadow:none;}
"""

def styled(w, cls):
    for name in cls.split():
        w.get_style_context().add_class(name)
    return w


def box(vertical=False, gap=8, cls=""):
    return styled(Gtk.Box(orientation=Gtk.Orientation.VERTICAL if vertical else Gtk.Orientation.HORIZONTAL, spacing=gap),cls)


def add(parent,widget,expand=False):
    parent.pack_start(widget,expand,True,0)
    return widget


def label(value="",cls="",wrap=False):
    w=styled(Gtk.Label(label=value,xalign=0),cls)
    if wrap:
        w.set_line_wrap(True)
        w.set_line_wrap_mode(Pango.WrapMode.WORD_CHAR)
        w.set_max_width_chars(28)
    return w


def vgap(parent):
    add(parent,Gtk.Box(),True)


def update_label(w,value):
    value=tr(value)
    if w.get_text()!=value:
        w.set_text(value)


def set_button(w,value,enabled=True):
    value=tr(value)
    if w.get_label()!=value:
        w.set_label(value)
    if w.get_sensitive()!=enabled:
        w.set_sensitive(enabled)


def scroll(content):
    container=Gtk.ScrolledWindow()
    container.set_policy(Gtk.PolicyType.NEVER,Gtk.PolicyType.AUTOMATIC)
    container.add(content)
    return container


def size_button(text,action,style=""):
    w=styled(Gtk.Button(label=text),style)
    w.connect("clicked",lambda btn:action())
    return w


class Desktop:
    def __init__(self, app, game, show_overlay=False):
        self.app,self.game=app,game
        self.window=Gtk.ApplicationWindow(application=app,title="Code Foundry")
        self.window.set_role("code-foundry")
        self.window.set_title("Code Foundry")
        if ICON.is_file():
            self.window.set_icon_from_file(str(ICON))
        self.window.set_default_size(1100,775)
        self.window.set_position(Gtk.WindowPosition.CENTER)
        self.window.connect("delete-event",self.close)
        self.window.connect("key-press-event",self.key)
        self.screen=self.window.get_screen()
        self.display=self.screen.get_display()
        self.cursor=Gdk.Cursor.new_from_name(self.display,"pointer")
        self.panel=None
        self.layer=False
        self.is_overlay=False
        self.stopping=False
        self.page=0
        self.model_page=0
        self.tab=0
        self.state=game.get("summary",0)
        self.art=Artwork()
        self.art.render(game.get("frame"))
        self.busy=True
        self.buttons={}
        self.labels={}
        self.controls={}
        self.frames=[]
        self.tabs=[]
        self.options={}
        self.model_key=None
        self.last_save=self.last_paint=self.last_panel=0
        self.last_saved=True
        self.last_input=time.monotonic()
        provider=Gtk.CssProvider()
        provider.load_from_data(STYLE)
        Gtk.StyleContext.add_provider_for_screen(self.screen,provider,Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION+50)
        global language,phrases,pattern
        phrases=game.get("translations")
        pattern=re.compile("|".join(map(re.escape,sorted(phrases,key=len,reverse=True))))
        self.language_file=game.file.with_name("language.txt")
        try:language=int(self.language_file.read_text().strip()=="uk")
        except OSError:language=0
        tr.cache_clear()
        self.static_text=[]
        self.build()
        self.collect_text(self.window)
        self.translate_ui()
        self.window.show_all()
        self.busy=False
        self.refresh()
        self.select_tab(0)
        self.window.present()
        self.window.connect("motion-notify-event",lambda *_: self.wake())
        if show_overlay:
            GLib.idle_add(self.float_strip)
        GLib.timeout_add(100,self.step)
        GLib.timeout_add_seconds(5,self.persist)
        self.wake()

    def mark(self,parent,key,cls="",grow=False,wrap=False):
        w=add(parent,label("",cls,wrap),grow)
        self.labels[key]=w
        return w

    def button(self,parent,key,title,cls="",fn=None,grow=False):
        w=add(parent,size_button(title,fn or (lambda:self.act(key)),cls),grow)
        self.buttons[key]=w
        return w

    def choice(self,parent,key,values=None,grow=False):
        w=Gtk.ComboBoxText()
        self.controls[key]=w
        add(parent,w,grow)
        if values:self.items(key,values)
        def select(combo):
            if self.busy or combo.get_active_id() is None:return
            v=float(combo.get_active_id())
            self.act(key,int(v) if v.is_integer() else v)
        w.connect("changed",select)
        return w

    def items(self,key,values):
        if self.options.get(key)==values:return
        self.options[key]=values
        w=self.controls[key]
        w.remove_all()
        for value,title in values:w.append(str(value),tr(title))

    def toggle(self,parent,key,title):
        w=Gtk.CheckButton(label=title)
        self.controls[key]=add(parent,w)
        w.connect("toggled",lambda btn: None if self.busy else self.act(key,btn.get_active()))
        return w

    def collect_text(self,w):
        if isinstance(w,Gtk.ComboBox):return
        if isinstance(w,Gtk.Label) and w.get_text():
            self.static_text.append((w,w.get_text()))
        if isinstance(w,Gtk.Container):
            for child in w.get_children():self.collect_text(child)

    def translate_ui(self):
        tr.cache_clear()
        for widget,value in self.static_text:
            widget.set_text(tr(value))
        values=self.options
        self.options={}
        for key,items in values.items():self.items(key,items)

    def build(self):
        styled(self.window,"foundry")
        root=box(True,0)
        self.window.add(root)
        mast=add(root,box(False,12,"mast"))
        if ICON.exists():
            pixbuf=GdkPixbuf.Pixbuf.new_from_file_at_scale(str(ICON),40,40,True)
            add(mast,Gtk.Image.new_from_pixbuf(pixbuf))
        add(mast,label("Code Foundry","brand"))
        self.mark(mast,"status","mint",True)
        self.button(mast,"float","Overlay mode   ↘","primary",self.float_strip)
        content=add(root,box(False,14),True)
        content.set_margin_start(18)
        content.set_margin_end(18)
        content.set_margin_top(14)
        content.set_margin_bottom(14)
        sidebar=box(True,10,"panel")
        side=add(content,scroll(sidebar))
        side.set_size_request(307,260)
        self.sidebar=sidebar
        self.build_project(sidebar)
        body=add(content,box(True,12,"panel"),True)
        tabs=add(body,box(False,0))
        self.stack=add(body,Gtk.Stack(),True)
        self.stack.set_transition_type(Gtk.StackTransitionType.CROSSFADE)
        self.stack.set_transition_duration(125)
        for i,title in enumerate(["Portfolio","Models & pipeline","Hardware & training","Stats & logs","Settings"]):
            self.tabs.append(add(tabs,size_button(title,lambda k=i:self.select_tab(k),"tab"),True))
            panel=box(True,9)
            panel.set_margin_end(3)
            self.stack.add_named(scroll(panel),str(i))
            self.frames.append(panel)
        self.build_releases(self.frames[0])
        self.build_models(self.frames[1])
        self.build_hardware(self.frames[2])
        self.build_stats(self.frames[3])
        self.build_settings(self.frames[4])
        self.strip=add(root,Strip(self))
        self.strip.set_size_request(500,218)
        bar=add(root,box(False,12,"subtle"))
        self.mark(bar,"save","secondary",True)
        add(bar,label("Click the robot to fix bugs. Click the server to speed up.","secondary"))

    def build_project(self,p):
        add(p,label("CURRENT PROJECT","section"))
        self.mark(p,"title","big")
        self.mark(p,"genre","secondary")
        self.progress=add(p,Gtk.ProgressBar())
        self.mark(p,"eta","cyan")
        self.mark(p,"estimate","secondary")
        self.button(p,"publish","Publish","primary")
        self.button(p,"promote","Promote")
        add(p,Gtk.Separator())
        self.mark(p,"trend","gold")
        self.mark(p,"rotation","secondary")
        add(p,label("NEXT PROJECT","section"))
        values=[(-1,"Random genre"),(-2,"Follow trend")]
        values.extend(enumerate(self.game.get("metadata")["genres"]))
        self.choice(p,"genre",values)
        add(p,label("PUBLISHING PLATFORM","section"))
        self.choice(p,"channel")
        self.toggle(p,"auto","Auto-publish after 12 s")
        self.button(p,"restart","Start selected project")

    def build_releases(self,p):
        line=add(p,box())
        self.mark(line,"releaseCount","key",True)
        self.button(line,"prev","‹",fn=lambda:self.paginate(-1))
        self.mark(line,"pages","secondary")
        self.button(line,"after","›",fn=lambda:self.paginate(1))
        self.empty=add(p,box(True,12,"tile"))
        add(self.empty,label("Your first project is in development","key"))
        add(self.empty,label("Once you publish, track revenue, popularity and updates here.","secondary",True))
        self.releases=[]
        for i in range(4):
            card=add(p,box(True,6,"tile"))
            row=add(card,box())
            a=add(row,box(True,4),True)
            title=add(a,label("","key"))
            info=add(a,label("","secondary"))
            b=add(row,box(True,4))
            income=add(b,label("","mint"))
            rate=add(b,label("","secondary"))
            upgrade=add(row,size_button("v2.0",lambda j=i:self.revive(j,"update"),"primary"))
            ads=add(row,size_button("ADS",lambda j=i:self.revive(j,"boost")))
            progress=add(card,Gtk.ProgressBar())
            self.releases.append((card,title,info,income,rate,upgrade,ads,progress))
        self.mark(p,"lifetime","secondary")

    def build_models(self,p):
        row=add(p,box())
        add(row,label("Active model","key"))
        self.choice(row,"pick",grow=True)
        self.choice(row,"range")
        self.mark(p,"modelSpeed","secondary")
        nextrow=add(p,box(False,10,"tile"))
        left=add(nextrow,box(True,6),True)
        self.mark(left,"next","gold")
        self.funding=add(left,styled(Gtk.ProgressBar(),"funding"))
        self.mark(left,"funding","secondary")
        self.button(nextrow,"buy","Buy model","warm")
        self.mark(p,"savings","section")
        self.perk_rows(p,0,4)
        line=add(p,box())
        self.toggle(line,"cascade","80/20 cascade")
        self.choice(line,"cheap",grow=True)
        self.button(line,"rule","Unlock for $180","primary")
        add(p,label("A cheaper model handles the first 80%. Your selected model finishes the last 20%.","secondary",True))
        self.toggle(p,"autoBuy","Buy the next model after publishing when affordable")

    def perk_rows(self,p,first,end):
        descriptions=["Reuse repeated prompts to save tokens.  −20%",
                      "Compress context.  −18%","Fewer bugs and +4 quality.  −17%","Batch processing.  −20%",
                      "+15% local speed, +2.5% API speed and −1.5% cost per level.",
                      "+12.5% speed for all models per level.",
                      "+10% launch revenue per level."]
        names=self.game.get("metadata")["perks"]
        for i in range(first,end):
            row=add(p,box())
            words=add(row,box(True,1),True)
            self.mark(words,"perk"+str(i),"key")
            add(words,label(descriptions[i],"secondary",True))
            self.button(row,"upgrade"+str(i),names[i],fn=lambda k=i:self.act("perk",k))

    def build_hardware(self,p):
        header=add(p,box(False,12,"tile"))
        self.mark(header,"rack","cyan",True)
        self.button(header,"cool","Overclock","primary")
        self.perk_rows(p,4,7)
        add(p,Gtk.Separator())
        add(p,label("TRAIN YOUR OWN MODEL","section"))
        self.mark(p,"foundation","key")
        self.mark(p,"after","secondary",wrap=True)
        add(p,label("Training resets your cash, projects, models and upgrades. You keep your stats and trained weights.","secondary",True))
        self.button(p,"prestige","Train model","warm")

    def build_stats(self,p):
        grid=add(p,Gtk.Grid(column_homogeneous=True,column_spacing=10,row_spacing=12))
        for i,title in enumerate(["Lines of code","Tokens saved","Bugs fixed","Apps released","Revenue","API cost","Play time","Training runs"]):
            cell=box(True,2)
            add(cell,label(title,"secondary"))
            self.mark(cell,"stat"+str(i),"number")
            grid.attach(cell,i%4,i//4,1,1)
        add(p,label("AI TERMINAL","section"))
        terminal=self.mark(p,"logs","terminal",True)
        terminal.set_selectable(True)
        terminal.set_yalign(0)
        terminal.set_ellipsize(Pango.EllipsizeMode.END)
        terminal.set_max_width_chars(76)
        actions=add(p,box())
        self.button(actions,"export","Copy Base64 save","primary",self.copy_save,True)
        self.button(actions,"import","Load from clipboard",fn=self.paste_save,grow=True)
        add(p,label("Exports include your portfolio. The game makes a backup before importing.","secondary",True))

    def build_settings(self,p):
        add(p,label("DISPLAY","section"))
        for key,title,values in [
           ("language","Language",[(0,"English"),(1,"Українська")]),
           ("motion","Animation",[(60,"60 FPS"),(30,"30 FPS"),(15,"15 FPS"),(2,"Eco  ·  2 FPS")]),
           ("scale","Overlay size",[(0.85,"85%"),(1,"100%"),(1.25,"125%"),(1.5,"150%")])]:
            line=add(p,box())
            add(line,label(title,"key"),True)
            self.choice(line,key,values)
        self.toggle(p,"notices","Show interactive events")
        add(p,Gtk.Separator())
        add(p,label("OVERLAY MODE","section"))
        add(p,label("Expand the bar and click Details to return to the full window.","secondary",True))
        self.button(p,"float2","Show overlay","primary",self.float_strip)
        vgap(p)
        self.button(p,"quit","Save and quit",fn=self.close)


    def update_controls(self,d):
        meta=self.game.get("metadata")
        choices=[(-1,"Best  ·  "+d["chosen"])]
        choices.extend((i,v) for i,v in enumerate(meta["channels"]) if meta["gates"][i]<=d["top"])
        if d["channel"]!=-1:
            choices[0]=(-1,"Best unlocked")
        self.items("channel",choices)
        if self.model_key is None or self.model_key[1]!=d["pick"]:
            self.model_page=(d["pick"]-1)//50
        key=(d["top"],d["pick"],self.model_page)
        if self.model_key!=key:
            self.model_key=key
            models=self.game.get("unlocked",self.model_page)
            self.items("pick",[tuple(x) for x in models["list"]])
            self.items("cheap",[tuple(x) for x in models["cheap"]])
            self.items("range",[(i,f"{i*50+1}–{min(d['top'],(i+1)*50)}") for i in range((d["top"]-1)//50+1)])
            self.controls["range"].set_visible(d["top"]>50)
        for key,w in self.controls.items():
            value=language if key=="language" else self.model_page if key=="range" else d[key]
            if isinstance(w,Gtk.ComboBoxText):
                if w.get_active_id()!=str(value):w.set_active_id(str(value))
            elif w.get_active()!=value:w.set_active(value)
        self.controls["cascade"].set_sensitive(d["rule"])
        self.controls["cheap"].set_sensitive(d["rule"])
        self.buttons["rule"].set_visible(not d["rule"])
        self.buttons["rule"].set_sensitive(d["canRule"])

    def render_panels(self,d):
        def put(key,val): update_label(self.labels[key],val)
        put("status","●  "+d["cash"]+"    ·    "+d["afk"])
        put("save","●   Autosave every 5 s" if self.last_saved else "Save failed. Export a backup.")
        put("title",d["title"])
        put("genre",d["g"]+"  ·  "+d["chosen"])
        put("eta",f"{int(d['progress']*100)}%    ·    "+d["eta"]+"    ·    "+d["speed"]+" TK/s")
        put("estimate","Estimated launch revenue    "+d["estimate"])
        self.progress.set_fraction(d["progress"])
        set_button(self.buttons["publish"],"Publish on "+d["chosen"] if d["done"] else "Building project…",d["done"])
        set_button(self.buttons["promote"],f"Promotion {d['marketing']}/3  ·  "+(d["promotion"] if d["marketing"]<3 else "Max"),d["canPromote"])
        put("trend",d["trend"]+"   +250%")
        put("rotation","Trend changes in "+d["rotation"])
        self.buttons["restart"].set_sensitive(not d["done"])
        self.update_controls(d)
        if self.tab==0:
            put("releaseCount","Published projects  ·  "+str(d["apps"]))
            put("pages",str(self.page+1)+" / "+str(max(1,(d["apps"]+3)//4)))
            self.buttons["prev"].set_sensitive(self.page>0)
            self.buttons["after"].set_sensitive((self.page+1)*4<d["apps"])
            self.empty.set_visible(not d["apps"])
            for i,(card,title,info,income,rate,upgrade,ads,progress) in enumerate(self.releases):
                show=i<len(d["releases"])
                card.set_visible(show)
                if not show:continue
                r=d["releases"][i]
                update_label(title,r["title"])
                update_label(info,f"{r['channel']}  ·  {r['q']}% quality  ·  Hype {r['hype']:.0%}")
                update_label(income,r["earned"])
                update_label(rate,r["rate"])
                set_button(upgrade,r["update"],r["canUpdate"])
                set_button(ads,r["ads"],r["canBoost"])
                progress.set_fraction(r["hype"])
            put("lifetime","Total revenue    "+d["stats"][4]+"     ·     API costs    "+d["stats"][5])
        elif self.tab==1:
            put("modelSpeed",f"Current  T{d['t']}  {d['active']}   ·   {d['speed']} TK/s   ·   {d['burn']}")
            put("next",f"Next  T{d['top']+1}  {d['next']}")
            self.funding.set_fraction(d["pct"]/100)
            put("funding",f"{d['cost']}  ·  {d['pct']}%   ·   Future models  ???")
            self.buttons["buy"].set_sensitive(d["funded"])
            put("savings",f"TOKEN SAVINGS   −{d['saved']}%")
        elif self.tab==2:
            put("rack",d["rack"])
            set_button(self.buttons["cool"],d["cool"],d["cooled"])
            put("foundation",f"{d['trained']} LOC   ·   Compute ×{d['compute']}   ·   Quality +{d['qualityBase']}   ·   GPU {d['starter']}")
            put("after",f"After training    ×{d['newCompute']} compute   ·   +{d['newQuality']} quality   ·   GPU {d['newGPU']}")
            set_button(self.buttons["prestige"],"Train model" if d["top"]>=50 else "Training unlocks at tier 50",d["top"]>=50)
        elif self.tab==3:
            for i,val in enumerate(d["stats"]):put("stat"+str(i),val)
            put("logs",d["logs"])
        if self.tab in (1,2):
            for i,name in enumerate(self.game.get("metadata")["perks"]):
                level,cap,price,can=d["perks"][i]
                put("perk"+str(i),name+(f"    {level}/{cap}" if cap>1 else ""))
                set_button(self.buttons["upgrade"+str(i)],price if level<cap else "Done  ✓",can)

    def select_tab(self,i):
        self.tab=i
        self.stack.set_visible_child_name(str(i))
        for j,btn in enumerate(self.tabs):
            ctx=btn.get_style_context()
            if i==j:ctx.add_class("selected")
            else:ctx.remove_class("selected")
        self.wake()
        self.refresh()

    def paginate(self,delta):
        self.page=max(0,self.page+delta)
        self.refresh()

    def revive(self,pos,key):
        if pos<len(self.state["releases"]):
            self.act(key,self.state["releases"][pos]["index"])

    def notify(self,msg):
        self.game.invoke("notice",msg,"")
        self.wake()
        self.refresh()

    def confirm(self,title,desc):
        dialog=Gtk.MessageDialog(transient_for=self.window,modal=True,destroy_with_parent=True,
                                 message_type=Gtk.MessageType.QUESTION,buttons=Gtk.ButtonsType.NONE,text=tr(title))
        dialog.format_secondary_text(tr(desc))
        dialog.add_button(tr("Cancel"),Gtk.ResponseType.CANCEL)
        dialog.add_button(tr("Confirm"),Gtk.ResponseType.OK)
        dialog.set_default_response(Gtk.ResponseType.CANCEL)
        answer=dialog.run()
        dialog.destroy()
        return answer==Gtk.ResponseType.OK

    def copy_save(self):
        clipboard=Gtk.Clipboard.get(Gdk.SELECTION_CLIPBOARD)
        clipboard.set_text(self.game.export(),-1)
        clipboard.store()
        self.notify("Save copied to clipboard.")

    def paste_save(self):
        clipboard=Gtk.Clipboard.get(Gdk.SELECTION_CLIPBOARD)
        raw=clipboard.wait_for_text()
        if not raw:
            self.notify("The clipboard contains no text.")
            return
        try:
            if len(raw)>32000000:raise ValueError("Too long")
            data=json.loads(base64.b64decode(raw.strip(),validate=True))
            self.game.invoke("validateSave",data)
        except (ValueError,TypeError,UnicodeError,RecursionError):
            self.notify("Invalid save. Your game is unchanged.")
            return
        if self.confirm("Load save from clipboard?",f"Tier {data['game']['top']}, projects {data['game']['count']}. Your current game will be backed up."):
            self.game.import_data(raw)
            self.model_key=None
            self.page=0
            self.refresh()
            self.fit_overlay()

    def act(self,key,value=None):
        if self.busy or self.stopping:return
        self.wake()
        if key=="language":
            global language
            language=value
            self.busy=True
            try:
                self.translate_ui()
                atomic(self.language_file,"uk" if language else "en")
            except OSError:
                self.last_saved=False
            finally:
                self.busy=False
            self.refresh()
            return
        if key=="toggle":
            self.toggle_overlay()
            return
        if key=="more":
            if self.is_overlay:self.restore()
            else:self.float_strip()
            return
        if key in ("settings","models","project"):
            if self.is_overlay:self.restore()
            self.select_tab({"models":1,"settings":4,"project":0}[key])
            if key=="project":self.controls["genre"].grab_focus()
            return
        if key=="range":
            self.model_page=value
            self.refresh()
            return
        if key=="restart":
            value=self.state["seed"]
            if not self.confirm("Replace current project?",f"{self.state['title']} will lose its progress and promotions. Your total lines of code will stay the same."):return
        if key=="prestige":
            if not self.confirm("Train your own model?","Cash, projects, models and upgrades will reset. You keep your stats and training bonus."):return
            atomic(self.game.file.with_name("before-training.json"),self.game.save())
            self.page=0
        self.game.invoke("command",key,value)
        self.refresh()
        if key=="scale":self.fit_overlay()
        if key not in ("dismiss","range"):self.persist()

    def key(self,w,evt):
        if evt.keyval==Gdk.KEY_Escape and self.is_overlay:
            self.restore()
            return True
        if evt.state&Gdk.ModifierType.CONTROL_MASK:
            if evt.keyval==Gdk.KEY_q:
                self.close()
                return True
            if evt.keyval==Gdk.KEY_m:
                self.act("more")
                return True
        return False

    def layout_file(self):
        return DATA/"layout.json"

    def load_layout(self):
        try:
            data=json.loads(self.layout_file().read_text())
            x,y=data.get("x"),data.get("y")
            collapsed=data.get("collapsed",True)
            self.collapsed=bool(collapsed) if isinstance(collapsed,bool) else True
            if isinstance(x,(int,float)) and isinstance(y,(int,float)):
                return (round(x),round(y))
        except (OSError,ValueError,TypeError):
            self.collapsed=True
        return None

    def save_layout(self):
        pos=getattr(self,"overlay_pos",None)
        if pos is None:return
        try:
            DATA.mkdir(parents=True,exist_ok=True)
            atomic(self.layout_file(),json.dumps({"x":pos[0],"y":pos[1],"collapsed":bool(getattr(self,"collapsed",True))}))
        except OSError as err:
            print("Layout save failed:",err,file=sys.stderr,flush=True)

    def overlay_bounds(self):
        monitor=self.display.get_primary_monitor() or self.display.get_monitor(0)
        work=monitor.get_workarea()
        is_mini=bool(getattr(self,"collapsed",True))
        lw=Strip.CW if is_mini else Strip.W
        lh=Strip.CH if is_mini else Strip.H
        scale=min(self.state["scale"],(work.width-10)/lw)
        width,height=round(lw*scale),round(lh*scale)
        return monitor,work,width,height

    def toggle_overlay(self):
        if self.panel is None:return
        _,_,old_w,old_h=self.overlay_bounds()
        ox,oy=getattr(self,"overlay_pos",(0,0))
        old_bottom=oy+old_h
        old_right=ox+old_w
        self.collapsed=not bool(getattr(self,"collapsed",True))
        _,_,new_w,new_h=self.overlay_bounds()
        self.overlay_pos=(old_right-new_w,old_bottom-new_h)
        self.floating.mask=None
        self.fit_overlay()
        self.save_layout()
        self.floating.queue_draw()
        self.wake()

    def apply_overlay_pos(self,x,y):
        monitor,work,width,height=self.overlay_bounds()
        max_x=max(0,work.width-width)
        max_y=max(0,work.height-height)
        x=max(0,min(max_x,round(x)))
        y=max(0,min(max_y,round(y)))
        self.overlay_pos=(x,y)
        if self.layer:
            Layer.set_monitor(self.panel,monitor)
            Layer.set_anchor(self.panel,Layer.Edge.BOTTOM,False)
            Layer.set_anchor(self.panel,Layer.Edge.TOP,True)
            Layer.set_anchor(self.panel,Layer.Edge.LEFT,True)
            Layer.set_margin(self.panel,Layer.Edge.LEFT,x)
            Layer.set_margin(self.panel,Layer.Edge.TOP,y)
        else:
            self.panel.move(work.x+x,work.y+y)

    def move_overlay(self,x,y):
        if self.panel is None:return
        self.apply_overlay_pos(x,y)

    def move_overlay_by(self,dx,dy):
        if self.panel is None or (dx==0 and dy==0):return
        ox,oy=getattr(self,"overlay_pos",(0,0))
        self.apply_overlay_pos(ox+dx,oy+dy)

    def reset_overlay_pos(self):
        if self.panel is None:return
        _,work,width,height=self.overlay_bounds()
        self.apply_overlay_pos((work.width-width)//2,work.height-height)
        self.save_layout()

    def step_overlay_scale(self,direction):
        scales=[0.85,1,1.25,1.5]
        cur=self.state["scale"]
        idx=min(range(len(scales)),key=lambda i:abs(scales[i]-cur))
        nxt=scales[max(0,min(len(scales)-1,idx+direction))]
        if nxt!=cur:
            self.act("scale",nxt)

    def open_upgrade_menu(self,evt):
        st=self.state
        perk_names=self.meta.get("perks",[]) if hasattr(self,"meta") else []
        if not perk_names:
            try:
                self.meta=self.game.get("metadata")
                perk_names=self.meta.get("perks",[])
            except Exception:
                perk_names=[]
        menu=Gtk.Menu()
        def item(title,cb,enabled=True):
            mi=Gtk.MenuItem(label=tr(title))
            mi.set_sensitive(enabled)
            if enabled:
                mi.connect("activate",lambda *_:cb())
            menu.append(mi)

        next_label=f"★ Tier {st['top']+1}: {st['next']}  ({st['cost']} · {st['pct']}%)"
        item(next_label,lambda:self.act("buy"),bool(st["funded"]))

        if st["bugs"] or st["done"]:
            menu.append(Gtk.SeparatorMenuItem())
            if st["bugs"]:
                item(f"Fix bugs ({st['bugs']})",lambda:self.act("debug"),True)
            if st["done"]:
                item("Publish project",lambda:self.act("publish"),True)

        menu.append(Gtk.SeparatorMenuItem())
        for i,perk in enumerate(st.get("perks",[])):
            lvl,cap,price,can=perk
            name=perk_names[i] if i<len(perk_names) else f"Upgrade {i+1}"
            if lvl>=cap:
                item(f"✓ {name}  (MAX)",lambda:None,False)
            else:
                item(f"{name}  [{lvl}/{cap}]  ·  {price}",lambda idx=i:self.act("perk",idx),bool(can))
        menu.append(Gtk.SeparatorMenuItem())
        item("Promote project ("+st["promotion"]+")",lambda:self.act("promote"),bool(st["canPromote"]))
        item("Full window…",self.restore,True)
        menu.show_all()
        menu.popup_at_pointer(evt)

    def open_overlay_menu(self,evt):
        menu=Gtk.Menu()
        def item(title,cb):
            mi=Gtk.MenuItem(label=tr(title))
            mi.connect("activate",lambda *_:cb())
            menu.append(mi)
        item("Expand bar" if getattr(self,"collapsed",True) else "Collapse bar",self.toggle_overlay)
        item("Open full window",self.restore)
        item("Center at bottom",self.reset_overlay_pos)
        scale_item=Gtk.MenuItem(label=tr("Overlay size"))
        sub=Gtk.Menu()
        for val,caption in [(0.85,"85%"),(1,"100%"),(1.25,"125%"),(1.5,"150%")]:
            mark="✓ " if abs(self.state["scale"]-val)<0.01 else "   "
            mi=Gtk.MenuItem(label=f"{mark}{caption}")
            mi.connect("activate",lambda _,v=val:self.act("scale",v))
            sub.append(mi)
        scale_item.set_submenu(sub)
        menu.append(scale_item)
        menu.append(Gtk.SeparatorMenuItem())
        item("Save and close",self.close)
        menu.show_all()
        menu.popup_at_pointer(evt)

    def fit_overlay(self):
        if self.panel is None:return
        _,work,width,height=self.overlay_bounds()
        if not hasattr(self,"collapsed"):
            self.load_layout()
        if not hasattr(self,"overlay_pos") or self.overlay_pos is None:
            saved=self.load_layout()
            if saved is not None:
                self.overlay_pos=saved
            else:
                self.overlay_pos=((work.width-width)//2,work.height-height)
        self.floating.set_size_request(width,height)
        self.panel.set_size_request(width,height)
        self.panel.resize(width,height)
        self.apply_overlay_pos(*self.overlay_pos)

    def float_strip(self):
        if self.is_overlay:return False
        if self.panel is None:
            wayland="Wayland" in type(self.display).__name__
            self.layer=bool(wayland and Layer and Layer.is_supported())
            if wayland and not self.layer:
                self.notify("This desktop does not support Wayland overlays.")
                return False
            self.panel=styled(Gtk.Window(title="Code Foundry"),"strip-only")
            self.panel.set_application(self.app)
            self.panel.set_app_paintable(True)
            visual=self.screen.get_rgba_visual()
            if visual:self.panel.set_visual(visual)
            self.panel.set_decorated(False)
            self.panel.set_resizable(False)
            self.panel.set_skip_taskbar_hint(True)
            self.panel.set_keep_above(True)
            if self.layer:
                Layer.init_for_window(self.panel)
                Layer.set_namespace(self.panel,"code-foundry")
                Layer.set_layer(self.panel,Layer.Layer.OVERLAY)
                Layer.set_anchor(self.panel,Layer.Edge.TOP,True)
                Layer.set_anchor(self.panel,Layer.Edge.LEFT,True)
                Layer.set_exclusive_zone(self.panel,0)
                Layer.set_keyboard_mode(self.panel,Layer.KeyboardMode.ON_DEMAND)
            else:
                self.panel.set_type_hint(Gdk.WindowTypeHint.DOCK)
                self.panel.stick()
            self.floating=Strip(self,True)
            self.panel.add(self.floating)
            self.panel.connect("key-press-event",self.key)
            self.panel.connect("delete-event",lambda *_: self.restore() or True)
        self.is_overlay=True
        self.fit_overlay()
        self.floating.mask=None
        self.panel.show_all()
        self.window.hide()
        self.wake()
        self.refresh()
        return False

    def restore(self):
        self.is_overlay=False
        if self.panel:self.panel.hide()
        self.window.show()
        self.window.present()
        self.wake()
        self.refresh()

    def wake(self):
        self.last_input=time.monotonic()
        if not getattr(self,"animating",False):
            self.animating=True
            self.frame()
        return False

    def frame(self):
        if self.stopping:return False
        now=time.monotonic()
        age=now-self.last_input
        if age>=22:
            self.animating=False
            return False
        fps=self.state["motion"]
        if age>7:fps=min(fps,10)
        if now-self.last_paint>.92/fps:
            self.redraw()
        GLib.timeout_add(max(8,round(1000/fps)),self.frame)
        return False

    def redraw(self):
        strip=self.floating if self.is_overlay else self.strip
        if strip.get_mapped():
            self.art.render(self.game.get("frame"))
            strip.queue_draw()
        self.last_paint=time.monotonic()

    def refresh(self):
        self.busy=True
        try:
            self.state=self.game.get("summary",self.page)
            if not self.is_overlay:self.render_panels(self.state)
            self.redraw()
            self.last_panel=time.monotonic()
        finally:
            self.busy=False

    def step(self):
        if self.stopping:return False
        self.game.invoke("advanceLive")
        now=time.monotonic()
        if now-self.last_panel>(.3 if self.animating else 5.9):
            self.refresh()
        return True

    def persist(self,*args):
        if self.stopping:return False
        try:
            self.game.save()
            self.last_saved=True
        except (OSError,ValueError) as err:
            self.last_saved=False
            print("Save failed:",err,file=sys.stderr,flush=True)
        return True

    def close(self,*args):
        if self.stopping:return True
        self.persist()
        if not self.last_saved:
            self.notify("Save failed. Copy your save under Stats & logs.")
            self.restore()
            return True
        self.stopping=True
        self.app.quit()
        return True


def main():
    GLib.set_application_name("Code Foundry")
    GLib.set_prgname(APP_ID)
    Gtk.Window.set_default_icon_from_file(str(ICON))
    application=Gtk.Application(application_id=APP_ID,flags=Gio.ApplicationFlags.FLAGS_NONE)
    def activate(app):
        if hasattr(app,"ui"):
            app.ui.restore()
            return
        PROFILE.mkdir(exist_ok=True,parents=True)
        app.lock=(PROFILE/"instance.lock").open("a+")
        try:
            fcntl.flock(app.lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:
            print("Code Foundry is already running.",file=sys.stderr)
            app.quit()
            return
        try:
            game=Game(DATA,PROFILE)
            app.ui=Desktop(app,game,"--overlay" in sys.argv)
        except Exception as exc:
            import traceback
            traceback.print_exc()
            msg=Gtk.MessageDialog(message_type=Gtk.MessageType.ERROR,buttons=Gtk.ButtonsType.CLOSE,text="Could not start Code Foundry")
            msg.format_secondary_text(str(exc))
            msg.run()
            msg.destroy()
            app.quit()
            return
        def stop():
            app.ui.close()
            return False
        from gi.repository import GLibUnix
        for signum in (signal.SIGTERM,signal.SIGINT):
            GLibUnix.signal_add(GLib.PRIORITY_DEFAULT,signum,stop)
        print("Code Foundry · GTK / Cairo ·",game.get("summary")["apps"],"releases ·",game.file,flush=True)
    application.connect("activate",activate)
    return application.run([sys.argv[0]])


if __name__=="__main__":
    sys.exit(main())

