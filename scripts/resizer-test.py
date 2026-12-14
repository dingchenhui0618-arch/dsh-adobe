from playwright.sync_api import sync_playwright
import sys, json
sys.stdout.reconfigure(encoding='utf-8')
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    page=b.new_page(viewport={"width":1014,"height":982})
    page.on("console", lambda m: errors.append([m.type,m.text]) if m.type=='error' else None)
    page.on("pageerror", lambda e: errors.append(['pageerror',str(e)]))
    page.goto('http://127.0.0.1:3123/', wait_until='networkidle')
    page.wait_for_timeout(1200)
    print('resizers', page.locator('.ls-resizer').count())
    cols = page.evaluate("() => getComputedStyle(document.querySelector('.ls-body')).gridTemplateColumns")
    print('cols before', cols)
    # drag left resizer +60
    handles = page.locator('.ls-resizer')
    box = handles.nth(0).bounding_box()
    page.mouse.move(box['x']+2, box['y']+box['height']/2)
    page.mouse.down(); page.mouse.move(box['x']+62, box['y']+box['height']/2, steps=6); page.mouse.up()
    page.wait_for_timeout(300)
    cols2 = page.evaluate("() => getComputedStyle(document.querySelector('.ls-body')).gridTemplateColumns")
    print('cols after left', cols2)
    # drag right resizer left 60
    box2 = handles.nth(1).bounding_box()
    page.mouse.move(box2['x']+2, box2['y']+box2['height']/2)
    page.mouse.down(); page.mouse.move(box2['x']-58, box2['y']+box2['height']/2, steps=6); page.mouse.up()
    page.wait_for_timeout(300)
    cols3 = page.evaluate("() => getComputedStyle(document.querySelector('.ls-body')).gridTemplateColumns")
    print('cols after right', cols3)
    page.screenshot(path='docs/preview-resizers.png')
    print('errors', json.dumps(errors, ensure_ascii=False)[:1200])
    b.close()
