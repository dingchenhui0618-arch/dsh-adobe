'use strict'

// Isomorphic document model for dsh-layout-studio.
// Units: geometry in millimetres, type size in points, stroke width in millimetres.
// The client renders it; the host owns it. Both call the same functions.

const TYPE_DEFAULTS = {
  text: {
    w: 70, h: 18, rotation: 0, opacity: 1, text: '双击编辑文字',
    fontFamily: 'Alibaba PuHuiTi', fontWeight: 400, fontSize: 12,
    lineHeight: 1.5, letterSpacing: 0, color: '#111111', align: 'left', autoHeight: true, lines: [],
  },
  rect: { w: 50, h: 30, rotation: 0, opacity: 1, fill: '#111111', stroke: 'none', strokeWidth: 0, radius: 0 },
  ellipse: { w: 40, h: 40, rotation: 0, opacity: 1, fill: '#111111', stroke: 'none', strokeWidth: 0 },
  line: { w: 60, h: 0, rotation: 0, opacity: 1, stroke: '#111111', strokeWidth: 0.5 },
  image: { w: 80, h: 60, rotation: 0, opacity: 1, src: '', fit: 'cover', radius: 0 },
}

const COMMON_KEYS = ['x', 'y', 'w', 'h', 'rotation', 'opacity', 'locked', 'hidden', 'name']
const TYPE_KEYS = {
  text: ['text', 'fontFamily', 'fontWeight', 'fontSize', 'lineHeight', 'letterSpacing', 'color', 'align', 'autoHeight', 'lines'],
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
    out.autoHeight = out.autoHeight !== false
    out.lines = Array.isArray(out.lines) ? out.lines.filter(function (line) { return typeof line === 'string' }).slice(0, 200) : []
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
