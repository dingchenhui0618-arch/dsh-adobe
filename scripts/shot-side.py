from playwright.sync_api import sync_playwright
import sys, json
sys.stdout.reconfigure(encoding='utf-8')
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 480, "height": 900}, device_scale_factor=1)
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(["pageerror", str(e)]))
    page.goto("http://127.0.0.1:3123/?side=1", wait_until="networkidle")
    page.wait_for_timeout(900)
    page.screenshot(path="docs/preview-side.png")
    print("body:", page.inner_text("body")[:200].replace("\n", " | "))
    print("errors:", json.dumps(errors, ensure_ascii=False)[:1200])
    b.close()
