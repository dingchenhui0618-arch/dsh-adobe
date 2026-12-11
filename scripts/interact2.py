from playwright.sync_api import sync_playwright
import json, sys, urllib.request, time, os
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1, accept_downloads=True)
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(["pageerror", str(e)]))
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(800)
    before = set(os.listdir('.dev/exports'))
    btn = page.locator('header.ls-head button', has_text='PNG')
    print('buttons', btn.count())
    with page.expect_download(timeout=30000) as dl:
        btn.first.click()
    print('download', dl.value.suggested_filename)
    page.wait_for_timeout(1500)
    after = set(os.listdir('.dev/exports'))
    print('new exports', after - before)
    # create a text box with the text tool
    box = page.evaluate("""() => { const r=document.querySelector('.ls-paper').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; }""")
    print('paper', box)
    page.click('button.ls-tool[title^="文本"]')
    page.mouse.move(box['x'] + 80, box['y'] + box['h'] * 0.6)
    page.mouse.down()
    page.mouse.move(box['x'] + 300, box['y'] + box['h'] * 0.6 + 60, steps=6)
    page.mouse.up()
    page.wait_for_timeout(500)
    # type into the editor
    if page.locator('textarea.ls-texteditor').count():
        page.fill('textarea.ls-texteditor', '手工新增的一行字')
        page.locator('textarea.ls-texteditor').blur()
        page.wait_for_timeout(600)
    print('textareas', page.locator('textarea.ls-texteditor').count())
    page.screenshot(path='docs/preview-create.png')
    # undo
    page.keyboard.press('Control+z')
    page.wait_for_timeout(700)
    page.screenshot(path='docs/preview-undo.png')
    print('errors', json.dumps(errors, ensure_ascii=False)[:1500])
    browser.close()
