
import json, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:3131'
DOCS = r'D:\Projects\dsh-layout-studio\docs'

def post(path, payload):
    req = urllib.request.Request(BASE + path, data=json.dumps(payload).encode(), headers={'content-type': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=180).read().decode())

print(post('/__tool/layout_edit', {'commands': [{'type': 'selection.set', 'ids': ['tr-headline']}]})['ok'])

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 980})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.wait_for_selector('.ls-fontbtn', timeout=20000)
    print('button text:', pg.inner_text('.ls-fontbtn'))
    pg.click('.ls-fontbtn')
    pg.wait_for_selector('.ls-fontpop', timeout=5000)
    pg.wait_for_timeout(400)
    pg.screenshot(path=DOCS + r'\preview-font-picker.png')

    rows = pg.eval_on_selector_all('.ls-fontrow .ls-fontrow-name', 'els => els.map(e => e.textContent)')
    print('rows:', json.dumps(rows, ensure_ascii=False))

    # hovering loads that face so the sample renders in it
    for name in ['得意黑', '霞鹜新晰黑', '思源宋体']:
        pg.hover('.ls-fontrow:has-text("%s")' % name)
        pg.wait_for_timeout(900)
    pg.screenshot(path=DOCS + r'\preview-font-picker-hover.png')
    print('errors', json.dumps(errs[:6], ensure_ascii=False))
    b.close()
