"""Smoke-test a built site with headless Chrome and websocket-client.

Run from the project root with python DOC/tests/check_browser.py. No service
is required. Each run uses a fresh disposable profile and a loopback server.
"""

import argparse
from collections import Counter
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from threading import Thread
import time
from urllib.request import build_opener, ProxyHandler

import websocket

SITE = Path(__file__).resolve().parents[1] / "site"
AUDIT = Path(__file__).with_name("browser_checks.js").read_text(encoding="utf-8")


class PreviewServer(ThreadingHTTPServer):
    # Chromium may request a dozen chapter drawings alongside fonts and
    # scripts before the default socket backlog has drained on Windows.
    request_queue_size = 64


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


class Browser:
    def __init__(self, port):
        host = "http://127.0.0.1:" + str(port)
        with build_opener(ProxyHandler({})).open(host + "/json/list", timeout=5) as resp:
            page = next(p for p in json.load(resp) if p["type"] == "page")
        self.ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=18,
                                               suppress_origin=True, http_no_proxy=["127.0.0.1"])
        self.serial = 0
        self.errors = []
        for domain in ("Page", "Runtime", "Network"):
            self.send(domain + ".enable")
        self.send("Network.setBlockedURLs", urls=["https://*"])

    def send(self, method, **params):
        self.serial += 1
        self.ws.send(json.dumps(dict(method=method, id=self.serial, params=params)))
        while True:
            event = json.loads(self.ws.recv())
            if event.get("method") == "Runtime.exceptionThrown":
                detail = event["params"]["exceptionDetails"]
                self.errors.append(detail.get("exception", {}).get("description", detail["text"])[:300])
            if event.get("method") == "Network.responseReceived":
                resp = event["params"]["response"]
                if resp["status"] >= 400:
                    self.errors.append(f"{resp['status']} {resp['url']}")
            if event.get("id") == self.serial:
                if "error" in event:
                    raise RuntimeError(event["error"])
                return event.get("result", {})

    def js(self, expression):
        value = self.send("Runtime.evaluate", expression=expression, awaitPromise=True,
                          returnByValue=True)
        if "exceptionDetails" in value:
            raise RuntimeError(value["exceptionDetails"])
        return value["result"].get("value")

    def open(self, url, width, dark, *, reduced=True):
        self.errors.clear()
        self.send("Emulation.setDeviceMetricsOverride", width=width, height=850,
                  deviceScaleFactor=1, mobile=False)
        self.send("Emulation.setEmulatedMedia", features=[
            dict(name="prefers-reduced-motion", value="reduce" if reduced else "no-preference"),
            dict(name="prefers-color-scheme", value="dark" if dark else "light"),
        ])
        self.send("Page.navigate", url=url)
        deadline = time.monotonic() + 12
        while time.monotonic() < deadline:
            time.sleep(.055)
            if self.js("location.href===" + json.dumps(url)
                       + " && document.readyState==='complete' && !!document.querySelector('article')"):
                return
        raise RuntimeError(f"Timed out loading {url}")


def find_chrome():
    for path in ("google-chrome", "chromium", "chromium-browser", "chrome",
                 r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"):
        if shutil.which(path):
            return shutil.which(path)
    raise SystemExit("Pass --chrome with the path to an installed Chrome or Chromium executable.")


@contextmanager
def preview(executable, site=SITE):
    with PreviewServer(("127.0.0.1", 0), partial(LocalFiles, directory=str(site))) as srv, \
            tempfile.TemporaryDirectory(prefix="easy-ai-test-", ignore_cleanup_errors=True) as tmp:
        Thread(target=srv.serve_forever, daemon=True).start()
        proc = subprocess.Popen([
            executable, "--headless=new", "--disable-extensions", "--disable-background-networking",
            "--no-first-run", "--no-default-browser-check", "--disable-sync", "--no-proxy-server",
            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
            "--user-data-dir=" + tmp, "--remote-debugging-port=0", "about:blank",
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
           creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)
        try:
            port_file = Path(tmp) / "DevToolsActivePort"
            for _ in range(100):
                if port_file.exists() and port_file.stat().st_size:
                    break
                time.sleep(.1)
            browser = Browser(int(port_file.read_text().splitlines()[0]))
            try:
                yield browser, "http://127.0.0.1:" + str(srv.server_port) + "/"
            finally:
                try:
                    browser.send("Browser.close")
                except websocket.WebSocketConnectionClosedException:
                    pass
                browser.ws.close()
        finally:
            srv.shutdown()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.terminate()
                proc.wait(timeout=5)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=SITE, help="Serve a separate build directory")
    parser.add_argument("--chrome")
    parser.add_argument("--width", default=340, type=int)
    parser.add_argument("paths", nargs="*", help="Optional routes, e.g. zh/BASICS/06/ TOPICS/lora/")
    args = parser.parse_args()
    site = args.site.resolve()
    if not (site / "index.html").is_file():
        parser.error("Build the site first.")
    routes = args.paths or [p.relative_to(site).as_posix().removesuffix("index.html")
                            for p in sorted(site.rglob("index.html"))
                            if "<article" in p.read_text(encoding="utf-8")]
    totals = Counter()
    failures = []
    with preview(args.chrome or find_chrome(), site) as (browser, base):
        for route in routes:
            url = base + route.strip("/") + ("/" if route.strip("/") else "")
            browser.open(url, args.width, not route.startswith("zh/"))
            report = browser.js(AUDIT)
            errors = browser.errors + report.pop("issues")
            if errors:
                print(route or "/", errors[:6], flush=True)
                failures.append(route)
            totals.update(report)
            totals["pages"] += 1
            if totals["pages"] % 20 == 0:
                print(dict(totals), flush=True)
    print(dict(totals), f"{len(failures)} pages with errors")
    if failures or not totals["pages"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
