/* dsh-layout-studio client bundle - generated from src/client.cjs */
window.__ModuleLoader__.load({
  id: "dsh-layout-studio",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
'use strict'

const React = require('react')
const model = (function () {
var module = { exports: {} };
var exports = module.exports;
'use strict'

// Isomorphic document model for dsh-layout-studio.
// Units: geometry in millimetres, type size in points, stroke width in millimetres.
// The client renders it; the host owns it. Both call the same functions.

const TYPE_DEFAULTS = {
  text: {
    w: 70, h: 18, rotation: 0, opacity: 1, text: '双击编辑文字',
    fontFamily: 'Alibaba PuHuiTi', fontWeight: 400, fontSize: 12,
    lineHeight: 1.5, letterSpacing: 0, color: '#111111', align: 'left',
  },
  rect: { w: 50, h: 30, rotation: 0, opacity: 1, fill: '#111111', stroke: 'none', strokeWidth: 0, radius: 0 },
  ellipse: { w: 40, h: 40, rotation: 0, opacity: 1, fill: '#111111', stroke: 'none', strokeWidth: 0 },
  line: { w: 60, h: 0, rotation: 0, opacity: 1, stroke: '#111111', strokeWidth: 0.5 },
  image: { w: 80, h: 60, rotation: 0, opacity: 1, src: '', fit: 'cover', radius: 0 },
}

const COMMON_KEYS = ['x', 'y', 'w', 'h', 'rotation', 'opacity', 'locked', 'hidden', 'name']
const TYPE_KEYS = {
  text: ['text', 'fontFamily', 'fontWeight', 'fontSize', 'lineHeight', 'letterSpacing', 'color', 'align'],
  rect: ['fill', 'stroke', 'strokeWidth', 'radius'],
  ellipse: ['fill', 'stroke', 'strokeWidth'],
  line: ['stroke', 'strokeWidth'],
  image: ['src', 'fit', 'radius'],
}

function num(v, fallback) {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function uid(prefix) {
  return (prefix || 'e') + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7)
}

function normalizeElement(input, index) {
  if (!input || typeof input !== 'object') return null
  const type = TYPE_DEFAULTS[input.type] ? input.type : null
  if (!type) return null
  const out = Object.assign({}, TYPE_DEFAULTS[type], { id: input.id || uid(), type: type })
  for (const key of COMMON_KEYS.concat(TYPE_KEYS[type] || [])) {
    if (input[key] !== undefined) out[key] = input[key]
  }
  out.x = num(out.x, 10)
  out.y = num(out.y, 10)
  out.w = Math.max(1, num(out.w, TYPE_DEFAULTS[type].w))
  out.h = Math.max(type === 'line' ? 0 : 1, num(out.h, TYPE_DEFAULTS[type].h))
  out.rotation = num(out.rotation, 0)
  out.opacity = clamp(num(out.opacity, 1), 0, 1)
  if (type === 'text') {
    out.fontSize = Math.max(1, num(out.fontSize, 12))
    out.lineHeight = Math.max(0.6, num(out.lineHeight, 1.5))
    out.letterSpacing = num(out.letterSpacing, 0)
    out.fontWeight = num(out.fontWeight, 400)
    out.align = ['left', 'center', 'right', 'justify'].indexOf(out.align) >= 0 ? out.align : 'left'
    out.text = String(out.text == null ? '' : out.text)
  }
  if (type === 'rect' || type === 'ellipse') {
    out.strokeWidth = Math.max(0, num(out.strokeWidth, 0))
    out.radius = Math.max(0, num(out.radius, 0))
  }
  if (type === 'line') {
    out.strokeWidth = Math.max(0.05, num(out.strokeWidth, 0.5))
  }
  if (type === 'image') {
    out.fit = ['cover', 'contain', 'fill'].indexOf(out.fit) >= 0 ? out.fit : 'cover'
    out.radius = Math.max(0, num(out.radius, 0))
  }
  if (out.locked === undefined) out.locked = false
  if (out.hidden === undefined) out.hidden = false
  if (out.name === undefined) out.name = ''
  if (index !== undefined) out.order = index
  return out
}

function createDoc(patch) {
  patch = patch && typeof patch === 'object' ? patch : {}
  const artboard = Object.assign({ width: 210, height: 297, bleed: 3, margin: 10 }, patch.artboard || {})
  artboard.width = Math.max(10, num(artboard.width, 210))
  artboard.height = Math.max(10, num(artboard.height, 297))
  artboard.bleed = Math.max(0, num(artboard.bleed, 3))
  artboard.margin = Math.max(0, num(artboard.margin, 10))
  const elements = []
  const list = Array.isArray(patch.elements) ? patch.elements : []
  for (let i = 0; i < list.length; i++) {
    const el = normalizeElement(list[i], i)
    if (el) elements.push(el)
  }
  return {
    version: 1,
    name: String(patch.name || '未命名版面'),
    unit: 'mm',
    dpi: Math.max(72, num(patch.dpi, 300)),
    artboard: artboard,
    background: String(patch.background || '#ffffff'),
    elements: elements,
    selection: Array.isArray(patch.selection) ? patch.selection.filter(function (id) { return typeof id === 'string' }) : [],
    revision: num(patch.revision, 0),
    updatedAt: num(patch.updatedAt, Date.now()),
  }
}

function cloneDoc(doc) {
  return JSON.parse(JSON.stringify(doc))
}

function findIndex(doc, id) {
  for (let i = 0; i < doc.elements.length; i++) if (doc.elements[i].id === id) return i
  return -1
}

function elementSummary(el) {
  const f = function (n) { return Math.round(n * 10) / 10 }
  const box = f(el.x) + ',' + f(el.y) + ' ' + f(el.w) + '×' + f(el.h) + 'mm'
  if (el.type === 'text') {
    return el.type + ' ' + box + ' "' + el.text.replace(/\n/g, ' / ').slice(0, 40) + '" ' + el.fontSize + 'pt'
  }
  return el.type + ' ' + box
}

function applyCommand(doc, cmd) {
  if (!cmd || typeof cmd !== 'object') return { ok: false, error: '命令不是对象' }
  const next = cloneDoc(doc)
  const type = cmd.type

  if (type === 'doc.update') {
    const p = cmd.patch || {}
    if (p.name !== undefined) next.name = String(p.name)
    if (p.background !== undefined) next.background = String(p.background)
    if (p.dpi !== undefined) next.dpi = clamp(num(p.dpi, next.dpi), 72, 1200)
    if (p.artboard && typeof p.artboard === 'object') {
      const a = Object.assign({}, next.artboard, p.artboard)
      next.artboard = {
        width: Math.max(10, num(a.width, next.artboard.width)),
        height: Math.max(10, num(a.height, next.artboard.height)),
        bleed: Math.max(0, num(a.bleed, next.artboard.bleed)),
        margin: Math.max(0, num(a.margin, next.artboard.margin)),
      }
    }
  } else if (type === 'element.add') {
    const el = normalizeElement(Object.assign({ x: 20, y: 20 }, cmd.element || {}), next.elements.length)
    if (!el) return { ok: false, error: '未知元素类型' }
    next.elements.push(el)
    next.selection = [el.id]
  } else if (type === 'element.update') {
    const i = findIndex(next, cmd.id)
    if (i < 0) return { ok: false, error: '元素不存在：' + cmd.id }
    const el = next.elements[i]
    const patch = cmd.patch || {}
    for (const key of COMMON_KEYS.concat(TYPE_KEYS[el.type] || [])) {
      if (patch[key] !== undefined) el[key] = patch[key]
    }
    const normalized = normalizeElement(el, el.order)
    normalized.id = el.id
    next.elements[i] = normalized
  } else if (type === 'element.remove') {
    const ids = Array.isArray(cmd.ids) ? cmd.ids : [cmd.id]
    next.elements = next.elements.filter(function (el) { return ids.indexOf(el.id) < 0 })
    next.selection = next.selection.filter(function (id) { return ids.indexOf(id) < 0 })
  } else if (type === 'element.reorder') {
    const i = findIndex(next, cmd.id)
    if (i < 0) return { ok: false, error: '元素不存在：' + cmd.id }
    const el = next.elements.splice(i, 1)[0]
    let to = Math.floor(num(cmd.to, next.elements.length))
    to = clamp(to, 0, next.elements.length)
    next.elements.splice(to, 0, el)
  } else if (type === 'selection.set') {
    const ids = Array.isArray(cmd.ids) ? cmd.ids : []
    next.selection = ids.filter(function (id) { return findIndex(next, id) >= 0 })
  } else if (type === 'elements.align') {
    const ids = Array.isArray(cmd.ids) ? cmd.ids : next.selection
    const mode = cmd.mode
    const ref = cmd.ref === 'selection' ? 'selection' : 'artboard'
    const items = next.elements.filter(function (el) { return ids.indexOf(el.id) >= 0 })
    if (!items.length) return { ok: false, error: '没有可对齐的元素' }
    let box
    if (ref === 'artboard') {
      box = { x: 0, y: 0, w: next.artboard.width, h: next.artboard.height }
    } else {
      const minX = Math.min.apply(null, items.map(function (el) { return el.x }))
      const minY = Math.min.apply(null, items.map(function (el) { return el.y }))
      const maxX = Math.max.apply(null, items.map(function (el) { return el.x + el.w }))
      const maxY = Math.max.apply(null, items.map(function (el) { return el.y + el.h }))
      box = { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
    }
    for (const el of items) {
      if (mode === 'left') el.x = box.x
      else if (mode === 'hcenter') el.x = box.x + (box.w - el.w) / 2
      else if (mode === 'right') el.x = box.x + box.w - el.w
      else if (mode === 'top') el.y = box.y
      else if (mode === 'vcenter') el.y = box.y + (box.h - el.h) / 2
      else if (mode === 'bottom') el.y = box.y + box.h - el.h
    }
  } else if (type === 'doc.replace') {
    const replaced = createDoc(cmd.doc || {})
    replaced.revision = next.revision
    return { ok: true, doc: replaced }
  } else {
    return { ok: false, error: '未知命令：' + type }
  }

  next.revision = doc.revision + 1
  next.updatedAt = Date.now()
  return { ok: true, doc: next }
}

function summarize(doc) {
  const a = doc.artboard
  const lines = []
  lines.push('版面「' + doc.name + '」 ' + a.width + '×' + a.height + 'mm · 出血 ' + a.bleed + 'mm · 边距 ' + a.margin + 'mm · ' + doc.dpi + 'dpi · ' + doc.elements.length + ' 个元素')
  const sel = {}
  for (const id of doc.selection) sel[id] = true
  doc.elements.forEach(function (el, i) {
    lines.push((i + 1) + '. ' + el.id + ' ' + elementSummary(el) + (sel[el.id] ? '  [选中]' : ''))
  })
  if (!doc.elements.length) lines.push('（空版面）')
  return lines.join('\n')
}

module.exports = {
  TYPE_DEFAULTS: TYPE_DEFAULTS,
  uid: uid,
  createDoc: createDoc,
  normalizeElement: normalizeElement,
  cloneDoc: cloneDoc,
  applyCommand: applyCommand,
  summarize: summarize,
  elementSummary: elementSummary,
  findIndex: findIndex,
  num: num,
  clamp: clamp,
}

return module.exports;
})()
const CSS = "/* dsh-layout-studio — the editor chrome. Tokens first, 4/8pt rhythm, no gradients. */\n.ls-root {\n  --ls-bg: #0a0b0d;\n  --ls-surface: #101116;\n  --ls-surface-2: #15171c;\n  --ls-line: rgba(255, 255, 255, 0.085);\n  --ls-line-strong: rgba(255, 255, 255, 0.16);\n  --ls-text: #eceef2;\n  --ls-muted: #8a909b;\n  --ls-faint: #5c626c;\n  --ls-accent: #7c9cff;\n  --ls-accent-soft: rgba(124, 156, 255, 0.14);\n  --ls-danger: #ff6259;\n  --ls-snap: #ff4d9d;\n  --ls-paper-shadow: 0 24px 64px rgba(0, 0, 0, 0.55), 0 1px 0 rgba(255, 255, 255, 0.06);\n  --ls-r: 6px;\n  color-scheme: dark;\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  min-height: 0;\n  background: var(--ls-bg);\n  color: var(--ls-text);\n  font-family: \"Inter\", \"Noto Sans SC\", \"Alibaba PuHuiTi\", \"Microsoft YaHei\", system-ui, sans-serif;\n  font-size: 12px;\n  line-height: 1.45;\n  -webkit-font-smoothing: antialiased;\n}\n.ls-root * { box-sizing: border-box; }\n.ls-root button, .ls-root input, .ls-root select, .ls-root textarea { font: inherit; color: inherit; }\n\n.ls-head {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  height: 44px;\n  padding: 0 12px;\n  border-bottom: 1px solid var(--ls-line);\n  background: var(--ls-surface);\n  flex: none;\n}\n.ls-brand { display: flex; align-items: baseline; gap: 8px; min-width: 0; }\n.ls-brand b { font-size: 13px; font-weight: 600; letter-spacing: 0.01em; }\n.ls-brand span { font-size: 10px; color: var(--ls-muted); white-space: nowrap; }\n.ls-docname {\n  font-size: 11px;\n  color: var(--ls-muted);\n  padding: 3px 8px;\n  border: 1px solid var(--ls-line);\n  border-radius: 999px;\n  max-width: 180px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ls-spacer { flex: 1; }\n.ls-zoom { display: flex; align-items: center; gap: 4px; }\n.ls-zoom b { font-variant-numeric: tabular-nums; font-weight: 500; font-size: 11px; min-width: 42px; text-align: center; color: var(--ls-muted); }\n.ls-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  height: 28px;\n  padding: 0 8px;\n  border: 1px solid var(--ls-line);\n  border-radius: var(--ls-r);\n  background: transparent;\n  color: var(--ls-text);\n  cursor: pointer;\n  white-space: nowrap;\n  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;\n}\n.ls-btn:hover { background: var(--ls-surface-2); border-color: var(--ls-line-strong); }\n.ls-btn:active { transform: translateY(0.5px); }\n.ls-btn[data-on=\"1\"] { background: var(--ls-accent-soft); border-color: rgba(124, 156, 255, 0.45); color: #c9d6ff; }\n.ls-btn[disabled] { opacity: 0.4; cursor: default; }\n.ls-btn.ls-icon { width: 28px; padding: 0; }\n.ls-btn.ls-primary { background: var(--ls-text); color: #0a0b0d; border-color: transparent; font-weight: 600; }\n.ls-btn.ls-primary:hover { background: #ffffff; }\n.ls-btn svg { width: 15px; height: 15px; stroke-width: 1.5; }\n\n.ls-toolbar {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  height: 40px;\n  padding: 0 12px;\n  border-bottom: 1px solid var(--ls-line);\n  background: var(--ls-bg);\n  flex: none;\n}\n.ls-toolbar .ls-tool {\n  width: 30px; height: 30px;\n  display: inline-flex; align-items: center; justify-content: center;\n  border: 1px solid transparent; border-radius: var(--ls-r);\n  background: transparent; color: var(--ls-muted); cursor: pointer;\n}\n.ls-toolbar .ls-tool:hover { color: var(--ls-text); background: var(--ls-surface-2); }\n.ls-toolbar .ls-tool[data-on=\"1\"] { color: #c9d6ff; background: var(--ls-accent-soft); border-color: rgba(124, 156, 255, 0.4); }\n.ls-toolbar .ls-tool svg { width: 16px; height: 16px; stroke-width: 1.5; }\n.ls-sep { width: 1px; height: 18px; background: var(--ls-line); margin: 0 4px; }\n.ls-chip {\n  height: 24px; padding: 0 8px; display: inline-flex; align-items: center;\n  border: 1px solid var(--ls-line); border-radius: 999px; color: var(--ls-muted);\n  font-size: 10px; letter-spacing: 0.04em; text-transform: uppercase;\n}\n\n.ls-body { display: grid; grid-template-columns: 184px minmax(0, 1fr) 248px; min-height: 0; flex: 1; }\n.ls-side { background: var(--ls-surface); display: flex; flex-direction: column; min-height: 0; overflow: auto; }\n.ls-side.ls-left { border-right: 1px solid var(--ls-line); }\n.ls-side.ls-right { border-left: 1px solid var(--ls-line); }\n.ls-side-head {\n  display: flex; align-items: center; justify-content: space-between;\n  height: 34px; padding: 0 12px; flex: none;\n  font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ls-faint);\n}\n.ls-layers { padding: 2px 8px 12px; display: flex; flex-direction: column; gap: 2px; }\n.ls-layer {\n  display: flex; align-items: center; gap: 8px;\n  height: 30px; padding: 0 6px; border-radius: 6px; cursor: pointer;\n  color: var(--ls-muted); border: 1px solid transparent;\n}\n.ls-layer:hover { background: var(--ls-surface-2); color: var(--ls-text); }\n.ls-layer[data-on=\"1\"] { background: rgba(124, 156, 255, 0.1); border-color: rgba(124, 156, 255, 0.28); color: var(--ls-text); }\n.ls-layer .ls-layer-glyph { width: 16px; height: 16px; flex: none; opacity: 0.9; }\n.ls-layer .ls-layer-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }\n.ls-layer .ls-eye { width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; border: 0; background: transparent; color: inherit; opacity: 0.55; cursor: pointer; border-radius: 4px; }\n.ls-layer .ls-eye:hover { opacity: 1; background: rgba(255,255,255,0.08); }\n.ls-layer .ls-eye svg { width: 13px; height: 13px; }\n\n.ls-stage { position: relative; overflow: auto; background-color: #0d0e11; background-image: radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px); background-size: 16px 16px; min-width: 0; }\n.ls-stage-inner { position: relative; padding: 48px 56px 64px; width: max-content; margin: 0 auto; }\n.ls-paper { position: relative; background: #ffffff; box-shadow: var(--ls-paper-shadow); }\n.ls-paper svg { display: block; overflow: visible; }\n.ls-ruler { position: absolute; background: var(--ls-bg); color: var(--ls-faint); font-size: 9px; font-variant-numeric: tabular-nums; overflow: hidden; pointer-events: none; }\n.ls-ruler.top { left: 48px; top: 20px; height: 18px; }\n.ls-ruler.left { left: 20px; top: 48px; width: 18px; }\n.ls-ruler-corner { position: absolute; left: 20px; top: 20px; width: 28px; height: 28px; background: var(--ls-bg); border-right: 1px solid var(--ls-line); border-bottom: 1px solid var(--ls-line); z-index: 2; }\n.ls-tick { position: absolute; background: rgba(255,255,255,0.18); }\n.ls-tick.major { background: rgba(255,255,255,0.3); }\n.ls-tick-label { position: absolute; color: var(--ls-faint); white-space: nowrap; }\n\n.ls-overlay { position: absolute; inset: 0; pointer-events: none; }\n.ls-sel { position: absolute; border: 1px solid var(--ls-accent); pointer-events: none; }\n.ls-handle { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; background: #0a0b0d; border: 1.5px solid var(--ls-accent); border-radius: 2px; pointer-events: auto; }\n.ls-snapline { position: absolute; background: var(--ls-snap); opacity: 0.9; pointer-events: none; }\n.ls-marginbox { position: absolute; border: 1px dashed rgba(124, 156, 255, 0.5); pointer-events: none; }\n.ls-bleedbox { position: absolute; border: 1px dashed rgba(255, 77, 157, 0.55); pointer-events: none; }\n.ls-centerline { position: absolute; background: rgba(255, 255, 255, 0.12); pointer-events: none; }\n.ls-texteditor {\n  position: absolute; z-index: 5; margin: 0; padding: 2px 4px; resize: none;\n  border: 1px solid var(--ls-accent); border-radius: 2px; outline: none;\n  background: rgba(255,255,255,0.96); color: #111; overflow: hidden;\n  box-shadow: 0 8px 24px rgba(0,0,0,0.25);\n}\n.ls-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: var(--ls-faint); font-size: 12px; pointer-events: none; }\n\n.ls-inspector { padding: 4px 12px 16px; display: flex; flex-direction: column; gap: 12px; }\n.ls-group { display: flex; flex-direction: column; gap: 6px; }\n.ls-group-title { font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ls-faint); display: flex; align-items: center; justify-content: space-between; }\n.ls-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }\n.ls-grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }\n.ls-field { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 6px; border: 1px solid var(--ls-line); border-radius: var(--ls-r); background: var(--ls-bg); }\n.ls-field label { color: var(--ls-faint); font-size: 9px; letter-spacing: 0.04em; text-transform: uppercase; }\n.ls-field input { flex: 1; min-width: 0; width: 100%; border: 0; background: transparent; outline: none; font-size: 11px; font-variant-numeric: tabular-nums; color: var(--ls-text); }\n.ls-field input[type=\"color\"] { padding: 0; height: 16px; width: 22px; flex: none; border: 0; background: none; cursor: pointer; }\n.ls-select { height: 28px; width: 100%; border: 1px solid var(--ls-line); border-radius: var(--ls-r); background: var(--ls-bg); padding: 0 6px; outline: none; font-size: 11px; }\n.ls-seg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; padding: 2px; border: 1px solid var(--ls-line); border-radius: var(--ls-r); background: var(--ls-bg); }\n.ls-seg button { height: 22px; border: 0; border-radius: 4px; background: transparent; color: var(--ls-muted); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }\n.ls-seg button:hover { color: var(--ls-text); background: var(--ls-surface-2); }\n.ls-seg button[data-on=\"1\"] { background: var(--ls-accent-soft); color: #c9d6ff; }\n.ls-seg svg { width: 14px; height: 14px; }\n.ls-hint { font-size: 10px; color: var(--ls-faint); line-height: 1.6; }\n\n.ls-foot { height: 26px; display: flex; align-items: center; gap: 12px; padding: 0 12px; border-top: 1px solid var(--ls-line); background: var(--ls-surface); color: var(--ls-faint); font-size: 10px; flex: none; }\n.ls-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ls-faint); }\n.ls-dot[data-on=\"1\"] { background: #51d88a; }\n.ls-foot b { font-weight: 500; color: var(--ls-muted); font-variant-numeric: tabular-nums; }\n\n.ls-toast { position: absolute; left: 50%; bottom: 44px; transform: translateX(-50%); background: #1b1e25; border: 1px solid var(--ls-line-strong); border-radius: 8px; padding: 8px 12px; font-size: 11px; color: var(--ls-text); box-shadow: 0 16px 40px rgba(0,0,0,0.5); z-index: 20; max-width: 72%; }\n.ls-toast[data-tone=\"err\"] { border-color: rgba(255, 98, 89, 0.5); color: #ffb4af; }\n\n@media (max-width: 980px) {\n  .ls-body { grid-template-columns: 0 minmax(0, 1fr) 224px; }\n  .ls-side.ls-left { display: none; }\n}\n@media (max-width: 720px) {\n  .ls-body { grid-template-columns: minmax(0, 1fr); }\n  .ls-side.ls-right { display: none; }\n}\n\n/* Narrow right-sidebar layout: the canvas keeps the room, chrome shrinks. */\n@media (max-width: 820px) {\n  .ls-head { gap: 6px; }\n  .ls-brand span, .ls-docname { display: none; }\n  .ls-head .ls-chip, .ls-toolbar .ls-chip { display: none; }\n  .ls-head .ls-btn { padding: 0 6px; font-size: 11px; }\n  .ls-zoom b { min-width: 34px; }\n  .ls-toolbar { padding: 0 8px; overflow-x: auto; }\n  .ls-toolbar::-webkit-scrollbar { height: 0; }\n  .ls-stage-inner { padding: 28px 32px 40px; }\n  .ls-foot span:nth-child(4), .ls-foot span:nth-child(5) { display: none; }\n}\n@media (max-width: 560px) {\n  .ls-head .ls-brand b { display: none; }\n  .ls-head .ls-btn { height: 26px; padding: 0 5px; }\n  .ls-zoom b { min-width: 30px; }\n  .ls-toolbar .ls-tool { width: 28px; height: 28px; }\n}\n"

const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
const useCallback = React.useCallback

const BASE = '/dsh-layout-studio'
const PX_PER_MM = 96 / 25.4
const MM_PER_PT = 25.4 / 72
const FONTS = [
  'Alibaba PuHuiTi',
  'Noto Sans SC',
  'Noto Serif SC',
  'Source Han Sans SC',
  'Microsoft YaHei',
  'SimHei',
  'SimSun',
  'serif',
]
const TYPE_LABEL = { text: '文本', rect: '矩形', ellipse: '椭圆', line: '直线', image: '图片' }

const ICONS = {
  select: ['M5 3l6.5 17 2.2-6.3L20 11.5z'],
  text: ['M5 6V4h14v2', 'M12 4v16', 'M9 20h6'],
  rect: ['M4 5h16v14H4z'],
  ellipse: ['M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7z'],
  line: ['M4 20L20 4'],
  image: ['M4 5h16v14H4z', 'M4 16l5-5 4 4 3-3 4 4', 'M9.5 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z'],
  undo: ['M9 14L4 9l5-5', 'M4 9h9a6 6 0 0 1 0 12H9'],
  redo: ['M15 14l5-5-5-5', 'M20 9h-9a6 6 0 0 0 0 12h4'],
  grid: ['M4 4h16v16H4z', 'M4 10h16', 'M4 15h16', 'M9 4v16', 'M15 4v16'],
  guides: ['M4 4h16v16H4z', 'M4 8h16', 'M16 4v16'],
  download: ['M12 4v11', 'M7 11l5 5 5-5', 'M5 20h14'],
  eye: ['M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z', 'M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z'],
  eyeOff: ['M3 3l18 18', 'M10 6.7c.7-.1 1.3-.2 2-.2 6 0 9.5 5.5 9.5 5.5a17 17 0 0 1-3.3 3.7', 'M6.2 7.8A16.6 16.6 0 0 0 2.5 12S6 17.5 12 17.5c1.5 0 2.8-.3 4-.8'],
  alignLeft: ['M4 5v14', 'M8 7h11', 'M8 12h7', 'M8 17h9'],
  alignHCenter: ['M12 4v16', 'M5 7h14', 'M7 12h10', 'M6 17h12'],
  alignRight: ['M20 5v14', 'M5 7h11', 'M9 12h7', 'M7 17h9'],
  alignTop: ['M4 4h16', 'M6 8v9', 'M12 8v5', 'M18 8v12'],
  alignVCenter: ['M4 12h16', 'M7 5v7', 'M12 7v4', 'M17 4v8'],
  alignBottom: ['M4 20h16', 'M6 7v9', 'M12 9v5', 'M18 4v12'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  fit: ['M4 9V4h5', 'M20 9V4h-5', 'M4 15v5h5', 'M20 15v5h-5'],
  up: ['M6 15l6-6 6 6'],
  down: ['M6 9l6 6 6-6'],
  trash: ['M4 7h16', 'M9 7V5h6v2', 'M6 7l1 13h10l1-13'],
  copy: ['M8 8h12v12H8z', 'M4 16V4h12'],
  ruler: ['M3 15L15 3l6 6L9 21z', 'M8 10l2 2', 'M11 7l2 2'],
}

function Icon(props) {
  const paths = ICONS[props.name] || []
  return h('svg', {
    viewBox: '0 0 24 24', width: props.size || 16, height: props.size || 16,
    fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
    strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, paths.map(function (d, i) { return h('path', { key: i, d: d }) }))
}

let measureCanvas = null
function measure() {
  if (!measureCanvas) measureCanvas = document.createElement('canvas')
  return measureCanvas.getContext('2d')
}

function fontString(el) {
  return String(el.fontWeight || 400) + ' ' + (el.fontSize * 96 / 72) + 'px "' + (el.fontFamily || 'sans-serif') + '"'
}

function wrapText(el) {
  const ctx = measure()
  const fontPx = el.fontSize * 96 / 72
  ctx.font = fontString(el)
  const spacing = (el.letterSpacing || 0) * fontPx
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px'
  const boxW = el.w * PX_PER_MM
  const lines = []
  const paragraphs = String(el.text == null ? '' : el.text).split('\n')
  for (let p = 0; p < paragraphs.length; p++) {
    const raw = paragraphs[p]
    const tokens = raw.match(/[A-Za-z0-9]+[.,!?%:;'"-]*|\s+|./gu) || []
    let line = ''
    let width = 0
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]
      const w = ctx.measureText(token).width
      if (line && width + w > boxW && token !== ' ') {
        lines.push({ text: line, width: width })
        line = token === ' ' ? '' : token
        width = token === ' ' ? 0 : w
      } else {
        line += token
        width += w
      }
    }
    lines.push({ text: line, width: width })
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
  return lines
}

function round(n, d) {
  const m = Math.pow(10, d == null ? 2 : d)
  return Math.round(n * m) / m
}

function fmt(n) {
  return String(round(n, 2))
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function post(path, body) {
  return fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  }).then(function (r) { return r.json() })
}

function get(path) {
  return fetch(BASE + path).then(function (r) { return r.json() })
}

function loadImage(src) {
  return new Promise(function (resolve, reject) {
    const img = new Image()
    img.onload = function () { resolve(img) }
    img.onerror = function () { reject(new Error('图片加载失败')) }
    img.src = src
  })
}

function fetchDataUrl(url) {
  return fetch(url).then(function (r) {
    if (!r.ok) throw new Error('读取素材失败')
    return r.blob()
  }).then(function (blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader()
      reader.onload = function () { resolve(String(reader.result)) }
      reader.onerror = function () { reject(new Error('读取素材失败')) }
      reader.readAsDataURL(blob)
    })
  })
}

function textToBase64(text) {
  return btoa(unescape(encodeURIComponent(text)))
}

function textAnchor(align) {
  return align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start'
}

function RenderElement(props) {
  const el = props.el
  if (el.hidden) return null
  const common = {
    opacity: el.opacity,
    transform: el.rotation ? 'rotate(' + el.rotation + ' ' + (el.x + el.w / 2) + ' ' + (el.y + el.h / 2) + ')' : undefined,
    className: 'ls-el',
  }
  if (el.type === 'text') {
    const lines = wrapText(el)
    const fontMm = el.fontSize * MM_PER_PT
    const lh = fontMm * el.lineHeight
    const anchorX = el.align === 'center' ? el.x + el.w / 2 : el.align === 'right' ? el.x + el.w : el.x
    const children = lines.map(function (line, i) {
      return h('tspan', { key: i, x: anchorX, y: el.y + fontMm * 0.86 + i * lh }, line.text)
    })
    return h('text', Object.assign({}, common, {
      x: anchorX, y: el.y + fontMm * 0.86, fill: el.color,
      fontFamily: el.fontFamily, fontSize: fontMm, fontWeight: el.fontWeight,
      letterSpacing: el.letterSpacing ? el.letterSpacing * fontMm : undefined,
      textAnchor: textAnchor(el.align),
      style: { whiteSpace: 'pre' },
    }), children)
  }
  if (el.type === 'rect') {
    return h('rect', Object.assign({}, common, {
      x: el.x, y: el.y, width: el.w, height: el.h,
      rx: el.radius || 0, fill: el.fill === 'none' ? 'none' : el.fill,
      stroke: el.stroke && el.stroke !== 'none' ? el.stroke : 'none',
      strokeWidth: el.strokeWidth || 0,
    }))
  }
  if (el.type === 'ellipse') {
    return h('ellipse', Object.assign({}, common, {
      cx: el.x + el.w / 2, cy: el.y + el.h / 2, rx: el.w / 2, ry: el.h / 2,
      fill: el.fill === 'none' ? 'none' : el.fill,
      stroke: el.stroke && el.stroke !== 'none' ? el.stroke : 'none',
      strokeWidth: el.strokeWidth || 0,
    }))
  }
  if (el.type === 'line') {
    return h('line', Object.assign({}, common, {
      x1: el.x, y1: el.y + el.h / 2, x2: el.x + el.w, y2: el.y + el.h / 2,
      stroke: el.stroke || '#111111', strokeWidth: el.strokeWidth || 0.5,
    }))
  }
  if (el.type === 'image') {
    if (!el.src) return h('rect', Object.assign({}, common, { x: el.x, y: el.y, width: el.w, height: el.h, fill: '#ececec' }))
    const par = el.fit === 'contain' ? 'xMidYMid meet' : el.fit === 'fill' ? 'none' : 'xMidYMid slice'
    return h('image', Object.assign({}, common, {
      href: el.src, x: el.x, y: el.y, width: el.w, height: el.h,
      preserveAspectRatio: par,
    }))
  }
  return null
}

function NumField(props) {
  return h('div', { className: 'ls-field' },
    h('label', null, props.label),
    h('input', {
      type: 'number',
      value: props.value,
      step: props.step || 0.5,
      onChange: function (e) { props.onChange(Number(e.target.value)) },
      onBlur: function () { props.onCommit() },
      onKeyDown: function (e) { if (e.key === 'Enter') e.currentTarget.blur() },
    }))
}

function Studio() {
  const [doc, setDocState] = useState(null)
  const [tool, setToolState] = useState('select')
  const [zoom, setZoomState] = useState(0.45)
  const [connected, setConnected] = useState(false)
  const [toast, setToast] = useState(null)
  const [editing, setEditing] = useState(null)
  const [editText, setEditText] = useState('')
  const [creating, setCreating] = useState(null)
  const [snapLines, setSnapLines] = useState([])
  const [showMargin, setShowMargin] = useState(true)
  const [showBleed, setShowBleed] = useState(true)
  const [showCenter, setShowCenter] = useState(false)
  const [snapOn, setSnapOn] = useState(true)
  const [busy, setBusy] = useState(false)

  const docRef = useRef(null)
  const toolRef = useRef('select')
  const zoomRef = useRef(0.45)
  const dragRef = useRef(null)
  const editingRef = useRef(null)
  const stageRef = useRef(null)
  const paperRef = useRef(null)
  const svgRef = useRef(null)
  const fileRef = useRef(null)
  const fittedRef = useRef(false)
  const toastTimer = useRef(null)
  const creatingRef = useRef(null)

  function setDoc(next) {
    docRef.current = next
    setDocState(next)
  }

  function setTool(t) {
    toolRef.current = t
    setToolState(t)
  }

  function setZoom(z) {
    const next = clamp(z, 0.05, 5)
    zoomRef.current = next
    setZoomState(next)
  }

  function notify(message, tone) {
    setToast({ message: message, tone: tone || 'ok' })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(function () { setToast(null) }, 4200)
  }

  const fit = useCallback(function () {
    const stage = stageRef.current
    const d = docRef.current
    if (!stage || !d) return
    const aw = d.artboard.width * PX_PER_MM
    const ah = d.artboard.height * PX_PER_MM
    const z = Math.min((stage.clientWidth - 128) / aw, (stage.clientHeight - 128) / ah, 1.2)
    setZoom(Math.max(0.08, z))
  }, [])

  function applyLocal(fn) {
    const base = docRef.current
    if (!base) return
    const next = JSON.parse(JSON.stringify(base))
    fn(next)
    setDoc(next)
  }

  function commit(commands) {
    const base = docRef.current
    if (!base) return
    let next = base
    for (let i = 0; i < commands.length; i++) {
      const result = model.applyCommand(next, commands[i])
      if (!result.ok) { notify(result.error, 'err'); return }
      next = result.doc
    }
    setDoc(next)
    post('/command', { commands: commands, source: 'human' }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '保存失败')
    }).catch(function (error) {
      setDoc(base)
      notify('没有保存：' + error.message, 'err')
    })
  }

  function commandOnly(commands) {
    post('/command', { commands: commands, source: 'human' }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '失败')
    }).catch(function (error) { notify(error.message, 'err') })
  }

  useEffect(function () {
    let alive = true
    get('/state').then(function (res) {
      if (!alive) return
      if (res.ok && res.doc) setDoc(res.doc)
    }).catch(function () { notify('读不到版面，宿主接口没起来', 'err') })

    const es = new EventSource(BASE + '/events')
    es.onopen = function () { setConnected(true) }
    es.onerror = function () { setConnected(false) }
    es.onmessage = function (event) {
      let msg
      try { msg = JSON.parse(event.data) } catch (error) { return }
      if (msg.type === 'state' && msg.doc) {
        if (dragRef.current || editingRef.current) return
        setDoc(msg.doc)
      } else if (msg.type === 'render') {
        handleRender(msg)
      } else if (msg.type === 'reveal') {
        // The tab is already on screen; nothing to focus in the conversation view.
      }
    }
    return function () { alive = false; es.close() }
  }, [])

  useEffect(function () {
    if (doc && !fittedRef.current && stageRef.current) {
      fittedRef.current = true
      fit()
    }
  }, [doc, fit])

  useEffect(function () {
    editingRef.current = editing ? editing.id : null
    if (editing) setEditText(editing.text)
  }, [editing])

  useEffect(function () {
    function onKey(e) {
      const tag = e.target && e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (!docRef.current) return
      const sel = docRef.current.selection || []
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        commandOnly([{ type: e.shiftKey ? 'history.redo' : 'history.undo' }])
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        duplicate()
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!sel.length) return
        e.preventDefault()
        commit([{ type: 'element.remove', ids: sel }])
      } else if (e.key === 'Escape') {
        setCreating(null)
        dragRef.current = null
        setSnapLines([])
        setTool('select')
      } else if (e.key.indexOf('Arrow') === 0 && sel.length) {
        e.preventDefault()
        const step = e.shiftKey ? 5 : e.altKey ? 0.1 : 0.5
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        const commands = docRef.current.elements.filter(function (el) { return sel.indexOf(el.id) >= 0 }).map(function (el) {
          return { type: 'element.update', id: el.id, patch: { x: el.x + dx, y: el.y + dy } }
        })
        commit(commands)
      }
    }
    window.addEventListener('keydown', onKey)
    return function () { window.removeEventListener('keydown', onKey) }
  }, [])

  function duplicate() {
    const sel = docRef.current.selection || []
    if (!sel.length) return
    const commands = []
    const copies = docRef.current.elements.filter(function (el) { return sel.indexOf(el.id) >= 0 })
    copies.forEach(function (el) {
      const copy = JSON.parse(JSON.stringify(el))
      delete copy.id
      copy.x += 5
      copy.y += 5
      commands.push({ type: 'element.add', element: copy })
    })
    commit(commands)
  }

  function toMm(clientX, clientY) {
    const rect = paperRef.current && paperRef.current.getBoundingClientRect()
    if (!rect) return null
    const k = PX_PER_MM * zoomRef.current
    return { x: (clientX - rect.left) / k, y: (clientY - rect.top) / k }
  }

  function hitTest(point) {
    const d = docRef.current
    if (!d) return null
    for (let i = d.elements.length - 1; i >= 0; i--) {
      const el = d.elements[i]
      if (el.hidden || el.locked) continue
      if (point.x >= el.x && point.x <= el.x + el.w && point.y >= el.y && point.y <= el.y + el.h) return el
    }
    return null
  }

  function snapTargets(exclude) {
    const d = docRef.current
    const a = d.artboard
    const xs = [0, a.margin, a.width - a.margin, a.width / 2, a.width, a.bleed, a.width - a.bleed]
    const ys = [0, a.margin, a.height - a.margin, a.height / 2, a.height, a.bleed, a.height - a.bleed]
    d.elements.forEach(function (el) {
      if (exclude.indexOf(el.id) >= 0 || el.hidden) return
      xs.push(el.x, el.x + el.w / 2, el.x + el.w)
      ys.push(el.y, el.y + el.h / 2, el.y + el.h)
    })
    return { xs: xs, ys: ys }
  }

  function snapValue(edges, targets, threshold) {
    let best = null
    for (let i = 0; i < edges.length; i++) {
      for (let j = 0; j < targets.length; j++) {
        const diff = targets[j] - edges[i].value
        if (Math.abs(diff) < threshold && (!best || Math.abs(diff) < Math.abs(best.diff))) {
          best = { diff: diff, line: targets[j], edge: edges[i].kind }
        }
      }
    }
    return best
  }

  function onPointerDown(e) {
    if (e.button !== 0) return
    const d = docRef.current
    if (!d) return
    const point = toMm(e.clientX, e.clientY)
    if (!point) return
    const toolNow = toolRef.current
    if (toolNow !== 'select') {
      dragRef.current = { mode: 'create', tool: toolNow, start: point }
      const box = { x: point.x, y: point.y, w: 0, h: 0, tool: toolNow }
      creatingRef.current = box
      setCreating(box)
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onPointerUp)
      return
    }
    const hit = hitTest(point)
    if (!hit) {
      if ((d.selection || []).length) commit([{ type: 'selection.set', ids: [] }])
      return
    }
    let ids
    if (e.shiftKey) {
      ids = (d.selection || []).slice()
      const at = ids.indexOf(hit.id)
      if (at >= 0) ids.splice(at, 1)
      else ids.push(hit.id)
    } else {
      ids = (d.selection || []).indexOf(hit.id) >= 0 ? (d.selection || []).slice() : [hit.id]
    }
    if (!(d.selection || []).length || ids.join(',') !== (d.selection || []).join(',')) {
      commit([{ type: 'selection.set', ids: ids }])
    }
    const originals = d.elements.filter(function (el) { return ids.indexOf(el.id) >= 0 }).map(function (el) {
      return { id: el.id, x: el.x, y: el.y, w: el.w, h: el.h }
    })
    dragRef.current = { mode: 'move', ids: ids, start: point, originals: originals }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }

  function startResize(e, handle) {
    e.stopPropagation()
    e.preventDefault()
    const d = docRef.current
    const ids = d.selection || []
    if (ids.length !== 1) return
    const el = d.elements.find(function (item) { return item.id === ids[0] })
    if (!el) return
    dragRef.current = {
      mode: 'resize', handle: handle, id: el.id,
      start: toMm(e.clientX, e.clientY),
      orig: { x: el.x, y: el.y, w: el.w, h: el.h },
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }

  function onPointerMove(e) {
    const drag = dragRef.current
    if (!drag) return
    const point = toMm(e.clientX, e.clientY)
    if (!point) return
    const d = docRef.current
    if (drag.mode === 'create') {
      const x = Math.min(drag.start.x, point.x)
      const y = Math.min(drag.start.y, point.y)
      const box = { x: x, y: y, w: Math.abs(point.x - drag.start.x), h: Math.abs(point.y - drag.start.y), tool: drag.tool }
      creatingRef.current = box
      setCreating(box)
      return
    }
    if (drag.mode === 'move') {
      let dx = point.x - drag.start.x
      let dy = point.y - drag.start.y
      let lines = []
      if (snapOn) {
        const targets = snapTargets(drag.ids)
        const box = drag.originals.reduce(function (acc, o) {
          return {
            x: Math.min(acc.x, o.x), y: Math.min(acc.y, o.y),
            r: Math.max(acc.r, o.x + o.w), b: Math.max(acc.b, o.y + o.h),
          }
        }, { x: drag.originals[0].x, y: drag.originals[0].y, r: drag.originals[0].x + drag.originals[0].w, b: drag.originals[0].y + drag.originals[0].h })
        const threshold = 7 / (PX_PER_MM * zoomRef.current)
        const sx = snapValue([{ value: box.x + dx, kind: 'l' }, { value: (box.x + box.r) / 2 + dx, kind: 'c' }, { value: box.r + dx, kind: 'r' }], targets.xs, threshold)
        const sy = snapValue([{ value: box.y + dy, kind: 't' }, { value: (box.y + box.b) / 2 + dy, kind: 'c' }, { value: box.b + dy, kind: 'b' }], targets.ys, threshold)
        if (sx) { dx += sx.diff; lines.push({ x: sx.line }) }
        if (sy) { dy += sy.diff; lines.push({ y: sy.line }) }
      }
      applyLocal(function (next) {
        drag.originals.forEach(function (o) {
          const el = next.elements.find(function (item) { return item.id === o.id })
          if (el) { el.x = round(o.x + dx, 2); el.y = round(o.y + dy, 2) }
        })
      })
      setSnapLines(lines)
      return
    }
    if (drag.mode === 'resize') {
      const orig = drag.orig
      const dx = point.x - drag.start.x
      const dy = point.y - drag.start.y
      const handle = drag.handle
      let x = orig.x, y = orig.y, w = orig.w, h = orig.h
      if (handle.indexOf('e') >= 0) w = Math.max(1, orig.w + dx)
      if (handle.indexOf('s') >= 0) h = Math.max(handle.indexOf('line') >= 0 ? 0 : 1, orig.h + dy)
      if (handle.indexOf('w') >= 0) { x = Math.min(orig.x + orig.w - 1, orig.x + dx); w = orig.w + (orig.x - x) }
      if (handle.indexOf('n') >= 0) { y = Math.min(orig.y + orig.h - 1, orig.y + dy); h = orig.h + (orig.y - y) }
      let lines = []
      if (snapOn) {
        const targets = snapTargets([drag.id])
        const threshold = 7 / (PX_PER_MM * zoomRef.current)
        if (handle.indexOf('e') >= 0 || handle === 'line') {
          const s = snapValue([{ value: x + w, kind: 'r' }], targets.xs, threshold)
          if (s) { w += s.diff; lines.push({ x: s.line }) }
        }
        if (handle.indexOf('w') >= 0) {
          const s = snapValue([{ value: x, kind: 'l' }], targets.xs, threshold)
          if (s) { x += s.diff; w -= s.diff; lines.push({ x: s.line }) }
        }
        if (handle.indexOf('s') >= 0) {
          const s = snapValue([{ value: y + h, kind: 'b' }], targets.ys, threshold)
          if (s) { h += s.diff; lines.push({ y: s.line }) }
        }
        if (handle.indexOf('n') >= 0) {
          const s = snapValue([{ value: y, kind: 't' }], targets.ys, threshold)
          if (s) { y += s.diff; h -= s.diff; lines.push({ y: s.line }) }
        }
      }
      applyLocal(function (next) {
        const el = next.elements.find(function (item) { return item.id === drag.id })
        if (el) { el.x = round(x, 2); el.y = round(y, 2); el.w = round(Math.max(1, w), 2); el.h = round(Math.max(el.type === 'line' ? 0 : 1, h), 2) }
      })
      setSnapLines(lines)
    }
  }

  function onPointerUp() {
    const drag = dragRef.current
    dragRef.current = null
    setSnapLines([])
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    if (!drag) return
    const d = docRef.current
    if (drag.mode === 'create') {
      const box = creatingRef.current
      creatingRef.current = null
      setCreating(null)
      setTool('select')
      if (!box) return
      const w = Math.max(4, box.w)
      const h = Math.max(box.tool === 'line' ? 0.5 : 4, box.h)
      const element = { type: drag.tool, x: round(box.x, 2), y: round(box.y, 2), w: round(w, 2), h: round(h, 2) }
      if (drag.tool === 'text') {
        element.text = '新文字'
        element.fontSize = 16
        element.w = Math.max(30, w)
        element.h = Math.max(10, h)
      }
      commit([{ type: 'element.add', element: element }])
      if (drag.tool === 'text') {
        const added = (docRef.current.elements || []).slice(-1)[0]
        if (added) setEditing({ id: added.id, text: added.text })
      }
      return
    }
    if (drag.mode === 'move') {
      const commands = d.elements.filter(function (el) { return drag.ids.indexOf(el.id) >= 0 }).map(function (el) {
        return { type: 'element.update', id: el.id, patch: { x: el.x, y: el.y } }
      })
      commit(commands)
      return
    }
    if (drag.mode === 'resize') {
      const el = d.elements.find(function (item) { return item.id === drag.id })
      if (el) commit([{ type: 'element.update', id: el.id, patch: { x: el.x, y: el.y, w: el.w, h: el.h } }])
    }
  }

  function onDoubleClick(e) {
    const point = toMm(e.clientX, e.clientY)
    if (!point) return
    const hit = hitTest(point)
    if (hit && hit.type === 'text') {
      setEditing({ id: hit.id, text: hit.text })
      commit([{ type: 'selection.set', ids: [hit.id] }])
    }
  }

  function commitEdit() {
    if (!editing) return
    const text = editText
    setEditing(null)
    commit([{ type: 'element.update', id: editing.id, patch: { text: text } }])
  }

  function addImageFile(file) {
    const reader = new FileReader()
    reader.onload = function () {
      const dataUrl = String(reader.result)
      post('/asset', { base64: dataUrl }).then(function (res) {
        if (!res.ok) throw new Error(res.error || '上传失败')
        return loadImage(dataUrl).then(function (img) {
          const maxW = 120
          const ratio = img.naturalHeight / img.naturalWidth
          const w = Math.min(maxW, 160)
          const h = w * ratio
          commit([{ type: 'element.add', element: {
            type: 'image', src: res.url, x: (docRef.current.artboard.width - w) / 2,
            y: (docRef.current.artboard.height - h) / 2, w: w, h: h,
          } }])
          setTool('select')
        })
      }).catch(function (error) { notify('图片放不进去：' + error.message, 'err') })
    }
    reader.readAsDataURL(file)
  }

  function editEl(patch) {
    const d = docRef.current
    const sel = d.selection || []
    if (sel.length !== 1) return
    applyLocal(function (next) {
      const el = next.elements.find(function (item) { return item.id === sel[0] })
      if (el) Object.assign(el, patch)
    })
  }

  function commitEl(keys) {
    const d = docRef.current
    const sel = d.selection || []
    if (sel.length !== 1) return
    const el = d.elements.find(function (item) { return item.id === sel[0] })
    if (!el) return
    const patch = {}
    keys.forEach(function (key) { patch[key] = el[key] })
    commit([{ type: 'element.update', id: el.id, patch: patch }])
  }

  function editDoc(patch) {
    applyLocal(function (next) { Object.assign(next.artboard, patch) })
  }

  function commitDoc(keys) {
    const d = docRef.current
    const patch = {}
    keys.forEach(function (key) { patch[key] = d.artboard[key] })
    commit([{ type: 'doc.update', patch: { artboard: patch } }])
  }

  function align(mode) {
    const ids = docRef.current.selection || []
    if (!ids.length) { notify('先选元素'); return }
    commit([{ type: 'elements.align', ids: ids, mode: mode, ref: ids.length > 1 ? 'selection' : 'artboard' }])
  }

  function reorder(delta) {
    const d = docRef.current
    const sel = d.selection || []
    if (sel.length !== 1) return
    const index = d.elements.findIndex(function (el) { return el.id === sel[0] })
    if (index < 0) return
    commit([{ type: 'element.reorder', id: sel[0], to: clamp(index + delta, 0, d.elements.length - 1) }])
  }

  function cancelDrag() {
    dragRef.current = null
    creatingRef.current = null
    setCreating(null)
    setSnapLines([])
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    setTool('select')
  }

  async function serializeSvg(d, inlineImages, width, height) {
    const svg = svgRef.current
    if (!svg) throw new Error('画布还没准备好')
    const clone = svg.cloneNode(true)
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('viewBox', '0 0 ' + d.artboard.width + ' ' + d.artboard.height)
    if (width && height) {
      clone.setAttribute('width', String(width))
      clone.setAttribute('height', String(height))
    } else {
      clone.setAttribute('width', d.artboard.width + 'mm')
      clone.setAttribute('height', d.artboard.height + 'mm')
    }
    if (inlineImages) {
      const nodes = clone.querySelectorAll('image')
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i]
        const href = node.getAttribute('href') || node.getAttribute('xlink:href')
        if (href && href.charAt(0) === '/') {
          const data = await fetchDataUrl(href)
          node.setAttribute('href', data)
          node.removeAttribute('xlink:href')
        }
      }
    }
    return new XMLSerializer().serializeToString(clone)
  }

  async function raster(d, dpi) {
    const pxW = Math.round(d.artboard.width / 25.4 * dpi)
    const pxH = Math.round(d.artboard.height / 25.4 * dpi)
    const text = await serializeSvg(d, true, pxW, pxH)
    const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text))
    const canvas = document.createElement('canvas')
    canvas.width = pxW
    canvas.height = pxH
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = d.background || '#ffffff'
    ctx.fillRect(0, 0, pxW, pxH)
    ctx.drawImage(img, 0, 0, pxW, pxH)
    return canvas.toDataURL('image/png').split(',')[1]
  }

  async function buildBytes(d, format, dpi) {
    if (format === 'svg') {
      const text = await serializeSvg(d, true)
      return textToBase64(text)
    }
    return raster(d, dpi || d.dpi)
  }

  async function exportAs(format) {
    if (busy) return
    setBusy(true)
    try {
      const d = docRef.current
      const base64 = await buildBytes(d, format, d.dpi)
      const res = await post('/save', { format: format, base64: base64, name: d.name })
      if (!res.ok) throw new Error(res.error || '保存失败')
      notify('已导出 ' + res.path)
      const a = document.createElement('a')
      a.href = 'data:' + (format === 'svg' ? 'image/svg+xml' : 'image/png') + ';base64,' + base64
      a.download = res.name || ('layout.' + format)
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (error) {
      notify('导出失败：' + error.message, 'err')
    } finally {
      setBusy(false)
    }
  }

  async function handleRender(msg) {
    try {
      const d = msg.doc || docRef.current
      const base64 = await buildBytes(d, msg.format, msg.dpi)
      await post('/upload', { id: msg.id, format: msg.format, base64: base64, name: d.name })
    } catch (error) {
      await post('/upload', { id: msg.id, error: String(error && error.message || error) }).catch(function () {})
    }
  }

  if (!doc) {
    return h('div', { className: 'ls-root' }, h('div', { className: 'ls-empty' }, '正在读取版面…'))
  }

  const aw = doc.artboard.width
  const ah = doc.artboard.height
  const k = PX_PER_MM * zoom
  const sel = doc.selection || []
  const selected = doc.elements.filter(function (el) { return sel.indexOf(el.id) >= 0 })
  const single = selected.length === 1 ? selected[0] : null

  let selBox = null
  if (selected.length) {
    selBox = selected.reduce(function (acc, el) {
      return { x: Math.min(acc.x, el.x), y: Math.min(acc.y, el.y), r: Math.max(acc.r, el.x + el.w), b: Math.max(acc.b, el.y + el.h) }
    }, { x: selected[0].x, y: selected[0].y, r: selected[0].x + selected[0].w, b: selected[0].y + selected[0].h })
  }

  const handles = single ? [
    ['nw', 0, 0], ['n', 0.5, 0], ['ne', 1, 0], ['e', 1, 0.5],
    ['se', 1, 1], ['s', 0.5, 1], ['sw', 0, 1], ['w', 0, 0.5],
  ] : []
  const layers = doc.elements.slice().reverse()

  const head = h('header', { className: 'ls-head' },
    h('div', { className: 'ls-brand' },
      h('b', null, '排版'),
      h('span', null, 'LAYOUT STUDIO')),
    h('span', { className: 'ls-docname' }, doc.name),
    h('span', { className: 'ls-chip' }, aw + ' × ' + ah + ' mm'),
    h('span', { className: 'ls-spacer' }),
    h('div', { className: 'ls-zoom' },
      h('button', { className: 'ls-btn ls-icon', onClick: function () { setZoom(zoom * 0.8) }, title: '缩小' }, h(Icon, { name: 'minus' })),
      h('b', null, Math.round(zoom * 100) + '%'),
      h('button', { className: 'ls-btn ls-icon', onClick: function () { setZoom(zoom * 1.25) }, title: '放大' }, h(Icon, { name: 'plus' })),
      h('button', { className: 'ls-btn', onClick: fit, title: '适应窗口' }, '适应'),
      h('button', { className: 'ls-btn', onClick: function () { setZoom(1) }, title: '100%' }, '100%')),
    h('button', { className: 'ls-btn', disabled: busy, onClick: function () { exportAs('png') } }, h(Icon, { name: 'download' }), 'PNG'),
    h('button', { className: 'ls-btn ls-primary', disabled: busy, onClick: function () { exportAs('svg') } }, 'SVG'))

  const toolbar = h('div', { className: 'ls-toolbar' },
    ['select', 'text', 'rect', 'ellipse', 'line', 'image'].map(function (name) {
      return h('button', {
        key: name,
        className: 'ls-tool',
        'data-on': tool === name ? '1' : '0',
        title: { select: '选择 V', text: '文本 T', rect: '矩形 R', ellipse: '椭圆 O', line: '直线 L', image: '图片 I' }[name],
        onClick: function () {
          if (name === 'image') { if (fileRef.current) fileRef.current.click(); return }
          setTool(name)
        },
      }, h(Icon, { name: name }))
    }),
    h('span', { className: 'ls-sep' }),
    h('button', { className: 'ls-tool', title: '撤销 Ctrl+Z', onClick: function () { commandOnly([{ type: 'history.undo' }]) } }, h(Icon, { name: 'undo' })),
    h('button', { className: 'ls-tool', title: '重做 Ctrl+Shift+Z', onClick: function () { commandOnly([{ type: 'history.redo' }]) } }, h(Icon, { name: 'redo' })),
    h('span', { className: 'ls-sep' }),
    h('button', { className: 'ls-tool', 'data-on': showMargin ? '1' : '0', title: '版心边距', onClick: function () { setShowMargin(!showMargin) } }, h(Icon, { name: 'guides' })),
    h('button', { className: 'ls-tool', 'data-on': showBleed ? '1' : '0', title: '出血线', onClick: function () { setShowBleed(!showBleed) } }, h(Icon, { name: 'ruler' })),
    h('button', { className: 'ls-tool', 'data-on': showCenter ? '1' : '0', title: '中心线', onClick: function () { setShowCenter(!showCenter) } }, h(Icon, { name: 'grid' })),
    h('span', { className: 'ls-sep' }),
    h('button', { className: 'ls-tool', 'data-on': snapOn ? '1' : '0', title: '吸附对齐', onClick: function () { setSnapOn(!snapOn) } }, h(Icon, { name: 'alignHCenter' })),
    h('span', { className: 'ls-spacer' }),
    h('span', { className: 'ls-chip' }, '300 dpi · CMYK 预览'))

  const layerPanel = h('aside', { className: 'ls-side ls-left' },
    h('div', { className: 'ls-side-head' },
      h('span', null, '图层'),
      h('span', null, String(doc.elements.length))),
    h('div', { className: 'ls-layers' },
      layers.map(function (el) {
        return h('div', {
          key: el.id,
          className: 'ls-layer',
          'data-on': sel.indexOf(el.id) >= 0 ? '1' : '0',
          onClick: function (e) {
            if (e.shiftKey) return
            commit([{ type: 'selection.set', ids: [el.id] }])
          },
        },
          h('span', { className: 'ls-layer-glyph' }, h(Icon, { name: el.type === 'rect' ? 'rect' : el.type === 'ellipse' ? 'ellipse' : el.type === 'line' ? 'line' : el.type === 'image' ? 'image' : 'text', size: 14 })),
          h('span', { className: 'ls-layer-name' }, el.type === 'text' ? (el.text || '文本').split('\n')[0].slice(0, 18) : (el.name || TYPE_LABEL[el.type])),
          h('button', {
            className: 'ls-eye', title: el.hidden ? '显示' : '隐藏',
            onClick: function (e) { e.stopPropagation(); commit([{ type: 'element.update', id: el.id, patch: { hidden: !el.hidden } }]) },
          }, h(Icon, { name: el.hidden ? 'eyeOff' : 'eye', size: 13 })))
      }),
      doc.elements.length ? null : h('div', { className: 'ls-hint' }, '还没有元素。用上方工具画一个，或让 AI 排一版。')))

  const stage = h('div', { className: 'ls-stage', ref: stageRef },
    h('input', { ref: fileRef, type: 'file', accept: 'image/*', style: { display: 'none' }, onChange: function (e) { const f = e.target.files && e.target.files[0]; if (f) addImageFile(f); e.target.value = '' } }),
    h('div', { className: 'ls-stage-inner' },
      h('div', { className: 'ls-ruler top', style: { left: 48, top: 24, width: aw * k, height: 18 } }, h(Ruler, { length: aw, k: k, horizontal: true })),
      h('div', { className: 'ls-ruler left', style: { left: 24, top: 48, width: 18, height: ah * k } }, h(Ruler, { length: ah, k: k, horizontal: false })),
      h('div', { className: 'ls-ruler-corner', style: { left: 24, top: 24 } }),
      h('div', {
        className: 'ls-paper',
        ref: paperRef,
        style: { width: aw * k, height: ah * k, marginLeft: 48, marginTop: 48, background: doc.background },
      },
        h('svg', {
          ref: svgRef,
          width: aw * k,
          height: ah * k,
          viewBox: '0 0 ' + aw + ' ' + ah,
          onPointerDown: onPointerDown,
          onDoubleClick: onDoubleClick,
        },
          doc.elements.map(function (el) { return h(RenderElement, { key: el.id, el: el }) })),
        h('div', { className: 'ls-overlay' },
          showBleed ? h('div', { className: 'ls-bleedbox', style: { left: -doc.artboard.bleed * k, top: -doc.artboard.bleed * k, width: (aw + 2 * doc.artboard.bleed) * k, height: (ah + 2 * doc.artboard.bleed) * k } }) : null,
          showMargin ? h('div', { className: 'ls-marginbox', style: { left: doc.artboard.margin * k, top: doc.artboard.margin * k, width: (aw - 2 * doc.artboard.margin) * k, height: (ah - 2 * doc.artboard.margin) * k } }) : null,
          showCenter ? h('div', { className: 'ls-centerline', style: { left: aw * k / 2, top: 0, width: 1, height: ah * k } }) : null,
          showCenter ? h('div', { className: 'ls-centerline', style: { left: 0, top: ah * k / 2, width: aw * k, height: 1 } }) : null,
          creating ? h('div', { style: { position: 'absolute', left: creating.x * k, top: creating.y * k, width: creating.w * k, height: creating.h * k, border: '1px dashed #7c9cff', background: 'rgba(124,156,255,0.08)' } }) : null,
          snapLines.map(function (line, i) {
            return line.x !== undefined
              ? h('div', { key: 'x' + i, className: 'ls-snapline', style: { left: line.x * k, top: -12, width: 1, height: ah * k + 24 } })
              : h('div', { key: 'y' + i, className: 'ls-snapline', style: { top: line.y * k, left: -12, height: 1, width: aw * k + 24 } })
          }),
          selBox ? h('div', { className: 'ls-sel', style: { left: selBox.x * k, top: selBox.y * k, width: (selBox.r - selBox.x) * k, height: (selBox.b - selBox.y) * k } }) : null,
          handles.map(function (item) {
            const name = item[0]
            return h('div', {
              key: name,
              className: 'ls-handle',
              style: {
                left: (single.x + single.w * item[1]) * k,
                top: (single.y + single.h * item[2]) * k,
                cursor: (name === 'n' || name === 's') ? 'ns-resize' : (name === 'e' || name === 'w') ? 'ew-resize' : (name === 'nw' || name === 'se') ? 'nwse-resize' : 'nesw-resize',
              },
              onPointerDown: function (e) { startResize(e, name) },
            })
          }),
          editing ? h('textarea', {
            className: 'ls-texteditor',
            style: {
              left: (single && single.id === editing.id ? single.x : 0) * k,
              top: (single && single.id === editing.id ? single.y : 0) * k,
              width: (single && single.id === editing.id ? single.w : 60) * k,
              height: Math.max(28, (single && single.id === editing.id ? single.h : 20) * k),
              fontSize: (single ? single.fontSize : 12) * 96 / 72 * zoom,
              fontFamily: single ? single.fontFamily : 'sans-serif',
              lineHeight: single ? single.lineHeight : 1.5,
              letterSpacing: single ? String(single.letterSpacing || 0) + 'em' : undefined,
            },
            value: editText,
            autoFocus: true,
            onChange: function (e) { setEditText(e.target.value) },
            onBlur: commitEdit,
            onKeyDown: function (e) {
              if (e.key === 'Escape') setEditing(null)
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.blur()
            },
          }) : null))))

  const docGroup = h('div', { className: 'ls-group' },
    h('div', { className: 'ls-group-title' }, h('span', null, '画板'), h('span', null, 'mm')),
    h('div', { className: 'ls-grid2' },
      h(NumField, { label: '宽', value: round(doc.artboard.width, 1), step: 1, onChange: function (v) { editDoc({ width: v }) }, onCommit: function () { commitDoc(['width']) } }),
      h(NumField, { label: '高', value: round(doc.artboard.height, 1), step: 1, onChange: function (v) { editDoc({ height: v }) }, onCommit: function () { commitDoc(['height']) } }),
      h(NumField, { label: '出血', value: round(doc.artboard.bleed, 1), step: 0.5, onChange: function (v) { editDoc({ bleed: v }) }, onCommit: function () { commitDoc(['bleed']) } }),
      h(NumField, { label: '边距', value: round(doc.artboard.margin, 1), step: 0.5, onChange: function (v) { editDoc({ margin: v }) }, onCommit: function () { commitDoc(['margin']) } })))

  const geometryGroup = single ? h('div', { className: 'ls-group' },
    h('div', { className: 'ls-group-title' }, h('span', null, '位置与尺寸'), h('span', null, 'mm')),
    h('div', { className: 'ls-grid2' },
      h(NumField, { label: 'X', value: round(single.x, 2), onChange: function (v) { editEl({ x: v }) }, onCommit: function () { commitEl(['x']) } }),
      h(NumField, { label: 'Y', value: round(single.y, 2), onChange: function (v) { editEl({ y: v }) }, onCommit: function () { commitEl(['y']) } }),
      h(NumField, { label: '宽', value: round(single.w, 2), onChange: function (v) { editEl({ w: v }) }, onCommit: function () { commitEl(['w']) } }),
      h(NumField, { label: '高', value: round(single.h, 2), onChange: function (v) { editEl({ h: v }) }, onCommit: function () { commitEl(['h']) } }),
      h(NumField, { label: '旋转', value: round(single.rotation || 0, 1), step: 1, onChange: function (v) { editEl({ rotation: v }) }, onCommit: function () { commitEl(['rotation']) } }),
      h(NumField, { label: '透明', value: round(single.opacity, 2), step: 0.05, onChange: function (v) { editEl({ opacity: v }) }, onCommit: function () { commitEl(['opacity']) } }))) : null

  const alignGroup = selected.length ? h('div', { className: 'ls-group' },
    h('div', { className: 'ls-group-title' }, '对齐'),
    h('div', { className: 'ls-seg' },
      h('button', { title: '左对齐', onClick: function () { align('left') } }, h(Icon, { name: 'alignLeft' })),
      h('button', { title: '水平居中', onClick: function () { align('hcenter') } }, h(Icon, { name: 'alignHCenter' })),
      h('button', { title: '右对齐', onClick: function () { align('right') } }, h(Icon, { name: 'alignRight' })),
      h('button', { title: '上对齐', onClick: function () { align('top') } }, h(Icon, { name: 'alignTop' }))),
    h('div', { className: 'ls-seg' },
      h('button', { title: '垂直居中', onClick: function () { align('vcenter') } }, h(Icon, { name: 'alignVCenter' })),
      h('button', { title: '下对齐', onClick: function () { align('bottom') } }, h(Icon, { name: 'alignBottom' })),
      h('button', { title: '上移一层', onClick: function () { reorder(1) } }, h(Icon, { name: 'up' })),
      h('button', { title: '下移一层', onClick: function () { reorder(-1) } }, h(Icon, { name: 'down' })))) : null

  const textGroup = single && single.type === 'text' ? h('div', { className: 'ls-group' },
    h('div', { className: 'ls-group-title' }, '文字'),
    h('select', { className: 'ls-select', value: single.fontFamily, onChange: function (e) { commit([{ type: 'element.update', id: single.id, patch: { fontFamily: e.target.value } }]) } },
      FONTS.map(function (f) { return h('option', { key: f, value: f }, f) })),
    h('div', { className: 'ls-grid2' },
      h(NumField, { label: '字号pt', value: round(single.fontSize, 1), step: 0.5, onChange: function (v) { editEl({ fontSize: v }) }, onCommit: function () { commitEl(['fontSize']) } }),
      h(NumField, { label: '行高', value: round(single.lineHeight, 2), step: 0.05, onChange: function (v) { editEl({ lineHeight: v }) }, onCommit: function () { commitEl(['lineHeight']) } }),
      h(NumField, { label: '字距em', value: round(single.letterSpacing, 3), step: 0.01, onChange: function (v) { editEl({ letterSpacing: v }) }, onCommit: function () { commitEl(['letterSpacing']) } }),
      h(NumField, { label: '字重', value: single.fontWeight, step: 100, onChange: function (v) { editEl({ fontWeight: v }) }, onCommit: function () { commitEl(['fontWeight']) } })),
    h('div', { className: 'ls-seg' },
      ['left', 'center', 'right'].map(function (a) {
        return h('button', { key: a, 'data-on': single.align === a ? '1' : '0', onClick: function () { commit([{ type: 'element.update', id: single.id, patch: { align: a } }]) } },
          h(Icon, { name: a === 'left' ? 'alignLeft' : a === 'center' ? 'alignHCenter' : 'alignRight' }))
      }),
      h('div', { className: 'ls-field', style: { height: 22, padding: '0 4px' } },
        h('input', { type: 'color', value: single.color, onChange: function (e) { commit([{ type: 'element.update', id: single.id, patch: { color: e.target.value } }]) } }))),
    h('textarea', {
      className: 'ls-select', style: { height: 60, resize: 'vertical', padding: 6 }, value: single.text,
      onChange: function (e) { editEl({ text: e.target.value }) },
      onBlur: function () { commitEl(['text']) },
    })) : null

  const paintGroup = single && (single.type === 'rect' || single.type === 'ellipse') ? h('div', { className: 'ls-group' },
    h('div', { className: 'ls-group-title' }, '填充与描边'),
    h('div', { className: 'ls-grid2' },
      h('div', { className: 'ls-field' }, h('label', null, '填充'), h('input', { type: 'color', value: single.fill === 'none' ? '#000000' : single.fill, onChange: function (e) { commit([{ type: 'element.update', id: single.id, patch: { fill: e.target.value } }]) } })),
      h('div', { className: 'ls-field' }, h('label', null, '描边'), h('input', { type: 'color', value: single.stroke === 'none' ? '#000000' : single.stroke, onChange: function (e) { commit([{ type: 'element.update', id: single.id, patch: { stroke: e.target.value } }]) } })),
      single.type === 'rect' ? h(NumField, { label: '圆角', value: round(single.radius, 1), onChange: function (v) { editEl({ radius: v }) }, onCommit: function () { commitEl(['radius']) } }) : null,
      h(NumField, { label: '线宽', value: round(single.strokeWidth, 2), step: 0.1, onChange: function (v) { editEl({ strokeWidth: v }) }, onCommit: function () { commitEl(['strokeWidth']) } }))) : null

  const actionGroup = single ? h('div', { className: 'ls-group' },
    h('div', { className: 'ls-group-title' }, '操作'),
    h('div', { className: 'ls-grid4' },
      h('button', { className: 'ls-btn ls-icon', title: '复制 Ctrl+D', onClick: duplicate }, h(Icon, { name: 'copy' })),
      h('button', { className: 'ls-btn ls-icon', title: '删除', onClick: function () { commit([{ type: 'element.remove', ids: sel }]) } }, h(Icon, { name: 'trash' })),
      h('button', { className: 'ls-btn ls-icon', title: '上移一层', onClick: function () { reorder(1) } }, h(Icon, { name: 'up' })),
      h('button', { className: 'ls-btn ls-icon', title: '下移一层', onClick: function () { reorder(-1) } }, h(Icon, { name: 'down' }))),
    h('div', { className: 'ls-hint' }, '双击文字编辑；拖空白处画框；方向键微调 0.5mm（Shift 5mm）。')) : null

  const inspector = h('aside', { className: 'ls-side ls-right' },
    h('div', { className: 'ls-side-head' }, h('span', null, '属性'), h('span', null, single ? TYPE_LABEL[single.type] : selected.length ? selected.length + ' 项' : '版面')),
    h('div', { className: 'ls-inspector' },
      docGroup,
      geometryGroup,
      alignGroup,
      textGroup,
      paintGroup,
      actionGroup,
      h('div', { className: 'ls-hint' }, '所有改动都走同一条命令总线：你拖一下，AI 能读到坐标；AI 改一笔，你马上看到。')))

  const footer = h('footer', { className: 'ls-foot' },
    h('span', { className: 'ls-dot', 'data-on': connected ? '1' : '0' }),
    h('span', null, connected ? '已连接' : '连接中…'),
    h('span', null, 'revision ', h('b', null, String(doc.revision))),
    h('span', null, doc.elements.length + ' 个元素'),
    h('span', { className: 'ls-spacer' }),
    h('span', null, '版面 ', h('b', null, doc.name)))

  return h('div', { className: 'ls-root' },
    head,
    toolbar,
    h('div', { className: 'ls-body' }, layerPanel, stage, inspector),
    footer,
    toast ? h('div', { className: 'ls-toast', 'data-tone': toast.tone }, toast.message) : null)
}

