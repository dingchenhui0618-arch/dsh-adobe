import sys
sys.stdout.reconfigure(encoding='utf-8')
from playwright.sync_api import sync_playwright
import json, sys
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page.on("console", lambda m: errors.append(["console", m.type, m.text]) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(["pageerror", str(e)]))
    page.goto("http://127.0.0.1:3123/", wait_until="networkidle")
    page.wait_for_timeout(1500)
    page.screenshot(path="docs/preview-1.png")
    print("title:", page.title())
    print("body:", page.inner_text("body")[:400].replace("\n", " | "))
    print("errors:", json.dumps(errors, ensure_ascii=False)[:3000])
    browser.close()
