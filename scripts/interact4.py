from playwright.sync_api import sync_playwright
import json, sys, urllib.request
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
def state():
    with urllib.request.urlopen(BASE + '/dsh-layout-studio/state', timeout=10) as r:
        return json.loads(r.read().decode('utf-8'))
def call(path, body):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={'content-type':'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=30) as r: return json.loads(r.read().decode())
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    logs = []
    page.on("response", lambda r: logs.append([r.status, r.url, (r.request.post_data or '')[:300]]) if '/command' in r.url else None)
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(500)
    doc = state()['doc']
    target = [e for e in doc['elements'] if e['type']=='text' and e.get('text')=='新文字']
    print('texts', len(target))
    if target:
        tid = target[0]['id']
        # edit it through the agent, then undo twice
        call('/__tool/layout_edit', {'commands':[{'type':'element.update','id':tid,'patch':{'text':'AI 改过的文案','fontSize':20}}]})
        page.wait_for_timeout(600)
        page.screenshot(path='docs/preview-text.png')
        print('text now', [e.get('text') for e in state()['doc']['elements'] if e['id']==tid])
        page.keyboard.press('Control+z')
        page.wait_for_timeout(400)
        page.keyboard.press('Control+z')
        page.wait_for_timeout(600)
        print('after undo count', len(state()['doc']['elements']))
    print('logs', json.dumps(logs[-6:], ensure_ascii=False))
    browser.close()
