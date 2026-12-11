from playwright.sync_api import sync_playwright
import json, sys, urllib.request, base64, os
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
def call(path, body):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={'content-type':'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read().decode())
def state():
    with urllib.request.urlopen(BASE + '/dsh-layout-studio/state', timeout=10) as r: return json.loads(r.read().decode())
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(500)
    raw = base64.b64encode(open('docs/preview-1.png','rb').read()).decode()
    asset = call('/dsh-layout-studio/asset', {'base64': 'data:image/png;base64,' + raw})
    print('asset', asset['url'], asset['bytes'])
    r = call('/__tool/layout_edit', {'commands':[{'type':'element.add','element':{'type':'image','src':asset['url'],'x':20,'y':210,'w':70,'h':44}}]})
    print('add image', r['ok'])
    page.wait_for_timeout(700)
    page.screenshot(path='docs/preview-image.png')
    exp = call('/__tool/layout_export', {'format':'png','name':'image-test'})
    path = exp['value']['path']
    print('export', path, os.path.getsize(path))
    # undo image add
    page.keyboard.press('Control+z')
    page.wait_for_timeout(400)
    print('elements', len(state()['doc']['elements']))
    browser.close()
