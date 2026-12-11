from playwright.sync_api import sync_playwright
import json, sys, urllib.request, time, os
sys.stdout.reconfigure(encoding='utf-8')
BASE = 'http://127.0.0.1:3123'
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
    before = len(state()['doc']['elements'])
    page.set_input_files('input[type=file]', 'spike/test.pdf')
    page.wait_for_timeout(4500)
    d = state()['doc']
    print('elements', before, '->', len(d['elements']))
    imgs = [e for e in d['elements'] if e['type']=='image']
    print('images', [(e.get('name'), e['w'], e['h'], e['src'][:40]) for e in imgs])
    print('toast', page.locator('.ls-toast').inner_text() if page.locator('.ls-toast').count() else 'none')
    page.screenshot(path='docs/preview-import.png')
    # import an .ai-named PDF
    page.set_input_files('input[type=file]', '.dev/sample.ai')
    page.wait_for_timeout(4500)
    d = state()['doc']
    print('after ai elements', len(d['elements']))
    print('toast2', page.locator('.ls-toast').inner_text() if page.locator('.ls-toast').count() else 'none')
    print('errors', json.dumps(errors, ensure_ascii=False)[:1500])
    b.close()
