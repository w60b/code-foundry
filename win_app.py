import os
import sys
import webview


def resource_path(rel_path: str) -> str:
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, rel_path)


class Desktop:
    def __init__(self):
        self._bounds = None

    def layout(self, mode, scale):
        if mode == "full":
            if self._bounds:
                x, y, width, height = self._bounds
                window.on_top = False
                window.resize(width, height)
                window.move(x, y)
                self._bounds = None
            return
        if mode not in ("mini", "strip") or scale not in (.85, 1, 1.25, 1.5):
            return
        if not self._bounds:
            self._bounds = window.x, window.y, window.width, window.height
        width, height = (300, 74) if mode == "mini" else (924, 200)
        screen = webview.screens[0]
        width = min(screen.width, round(width * scale) + 18)
        height = round(height * scale) + 42
        window.on_top = True
        window.resize(width, height)
        window.move((screen.width - width) // 2, screen.height - height - 52)

    def quit(self):
        window.destroy()


if __name__ == "__main__":
    window = webview.create_window(
        "Code Foundry", resource_path("index.html"), width=1100, height=775,
        min_size=(250, 96), js_api=Desktop(), background_color="#1a1917"
    )
    webview.start(private_mode=False)
