#!/usr/bin/env python3
"""Offline proof for src/pdf-import.cjs.

Serves this repository on a random localhost port (never a long-running
server), renders spike/test.pdf in headless Chromium through the browser
module, asserts the exported PNG is real/non-blank, saves a screenshot, and
prints the result as JSON.

Run with the bundled DSH Python:
  C:\\Users\\123\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe spike/shot.py
"""
import base64
import io
import json
import sys
import threading
import traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image
from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
SCREENSHOT = ROOT / "spike" / "pdf-import.png"
# Pin IPv4 loopback rather than relying on localhost resolution order.
HOST = ".".join(("127", "0", "0", "1"))
VIEWPORT = {"width": 1280, "height": 1000}
EXPECTED_SIZE = (1654, 2339)  # A4 at 200 DPI (595.28 x 841.89 pt)
EXPECTED_MM = (210.0, 297.0)


class Handler(SimpleHTTPRequestHandler):
    # Python's mimetypes table has no .cjs entry. Classic <script> still needs a
    # JavaScript MIME type, and PDF.js workers need a normal JS MIME as well.
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".cjs": "text/javascript; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".pdf": "application/pdf",
    }

    def log_message(self, format, *args):
        pass


def start_server():
    server = ThreadingHTTPServer((HOST, 0), partial(Handler, directory=str(ROOT)))
    server.daemon_threads = True
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def non_white_stats(image):
    """Independently inspect pixels from the decoded exported PNG."""
    thumb = image.copy()
    thumb.thumbnail((220, 220 * 2), Image.Resampling.LANCZOS)
    rgb = thumb.convert("RGB")
    sampled = 0
    non_white = 0
    colors = set()
    raw = rgb.tobytes()
    for offset in range(0, len(raw), 3):
        pixel = (raw[offset], raw[offset + 1], raw[offset + 2])
        sampled += 1
        if pixel[0] < 248 or pixel[1] < 248 or pixel[2] < 248:
            non_white += 1
        if len(colors) < 8192:
            colors.add(pixel)
    return {
        "width": rgb.width,
        "height": rgb.height,
        "sampled": sampled,
        "nonWhite": non_white,
        "uniqueColors": len(colors),
    }


