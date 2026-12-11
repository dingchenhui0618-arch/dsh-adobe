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
    page = b.new_page(viewport={"width": 1024, "height": 720})
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type == 'error' else None)
    page.on("pageerror", lambda e: errors.append(['pageerror', str(e)]))
    page.goto(BASE + '/?headless=1', wait_until='networkidle')
    page.wait_for_timeout(1600)
    print('body length', len(page.inner_text('body')))
    d = state()['doc']
    title = [e for e in d['elements'] if e['type']=='text'][0]
    print('title h', title.get('h'), 'lines', len(title.get('lines') or []))
    r = call('/__tool/layout_export', {'format':'png','name':'headless_png'})
    print('png', json.dumps(r, ensure_ascii=False)[:220])
    r = call('/__tool/layout_export', {'format':'pdf','name':'headless_pdf','cmyk':False,'marks':True})
    print('pdf', json.dumps(r, ensure_ascii=False)[:220])
    print('errors', json.dumps(errors, ensure_ascii=False)[:1200])
    b.close()
