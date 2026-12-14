// Host half of dsh-adobe.
//
// Owns the one document, serves its bytes to the panel, and exposes the same
// command bus as agent tools. The browser never invents state: it renders the
// host document and posts commands, so a human drag and an agent edit are the
// same kind of change and both can undo each other.

import { createRequire } from 'node:module'
import { promises as fsp } from 'node:fs'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'

const require = createRequire(import.meta.url)
const model = require('./model.cjs')

const PREFIX = '/dsh-adobe'
const MAX_BODY = 96 * 1024 * 1024
const HOME = process.env.DSH_ADOBE_HOME
  || process.env.DSH_LAYOUT_STUDIO_HOME
  || path.join(os.homedir(), '.dsh', 'adobe')
const DOC_FILE = path.join(HOME, 'doc.json')
const ASSET_DIR = path.join(HOME, 'assets')
const EXPORT_DIR = path.join(HOME, 'exports')

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif',
}

const FONT_DIR = path.join(HOME, 'fonts')
const FONT_CATALOG = require('./font-catalog.cjs')

// Windows fallbacks: used when a family is not in the open-source library yet,
// or when an old document still names a system face.
const WINDOWS_FONTS = {
  alibaba: 'C:\\Windows\\Fonts\\AlibabaPuHuiTi-3-45-Light.ttf',
  simhei: 'C:\\Windows\\Fonts\\simhei.ttf',
  simsun: 'C:\\Windows\\Fonts\\simsunb.ttf',
  // msyh.ttc is a collection, which pdf-lib cannot embed; fall back to a plain TTF.
  yahei: 'C:\\Windows\\Fonts\\AlibabaPuHuiTi-3-45-Light.ttf',
  notosans: 'C:\\Windows\\Fonts\\NotoSansSC-VF.ttf',
  notoserif: 'C:\\Windows\\Fonts\\NotoSerifSC-VF.ttf',
}

// Resolve a document font family to a real file plus the one thing the PDF
// exporter needs to know about it: whether pdf-lib may subset it. CJK faces are
// embedded whole because this fontkit build drops glyphs when it subsets them.
function fontFileFor(family, weight) {
  const entry = FONT_CATALOG.findFont(family)
  if (entry) {
    const variant = FONT_CATALOG.pickVariant(entry, weight)
    if (variant) {
      const file = path.join(FONT_DIR, variant.file)
      if (existsSync(file)) {
        return { file: file, family: entry.family, weight: variant.weight, subset: entry.subset !== false, source: 'library' }
      }
    }
  }
  const name = String(family || '').toLowerCase()
  let key = 'alibaba'
  if (name.indexOf('noto sans') >= 0) key = 'notosans'
  else if (name.indexOf('noto serif') >= 0) key = 'notoserif'
  else if (name.indexOf('simhei') >= 0) key = 'simhei'
  else if (name.indexOf('simsun') >= 0) key = 'simsun'
  else if (name.indexOf('yahei') >= 0 || name.indexOf('微软雅黑') >= 0) key = 'yahei'
  const file = WINDOWS_FONTS[key]
  if (!file || !existsSync(file)) return null
  return { file: file, family: family, weight: Number(weight) || 400, subset: true, source: 'windows' }
}

function fontInventory() {
  const library = FONT_CATALOG.FONTS.map(function (font) {
    const weights = font.variants.map(function (v) { return v.weight })
    return {
      id: font.id,
      family: font.family,
      label: font.label,
      group: font.group,
      license: font.license,
      source: font.source,
      note: font.note,
      subset: font.subset !== false,
      weights: weights,
      installed: font.variants.some(function (v) { return existsSync(path.join(FONT_DIR, v.file)) }),
    }
  })
  const system = FONT_CATALOG.SYSTEM_FONTS.map(function (font) {
    const resolved = fontFileFor(font.family, 400)
    return {
      id: font.id,
      family: font.family,
      label: font.label,
      group: font.group,
      license: font.license,
      source: font.source,
      note: font.note,
      subset: true,
      weights: [400],
      installed: Boolean(resolved),
    }
  })
  return library.concat(system).filter(function (font) { return font.installed || font.group !== '系统字体' })
}