def main():
    server = start_server()
    port = server.server_address[1]
    page_url = f"http://{HOST}:{port}/spike/index.html"
    browser = None
    result = None
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            context = browser.new_context(
                viewport=VIEWPORT,
                device_scale_factor=1,
                locale="en-US",
                color_scheme="light",
            )
            page = context.new_page()
            console_messages = []
            page_errors = []
            external_requests = []
            worker_urls = []

            page.on(
                "console",
                lambda message: console_messages.append(
                    {"type": message.type, "text": message.text}
                ),
            )
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            page.on("worker", lambda worker: worker_urls.append(worker.url))

            def guard_requests(route):
                url = route.request.url
                if url.startswith(f"http://{HOST}:{port}/") or url.startswith(
                    ("blob:", "data:")
                ):
                    route.continue_()
                else:
                    external_requests.append(url)
                    route.abort()

            page.route("**/*", guard_requests)
            page.goto(page_url, wait_until="load", timeout=30000)

            try:
                page.wait_for_function(
                    "window.__PDF_IMPORT_READY__ === true", timeout=45000
                )
            except PlaywrightTimeoutError:
                page.screenshot(path=str(SCREENSHOT), full_page=True)
                raise RuntimeError(
                    "browser never became ready; console="
                    + json.dumps(console_messages[-10:], ensure_ascii=False)
                )

            error = page.evaluate("window.__PDF_IMPORT_ERROR__")
            if error:
                raise RuntimeError("page reported an error:\n" + error)

            result = page.evaluate("window.__PDF_IMPORT_RESULT__")
            data_url = page.evaluate("window.__PDF_IMPORT_DATA_URL__")

            # Let the <img> paint and any CSS transition settle before the shot.
            page.wait_for_timeout(350)
            page.screenshot(path=str(SCREENSHOT), full_page=True)

            if not result:
                raise AssertionError("window.__PDF_IMPORT_RESULT__ is empty")
            if not isinstance(data_url, str) or not data_url.startswith(
                "data:image/png;base64,"
            ):
                raise AssertionError("module did not return a PNG data URL")

            png_bytes = base64.b64decode(data_url.split(",", 1)[1])
            if not png_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
                raise AssertionError("data URL payload is not a PNG file")

            png = Image.open(io.BytesIO(png_bytes))
            png.load()
            if png.size != EXPECTED_SIZE:
                raise AssertionError(
                    f"PNG is {png.size}, expected {EXPECTED_SIZE} for A4 at 200 DPI"
                )
            if png.size != (result["pngWidth"], result["pngHeight"]):
                raise AssertionError("module pixel dimensions disagree with decoded PNG")

            stats = non_white_stats(png)
            if stats["nonWhite"] <= 1000:
                raise AssertionError(f"PNG looks blank: {stats}")
            if stats["uniqueColors"] < 8:
                raise AssertionError(f"PNG has too few colors: {stats}")
            if result["nonWhitePixels"] <= 500:
                raise AssertionError("browser pixel check says the PNG is blank")

            if result["pageCount"] != 2:
                raise AssertionError(f"expected 2 pages, got {result['pageCount']}")
            if abs(result["widthMm"] - EXPECTED_MM[0]) > 0.1:
                raise AssertionError(f"bad widthMm: {result['widthMm']}")
            if abs(result["heightMm"] - EXPECTED_MM[1]) > 0.1:
                raise AssertionError(f"bad heightMm: {result['heightMm']}")
            if not result["workerIsBlob"]:
                raise AssertionError("PDF.js workerSrc is not a Blob URL")
            if not any(url.startswith("blob:") for url in worker_urls):
                raise AssertionError(
                    "no dedicated Blob worker was created; PDF.js may be using fake-worker fallback: "
                    + repr(worker_urls)
                )
            if result["pngBytes"] != len(png_bytes):
                raise AssertionError("pngBytes mismatch")
            if result["pngBytes"] < 10000:
                raise AssertionError("PNG payload is suspiciously small")
            if external_requests:
                raise AssertionError(f"external requests attempted: {external_requests}")
            if page_errors:
                raise AssertionError(f"page errors: {page_errors}")

            screenshot_bytes = SCREENSHOT.stat().st_size
            if screenshot_bytes < 20000:
                raise AssertionError(f"screenshot looks empty: {screenshot_bytes} bytes")

            shot = Image.open(SCREENSHOT)
            shot.load()
            if shot.width < 1000 or shot.height < 700:
                raise AssertionError(f"unexpected screenshot size: {shot.size}")

            errors = [m for m in console_messages if m["type"] == "error"]
            warnings = [
                m for m in console_messages if m["type"] in ("warning", "warn")
            ]
            print(f"screenshot: {SCREENSHOT.relative_to(ROOT)} ({screenshot_bytes} bytes)")
            print(
                "png: {} x {} px, pageCount: {}".format(
                    result["pngWidth"], result["pngHeight"], result["pageCount"]
                )
            )
            print(
                "physical: {:.2f} x {:.2f} mm, 200 DPI".format(
                    result["widthMm"], result["heightMm"]
                )
            )
            print(
                "payload: {} bytes, non-white sample: {}/{} ({} unique colors)".format(
                    result["pngBytes"],
                    stats["nonWhite"],
                    stats["sampled"],
                    stats["uniqueColors"],
                )
            )
            print(
                "worker: {} Blob worker(s), {} bytes source; pdf.js {}".format(
                    len(worker_urls), result["workerTextBytes"], result["pdfjsVersion"]
                )
            )
            print(
                "offline: no external requests; console errors: {}; warnings: {}".format(
                    len(errors), len(warnings)
                )
            )
            if warnings:
                print("console warnings:", json.dumps(warnings, ensure_ascii=False))
            print("RESULT " + json.dumps(result, ensure_ascii=False, sort_keys=True))
    finally:
        # sync_playwright() owns the browser and closes it on context exit.
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    try:
        main()
    except (AssertionError, RuntimeError, PlaywrightError) as error:
        print("FAILED: " + str(error), file=sys.stderr)
        traceback.print_exc()
        sys.exit(1)
