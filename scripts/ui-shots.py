
import json
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:3132'
DOCS = r'D:\Projects\dsh-adobe\docs'
DEV = r'D:\Projects\dsh-adobe\.dev-ui'

with sync_playwright() as p:
    b = p.chromium.launch()
    # 1. narrow sidebar, text selected
    pg = b.new_page(viewport={'width': 1400, 'height': 940})
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.wait_for_selector('.ls-root', timeout=20000)
    pg.add_style_tag(content='body{background:#15171a;padding:20px;margin:0} #root{width:380px;height:900px}')
    pg.wait_for_timeout(1600)
    pg.screenshot(path=DOCS + r'\preview-sidebar-narrow.png', clip={'x': 0, 'y': 0, 'width': 420, 'height': 940})

    # keyboard shortcuts: press T, then V
    pg.keyboard.press('t')
    pg.wait_for_timeout(200)
    t_on = pg.eval_on_selector('.ls-toolbar .ls-tool[data-on="1"]', 'e => e.title')
    pg.keyboard.press('v')
    pg.wait_for_timeout(200)
    v_on = pg.eval_on_selector('.ls-toolbar .ls-tool[data-on="1"]', 'e => e.title')

    # drawer open state
    pg.click('.ls-layers-toggle')
    pg.wait_for_timeout(500)
    pg.screenshot(path=DOCS + r'\preview-sidebar-drawer.png', clip={'x': 0, 'y': 0, 'width': 420, 'height': 940})
    print('shortcuts', json.dumps({'after_t': t_on, 'after_v': v_on}, ensure_ascii=False))
    pg.close()

    # 2. desktop
    pg2 = b.new_page(viewport={'width': 1440, 'height': 920})
    pg2.goto(BASE + '/', wait_until='networkidle')
    pg2.wait_for_selector('.ls-root', timeout=20000)
    pg2.wait_for_timeout(1500)
    pg2.screenshot(path=DOCS + r'\preview-dsh-adobe.png')
    print('desktop ok')
    b.close()
