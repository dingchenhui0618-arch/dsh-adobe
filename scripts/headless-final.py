from playwright.sync_api import sync_playwright
import json, sys, urllib.request, os
sys.stdout.reconfigure(encoding='utf-8')
BASE='http://127.0.0.1:3123'
def call(path, body):
    req=urllib.request.Request(BASE+path,data=json.dumps(body).encode(),headers={'content-type':'application/json'},method='POST')
    with urllib.request.urlopen(req,timeout=90) as r: return json.loads(r.read().decode())
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    page=b.new_page(viewport={"width":1024,"height":720})
    page.on("console", lambda m: errors.append([m.type,m.text]) if m.type=='error' else None)
    page.on("pageerror", lambda e: errors.append(['pageerror',str(e)]))
    page.goto(BASE+'/?headless=1', wait_until='networkidle')
    page.wait_for_timeout(1500)
    for fmt in ['png','svg','pdf']:
        r=call('/__tool/layout_export',{'format':fmt,'name':'final_'+fmt,'cmyk':False,'marks':True})
        print(fmt, json.dumps(r,ensure_ascii=False)[:220])
    print('errors', json.dumps(errors,ensure_ascii=False)[:1000])
    b.close()
