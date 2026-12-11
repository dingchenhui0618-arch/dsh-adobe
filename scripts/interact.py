from playwright.sync_api import sync_playwright
import json, sys, urllib.request, time, os
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
def call(path, body=None, timeout=40):
    data = json.dumps(body or {}).encode('utf-8')
    req = urllib.request.Request(BASE + path, data=data, headers={'content-type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode('utf-8'))
def state():
    with urllib.request.urlopen(BASE + '/dsh-layout-studio/state', timeout=10) as r:
        return json.loads(r.read().decode('utf-8'))
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(["pageerror", str(e)]))
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(800)
    print('doc tool:', call('/__tool/layout_doc')['value']['text'].splitlines()[0])
    page.screenshot(path='docs/preview-2.png')
    box = page.evaluate("""() => { const t=[...document.querySelectorAll('text')].find(n=>n.textContent.includes('春日上新')); if(!t) return null; const r=t.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}; }""")
    print('title box', box)
    if box:
        page.mouse.click(box['x'], box['y'])
        page.wait_for_timeout(400)
        page.screenshot(path='docs/preview-selected.png')
        page.mouse.move(box['x'], box['y'])
        page.mouse.down()
        page.mouse.move(box['x'] + 44, box['y'] + 18, steps=8)
        page.mouse.up()
        page.wait_for_timeout(600)
        d = state()['doc']
        title = [e for e in d['elements'] if '春日上新' in (e.get('text') or '')][0]
        print('after drag', title['id'], round(title['x'],2), round(title['y'],2))
        r = call('/__tool/layout_edit', {'commands': [{'type': 'element.update', 'id': title['id'], 'patch': {'text': '秋日上新', 'color': '#0f5c3f', 'fontSize': 56}}]})
        print('agent edit ok', r['ok'])
        page.wait_for_timeout(800)
        page.screenshot(path='docs/preview-agent.png')
        r = call('/__tool/layout_export', {'format': 'png', 'name': 'agent-export'})
        print('agent export', json.dumps(r, ensure_ascii=False)[:300])
        if r.get('ok'):
            path = r['value'].get('path')
            print('exists', path, os.path.exists(path), os.path.getsize(path) if path and os.path.exists(path) else 0)
        page.click("text=PNG", timeout=5000)
        page.wait_for_timeout(2500)
    print('errors', json.dumps(errors, ensure_ascii=False)[:2000])
    browser.close()
print('exports', os.listdir('.dev/exports') if os.path.isdir('.dev/exports') else 'none')
