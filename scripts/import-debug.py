from playwright.sync_api import sync_playwright
import json, sys, urllib.request, time
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
def state():
    with urllib.request.urlopen(BASE + '/dsh-layout-studio/state', timeout=10) as r: return json.loads(r.read().decode())
errors=[]; reqs=[]
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 900})
    page.on("console", lambda m: errors.append([m.type, m.text]) if m.type in ('error','warning','log') else None)
    page.on("pageerror", lambda e: errors.append(['pageerror', str(e)]))
    page.on("request", lambda r: reqs.append(r.url) if ('asset' in r.url or 'worker' in r.url or r.url.endswith('.js')) else None)
    page.on("requestfailed", lambda r: errors.append(['failed', r.url, r.failure]))
    page.goto(BASE + '/', wait_until='networkidle')
    page.wait_for_timeout(800)
    print('inputs', page.locator('input[type=file]').count())
    page.set_input_files('input[type=file]', 'docs/preview-agent.png')
    page.wait_for_timeout(1500)
    d=state()['doc']; print('after png', len(d['elements']), 'images', len([e for e in d['elements'] if e['type']=='image']))
    page.set_input_files('input[type=file]', 'spike/test.pdf')
    for i in range(6):
        page.wait_for_timeout(2500)
        d=state()['doc']
        print('t+', (i+1)*2.5, 'elements', len(d['elements']), 'toast', page.locator('.ls-toast').inner_text() if page.locator('.ls-toast').count() else 'none')
    print('requests', json.dumps(reqs[-12:], ensure_ascii=False))
    print('errors', json.dumps(errors[-12:], ensure_ascii=False)[:2500])
    b.close()
