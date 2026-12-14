
import json, urllib.request
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:3132'
OUT = r'D:\Projects\dsh-adobe\docs\preview-dsh-adobe.png'

def post(path, payload):
    req = urllib.request.Request(BASE + path, data=json.dumps(payload).encode(), headers={'content-type': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=120).read().decode())

print('select:', post('/__tool/layout_edit', {'commands': [{'type': 'selection.set', 'ids': ['tr-headline']}]})['ok'])

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 980})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.wait_for_selector('.ls-fontbtn', timeout=25000)
    pg.wait_for_timeout(1000)
    pg.click('.ls-fontbtn')
    pg.wait_for_timeout(500)
    pg.hover('.ls-fontrow:has-text("霞鹜文楷")')
    pg.wait_for_timeout(1200)
    pg.screenshot(path=OUT)
    print('button:', pg.inner_text('.ls-fontbtn').replace('\n', ' '))
    print('errors', json.dumps(errs[:5], ensure_ascii=False))
    b.close()
print('saved', OUT)
