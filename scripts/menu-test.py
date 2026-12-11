from playwright.sync_api import sync_playwright
import json, sys, os
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type == 'error' else None)
    page.on("pageerror", lambda e: errors.append(['pageerror', str(e)]))
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(1200)
    before = set(os.listdir('.dev/exports')) if os.path.isdir('.dev/exports') else set()
    page.locator('header.ls-head button', has_text='导出').click()
    page.wait_for_timeout(300)
    page.screenshot(path='docs/preview-export-menu.png')
    items = page.locator('.ls-menu-item')
    print('menu items', items.count(), [items.nth(i).inner_text().replace('\n',' ') for i in range(items.count())])
    with page.expect_download(timeout=60000) as dl:
        page.locator('.ls-menu-item', has_text='AI').click()
    print('download', dl.value.suggested_filename)
    page.wait_for_timeout(2500)
    after = set(os.listdir('.dev/exports')) if os.path.isdir('.dev/exports') else set()
    print('new', after - before)
    print('errors', json.dumps(errors, ensure_ascii=False)[:1200])
    b.close()
