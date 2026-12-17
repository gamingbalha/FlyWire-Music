"""Local offline server for FlyWire-Music.

Serves the app, the generated brain data and the songs in Music/.
Standard library only, so it runs with a plain `python server.py`.
"""
import argparse
import json
import mimetypes
import os
import re
import sys
import urllib.parse
import urllib.request
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP_DIR = ROOT / "app"
MUSIC_DIR = ROOT / "Music"
AUDIO_EXTS = {".mp3", ".wav", ".ogg", ".m4a", ".flac"}
DEFAULT_PORT = 8765

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("audio/flac", ".flac")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("application/octet-stream", ".bin")


def list_songs(music_dir: Path) -> list[dict]:
    music_dir = Path(music_dir)
    if not music_dir.is_dir():
        return []
    files = [p for p in music_dir.iterdir() if p.is_file() and p.suffix.lower() in AUDIO_EXTS]
    files.sort(key=lambda p: p.name.casefold())
    return [{"name": p.stem, "url": "/music/" + urllib.parse.quote(p.name)} for p in files]


def _inside(base: Path, rel: str) -> Path | None:
    base = base.resolve()
    target = (base / rel).resolve()
    if target != base and base not in target.parents:
        return None
    return target


def make_handler(app_dir: Path, music_dir: Path):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def do_HEAD(self):
            self.do_GET(head=True)  # the same answer as GET, without the body

        def do_GET(self, head=False):
            path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
            if path == "/api/songs":
                body = json.dumps(list_songs(music_dir), ensure_ascii=False).encode("utf-8")
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                if not head:
                    self.wfile.write(body)
                return
            if path.startswith("/music/"):
                target = _inside(music_dir, path[len("/music/"):])
            else:
                rel = path.lstrip("/") or "index.html"
                target = _inside(app_dir, rel)
                if target is not None and target.is_dir():
                    target = target / "index.html"
            if target is None or not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            self._send_file(target, head)

        def _send_file(self, target: Path, head: bool):
            size = target.stat().st_size
            ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
            start, end = 0, size - 1
            rng = self.headers.get("Range")
            m = re.fullmatch(r"bytes=(\d*)-(\d*)", rng.strip()) if rng else None
            if m and (m.group(1) or m.group(2)):
                if m.group(1):
                    start = int(m.group(1))
                    end = int(m.group(2)) if m.group(2) else size - 1
                else:
                    start = max(0, size - int(m.group(2)))
                end = min(end, size - 1)
                if start > end:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.end_headers()
                    return
                self.send_response(HTTPStatus.PARTIAL_CONTENT)
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            else:
                self.send_response(HTTPStatus.OK)
            length = end - start + 1
            self.send_header("Content-Type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(length))
            self.end_headers()
            if head:
                return
            with open(target, "rb") as f:
                f.seek(start)
                remaining = length
                while remaining > 0:
                    chunk = f.read(min(1 << 16, remaining))
                    if not chunk:
                        break
                    try:
                        self.wfile.write(chunk)
                    except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
                        return
                    remaining -= len(chunk)

    return Handler


class _ExclusiveServer(ThreadingHTTPServer):
    # On Windows SO_REUSEADDR lets a second server bind a busy port; we need
    # "busy" to be detected so a second Start.bat reuses the running app.
    allow_reuse_address = os.name != "nt"
    daemon_threads = True

    def server_bind(self):
        if os.name == "nt":
            import socket
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def handle_error(self, request, client_address):
        # The browser hung up, for example while seeking in a song: nothing broke on our side.
        if isinstance(sys.exc_info()[1], ConnectionError):
            return
        super().handle_error(request, client_address)


def make_server(port: int, app_dir: Path = APP_DIR, music_dir: Path = MUSIC_DIR) -> ThreadingHTTPServer:
    return _ExclusiveServer(("127.0.0.1", port), make_handler(Path(app_dir), Path(music_dir)))


def _is_our_app(port: int) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/songs", timeout=1.5) as r:
            return isinstance(json.loads(r.read()), list)
    except Exception:
        return False


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="FlyWire-Music local server")
    ap.add_argument("--port", type=int, default=DEFAULT_PORT)
    ap.add_argument("--no-browser", action="store_true")
    args = ap.parse_args(argv)

    httpd = None
    for port in [args.port] + list(range(args.port + 1, args.port + 11)):
        try:
            httpd = make_server(port)
            break
        except OSError:
            if _is_our_app(port):
                print(f"The app is already running: http://localhost:{port}")
                if not args.no_browser:
                    webbrowser.open(f"http://localhost:{port}")
                return 0
    if httpd is None:
        print("No free port found (8765 to 8775).")
        return 1

    url = f"http://localhost:{httpd.server_address[1]}"
    print(f"FlyWire-Music is running: {url}")
    print("Keep this window open. Close it or press Ctrl+C to stop.")
    if not args.no_browser:
        webbrowser.open(url)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
