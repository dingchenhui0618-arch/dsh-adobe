
import json, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:3131'
OUT = r'D:\Projects\dsh-layout-studio\docs\preview-poster-sidebar.png'

def post(path, payload, timeout=180):
    body = json.dumps(payload).encode()
    req = urllib.request.Request(BASE + path, data=body, headers={'content-type': 'application/json'})
    res = urllib.request.urlopen(req, timeout=timeout)
    return json.loads(res.read().decode())

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 980}, device_scale_factor=1)
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.wait_for_selector('text=一个入口，', timeout=20000)
    pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT, full_page=False)
    print('shot ok', 'errors:', ascii(errs[:5]))

    for fmt in ('pdf', 'ai', 'png'):
        t0 = time.time()
        try:
            data = post('/__tool/layout_export', {'format': fmt, 'name': 'TOKENROUTER-700x1000', 'dpi': 96})
        except Exception as exc:
            data = {'ok': False, 'error': str(exc)}
        print(fmt, 'took', round(time.time() - t0, 1), 's ->', ascii(data)[:500])
    b.close()
