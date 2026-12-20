import os
import sys
import webview


def resource_path(rel_path: str) -> str:
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, rel_path)


if __name__ == "__main__":
    html_path = resource_path("index.html")
    webview.create_window("Code Foundry", html_path, width=1200, height=800)
    webview.start()