function ensureDirs() {
  for (const dir of [HOME, ASSET_DIR, EXPORT_DIR]) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  }
}

function loadDoc() {
  ensureDirs()
  try {
    const raw = readFileSync(DOC_FILE, 'utf8')
    const doc = model.createDoc(JSON.parse(raw))
    // Documents written under the old name keep pointing at the old asset
    // prefix; rewrite on load so the pictures still resolve.
    for (const el of doc.elements) {
      if (typeof el.src === 'string' && el.src.indexOf('/dsh-layout-studio/') === 0) {
        el.src = PREFIX + el.src.slice('/dsh-layout-studio'.length)
      }
    }
    return doc
  } catch (error) {
    return null
  }
}

function stamp() {
  const d = new Date()
  const p = (n, w) => String(n).padStart(w || 2, '0')
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds())
}

function json(res, status, body) {
  const text = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(text)
}

function readBody(req, limit) {
  return new Promise(function (resolve) {
    let settled = false
    let size = 0
    const chunks = []
    function done(v) { if (!settled) { settled = true; resolve(v) } }
    req.on('data', function (chunk) {
      if (settled) return
      size += chunk.length
      if (size > limit) { done({ tooLarge: true }); req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', function () {
      if (settled) return
      try { done({ value: JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') }) }
      catch (error) { done({ error: '请求体不是合法 JSON' }) }
    })
    req.on('error', function () { done({ error: '读取请求体失败' }) })
  })
}

function safeName(name, fallback) {
  const base = String(name || '').replace(/[^\w.\-\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '')
  return (base || fallback).slice(0, 80)
}

export const name = 'dsh-adobe'
export const inject = ['webServer', 'tools']

export function apply(ctx, config) {
  const settings = config && typeof config === 'object' ? config : {}
  ensureDirs()

  const state = {
    doc: loadDoc() || model.createDoc({ name: '未命名版面' }),
    clients: new Set(),
    past: [],
    future: [],
    saveTimer: null,
  }

  function persistNow() {
    if (state.saveTimer) { clearTimeout(state.saveTimer); state.saveTimer = null }
    try {
      writeFileSync(DOC_FILE, JSON.stringify(state.doc))
    } catch (error) {
      // keep going: a failed autosave must not break editing
    }
  }

  function persist() {
    if (state.saveTimer) clearTimeout(state.saveTimer)
    state.saveTimer = setTimeout(persistNow, 350)
  }

  function broadcast(payload) {
    const line = 'data: ' + JSON.stringify(payload) + '\n\n'
    for (const res of state.clients) {
      try { res.write(line) } catch (error) { state.clients.delete(res) }
    }
  }

  function pushHistory(doc) {
    state.past.push(doc)
    if (state.past.length > 80) state.past.shift()
    state.future.length = 0
  }

  function applyBatch(commands, source) {
    if (!Array.isArray(commands) || !commands.length) return { ok: false, error: '没有命令' }
    const before = state.doc
    let doc = before
    let historyDirty = false
    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i]
      if (cmd && cmd.type === 'history.undo') {
        if (!state.past.length) return { ok: false, error: '没有可撤销的操作' }
        state.future.push(doc)
        doc = state.past.pop()
        historyDirty = true
        continue
      }
      if (cmd && cmd.type === 'history.redo') {
        if (!state.future.length) return { ok: false, error: '没有可重做的操作' }
        state.past.push(doc)
        doc = state.future.pop()
        historyDirty = true
        continue
      }
      const result = model.applyCommand(doc, cmd)
      if (!result.ok) return { ok: false, error: '第 ' + (i + 1) + ' 条命令失败：' + result.error, index: i }
      doc = result.doc
    }
    if (doc !== before) {
      if (!historyDirty) pushHistory(before)
      state.doc = doc
      persist()
      broadcast({ type: 'state', doc: doc, source: source || 'unknown' })
    }
    return { ok: true, doc: doc }
  }

  const pending = new Map()

  function requestRender(opts, timeoutMs) {
    if (!state.clients.size) {
      return Promise.reject(new Error('DSH 页面没有连接：排版插件的客户端还没加载。刷新 DSH 页面后再导出。'))
    }
    const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
    const limit = timeoutMs || 25000
    return new Promise(function (resolve, reject) {
      const timer = setTimeout(function () {
        pending.delete(id)
        reject(new Error('面板在 ' + Math.round(limit / 1000) + ' 秒内没有返回画面。面板可能被切走或卡住了。'))
      }, limit)
      pending.set(id, { resolve: resolve, reject: reject, timer: timer })
      broadcast({ type: 'render', id: id, doc: state.doc, format: opts.format, dpi: opts.dpi, pixelRatio: opts.pixelRatio, reason: opts.reason, options: opts.options || null })
    })
  }

  ctx.effect(function () {
    const dispose = ctx.webServer.register({
      kind: 'prefix',
      path: PREFIX,
      handler: async function (req, res) {
        try {
          const url = new URL(req.url, 'http://localhost')
          const route = url.pathname.slice(PREFIX.length) || '/'
          const method = req.method || 'GET'

          if (method === 'GET' && route === '/state') {
            json(res, 200, { ok: true, doc: state.doc, clients: state.clients.size })
            return
          }

          if (method === 'GET' && route === '/events') {
            res.writeHead(200, {
              'content-type': 'text/event-stream; charset=utf-8',
              'cache-control': 'no-cache, no-transform',
              connection: 'keep-alive',
              'x-accel-buffering': 'no',
            })
            res.write('retry: 1500\n\n')
            res.write('data: ' + JSON.stringify({ type: 'state', doc: state.doc, source: 'hello' }) + '\n\n')
            state.clients.add(res)
            const beat = setInterval(function () { try { res.write(': ping\n\n') } catch (error) { /* closed */ } }, 15000)
            const done = function () { clearInterval(beat); state.clients.delete(res) }
            req.on('close', done)
            req.on('error', done)
            res.on('close', done)
            return
          }

          if (method === 'GET' && route === '/fonts') {
            json(res, 200, { ok: true, fonts: fontInventory(), groups: FONT_CATALOG.GROUPS, dir: FONT_DIR })
            return
          }

          if (method === 'GET' && route === '/font') {
            const resolved = fontFileFor(url.searchParams.get('family'), url.searchParams.get('weight'))
            if (!resolved) { json(res, 404, { ok: false, error: '这台机器没有能嵌入 PDF 的字体' }); return }
            const ext = path.extname(resolved.file).toLowerCase()
            res.statusCode = 200
            res.setHeader('content-type', ext === '.otf' ? 'font/otf' : 'font/ttf')
            // The exporter needs these: which face actually got picked, and
            // whether subsetting it is safe with this pdf-lib build.
            res.setHeader('x-font-family', encodeURIComponent(resolved.family))
            res.setHeader('x-font-subset', resolved.subset ? '1' : '0')
            res.setHeader('access-control-expose-headers', 'x-font-family, x-font-subset')
            res.setHeader('cache-control', 'public, max-age=31536000, immutable')
            res.end(readFileSync(resolved.file))
            return
          }

          if (method === 'GET' && route.indexOf('/asset/') === 0) {
            const file = path.basename(route.slice('/asset/'.length))
            const full = path.join(ASSET_DIR, file)
            if (!full.startsWith(ASSET_DIR) || !existsSync(full)) { json(res, 404, { ok: false, error: '没有这个素材' }); return }
            const ext = path.extname(full).toLowerCase()
            res.statusCode = 200
            res.setHeader('content-type', MIME[ext] || 'application/octet-stream')
            res.setHeader('cache-control', 'public, max-age=31536000, immutable')
            res.end(readFileSync(full))
            return
          }

          if (method !== 'POST') { json(res, 405, { ok: false, error: 'method not allowed' }); return }

          const body = await readBody(req, MAX_BODY)
          if (body.tooLarge) { json(res, 413, { ok: false, error: '请求体太大' }); return }
          if (body.error) { json(res, 400, { ok: false, error: body.error }); return }
          const payload = body.value || {}

          if (route === '/command') {
            const result = applyBatch(payload.commands, payload.source || 'human')
            json(res, result.ok ? 200 : 400, result.ok ? { ok: true, doc: result.doc } : { ok: false, error: result.error })
            return
          }

          if (route === '/save') {
            const b64 = String(payload.base64 || '').replace(/^data:[^;]+;base64,/, '')
            const buf = Buffer.from(b64, 'base64')
            if (!buf.length) { json(res, 400, { ok: false, error: '没有导出数据' }); return }
            const format = ['png', 'svg', 'pdf', 'ai'].indexOf(payload.format) >= 0 ? payload.format : 'png'
            const name = safeName(payload.name, 'layout') + '-' + stamp() + '.' + format
            const full = path.join(EXPORT_DIR, name)
            await fsp.writeFile(full, buf)
            json(res, 200, { ok: true, path: full, name: name, bytes: buf.length })
            return
          }

          if (route === '/asset') {
            const b64 = String(payload.base64 || '')
            const m = b64.match(/^data:([^;]+);base64,(.*)$/)
            const data = m ? m[2] : b64
            if (!data) { json(res, 400, { ok: false, error: '没有图片数据' }); return }
            const ext = m ? ('.' + (m[1].split('/')[1] || 'png').replace('jpeg', 'jpg')) : '.png'
            const buf = Buffer.from(data, 'base64')
            if (buf.length > MAX_BODY) { json(res, 413, { ok: false, error: '图片太大' }); return }
            const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16)
            const file = hash + ext
            await fsp.writeFile(path.join(ASSET_DIR, file), buf)
            json(res, 200, { ok: true, url: PREFIX + '/asset/' + file, file: file, bytes: buf.length })
            return
          }

          if (route === '/upload') {
            const entry = pending.get(String(payload.id || ''))
            if (!entry) { json(res, 404, { ok: false, error: '这个渲染请求已经过期' }); return }
            if (payload.error) { clearTimeout(entry.timer); pending.delete(payload.id); entry.reject(new Error(String(payload.error))); json(res, 200, { ok: true }); return }
            clearTimeout(entry.timer)
            pending.delete(payload.id)
            const b64 = String(payload.base64 || '').replace(/^data:[^;]+;base64,/, '')
            const buf = Buffer.from(b64, 'base64')
            const format = ['png', 'svg', 'pdf', 'ai'].indexOf(payload.format) >= 0 ? payload.format : 'png'
            const name = safeName(payload.name, 'layout') + '-' + stamp() + '.' + format
            const full = path.join(EXPORT_DIR, name)
            await fsp.writeFile(full, buf)
            entry.resolve({ path: full, name: name, bytes: buf.length, format: format })
            json(res, 200, { ok: true, path: full })
            return
          }

          json(res, 404, { ok: false, error: '未知接口：' + route })
        } catch (error) {
          try { json(res, 500, { ok: false, error: String((error && error.message) || error) }) } catch (inner) { /* gone */ }
        }
      },
    })
    return function () { if (typeof dispose === 'function') dispose() }
  }, 'dsh-adobe: routes')

  function toolResult(text, extra) {
    return Object.assign({ text: text }, extra || {})
  }

  function summaryText() {
    return model.summarize(state.doc)
  }

  ctx.effect(function () {
    const disposers = []

    disposers.push(ctx.tools.register({
      name: 'layout_doc',
      description: '读取 DSH「排版」面板里当前文档的结构：每个画板的 id、名称、尺寸（mm）、出血/边距，当前画板，以及每个元素的 id、类型、位置尺寸、文字摘要、选中状态。改版面或导出前先调它拿 id。',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      output: {
        schema: { type: 'object', additionalProperties: false, properties: { text: { type: 'string' } }, required: ['text'] },
        render: function (_args, value) { return [{ type: 'text', text: value.text }] },
      },
      async execute() {
        return toolResult(summaryText())
      },
    }))

    disposers.push(ctx.tools.register({
      name: 'layout_fonts',
      description:
        '列出「排版」面板可用的字体：分组、要写进 element.fontFamily 的字体族名、许可、是否已安装。' +
        '给文字换字体之前先调它，从返回的族名里挑一个，不要自己编字体名。',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      output: {
        schema: { type: 'object', additionalProperties: false, properties: { text: { type: 'string' } }, required: ['text'] },
        render: function (_args, value) { return [{ type: 'text', text: value.text }] },
      },
      async execute() {
        const fonts = fontInventory()
        const lines = []
        const missing = fonts.filter(function (f) { return !f.installed && f.group !== '系统字体' })
        lines.push('可用字体 ' + fonts.length + ' 个（element.fontFamily 直接写下面的族名）：')
        for (const group of FONT_CATALOG.GROUPS) {
          const inGroup = fonts.filter(function (f) { return f.group === group })
          if (!inGroup.length) continue
          lines.push('')
          lines.push(group)
          for (const font of inGroup) {
            const flags = [font.license, font.installed ? '已装' : '未下载', '字重 ' + font.weights.join('/')]
            if (font.subset === false) flags.push('整字体内嵌')
            lines.push('  ' + font.family + '  ·  ' + font.label + '  ·  ' + flags.join(' · '))
            if (font.note) lines.push('      ' + font.note)
          }
        }
        const used = {}
        for (const el of state.doc.elements) if (el.type === 'text' && el.fontFamily) used[el.fontFamily] = (used[el.fontFamily] || 0) + 1
        const usedList = Object.keys(used).map(function (k) { return k + '（' + used[k] + '）' })
        if (usedList.length) {
          lines.push('')
          lines.push('当前版面在用：' + usedList.join('、'))
        }
        if (missing.length) {
          lines.push('')
          lines.push('未下载：' + missing.map(function (f) { return f.label }).join('、') + '。在项目目录跑 node scripts/fetch-fonts.mjs 安装。')
        }
        return toolResult(lines.join('\n'))
      },
    }))

    disposers.push(ctx.tools.register({
      name: 'layout_edit',
      description:
        '改「排版」面板里的版面，一条命令一步，整批要么全成要么全不改。命令：' +
        'artboard.add（artboard: {name,width,height,bleed,margin}，新画板会成为当前画板）、artboard.update（id, patch）、artboard.remove（id，至少留一个）、artboard.activate（id）、' +
        'element.add（element: {type: text|rect|ellipse|line|image, x, y, w, h, board?, ...}，不给 board 就放当前画板）、' +
        'element.update（id, patch）、element.remove（id 或 ids）、element.reorder（id, to）、' +
        'elements.align（ids, mode: left|hcenter|right|top|vcenter|bottom, ref: artboard|selection）、' +
        'selection.set（ids）、doc.update（patch: {name, artboard:{width,height,bleed,margin}, dpi, background}）、' +
        'history.undo、history.redo。几何单位 mm，字号 pt。文字元素可设 text、fontFamily、fontSize、fontWeight、lineHeight、letterSpacing、color、align。' +
        '改完人马上能在面板里看到；也支持数组里一次传多条命令。',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          commands: {
            type: 'array',
            description: '命令数组；也接受一个 JSON 字符串',
            items: { type: 'object', additionalProperties: true },
          },
        },
        required: ['commands'],
      },
      output: {
        schema: { type: 'object', additionalProperties: false, properties: { text: { type: 'string' } }, required: ['text'] },
        render: function (_args, value) { return [{ type: 'text', text: value.text }] },
      },
      async execute(args) {
        let commands = args && args.commands
        if (typeof commands === 'string') {
          try { commands = JSON.parse(commands) } catch (error) { throw new Error('commands 不是合法 JSON') }
        }
        if (!Array.isArray(commands)) throw new Error('commands 必须是数组')
        const result = applyBatch(commands, 'agent')
        if (!result.ok) throw new Error(result.error)
        return toolResult('已改 ' + commands.length + ' 条命令。当前版面：\n' + summaryText())
      },
    }))

    disposers.push(ctx.tools.register({
      name: 'layout_export',
      description:
        '把当前文档导出成本地文件：png（当前画板，按 dpi 光栅化）、svg（当前画板矢量）、pdf（每个画板一页，RGB/CMYK 近似，带出血框与裁切线）、ai（PDF 兼容 .ai，每个画板一页，Illustrator 可直接打开）。返回绝对路径，可直接给用户下载或再用 read_image 看。' +
        '可传 cmyk 与 marks。只要 DSH 页面开着就能导——插件里有常驻导出器，不需要打开「排版」标签页。',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          format: { type: 'string', enum: ['png', 'svg', 'pdf', 'ai'], description: 'png / svg / pdf / ai；ai 是 PDF 兼容的 .ai，Illustrator 可直接打开' },
          name: { type: 'string', description: '文件名前缀，可选' },
          dpi: { type: 'number', description: 'PNG 输出 dpi，默认跟随版面（300）' },
          cmyk: { type: 'boolean', description: 'PDF/AI 用 CMYK（无 ICC 的近似转换），默认 false' },
          marks: { type: 'boolean', description: 'PDF/AI 加裁切线，默认 true' },
        },
      },
      output: {
        schema: {
          type: 'object', additionalProperties: false,
          properties: { text: { type: 'string' }, path: { type: 'string' } },
          required: ['text'],
        },
        render: function (_args, value) { return [{ type: 'text', text: value.text }] },
      },
      async execute(args) {
        const format = args && ['png', 'svg', 'pdf', 'ai'].indexOf(args.format) >= 0 ? args.format : 'png'
        const dpi = args && Number.isFinite(Number(args.dpi)) ? Math.max(72, Math.min(1200, Number(args.dpi))) : state.doc.dpi
        const options = { cmyk: Boolean(args && args.cmyk), marks: args && args.marks === false ? false : true }
        const out = await requestRender({ format: format, dpi: dpi, reason: 'export', options: options })
        return toolResult('已导出 ' + format.toUpperCase() + '：' + out.path, { path: out.path })
      },
    }))

    disposers.push(ctx.tools.register({
      name: 'layout_reveal',
      description: '让「排版」面板打开并显示当前版面（用户在别的标签页时切回来）。改稿前后调一次，确保用户看得到。',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      output: {
        schema: { type: 'object', additionalProperties: false, properties: { text: { type: 'string' } }, required: ['text'] },
        render: function (_args, value) { return [{ type: 'text', text: value.text }] },
      },
      async execute() {
        broadcast({ type: 'reveal', doc: state.doc })
        return toolResult('已请求打开「排版」面板。')
      },
    }))

    return function () {
      for (const dispose of disposers) {
        try { if (typeof dispose === 'function') dispose() } catch (error) { /* already gone */ }
      }
    }
  }, 'dsh-adobe: tools')

  ctx.effect(function () {
    return function () { persistNow() }
  }, 'dsh-adobe: flush')
}