function Ruler(props) {
  const step = props.k >= 2.4 ? 10 : props.k >= 1.2 ? 20 : 50
  const ticks = []
  for (let mm = 0; mm <= props.length; mm += step) {
    const pos = mm * props.k
    const major = mm % (step * 2) === 0
    if (props.horizontal) {
      ticks.push(h('div', { key: 't' + mm, className: 'ls-tick' + (major ? ' major' : ''), style: { left: pos, top: major ? 4 : 9, width: 1, height: major ? 14 : 9 } }))
      if (major) ticks.push(h('div', { key: 'l' + mm, className: 'ls-tick-label', style: { left: pos + 3, top: 2 } }, String(mm)))
    } else {
      ticks.push(h('div', { key: 't' + mm, className: 'ls-tick' + (major ? ' major' : ''), style: { top: pos, left: major ? 3 : 9, height: 1, width: major ? 15 : 9 } }))
    }
  }
  return h(React.Fragment, null, ticks)
}

function apply(ctx) {
  try {
    ctx.effect(function () {
      const style = document.createElement('style')
      style.dataset.plugin = 'dsh-layout-studio'
      style.textContent = CSS
      document.head.appendChild(style)
      return function () { style.remove() }
    })
  } catch (error) { /* host without effect */ }

  // Optional right-sidebar tab: same component, narrow layout. Guarded because a
  // kernel without the sidebar services must still get the full view above.
  try {
    const tabs = ctx.get ? ctx.get('sidebarRightTabs') : null
    const right = ctx.get ? ctx.get('sidebarRight') : null
    if (tabs && right && typeof tabs.register === 'function') {
      ctx.effect(function () {
        return tabs.register({ id: 'layout-studio', kind: 'layout-studio', title: function () { return '排版' }, keepMounted: true })
      })
      ctx.effect(function () {
        try {
          return ctx.slots.inject('sidebar.right.pane.tab', function () {
            return ctx.slots.register({
              name: 'sidebar.right.pane.tab',
              key: 'layout-studio',
              inject: function (sid) { return { sid: sid } },
            }, Studio)
          })
        } catch (error) {
          return function () {}
        }
      })
    }
  } catch (error) {
    if (typeof console !== 'undefined' && console.warn) console.warn('[dsh-layout-studio] no right sidebar', error)
  }

  try {
    ctx.slots.inject('conversation.view', function () {
      try {
        return ctx.slots.register({ name: 'conversation.view', id: 'layout-studio', order: 45, label: '排版' }, Studio)
      } catch (error) {
        return undefined
      }
    })
  } catch (error) {
    if (typeof console !== 'undefined' && console.warn) console.warn('[dsh-layout-studio] cannot register view', error)
  }
}

module.exports = { name: 'dsh-layout-studio', inject: ['slots'], apply: apply, Studio: Studio }
    return module.exports;
  },
});
