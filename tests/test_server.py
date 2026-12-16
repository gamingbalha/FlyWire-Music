import socket
import sys
import threading
import urllib.parse
import urllib.request
import urllib.error
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server  # noqa: E402

REAL_NAMES = [
    "HEAVY METAL (Metal Agressiev).mp3",
    "03 - Lucid Dreams (EmoRap (Sad Music)).mp3",
    "Café – Naïve.MP3",
]


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def music(tmp_path):
    d = tmp_path / "Music"
    d.mkdir()
    for name in REAL_NAMES:
        (d / name).write_bytes(bytes(range(64)))
    (d / "notes.txt").write_text("x")
    return d


@pytest.fixture
def running(music):
    port = free_port()
    httpd = server.make_server(port, app_dir=server.APP_DIR, music_dir=music)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    yield port
    httpd.shutdown()
    httpd.server_close()


def test_list_songs_handles_real_names(music):
    songs = server.list_songs(music)
    assert len(songs) == 3
    names = {s["name"] for s in songs}
    assert names == {"HEAVY METAL (Metal Agressiev)", "03 - Lucid Dreams (EmoRap (Sad Music))", "Café – Naïve"}
    for s in songs:
        assert s["url"].startswith("/music/")
        fname = urllib.parse.unquote(s["url"][len("/music/"):])
        assert (music / fname).is_file()


def test_list_songs_empty_dir(tmp_path):
    assert server.list_songs(tmp_path) == []


def test_server_serves_song_with_range(running):
    url = f"http://127.0.0.1:{running}/music/" + urllib.parse.quote("Café – Naïve.MP3")
    req = urllib.request.Request(url, headers={"Range": "bytes=0-9"})
    with urllib.request.urlopen(req) as r:
        assert r.status == 206
        assert r.read() == bytes(range(10))


def test_api_songs_lists_folder(running):
    import json
    with urllib.request.urlopen(f"http://127.0.0.1:{running}/api/songs") as r:
        assert len(json.loads(r.read())) == 3


def test_path_traversal_blocked(running):
    with pytest.raises(urllib.error.HTTPError) as e:
        urllib.request.urlopen(f"http://127.0.0.1:{running}/music/..%2F..%2Fserver.py")
    assert e.value.code == 404


def test_busy_port_reuses_running_app(running):
    assert server.main(["--port", str(running), "--no-browser"]) == 0
