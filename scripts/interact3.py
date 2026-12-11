from playwright.sync_api import sync_playwright
import json, sys, urllib.request
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
def state():
    with urllib.request.urlopen(BASE + '/dsh-layout-studio/state', timeout=10) as r:
        return json.loads(r.read().decode('utf-8'))
print('elements now', len(state()['doc']['elements']))
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    logs = []
    page.on("response", lambda r: logs.append([r.status, r.url, r.request.post_data]) if '/command' in r.url or '/asset' in r.url else None)
    page.on("console", lambda m: logs.append(["console", m.type, m.text]) if m.type == "error" else None)
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(500)
    box = page.evaluate("""() => { const r=document.querySelector('.ls-paper').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; }""")
    page.click('button.ls-tool[title^="文本"]')
    page.mouse.move(box['x'] + 60, box['y'] + 420)
    page.mouse.down()
    page.mouse.move(box['x'] + 260, box['y'] + 470, steps=6)
    page.mouse.up()
    page.wait_for_timeout(1200)
    print('elements after', len(state()['doc']['elements']))
    print('textarea count', page.locator('textarea.ls-texteditor').count())
    for l in logs[-10:]:
        print(json.dumps(l, ensure_ascii=False)[:600])
    page.screenshot(path='docs/preview-create2.png')
    browser.close()
