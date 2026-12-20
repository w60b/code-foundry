from overlay import *
import traceback
app=Gtk.Application(application_id="io.codefoundry.Test",flags=Gio.ApplicationFlags.NON_UNIQUE)
def activate(app):
 try:
    game=Game(ROOT/"work"/"ui",PROFILE)
    w=Desktop(app,game)
    w.restore()
    w.window.set_opacity(.001)
    def shot(name):
        widget=w.panel if w.is_overlay else w.window
        width,height=widget.get_size()
        print(name,width,height,flush=True)
        im=surface(width,height)
        widget.get_child().draw(cairo.Context(im))
        im.write_to_png('work/'+name+'.png')
    def steps():
        yield
        shot("main")
        for i in [1,2,3,4]:
            w.select_tab(i)
            yield
            shot('tab'+str(i))
        w.act("scale",1.25)
        w.float_strip()
        w.panel.set_opacity(.001)
        yield
        shot('float')
        w.restore()
        w.act('genre',2)
        w.act('channel',0)
        w.act('auto',False)
        w.act('cool')
        w.act('debug')
        w.act('promote')
        w.game.invoke('advance',400)
        w.refresh()
        assert w.state['done'] and w.state['auto']==False
        w.act('publish')
        w.select_tab(0)
        yield
        shot('after')
        for _ in range(3):
            w.float_strip()
            yield
            w.restore()
            yield
        print("tests complete")
    it=steps()
    def step():
        try:
            next(it);return True
        except StopIteration:
            w.close()
        except BaseException:
            traceback.print_exc()
            app.quit()
        return False
    GLib.timeout_add(260,step)
 except BaseException:
    traceback.print_exc()
    app.quit()
app.connect("activate",activate)
app.run([])
