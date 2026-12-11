from playwright.sync_api import sync_playwright
import json, sys, urllib.request, os, time
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
def call(path, body):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={'content-type':'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=90) as r: return json.loads(r.read().decode())
def state():
    with urllib.request.urlopen(BASE + '/dsh-layout-studio/state', timeout=10) as r: return json.loads(r.read().decode())
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 900})
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type == 'error' else None)
    page.on("pageerror", lambda e: errors.append(['pageerror', str(e)]))
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(1000)
    d = state()['doc']
    print('boards', len(d['artboards']), 'active', d['activeBoard'], 'elements', len(d['elements']))
    print('tabs', page.locator('.ls-board-tab').count())
    page.locator('.ls-board-add').click()
    page.wait_for_timeout(900)
    d = state()['doc']
    print('after add boards', len(d['artboards']), 'active', d['activeBoard'])
    page.screenshot(path='docs/preview-boards.png')
    # add a second board with another size via tool, then activate first and export
    r = call('/__tool/layout_edit', {'commands':[{'type':'artboard.add','artboard':{'name':'小红书','width':105,'height':140,'bleed':0,'margin':8}}]})
    print('add board tool', r['ok'])
    time.sleep(0.6)
    d = state()['doc']
    print('boards now', [b['name'] for b in d['artboards']], 'active', d['activeBoard'])
    # add a text on this new board
    call('/__tool/layout_edit', {'commands':[{'type':'element.add','element':{'type':'text','x':10,'y':10,'w':80,'h':12,'fontSize':18,'text':'小红书版','color':'#111111'}}]})
    time.sleep(0.6)
    r = call('/__tool/layout_export', {'format':'pdf','cmyk':False,'marks':True,'name':'boards'})
    print('pdf', json.dumps(r, ensure_ascii=False)[:260])
    print('errors', json.dumps(errors, ensure_ascii=False)[:1500])
    b.close()
