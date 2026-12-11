from playwright.sync_api import sync_playwright
import json, sys, urllib.request, time, os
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
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type in ('error','warning') else None)
    page.on("pageerror", lambda e: errors.append(['pageerror', str(e)]))
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(1200)
    d = state()['doc']
    title = [e for e in d['elements'] if e['type']=='text' and '春日上新' in (e.get('text') or '')][0]
    print('title h now', title.get('h'), 'autoHeight', title.get('autoHeight'))
    r = call('/__tool/layout_edit', {'commands':[{'type':'element.add','element':{'type':'text','x':20,'y':200,'w':60,'fontSize':12,'lineHeight':1.6,'text':'这是一段用来测试自动高度的长文字，应该在画布上自动换行并且把高度撑开，而不是溢出边框。'}}]})
    print('add long text', r['ok'])
    time.sleep(1.5)
    d = state()['doc']
    el = d['elements'][-1]
    print('long text h', el.get('h'), 'autoHeight', el.get('autoHeight'))
    page.screenshot(path='docs/preview-autoheight.png')
    # force overflow
    call('/__tool/layout_edit', {'commands':[{'type':'element.update','id':el['id'],'patch':{'autoHeight':False,'h':8}}]})
    page.wait_for_timeout(700)
    page.screenshot(path='docs/preview-overflow.png')
    # restore auto
    call('/__tool/layout_edit', {'commands':[{'type':'element.update','id':el['id'],'patch':{'autoHeight':True}}]})
    page.wait_for_timeout(1200)
    r = call('/__tool/layout_export', {'format':'ai','cmyk':True,'marks':True,'name':'ai-final'})
    print('ai', json.dumps(r, ensure_ascii=False)[:250])
    print('errors', json.dumps(errors, ensure_ascii=False)[:1500])
    b.close()
