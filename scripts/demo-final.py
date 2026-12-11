from playwright.sync_api import sync_playwright
import json, sys, urllib.request, time, os, shutil
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
def call(path, body):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={'content-type':'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=90) as r: return json.loads(r.read().decode())
def state():
    with urllib.request.urlopen(BASE + '/dsh-layout-studio/state', timeout=10) as r: return json.loads(r.read().decode())
errors=[]
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 900})
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type == 'error' else None)
    page.on("pageerror", lambda e: errors.append(['pageerror', str(e)]))
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(1200)
    print('boards', [x['name'] for x in state()['doc']['artboards']])
    exp = call('/__tool/layout_export', {'format':'ai','cmyk':True,'marks':True,'name':'roundtrip'})
    path = exp['value']['path']
    shutil.copyfile(path, '.dev/roundtrip.ai')
    print('ai', path, os.path.getsize(path))
    call('/__tool/layout_edit', {'commands':[{'type':'artboard.add','artboard':{'name':'小红书 3:4','width':105,'height':140,'bleed':0,'margin':8}}]})
    time.sleep(0.8)
    call('/__tool/layout_edit', {'commands':[{'type':'element.add','element':{'type':'text','x':8,'y':10,'w':89,'h':12,'fontSize':22,'text':'春日上新 · 小红书版','color':'#16130f'}}]})
    page.wait_for_timeout(1200)
    page.set_input_files('input[type=file]', '.dev/roundtrip.ai')
    page.wait_for_timeout(5000)
    d = state()['doc']
    print('boards now', [x['name'] for x in d['artboards']], 'elements', len(d['elements']))
    print('images', [(e.get('name'), e['w'], e['h']) for e in d['elements'] if e['type']=='image'])
    print('toast', page.locator('.ls-toast').inner_text() if page.locator('.ls-toast').count() else 'none')
    page.screenshot(path='docs/preview-boards.png')
    # duplicate then delete the active board via inspector buttons
    page.locator('button', has_text='复制画板').click()
    page.wait_for_timeout(900)
    print('after duplicate', len(state()['doc']['artboards']))
    page.locator('button', has_text='删除画板').click()
    page.wait_for_timeout(900)
    print('after delete', len(state()['doc']['artboards']))
    # export multi-page pdf
    exp = call('/__tool/layout_export', {'format':'pdf','cmyk':False,'marks':True,'name':'boards-final'})
    print('pdf', exp['value']['path'])
    print('errors', json.dumps(errors, ensure_ascii=False)[:1200])
    b.close()
