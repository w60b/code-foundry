"""Code Foundry desktop host. GTK layer shell on Wayland, dock positioning on X11."""
from pathlib import Path
import fcntl
import os
import signal
import sys
import cairo
import gi
import webview

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gdk, GLib, GLibUnix, Gtk, WebKit2

ROOT = Path(__file__).resolve().parent
PROFILE = ROOT / ".runtime" / "profile"
PROFILE.mkdir(parents=True, exist_ok=True)
lock = (PROFILE / "instance.lock").open("a+")
try:
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    sys.exit("Code Foundry is already running. Use the gear menu to save and quit.")
display = Gdk.Display.get_default()
if not display:
    sys.exit("Launch Code Foundry from a graphical Linux desktop.")
monitor = display.get_primary_monitor() or display.get_monitor(0)
bounds = monitor.get_workarea()
width, max_height = min(bounds.width, 1420), bounds.height
layer = None
if "Wayland" in type(display).__name__:
    try:
        gi.require_version("GtkLayerShell", "0.1")
        from gi.repository import GtkLayerShell
        if GtkLayerShell.is_supported():
            layer = GtkLayerShell
    except (ValueError, ImportError):
        pass
    if not layer and os.environ.get("DISPLAY"):
        os.environ["GDK_BACKEND"] = "x11"
        os.execv(sys.executable, [sys.executable, __file__])

class Bridge:
    def screen(self):
        return max_height

    def regions(self, rects, height):
        GLib.idle_add(update, rects[:10], min(max_height, max(80, int(height))))

    def quit(self):
        GLib.timeout_add(180, close)

def close():
    window.native.close()
    return False

def move(height):
    window.native.move(bounds.x + (bounds.width - width)//2, bounds.y + bounds.height - height)

regions = []
requested = 200
def shape(widget, *unused):
    if not widget.get_realized():
        return
    region = cairo.Region()
    height = widget.get_allocated_height()
    for x, bottom, w, h in regions:
        region.union(cairo.RectangleInt(x, height-bottom, w, h))
    widget.input_shape_combine_region(region)

def update(rects, height):
    global regions, requested
    win = window.native
    regions = [tuple(map(int,r)) for r in rects if len(r)==4]
    if height != requested:
        requested = height
        win.set_size_request(width, height)
        win.resize(width, height)
        if not layer:
            move(height)
    shape(win)
    return False

def configure():
    win = window.native
    win.set_skip_taskbar_hint(True)
    win.set_skip_pager_hint(True)
    win.set_decorated(False)
    win.set_keep_above(True)
    if layer:
        layer.init_for_window(win)
        layer.set_namespace(win, "code-foundry")
        layer.set_monitor(win, monitor)
        layer.set_layer(win, layer.Layer.OVERLAY)
        layer.set_anchor(win, layer.Edge.BOTTOM, True)
        layer.set_exclusive_zone(win, 0)
        layer.set_keyboard_mode(win, layer.KeyboardMode.ON_DEMAND)
    else:
        win.set_type_hint(Gdk.WindowTypeHint.DOCK)
        win.stick()
        move(requested)
    win.connect("realize", shape)
    win.connect("size-allocate", shape)
    win.connect("map", shape)
    style = Gtk.CssProvider()
    style.load_from_data(b"window, scrolledwindow, viewport, webkitwebview {background:transparent; border:none; box-shadow:none; padding:0; margin:0;}")
    Gtk.StyleContext.add_provider_for_screen(win.get_screen(),style,Gtk.STYLE_PROVIDER_PRIORITY_USER)
    view = win.get_child().get_child()
    while not isinstance(view, WebKit2.WebView):
        view = view.get_child()
    view.set_background_color(Gdk.RGBA(0,0,0,0))
    settings = view.get_settings()
    # Avoid GPU emulation on hosts that have no render device.
    if not any(os.access(n, os.R_OK | os.W_OK) for n in Path("/dev/dri").glob("renderD*")):
        settings.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.NEVER)
    settings.set_enable_write_console_messages_to_stdout(True)
    view.connect("web-process-terminated",lambda v,reason: print("WebKit stopped:", reason,flush=True))
    for sig in (signal.SIGTERM,signal.SIGINT):
        GLibUnix.signal_add(GLib.PRIORITY_DEFAULT, sig, close)
    print("Code Foundry ·", "Wayland bottom layer" if layer else "X11 dock",
          "·", monitor.get_model(), bounds.width, "×", bounds.height,flush=True)

window = webview.create_window("Code Foundry", (ROOT/"index.html").as_uri(),
    js_api=Bridge(), width=width, height=requested, min_size=(240,80),
    transparent=True, frameless=True, on_top=True, easy_drag=False,
    resizable=False, shadow=False, focus=True)
window.events.before_show += configure
webview.start(gui="gtk",private_mode=False,storage_path=str(PROFILE))
