#!/usr/bin/env node
// Local dev harness: runs the real host routes and mounts the real client bundle
// with a tiny fake ctx, so the whole plugin can be exercised and screenshotted
// without installing it into a DSH profile.

import http from 'node:http'
import path from 'node:path'
import os from 'node:os'
import { promises as fsp, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const devHome = process.env.DSH_LAYOUT_STUDIO_HOME || path.join(root, '.dev')
process.env.DSH_LAYOUT_STUDIO_HOME = devHome
if (!existsSync(devHome)) mkdirSync(devHome, { recursive: true })
const docFile = path.join(devHome, 'doc.json')
if (!existsSync(docFile)) {
  const model = (await import('../src/model.cjs')).default
  const doc = model.createDoc({
    name: '春日上新 · 主海报',
    artboard: { width: 210, height: 297, bleed: 3, margin: 12 },
    background: '#f3eee4',
    elements: [
      { type: 'ellipse', x: 148, y: 20, w: 32, h: 32, fill: '#d8a83e' },
      { type: 'text', x: 16, y: 26, w: 130, h: 62, text: '春日上新', fontSize: 52, lineHeight: 1.08, fontWeight: 700, color: '#16130f', fontFamily: 'Alibaba PuHuiTi', letterSpacing: 0.02 },
      { type: 'text', x: 16, y: 96, w: 120, h: 12, text: 'SPRING  /  2026', fontSize: 9, lineHeight: 1.4, fontWeight: 400, color: '#5c554a', fontFamily: 'Alibaba PuHuiTi', letterSpacing: 0.18 },
      { type: 'rect', x: 16, y: 116, w: 178, h: 0.6, fill: '#16130f' },
      { type: 'text', x: 16, y: 126, w: 90, h: 30, text: '新茶上市', fontSize: 22, lineHeight: 1.4, fontWeight: 500, color: '#16130f', fontFamily: 'Alibaba PuHuiTi' },
      { type: 'text', x: 108, y: 130, w: 86, h: 24, text: '第二杯半价', fontSize: 12, lineHeight: 1.5, fontWeight: 400, color: '#8d3b2f', fontFamily: 'Alibaba PuHuiTi', align: 'right' },
      { type: 'rect', x: 16, y: 168, w: 178, h: 74, fill: '#b8322a', radius: 1.5 },
      { type: 'text', x: 28, y: 184, w: 154, h: 46, text: '4.12 — 5.10\n门店限定 · 售完即止', fontSize: 18, lineHeight: 1.45, fontWeight: 500, color: '#f7f1e6', fontFamily: 'Alibaba PuHuiTi', letterSpacing: 0.02 },
      { type: 'text', x: 16, y: 262, w: 178, h: 16, text: '春日限定 · 只在门店', fontSize: 10, lineHeight: 1.4, fontWeight: 400, color: '#5c554a', fontFamily: 'Alibaba PuHuiTi', align: 'center' },
    ],
  })
  await fsp.writeFile(docFile, JSON.stringify(doc, null, 2))
}

const host = await import('../src/host.js')
let handler = null
const tools = new Map()
const disposers = []
const fakeCtx = {
  effect(fn) { const d = fn(); if (typeof d === 'function') disposers.push(d); return d },
  webServer: { register(options) { handler = options.handler; return function () { handler = null } } },
  tools: { register(def) { tools.set(def.name, def); return function () {} } },
}
host.apply(fakeCtx, {})

const MIME = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' }
const server = http.createServer(async function (req, res) {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname.indexOf('/__tool/') === 0 && req.method === 'POST') {
      const name = url.pathname.slice('/__tool/'.length)
      const def = tools.get(name)
      if (!def) { res.statusCode = 404; res.end('no tool ' + name); return }
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const args = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}
      try {
        const value = await def.execute(args, { agent: { session: { id: 'preview', cwd: devHome } } })
        res.setHeader('content-type', 'application/json; charset=utf-8')
        res.end(JSON.stringify({ ok: true, value }))
      } catch (error) {
        res.statusCode = 400
        res.setHeader('content-type', 'application/json; charset=utf-8')
        res.end(JSON.stringify({ ok: false, error: String(error && error.message || error) }))
      }
      return
    }
    if (url.pathname.indexOf('/dsh-layout-studio') === 0) {
      if (!handler) { res.statusCode = 503; res.end('host not ready'); return }
      return handler(req, res)
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.setHeader('content-type', 'text/html; charset=utf-8')
      res.end(indexHtml())
      return
    }
    const file = path.join(root, url.pathname.replace(/^\//, ''))
    if (!file.startsWith(root) || !existsSync(file)) { res.statusCode = 404; res.end('not found'); return }
    const ext = path.extname(file)
    res.setHeader('content-type', MIME[ext] || 'application/octet-stream')
    res.end(await fsp.readFile(file))
  } catch (error) {
    res.statusCode = 500
    res.end(String(error && error.stack || error))
  }
})

function indexHtml() {
  return '<!doctype html><html><head><meta charset="utf-8"><title>Layout Studio preview</title>' +
    '<style>html,body{margin:0;height:100%;background:#0a0b0d}#root{height:100%}</style></head><body>' +
    '<div id="root"></div>' +
    '<script src="/vendor/react.production.min.js"></script>' +
    '<script src="/vendor/react-dom.production.min.js"></script>' +
    '<script>window.__ModuleLoader__={load:function(def){window.__plugin=def.factory(function(name){if(name==="react")return React;throw new Error("missing module "+name)})}}</script>' +
    '<script src="/lib/client.js"></script>' +
    '<script>' +
    'var headless=location.search.indexOf("headless=1")>=0;var root=document.getElementById("root");' +
    'function mount(Comp){ReactDOM.createRoot(root).render(React.createElement(Comp))}' +
    'var fakeTabs={register:function(){return function(){}}};var fakeRight={openTab:function(){}};' +
    'var fakeSlots={inject:function(name,fn){fn()},register:function(def,Comp){if(!headless)mount(Comp)}};' +
    'var fakeScope={effect:function(fn){return fn()},sidebarRightTabs:fakeTabs,sidebarRight:fakeRight,slots:fakeSlots};' +
    'var fake={effect:function(fn){return fn()},inject:function(deps,cb){cb(fakeScope)},slots:fakeSlots};' +
    'window.__plugin.apply(fake);' +
    '</script></body></html>'
}

const port = Number(process.env.PORT || 3123)
server.listen(port, '127.0.0.1', function () {
  console.log('layout studio preview: http://127.0.0.1:' + port)
})
