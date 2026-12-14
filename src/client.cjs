'use strict'

const React = require('react')
const model = require('./model.cjs')
const CSS = require('./layout.css')

const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
const useCallback = React.useCallback

const BASE = '/dsh-adobe'
const PX_PER_MM = 96 / 25.4
const MM_PER_PT = 25.4 / 72
// Fallback only: the real list (groups, licences, installed flags) comes from
// the host's /fonts route.
const FONTS = ['Alibaba PuHuiTi', 'Noto Sans SC', 'Noto Serif SC', 'SimHei', 'SimSun', 'Microsoft YaHei']

let fontCatalogPromise = null
function loadFontCatalog() {
  if (!fontCatalogPromise) {
    fontCatalogPromise = fetch(BASE + '/fonts')
      .then(function (res) { return res.ok ? res.json() : null })
      .then(function (data) { return data && data.ok && Array.isArray(data.fonts) ? data.fonts : [] })
      .catch(function () { return [] })
  }
  return fontCatalogPromise
}

// The canvas must draw with the same file the PDF exporter embeds; otherwise the
// preview shows whatever Windows happens to have under a similar family name.
const faceStyles = new Set()
function ensureFontFace(font) {
  if (!font || !font.installed) return null
  const id = 'ls-face-' + font.id
  if (!faceStyles.has(id) && !document.getElementById(id)) {
    const weights = font.weights && font.weights.length ? font.weights : [400]
    const style = document.createElement('style')
    style.id = id
    style.textContent = weights.map(function (weight) {
      return '@font-face{font-family:"' + font.family + '";font-style:normal;font-weight:' + weight + ';font-display:swap;' +
        'src:url("' + BASE + '/font?family=' + encodeURIComponent(font.family) + '&weight=' + weight + '") format("truetype")}'
    }).join('\n')
    document.head.appendChild(style)
    faceStyles.add(id)
  }
  return document.fonts ? document.fonts.load('16px "' + font.family + '"') : null
}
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
  layers: ['M12 3.5l8 4.4-8 4.4-8-4.4z', 'M4 12.6l8 4.4 8-4.4', 'M4 16.9l8 4.4 8-4.4'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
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
  import: ['M12 3v10', 'M8 9l4 4 4-4', 'M5 14v5h14v-5'],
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
  // CJK line-start punctuation: pull a closing mark back onto the previous line
  // instead of letting it open the next one. Widths stay advisory; SVG/PDF align
  // with the final line content.
  const closing = '，。、；：！？）》」』】〕…—%”’'
  for (let i = 1; i < lines.length; i++) {
    while (lines[i].text && closing.indexOf(lines[i].text.charAt(0)) >= 0) {
      lines[i - 1].text += lines[i].text.charAt(0)
      lines[i].text = lines[i].text.slice(1)
    }
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
  return lines
}

function textHeightMm(el) {
  const lines = wrapText(el)
  const lineMm = el.fontSize * MM_PER_PT * el.lineHeight
  return Math.max(el.fontSize * MM_PER_PT, lines.length * lineMm)
}

function boxOf(el) {
  const h = el.type === 'text' && el.autoHeight !== false ? textHeightMm(el) : el.h
  return { x: el.x, y: el.y, w: el.w, h: h }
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

function panelWidth(key, fallback, min, max) {
  try {
    const value = Number(window.localStorage.getItem(key))
    return Number.isFinite(value) && value > 0 ? clamp(value, min, max) : fallback
  } catch (error) {
    return fallback
  }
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

const PT_PER_MM = 72 / 25.4
const pdfFontCache = new Map()
let pdfImporter = null

function parseHexColor(hex) {
  if (!hex || typeof hex !== 'string') return null
  const s = hex.trim()
  if (!s || s === 'none' || s === 'transparent') return null
  if (s.charAt(0) === '#') {
    if (s.length === 4) return { r: parseInt(s.charAt(1) + s.charAt(1), 16), g: parseInt(s.charAt(2) + s.charAt(2), 16), b: parseInt(s.charAt(3) + s.charAt(3), 16) }
    if (s.length >= 7) return { r: parseInt(s.slice(1, 3), 16), g: parseInt(s.slice(3, 5), 16), b: parseInt(s.slice(5, 7), 16) }
  }
  const m = s.match(/rgba?\(([^)]+)\)/)
  if (m) {
    const parts = m[1].split(',').map(function (x) { return Number(x) })
    return { r: parts[0], g: parts[1], b: parts[2] }
  }
  return null
}

function pdfColor(hex, useCmyk) {
  const c = parseHexColor(hex)
  if (!c) return null
  const r = c.r / 255
  const g = c.g / 255
  const b = c.b / 255
  if (!useCmyk) return PDFLib.rgb(r, g, b)
  // Naive but predictable CMYK: pure black becomes 100K, no rich black.
  const k = 1 - Math.max(r, g, b)
  if (k >= 0.999) return PDFLib.cmyk(0, 0, 0, 1)
  const d = 1 - k
  return PDFLib.cmyk((1 - r - k) / d, (1 - g - k) / d, (1 - b - k) / d, k)
}

function fontBytes(family, weight) {
  const key = String(family || 'Alibaba PuHuiTi') + '|' + String(weight || 400)
  if (pdfFontCache.has(key)) return pdfFontCache.get(key)
  const url = BASE + '/font?family=' + encodeURIComponent(family || 'Alibaba PuHuiTi') + '&weight=' + encodeURIComponent(String(weight || 400))
  const promise = fetch(url).then(function (res) {
    if (!res.ok) throw new Error('本机没有可嵌入的字体：' + (family || 'Alibaba PuHuiTi'))
    // CJK faces come back with x-font-subset: 0 — pdf-lib must embed them whole.
    const subset = res.headers.get('x-font-subset') !== '0'
    return res.arrayBuffer().then(function (buf) { return { buf: buf, subset: subset } })
  })
  pdfFontCache.set(key, promise)
  return promise
}

async function pdfFontFor(pdf, cache, family, weight) {
  const key = String(family || '') + '|' + String(weight || 400)
  if (cache.has(key)) return cache.get(key)
  const promise = (async function () {
    let file
    try {
      file = await fontBytes(family, weight)
    } catch (error) {
      file = await fontBytes('Alibaba PuHuiTi', 400)
    }
    return pdf.embedFont(new Uint8Array(file.buf), { subset: file.subset })
  })()
  cache.set(key, promise)
  return promise
}

async function imageDataUrlForPdf(src, wmm, hmm, fit) {
  const res = await fetch(src)
  const blob = await res.blob()
  const bitmap = await createImageBitmap(blob)
  // Large-format pages: never build a canvas larger than the source bitmap,
  // and keep the long edge under 2800 px. Export stays inside the 25 s render
  // budget and the PDF stops carrying upsampled pixels it never had.
  const sheetMm = Math.max(wmm, hmm) || 1
  const srcLong = Math.max(bitmap.width, bitmap.height) || 1
  const dpi = Math.min(300, 2800 / (sheetMm / 25.4), srcLong / (sheetMm / 25.4))
  const dw = Math.max(1, Math.round(wmm / 25.4 * dpi))
  const dh = Math.max(1, Math.round(hmm / 25.4 * dpi))
  const canvas = document.createElement('canvas')
  canvas.width = dw
  canvas.height = dh
  const ctx = canvas.getContext('2d')
  const iw = bitmap.width
  const ih = bitmap.height
  if (fit === 'fill') {
    ctx.drawImage(bitmap, 0, 0, dw, dh)
  } else {
    const scale = fit === 'contain' ? Math.min(dw / iw, dh / ih) : Math.max(dw / iw, dh / ih)
    const rw = iw * scale
    const rh = ih * scale
    ctx.drawImage(bitmap, (dw - rw) / 2, (dh - rh) / 2, rw, rh)
  }
  // The codec decides how fast the export is: pdf-lib embeds JPEG bytes
  // verbatim, while PNG has to be inflated and re-deflated. Transparency is
  // the exception — flattening a logo into a white box is worse than slow.
  if (bitmapHasAlpha(bitmap)) return { data: canvas.toDataURL('image/png'), alpha: true }
  return { data: canvas.toDataURL('image/jpeg', 0.96), alpha: false }
}

function bitmapHasAlpha(bitmap) {
  // A 48 px thumbnail is enough: cut-outs and logos always lose whole regions.
  const probe = document.createElement('canvas')
  probe.width = 48
  probe.height = 48
  const ctx = probe.getContext('2d')
  ctx.clearRect(0, 0, 48, 48)
  ctx.drawImage(bitmap, 0, 0, 48, 48)
  const px = ctx.getImageData(0, 0, 48, 48).data
  for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true
  return false
}

function bytesToBase64(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    const sub = bytes.subarray(i, i + chunk)
    binary += String.fromCharCode.apply(null, sub)
  }
  return btoa(binary)
}

function xmlEscape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function svgNum(n) {
  return String(Math.round(n * 1000) / 1000)
}

async function buildSvgString(d, board, options) {
  options = options || {}
  const elements = d.elements.filter(function (el) { return el.board === board.id && !el.hidden })
  const width = board.width
  const height = board.height
  const attrs = [
    'xmlns="http://www.w3.org/2000/svg"',
    'xmlns:xlink="http://www.w3.org/1999/xlink"',
    'viewBox="0 0 ' + svgNum(width) + ' ' + svgNum(height) + '"',
  ]
  if (options.pixelWidth && options.pixelHeight) {
    attrs.push('width="' + Math.round(options.pixelWidth) + '"')
    attrs.push('height="' + Math.round(options.pixelHeight) + '"')
  } else {
    attrs.push('width="' + svgNum(width) + 'mm"')
    attrs.push('height="' + svgNum(height) + 'mm"')
  }
  const parts = ['<svg ' + attrs.join(' ') + '>']
  parts.push('<rect x="0" y="0" width="' + svgNum(width) + '" height="' + svgNum(height) + '" fill="' + xmlEscape(d.background || '#ffffff') + '"/>')

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i]
    let opacity = el.opacity == null ? 1 : el.opacity
    const cx = el.x + el.w / 2
    const cy = el.y + (el.type === 'text' && el.autoHeight !== false ? textHeightMm(el) : el.h) / 2
    const common = ' opacity="' + svgNum(opacity) + '"' + (el.rotation ? ' transform="rotate(' + svgNum(el.rotation) + ' ' + svgNum(cx) + ' ' + svgNum(cy) + ')"' : '')

    if (el.type === 'text') {
      if (!el.text) continue
      const fontMm = el.fontSize * MM_PER_PT
      const lh = fontMm * el.lineHeight
      const anchorX = el.align === 'center' ? el.x + el.w / 2 : el.align === 'right' ? el.x + el.w : el.x
      const lines = Array.isArray(el.lines) && el.lines.length ? el.lines : wrapText(el).map(function (line) { return line.text })
      const textAttrs = [
        'fill="' + xmlEscape(el.color || '#111111') + '"',
        'font-family="' + xmlEscape(el.fontFamily || 'sans-serif') + '"',
        'font-size="' + svgNum(fontMm) + '"',
        'font-weight="' + svgNum(el.fontWeight || 400) + '"',
        'text-anchor="' + (el.align === 'center' ? 'middle' : el.align === 'right' ? 'end' : 'start') + '"',
        'style="white-space:pre"',
      ]
      if (el.letterSpacing) textAttrs.push('letter-spacing="' + svgNum(el.letterSpacing * fontMm) + '"')
      parts.push('<text ' + textAttrs.join(' ') + common + '>')
      lines.forEach(function (line, index) {
        parts.push('<tspan x="' + svgNum(anchorX) + '" y="' + svgNum(el.y + fontMm * 0.86 + index * lh) + '">' + xmlEscape(line) + '</tspan>')
      })
      parts.push('</text>')
      continue
    }

    if (el.type === 'rect') {
      parts.push('<rect x="' + svgNum(el.x) + '" y="' + svgNum(el.y) + '" width="' + svgNum(el.w) + '" height="' + svgNum(el.h) + '"' +
        (el.radius ? ' rx="' + svgNum(el.radius) + '"' : '') +
        ' fill="' + xmlEscape(el.fill === 'none' ? 'none' : (el.fill || '#111111')) + '"' +
        (el.stroke && el.stroke !== 'none' ? ' stroke="' + xmlEscape(el.stroke) + '" stroke-width="' + svgNum(el.strokeWidth || 0) + '"' : '') +
        common + '/>')
      continue
    }

    if (el.type === 'ellipse') {
      parts.push('<ellipse cx="' + svgNum(el.x + el.w / 2) + '" cy="' + svgNum(el.y + el.h / 2) + '" rx="' + svgNum(el.w / 2) + '" ry="' + svgNum(el.h / 2) + '"' +
        ' fill="' + xmlEscape(el.fill === 'none' ? 'none' : (el.fill || '#111111')) + '"' +
        (el.stroke && el.stroke !== 'none' ? ' stroke="' + xmlEscape(el.stroke) + '" stroke-width="' + svgNum(el.strokeWidth || 0) + '"' : '') +
        common + '/>')
      continue
    }

    if (el.type === 'line') {
      parts.push('<line x1="' + svgNum(el.x) + '" y1="' + svgNum(el.y + el.h / 2) + '" x2="' + svgNum(el.x + el.w) + '" y2="' + svgNum(el.y + el.h / 2) + '"' +
        ' stroke="' + xmlEscape(el.stroke || '#111111') + '" stroke-width="' + svgNum(el.strokeWidth || 0.5) + '"' + common + '/>')
      continue
    }

    if (el.type === 'image' && el.src) {
      let href = el.src
      if (options.inlineImages && href.charAt(0) === '/') {
        try { href = await fetchDataUrl(href) } catch (error) { href = el.src }
      }
      const par = el.fit === 'contain' ? 'xMidYMid meet' : el.fit === 'fill' ? 'none' : 'xMidYMid slice'
      parts.push('<image href="' + xmlEscape(href) + '" x="' + svgNum(el.x) + '" y="' + svgNum(el.y) + '" width="' + svgNum(el.w) + '" height="' + svgNum(el.h) +
        '" preserveAspectRatio="' + par + '"' + common + '/>')
    }
  }

  parts.push('</svg>')
  return parts.join('')
}

async function rasterBoard(d, dpi, board) {
  const pxW = Math.max(1, Math.round(board.width / 25.4 * dpi))
  const pxH = Math.max(1, Math.round(board.height / 25.4 * dpi))
  const text = await buildSvgString(d, board, { inlineImages: true, pixelWidth: pxW, pixelHeight: pxH })
  const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text))
  const canvas = document.createElement('canvas')
  canvas.width = pxW
  canvas.height = pxH
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, pxW, pxH)
  return canvas.toDataURL('image/png').split(',')[1]
}

function composeDoc(d) {
  const copy = JSON.parse(JSON.stringify(d))
  copy.elements.forEach(function (el) {
    if (el.type !== 'text') return
    el.lines = wrapText(el).map(function (line) { return line.text })
    if (el.autoHeight !== false) el.h = round(textHeightMm(el), 2)
  })
  return copy
}

async function encodeExport(source, format, dpi, options) {
  const d = composeDoc(source)
  const board = model.activeBoard(d)
  if (format === 'svg') {
    const text = await buildSvgString(d, board, { inlineImages: true })
    return textToBase64(text)
  }
  if (format === 'pdf' || format === 'ai') {
    const bytes = await buildPdf(d, options || {})
    return bytesToBase64(bytes)
  }
  return rasterBoard(d, dpi || d.dpi, board)
}

async function buildPdf(d, options) {
  options = options || {}
  const useCmyk = Boolean(options.cmyk)
  const marks = options.marks !== false
  const pdf = await PDFLib.PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(d.name || 'layout')
  pdf.setAuthor('dsh-adobe')
  pdf.setCreator('dsh-adobe')
  pdf.setProducer('dsh-adobe · PDF-compatible AI export')

  const fontCache = new Map()
  const textEls = d.elements.filter(function (el) { return el.type === 'text' && !el.hidden && el.text })
  for (let i = 0; i < textEls.length; i++) {
    await pdfFontFor(pdf, fontCache, textEls[i].fontFamily, textEls[i].fontWeight)
  }

  for (let bi = 0; bi < d.artboards.length; bi++) {
    const board = d.artboards[bi]
    const elements = d.elements.filter(function (el) { return el.board === board.id })
    const bleed = board.bleed || 0
    const pad = marks ? 5 : 0
    const trimW = board.width
    const trimH = board.height
    const pageWmm = trimW + 2 * (bleed + pad)
    const pageHmm = trimH + 2 * (bleed + pad)
    const page = pdf.addPage([pageWmm * PT_PER_MM, pageHmm * PT_PER_MM])
    const x0 = (bleed + pad) * PT_PER_MM
    const y0 = (bleed + pad) * PT_PER_MM
    page.setMediaBox(0, 0, pageWmm * PT_PER_MM, pageHmm * PT_PER_MM)
    page.setBleedBox(x0 - bleed * PT_PER_MM, y0 - bleed * PT_PER_MM, (trimW + 2 * bleed) * PT_PER_MM, (trimH + 2 * bleed) * PT_PER_MM)
    page.setTrimBox(x0, y0, trimW * PT_PER_MM, trimH * PT_PER_MM)

    function px(mm) { return x0 + mm * PT_PER_MM }
    function py(mm) { return y0 + (trimH - mm) * PT_PER_MM }

    const bg = pdfColor(d.background, useCmyk)
    if (bg) {
      page.drawRectangle({
        x: x0 - bleed * PT_PER_MM, y: y0 - bleed * PT_PER_MM,
        width: (trimW + 2 * bleed) * PT_PER_MM, height: (trimH + 2 * bleed) * PT_PER_MM,
        color: bg,
      })
    }

    function withRotation(el, draw) {
      if (!el.rotation) { draw(); return }
      const cx = px(el.x + el.w / 2)
      const hh = el.type === 'text' && el.autoHeight !== false ? textHeightMm(el) : el.h
      const cy = py(el.y + hh / 2)
      page.pushOperators(PDFLib.pushGraphicsState(), PDFLib.translate(cx, cy), PDFLib.rotateDegrees(-el.rotation), PDFLib.translate(-cx, -cy))
      draw()
      page.pushOperators(PDFLib.popGraphicsState())
    }

    for (let i = 0; i < elements.length; i++) {
      const el = elements[i]
      if (el.hidden) continue
      const opacity = el.opacity == null ? 1 : el.opacity

      if (el.type === 'text') {
        if (!el.text) continue
        const font = await pdfFontFor(pdf, fontCache, el.fontFamily, el.fontWeight)
        const size = el.fontSize
        const spacing = (el.letterSpacing || 0) * size
        const lines = Array.isArray(el.lines) && el.lines.length ? el.lines.map(function (text) { return { text: text } }) : wrapText(el)
        const lhMm = size * MM_PER_PT * el.lineHeight
        const color = pdfColor(el.color, useCmyk)
        withRotation(el, function () {
          lines.forEach(function (line, index) {
            if (!line.text) return
            if (!spacing) {
              const width = font.widthOfTextAtSize(line.text, size)
              const leftMm = el.align === 'center' ? el.x + (el.w - width / PT_PER_MM) / 2 : el.align === 'right' ? el.x + el.w - width / PT_PER_MM : el.x
              const baseline = el.y + index * lhMm + size * MM_PER_PT * 0.86
              page.drawText(line.text, { x: px(leftMm), y: py(baseline), size: size, font: font, color: color, opacity: opacity })
            } else {
              const chars = Array.from(line.text)
              let total = 0
              chars.forEach(function (ch) { total += font.widthOfTextAtSize(ch, size) })
              total += spacing * Math.max(0, chars.length - 1)
              const leftMm = el.align === 'center' ? el.x + (el.w - total / PT_PER_MM) / 2 : el.align === 'right' ? el.x + el.w - total / PT_PER_MM : el.x
              const baseline = el.y + index * lhMm + size * MM_PER_PT * 0.86
              let cursor = px(leftMm)
              chars.forEach(function (ch) {
                page.drawText(ch, { x: cursor, y: py(baseline), size: size, font: font, color: color, opacity: opacity })
                cursor += font.widthOfTextAtSize(ch, size) + spacing
              })
            }
          })
        })
        continue
      }

      if (el.type === 'rect') {
        const fill = pdfColor(el.fill, useCmyk)
        const stroke = el.stroke && el.stroke !== 'none' ? pdfColor(el.stroke, useCmyk) : null
        withRotation(el, function () {
          page.drawRectangle({
            x: px(el.x), y: py(el.y + el.h), width: el.w * PT_PER_MM, height: el.h * PT_PER_MM,
            color: fill || undefined, opacity: fill ? opacity : undefined,
            borderColor: stroke || undefined, borderWidth: stroke ? el.strokeWidth * PT_PER_MM : undefined,
            borderOpacity: stroke ? opacity : undefined,
          })
        })
        continue
      }

      if (el.type === 'ellipse') {
        const fill = pdfColor(el.fill, useCmyk)
        const stroke = el.stroke && el.stroke !== 'none' ? pdfColor(el.stroke, useCmyk) : null
        withRotation(el, function () {
          page.drawEllipse({
            x: px(el.x + el.w / 2), y: py(el.y + el.h / 2),
            xScale: el.w / 2 * PT_PER_MM, yScale: el.h / 2 * PT_PER_MM,
            color: fill || undefined, opacity: fill ? opacity : undefined,
            borderColor: stroke || undefined, borderWidth: stroke ? el.strokeWidth * PT_PER_MM : undefined,
          })
        })
        continue
      }

      if (el.type === 'line') {
        const color = pdfColor(el.stroke, useCmyk)
        withRotation(el, function () {
          page.drawLine({
            start: { x: px(el.x), y: py(el.y + el.h / 2) },
            end: { x: px(el.x + el.w), y: py(el.y + el.h / 2) },
            thickness: (el.strokeWidth || 0.5) * PT_PER_MM,
            color: color || PDFLib.rgb(0, 0, 0), opacity: opacity,
          })
        })
        continue
      }

      if (el.type === 'image' && el.src) {
        try {
          const file = await imageDataUrlForPdf(el.src, el.w, el.h, el.fit)
          const image = file.alpha ? await pdf.embedPng(file.data) : await pdf.embedJpg(file.data)
          withRotation(el, function () {
            page.drawImage(image, { x: px(el.x), y: py(el.y + el.h), width: el.w * PT_PER_MM, height: el.h * PT_PER_MM, opacity: opacity })
          })
        } catch (error) {
          // A broken asset must not abort the whole export.
        }
        continue
      }
    }

    if (marks) {
      const markColor = useCmyk ? PDFLib.cmyk(1, 1, 1, 1) : PDFLib.rgb(0, 0, 0)
      const len = 4 * PT_PER_MM
      const t = 0.25
      const L = x0
      const R = x0 + trimW * PT_PER_MM
      const B = y0
      const T = y0 + trimH * PT_PER_MM
      page.drawLine({ start: { x: L - len, y: T }, end: { x: L, y: T }, thickness: t, color: markColor })
      page.drawLine({ start: { x: L, y: T }, end: { x: L, y: T + len }, thickness: t, color: markColor })
      page.drawLine({ start: { x: R, y: T }, end: { x: R + len, y: T }, thickness: t, color: markColor })
      page.drawLine({ start: { x: R, y: T }, end: { x: R, y: T + len }, thickness: t, color: markColor })
      page.drawLine({ start: { x: L - len, y: B }, end: { x: L, y: B }, thickness: t, color: markColor })
      page.drawLine({ start: { x: L, y: B }, end: { x: L, y: B - len }, thickness: t, color: markColor })
      page.drawLine({ start: { x: R, y: B }, end: { x: R + len, y: B }, thickness: t, color: markColor })
      page.drawLine({ start: { x: R, y: B }, end: { x: R, y: B - len }, thickness: t, color: markColor })
    }
  }

  return await pdf.save()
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
      disabled: Boolean(props.disabled),
      step: props.step || 0.5,
      onChange: function (e) { props.onChange(Number(e.target.value)) },
      onBlur: function () { props.onCommit() },
      onKeyDown: function (e) { if (e.key === 'Enter') e.currentTarget.blur() },
    }))
}

function FontPicker(props) {
  const fonts = props.fonts || []
  const value = props.value
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [, setFaceTick] = useState(0)
  const wrapRef = useRef(null)

  useEffect(function () {
    if (!open) return
    function onDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    function onKey(event) { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return function () {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const usable = fonts.filter(function (f) { return f.installed })
  const source = usable.length ? usable : FONTS.map(function (family) { return { id: family, family: family, label: family, group: '系统字体' } })
  const current = fonts.find(function (f) { return f.family === value })
  const q = query.trim().toLowerCase()
  const rows = source.filter(function (f) {
    if (!q) return true
    return (f.family + ' ' + (f.label || '') + ' ' + (f.group || '') + ' ' + (f.note || '')).toLowerCase().indexOf(q) >= 0
  })
  const groups = []
  for (const row of rows) if (groups.indexOf(row.group) < 0) groups.push(row.group)

  function preview(font) {
    if (!font || !font.installed) return
    const promise = ensureFontFace(font)
    if (promise && promise.then) promise.then(function () { setFaceTick(function (n) { return n + 1 }) }).catch(function () {})
  }

  const list = []
  for (const group of groups) {
    list.push(h('div', { key: 'g-' + group, className: 'ls-fontgroup' }, group))
    for (const font of rows) {
      if (font.group !== group) continue
      const latin = String(font.group || '').indexOf('英文') >= 0 || font.family === 'Bebas Neue' || font.family === 'IBM Plex Mono'
      list.push(h('button', {
        key: font.id || font.family,
        type: 'button',
        className: 'ls-fontrow',
        'data-on': font.family === value ? '1' : '0',
        style: font.installed ? { fontFamily: '"' + font.family + '", sans-serif' } : null,
        onMouseEnter: function () { preview(font) },
        onFocus: function () { preview(font) },
        onClick: function () {
          props.onPick(font.family)
          setOpen(false)
          setQuery('')
        },
      },
        h('span', { className: 'ls-fontrow-name' }, font.label || font.family),
        h('span', { className: 'ls-fontrow-sample' }, latin ? 'Gateway 01' : '一个入口 Aa'),
        font.license ? h('span', { className: 'ls-fontrow-lic' }, font.license) : null))
    }
  }

  return h('div', { className: 'ls-fontwrap', ref: wrapRef },
    h('button', {
      type: 'button',
      className: 'ls-fontbtn',
      title: current ? current.family + (current.license ? ' · ' + current.license : '') : value,
      onClick: function () { setOpen(!open); preview(current) },
    },
      h('span', {
        className: 'ls-fontbtn-name',
        style: current && current.installed ? { fontFamily: '"' + current.family + '", sans-serif' } : null,
      }, current ? current.label || current.family : value),
      h('span', { className: 'ls-fontbtn-meta' }, current ? current.family : ''),
      h(Icon, { name: 'down' })),
    open ? h('div', { className: 'ls-fontpop' },
      h('input', {
        className: 'ls-fontsearch',
        placeholder: '搜索字体名 / 分类',
        value: query,
        autoFocus: true,
        onChange: function (e) { setQuery(e.target.value) },
      }),
      h('div', { className: 'ls-fontlist' }, list),
      h('div', { className: 'ls-foothint' }, '本机开源字体库 · 行尾为许可，商用请自行确认'))
      : null)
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
  const [menuOpen, setMenuOpen] = useState(false)
  const [marks, setMarks] = useState(true)
  const [leftWidth, setLeftWidth] = useState(function () { return panelWidth('dsh-adobe-left-w', 184, 120, 360) })
  const [rightWidth, setRightWidth] = useState(function () { return panelWidth('dsh-adobe-right-w', 248, 180, 420) })
  const [fonts, setFonts] = useState([])
  const [layersOpen, setLayersOpen] = useState(false)
  const [sheetH, setSheetH] = useState(46)
  const leftWidthRef = useRef(leftWidth)
  const rightWidthRef = useRef(rightWidth)
  const rootRef = useRef(null)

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
  const zoomAutoRef = useRef(true)
  const toastTimer = useRef(null)
  const creatingRef = useRef(null)

  useEffect(function () {
    let alive = true
    loadFontCatalog().then(function (list) { if (alive) setFonts(list) })
    return function () { alive = false }
  }, [])

  // Load the webfont for every family the document actually draws with, so the
  // canvas shows the same face the exporter will embed.
  useEffect(function () {
    if (!fonts.length || !doc) return
    const used = {}
    for (const el of doc.elements) if (el.type === 'text' && el.fontFamily) used[el.fontFamily] = true
    for (const font of fonts) if (used[font.family]) ensureFontFace(font)
  }, [doc, fonts])

  function setDoc(next) {
    docRef.current = next
    setDocState(next)
  }

  function setTool(t) {
    toolRef.current = t
    setToolState(t)
  }

  // auto=true means "the fit calculation owns the zoom"; any manual zoom hands
  // control back to the user so a resize will not fight them.
  function setZoom(z, auto) {
    const next = clamp(z, 0.02, 5)
    if (!auto) zoomAutoRef.current = false
    zoomRef.current = next
    setZoomState(next)
  }

  function notify(message, tone) {
    setToast({ message: message, tone: tone || 'ok' })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(function () { setToast(null) }, 4200)
  }

  function startPanelResize(side, event) {
    if (event.button !== 0) return
    event.preventDefault()
    const startX = event.clientX
    const start = side === 'left' ? leftWidthRef.current : rightWidthRef.current
    const move = function (ev) {
      const dx = ev.clientX - startX
      const rootW = rootRef.current ? rootRef.current.clientWidth : 1200
      const other = side === 'left' ? rightWidthRef.current : leftWidthRef.current
      const min = side === 'left' ? 120 : 180
      const max = side === 'left' ? Math.min(360, rootW - other - 240) : Math.min(420, rootW - other - 240)
      const next = clamp(side === 'left' ? start + dx : start - dx, min, Math.max(min, max))
      if (side === 'left') { leftWidthRef.current = next; setLeftWidth(next) } else { rightWidthRef.current = next; setRightWidth(next) }
      try { window.localStorage.setItem(side === 'left' ? 'dsh-adobe-left-w' : 'dsh-adobe-right-w', String(Math.round(next))) } catch (error) { /* private mode */ }
    }
    const up = function () {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  // Dragging the grip on the inspector resizes the bottom sheet in the narrow
  // layout; the value is a percentage of the body height so it survives resizes.
  function startSheetResize(event) {
    event.preventDefault()
    const body = rootRef.current && rootRef.current.querySelector('.ls-body')
    if (!body) return
    const rect = body.getBoundingClientRect()
    function move(e) {
      const pct = ((rect.bottom - e.clientY) / rect.height) * 100
      setSheetH(Math.round(Math.min(86, Math.max(18, pct))))
    }
    function up() {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  function resetPanels() {
    leftWidthRef.current = 184
    rightWidthRef.current = 248
    setLeftWidth(184)
    setRightWidth(248)
    try {
      window.localStorage.setItem('dsh-adobe-left-w', '184')
      window.localStorage.setItem('dsh-adobe-right-w', '248')
    } catch (error) { /* private mode */ }
  }

  const fit = useCallback(function () {
    const stage = stageRef.current
    const d = docRef.current
    if (!stage || !d) return
    const board = model.activeBoard(d)
    const aw = board.width * PX_PER_MM
    const ah = board.height * PX_PER_MM
    // A sidebar is narrow: keep enough breathing room without wasting it all on
    // margins that were sized for a full-window canvas.
    const padX = stage.clientWidth < 520 ? 88 : 128
    const padY = stage.clientHeight < 420 ? 80 : 128
    const z = Math.min((stage.clientWidth - padX) / aw, (stage.clientHeight - padY) / ah, 1.2)
    setZoom(Math.max(0.02, z), true)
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
        // The always-on exporter controller handles render requests.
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
    if (!doc) return
    const timer = setTimeout(function () { fit() }, 30)
    return function () { clearTimeout(timer) }
  }, [doc && doc.activeBoard, fit])

  // The panel gets resized all the time (sidebar drag, sheet drag, window
  // snap). Keep the artboard fitted until the user zooms by hand.
  useEffect(function () {
    const stage = stageRef.current
    if (!doc || !stage || typeof ResizeObserver === 'undefined') return
    let timer = null
    const ro = new ResizeObserver(function () {
      if (!zoomAutoRef.current) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(function () { fit() }, 90)
    })
    ro.observe(stage)
    return function () { if (timer) clearTimeout(timer); ro.disconnect() }
  }, [doc, fit])

  // Ctrl/⌘ + wheel zooms at the pointer; a plain wheel keeps scrolling.
  useEffect(function () {
    const stage = stageRef.current
    if (!stage) return
    function onWheel(event) {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const rect = stage.getBoundingClientRect()
      const oldZoom = zoomRef.current
      const next = clamp(oldZoom * Math.exp(-event.deltaY * 0.0015), 0.05, 5)
      if (Math.abs(next - oldZoom) < 0.0001) return
      const mx = event.clientX - rect.left
      const my = event.clientY - rect.top
      const sx = stage.scrollLeft
      const sy = stage.scrollTop
      setZoom(next)
      requestAnimationFrame(function () {
        stage.scrollLeft = (sx + mx) * (next / oldZoom) - mx
        stage.scrollTop = (sy + my) * (next / oldZoom) - my
      })
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return function () { stage.removeEventListener('wheel', onWheel) }
  }, [doc])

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
        setLayersOpen(false)
        if (sel.length) commandOnly([{ type: 'selection.set', ids: [] }])
      } else if (!mod && !e.altKey && e.key.length === 1) {
        // The tooltips advertise these letters, so they have to work.
        const shortcut = { v: 'select', t: 'text', r: 'rect', o: 'ellipse', l: 'line' }[e.key.toLowerCase()]
        if (shortcut) { e.preventDefault(); setTool(shortcut); return }
        if (e.key.toLowerCase() === 'i' && fileRef.current) { e.preventDefault(); fileRef.current.click(); return }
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
    const board = model.activeBoard(d)
    const elements = d.elements.filter(function (el) { return el.board === board.id })
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i]
      if (el.hidden || el.locked) continue
      const box = boxOf(el)
      if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) return el
    }
    return null
  }

  function snapTargets(exclude) {
    const d = docRef.current
    const a = model.activeBoard(d)
    const xs = [0, a.margin, a.width - a.margin, a.width / 2, a.width, a.bleed, a.width - a.bleed]
    const ys = [0, a.margin, a.height - a.margin, a.height / 2, a.height, a.bleed, a.height - a.bleed]
    d.elements.forEach(function (el) {
      if (el.board !== a.id) return
      if (exclude.indexOf(el.id) >= 0 || el.hidden) return
      const box = boxOf(el)
      xs.push(box.x, box.x + box.w / 2, box.x + box.w)
      ys.push(box.y, box.y + box.h / 2, box.y + box.h)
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
      const box = boxOf(el)
      return { id: el.id, x: box.x, y: box.y, w: box.w, h: box.h }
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
      orig: { x: el.x, y: el.y, w: el.w, h: boxOf(el).h },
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

  async function importPdfFile(file) {
    try {
      const buf = await file.arrayBuffer()
      const head = new TextDecoder().decode(new Uint8Array(buf, 0, 5))
      if (head.indexOf('%PDF') !== 0) throw new Error('这不是 PDF 兼容的 .ai。用 Illustrator 另存时勾选 Create PDF Compatible File。')
      if (!pdfImporter) pdfImporter = createPdfImporter({ PDFLibLike: pdfjsLib, workerSource: PDF_WORKER_SOURCE })
      const out = await pdfImporter.renderFirstPage(buf, { dpi: 200 })
      const asset = await post('/asset', { base64: out.pngDataUrl })
      if (!asset.ok) throw new Error(asset.error || '素材保存失败')
      const d = docRef.current
      const board = model.activeBoard(d)
      let w = out.widthMm
      let h = out.heightMm
      const maxW = Math.max(10, board.width - 2 * board.margin)
      const maxH = Math.max(10, board.height - 2 * board.margin)
      const scale = Math.min(1, maxW / w, maxH / h)
      w = round(w * scale, 2)
      h = round(h * scale, 2)
      commit([{ type: 'element.add', element: {
        type: 'image', src: asset.url, x: round((board.width - w) / 2, 2), y: round((board.height - h) / 2, 2),
        w: w, h: h, fit: 'contain', board: board.id, name: file.name,
      } }])
      notify('已置入「' + file.name + '」第 1 页' + (out.pageCount > 1 ? '（共 ' + out.pageCount + ' 页）' : ''))
    } catch (error) {
      notify('置入失败：' + (error && error.message || error), 'err')
    }
  }

  function addImageFile(file) {
    const name = String(file.name || '').toLowerCase()
    if (name.slice(-3) === '.ai' || name.slice(-4) === '.pdf' || file.type === 'application/pdf') {
      importPdfFile(file)
      return
    }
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
            type: 'image', src: res.url, x: (model.activeBoard(docRef.current).width - w) / 2,
            y: (model.activeBoard(docRef.current).height - h) / 2, w: w, h: h,
            board: model.activeBoard(docRef.current).id,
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
    applyLocal(function (next) { Object.assign(model.activeBoard(next), patch) })
  }

  function commitDoc(keys) {
    const d = docRef.current
    const board = model.activeBoard(d)
    const patch = {}
    keys.forEach(function (key) { patch[key] = board[key] })
    commit([{ type: 'doc.update', patch: { artboard: patch } }])
  }

  function editBoard(patch) {
    applyLocal(function (next) { Object.assign(model.activeBoard(next), patch) })
  }

  function commitBoard(keys) {
    const b = model.activeBoard(docRef.current)
    const patch = {}
    keys.forEach(function (key) { patch[key] = b[key] })
    commit([{ type: 'artboard.update', id: b.id, patch: patch }])
  }

  function addBoard() {
    const d = docRef.current
    const board = model.activeBoard(d)
    commit([{ type: 'artboard.add', artboard: { name: '画板 ' + (d.artboards.length + 1), width: board.width, height: board.height, bleed: board.bleed, margin: board.margin } }])
  }

  function duplicateBoard() {
    const d = docRef.current
    const board = model.activeBoard(d)
    const id = 'b' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5)
    const commands = [{ type: 'artboard.add', artboard: { id: id, name: board.name + ' 副本', width: board.width, height: board.height, bleed: board.bleed, margin: board.margin } }]
    d.elements.filter(function (el) { return el.board === board.id }).forEach(function (el) {
      const copy = JSON.parse(JSON.stringify(el))
      delete copy.id
      copy.board = id
      commands.push({ type: 'element.add', element: copy })
    })
    commit(commands)
  }

  function removeBoard() {
    const d = docRef.current
    const board = model.activeBoard(d)
    if (d.artboards.length <= 1) { notify('至少保留一个画板', 'err'); return }
    commit([{ type: 'artboard.remove', id: board.id }])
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

  async function exportAs(format, options) {
    if (busy) return
    setBusy(true)
    setMenuOpen(false)
    try {
      const d = docRef.current
      const base64 = await encodeExport(d, format, d.dpi, options || {})
      const res = await post('/save', { format: format, base64: base64, name: d.name })
      if (!res.ok) throw new Error(res.error || '保存失败')
      notify('已导出 ' + res.path)
      const mime = format === 'png' ? 'image/png' : format === 'svg' ? 'image/svg+xml' : 'application/pdf'
      const a = document.createElement('a')
      a.href = 'data:' + mime + ';base64,' + base64
      a.download = res.name || ('layout.' + (format === 'ai' ? 'ai' : format))
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (error) {
      notify('导出失败：' + error.message, 'err')
    } finally {
      setBusy(false)
    }
  }

  if (!doc) {
    return h('div', { className: 'ls-root' }, h('div', { className: 'ls-empty' }, '正在读取版面…'))
  }

  const board = model.activeBoard(doc)
  const boardId = board.id
  const elements = doc.elements.filter(function (el) { return el.board === boardId })
  const aw = board.width
  const ah = board.height
  const k = PX_PER_MM * zoom
  const sel = doc.selection || []
  const selected = elements.filter(function (el) { return sel.indexOf(el.id) >= 0 })
  const single = selected.length === 1 ? selected[0] : null

  let selBox = null
  if (selected.length) {
    selBox = selected.reduce(function (acc, el) {
      const box = boxOf(el)
      return { x: Math.min(acc.x, box.x), y: Math.min(acc.y, box.y), r: Math.max(acc.r, box.x + box.w), b: Math.max(acc.b, box.y + box.h) }
    }, (function () { const b = boxOf(selected[0]); return { x: b.x, y: b.y, r: b.x + b.w, b: b.y + b.h } })())
  }

  const singleBox = single ? boxOf(single) : null
  const overflowing = Boolean(single && single.type === 'text' && single.autoHeight === false && textHeightMm(single) > single.h + 0.2)
  const handles = single ? (single.type === 'text' && single.autoHeight !== false ? [
    ['e', 1, 0.5], ['w', 0, 0.5],
  ] : [
    ['nw', 0, 0], ['n', 0.5, 0], ['ne', 1, 0], ['e', 1, 0.5],
    ['se', 1, 1], ['s', 0.5, 1], ['sw', 0, 1], ['w', 0, 0.5],
  ]) : []
  const layers = elements.slice().reverse()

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
      h('button', { className: 'ls-btn ls-zoom-preset', onClick: fit, title: '适应窗口' }, '适应'),
      h('button', { className: 'ls-btn ls-zoom-preset', onClick: function () { setZoom(1) }, title: '100%' }, '100%')),
    h('div', { className: 'ls-export' },
      h('button', { className: 'ls-btn ls-primary', disabled: busy, onClick: function () { setMenuOpen(!menuOpen) } }, busy ? '导出中…' : '导出'),
      menuOpen ? h('div', { className: 'ls-menu' },
        h('button', { className: 'ls-menu-item', onClick: function () { exportAs('png', {}) } }, 'PNG', h('span', null, '当前画板 · 300dpi')),
        h('button', { className: 'ls-menu-item', onClick: function () { exportAs('svg', {}) } }, 'SVG', h('span', null, '当前画板 · 矢量')),
        h('button', { className: 'ls-menu-item', onClick: function () { exportAs('pdf', { cmyk: false, marks: marks }) } }, 'PDF', h('span', null, '全部画板 · RGB')),
        h('button', { className: 'ls-menu-item', onClick: function () { exportAs('pdf', { cmyk: true, marks: marks }) } }, 'PDF', h('span', null, '全部画板 · CMYK')),
        h('button', { className: 'ls-menu-item', onClick: function () { exportAs('ai', { cmyk: true, marks: marks }) } }, 'AI', h('span', null, '全部画板 · PDF 兼容')),
        h('label', { className: 'ls-menu-check' },
          h('input', { type: 'checkbox', checked: marks, onChange: function (e) { setMarks(e.target.checked) } }),
          '裁切线 + 出血'),
        h('div', { className: 'ls-menu-note' }, 'AI 是 PDF 兼容文件，Illustrator 直接打开；文字保留为文字，不是原生 AI 图层。')) : null))

  const toolbar = h('div', { className: 'ls-toolbar' },
    h('button', {
      className: 'ls-tool ls-layers-toggle',
      'data-on': layersOpen ? '1' : '0',
      title: '图层（窄栏下用抽屉展示）',
      onClick: function () { setLayersOpen(!layersOpen) },
    }, h(Icon, { name: 'layers' })),
    h('span', { className: 'ls-sep ls-layers-toggle' }),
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
    h('button', { className: 'ls-tool', title: '置入 .ai / .pdf 参考图（第 1 页）', onClick: function () { if (fileRef.current) fileRef.current.click() } }, h(Icon, { name: 'import' })),
    h('span', { className: 'ls-spacer' }),
    h('span', { className: 'ls-chip' }, '300 dpi · CMYK 预览'))

  const layerPanel = h('aside', { className: 'ls-side ls-left' },
    h('div', { className: 'ls-side-head' },
      h('span', null, '图层'),
      h('span', { className: 'ls-spacer' }),
      h('span', { className: 'ls-layer-count' }, String(elements.length)),
      h('button', { className: 'ls-drawer-close', title: '收起图层', onClick: function () { setLayersOpen(false) } }, h(Icon, { name: 'close' }))),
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
      elements.length ? null : h('div', { className: 'ls-hint' }, '这个画板还没有元素。用上方工具画一个，或让 AI 排一版。')))

  const stage = h('div', { className: 'ls-stage', ref: stageRef },
    h('input', { ref: fileRef, type: 'file', accept: '.ai,.pdf,image/*', style: { display: 'none' }, onChange: function (e) { const f = e.target.files && e.target.files[0]; if (f) addImageFile(f); e.target.value = '' } }),
    h('div', { className: 'ls-stage-inner' },
      h('div', { className: 'ls-ruler top', style: { left: 48, top: 24, width: aw * k, height: 18 } }, h(Ruler, { length: aw, k: k, horizontal: true })),
      h('div', { className: 'ls-ruler left', style: { left: 24, top: 48, width: 18, height: ah * k } }, h(Ruler, { length: ah, k: k, horizontal: false })),
      h('div', { className: 'ls-ruler-corner', style: { left: 24, top: 24 } }),
      h('div', {
        className: 'ls-paper',
        ref: paperRef,
        style: { width: aw * k, height: ah * k, background: doc.background },
      },
        h('svg', {
          ref: svgRef,
          width: aw * k,
          height: ah * k,
          viewBox: '0 0 ' + aw + ' ' + ah,
          onPointerDown: onPointerDown,
          onDoubleClick: onDoubleClick,
        },
          elements.map(function (el) { return h(RenderElement, { key: el.id, el: el }) })),
        h('div', { className: 'ls-overlay' },
          showBleed ? h('div', { className: 'ls-bleedbox', style: { left: -board.bleed * k, top: -board.bleed * k, width: (aw + 2 * board.bleed) * k, height: (ah + 2 * board.bleed) * k } }) : null,
          showMargin ? h('div', { className: 'ls-marginbox', style: { left: board.margin * k, top: board.margin * k, width: (aw - 2 * board.margin) * k, height: (ah - 2 * board.margin) * k } }) : null,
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
                left: (singleBox.x + singleBox.w * item[1]) * k,
                top: (singleBox.y + singleBox.h * item[2]) * k,
                cursor: (name === 'n' || name === 's') ? 'ns-resize' : (name === 'e' || name === 'w') ? 'ew-resize' : (name === 'nw' || name === 'se') ? 'nwse-resize' : 'nesw-resize',
              },
              onPointerDown: function (e) { startResize(e, name) },
            })
          }),
          editing ? h('textarea', {
            className: 'ls-texteditor',
            style: {
              left: (single && single.id === editing.id ? singleBox.x : 0) * k,
              top: (single && single.id === editing.id ? singleBox.y : 0) * k,
              width: (single && single.id === editing.id ? singleBox.w : 60) * k,
              height: Math.max(28, (single && single.id === editing.id ? singleBox.h : 20) * k),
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
    h('div', { className: 'ls-group-title' }, h('span', null, '画板 ' + (doc.artboards.findIndex(function (b) { return b.id === board.id }) + 1) + ' / ' + doc.artboards.length), h('span', null, 'mm')),
    h('div', { className: 'ls-field' }, h('label', null, '名称'), h('input', { value: board.name, onChange: function (e) { editBoard({ name: e.target.value }) }, onBlur: function () { commitBoard(['name']) }, onKeyDown: function (e) { if (e.key === 'Enter') e.currentTarget.blur() } })),
    h('div', { className: 'ls-grid2' },
      h(NumField, { label: '宽', value: round(board.width, 1), step: 1, onChange: function (v) { editDoc({ width: v }) }, onCommit: function () { commitDoc(['width']) } }),
      h(NumField, { label: '高', value: round(board.height, 1), step: 1, onChange: function (v) { editDoc({ height: v }) }, onCommit: function () { commitDoc(['height']) } }),
      h(NumField, { label: '出血', value: round(board.bleed, 1), step: 0.5, onChange: function (v) { editDoc({ bleed: v }) }, onCommit: function () { commitDoc(['bleed']) } }),
      h(NumField, { label: '边距', value: round(board.margin, 1), step: 0.5, onChange: function (v) { editDoc({ margin: v }) }, onCommit: function () { commitDoc(['margin']) } })),
    h('div', { className: 'ls-grid2' },
      h('button', { className: 'ls-btn', onClick: duplicateBoard }, '复制画板'),
      h('button', { className: 'ls-btn', onClick: removeBoard }, '删除画板')))

  const geometryGroup = single ? h('div', { className: 'ls-group' },
    h('div', { className: 'ls-group-title' }, h('span', null, '位置与尺寸'), h('span', null, 'mm')),
    h('div', { className: 'ls-grid2' },
      h(NumField, { label: 'X', value: round(single.x, 2), onChange: function (v) { editEl({ x: v }) }, onCommit: function () { commitEl(['x']) } }),
      h(NumField, { label: 'Y', value: round(single.y, 2), onChange: function (v) { editEl({ y: v }) }, onCommit: function () { commitEl(['y']) } }),
      h(NumField, { label: '宽', value: round(single.w, 2), onChange: function (v) { editEl({ w: v }) }, onCommit: function () { commitEl(['w']) } }),
      h(NumField, { label: '高', value: round(single.type === 'text' && single.autoHeight !== false ? textHeightMm(single) : single.h, 2), disabled: single.type === 'text' && single.autoHeight !== false, onChange: function (v) { editEl({ h: v }) }, onCommit: function () { commitEl(['h']) } }),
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
    h(FontPicker, {
      fonts: fonts,
      value: single.fontFamily,
      onPick: function (family) {
        commit([{ type: 'element.update', id: single.id, patch: { fontFamily: family } }])
      },
    }),
    h('div', { className: 'ls-grid2' },
      h(NumField, { label: '字号pt', value: round(single.fontSize, 1), step: 0.5, onChange: function (v) { editEl({ fontSize: v }) }, onCommit: function () { commitEl(['fontSize']) } }),
      h(NumField, { label: '行高', value: round(single.lineHeight, 2), step: 0.05, onChange: function (v) { editEl({ lineHeight: v }) }, onCommit: function () { commitEl(['lineHeight']) } }),
      h(NumField, { label: '字距em', value: round(single.letterSpacing, 3), step: 0.01, onChange: function (v) { editEl({ letterSpacing: v }) }, onCommit: function () { commitEl(['letterSpacing']) } }),
      h(NumField, { label: '字重', value: single.fontWeight, step: 100, onChange: function (v) { editEl({ fontWeight: v }) }, onCommit: function () { commitEl(['fontWeight']) } })),
    h('label', { className: 'ls-menu-check', style: { borderTop: 0, padding: 0 } },
      h('input', { type: 'checkbox', checked: single.autoHeight !== false, onChange: function (e) { commit([{ type: 'element.update', id: single.id, patch: { autoHeight: e.target.checked } }]) } }),
      '自动高度'),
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
    }),
    overflowing ? h('div', { className: 'ls-hint', style: { color: '#ffb4af' } }, '文字超出框高 ' + round(textHeightMm(single) - single.h, 1) + 'mm——关掉自动高度后才会裁切，建议打开自动高度。') : null) : null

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
    h('div', { className: 'ls-sheet-grip', onPointerDown: startSheetResize, title: '拖动调整属性面板高度' }, h('span')),
    h('div', { className: 'ls-side-head' }, h('span', null, '属性'), h('span', null, single ? TYPE_LABEL[single.type] : selected.length ? selected.length + ' 项' : '版面')),
    h('div', { className: 'ls-inspector' },
      // With something selected the board settings are noise: show the element
      // first and bring the artboard back when the selection is cleared (Esc).
      selected.length ? null : docGroup,
      geometryGroup,
      alignGroup,
      textGroup,
      paintGroup,
      actionGroup,
      h('div', { className: 'ls-hint' }, '所有改动都走同一条命令总线：你拖一下，AI 能读到坐标；AI 改一笔，你马上看到。')))

  const footer = h('footer', { className: 'ls-foot' },
    h('span', { className: 'ls-dot', 'data-on': connected ? '1' : '0' }),
    h('span', null, connected ? '已连接' : '连接中…'),
    h('span', { className: 'ls-foot-detail' }, 'revision ', h('b', null, String(doc.revision))),
    h('span', { className: 'ls-foot-detail' }, doc.elements.length + ' 个元素'),
    h('span', { className: 'ls-spacer' }),
    h('span', { className: 'ls-foot-doc', title: doc.name }, '版面 ', h('b', null, doc.name)))

  const boardStrip = h('div', { className: 'ls-boards' },
    doc.artboards.map(function (b, i) {
      return h('button', {
        key: b.id,
        className: 'ls-board-tab',
        'data-on': b.id === board.id ? '1' : '0',
        onClick: function () { commit([{ type: 'artboard.activate', id: b.id }]) },
        title: b.name + ' · ' + b.width + '×' + b.height + 'mm',
      }, h('span', { className: 'ls-board-name' }, b.name), h('span', { className: 'ls-board-size' }, b.width + '×' + b.height))
    }),
    h('button', { className: 'ls-board-add', onClick: addBoard, title: '新建同尺寸画板' }, '+ 画板'))

  return h('div', {
    className: 'ls-root',
    ref: rootRef,
    'data-layers': layersOpen ? 'open' : 'closed',
    style: { '--ls-left-w': leftWidth + 'px', '--ls-right-w': rightWidth + 'px', '--ls-sheet-h': sheetH + '%' },
  },
    head,
    toolbar,
    boardStrip,
    h('div', { className: 'ls-body' },
      layersOpen ? h('div', { className: 'ls-scrim', onClick: function () { setLayersOpen(false) } }) : null,
      layerPanel,
      h('div', { className: 'ls-resizer', onPointerDown: function (e) { startPanelResize('left', e) }, onDoubleClick: resetPanels, title: '拖动调整左栏宽度，双击复位' }),
      stage,
      h('div', { className: 'ls-resizer', onPointerDown: function (e) { startPanelResize('right', e) }, onDoubleClick: resetPanels, title: '拖动调整右栏宽度，双击复位' }),
      inspector),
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

let headless = null

// Always-on exporter: lives in the client plugin, not in the tab. It keeps the
// host document composed (line breaks / heights) and answers render requests, so
// layout_export works even when the user has never opened the 排版 tab.
function startHeadless() {
  if (headless) return headless
  if (typeof window === 'undefined' || typeof EventSource === 'undefined' || typeof fetch !== 'function') return null
  let doc = null
  let timer = null
  const es = new EventSource(BASE + '/events')

  function schedule() {
    if (timer) clearTimeout(timer)
    timer = setTimeout(compose, 320)
  }

  async function compose() {
    if (!doc) return
    const patches = []
    doc.elements.forEach(function (el) {
      if (el.type !== 'text') return
      const lines = wrapText(el).map(function (line) { return line.text })
      const h = round(textHeightMm(el), 2)
      const sameLines = Array.isArray(el.lines) && el.lines.length === lines.length && el.lines.every(function (line, i) { return line === lines[i] })
      const patch = {}
      if (!sameLines) patch.lines = lines
      if (el.autoHeight !== false && (!el.h || Math.abs(el.h - h) > 0.2)) patch.h = h
      if (Object.keys(patch).length) patches.push({ type: 'element.update', id: el.id, patch: patch })
    })
    if (!patches.length) return
    try { await post('/command', { commands: patches, source: 'human' }) } catch (error) { /* offline */ }
  }

  async function handleRender(msg) {
    try {
      const d = msg.doc || doc
      if (!d) throw new Error('还没有版面')
      const base64 = await encodeExport(d, msg.format, msg.dpi, msg.options)
      await post('/upload', { id: msg.id, format: msg.format, base64: base64, name: d.name })
    } catch (error) {
      await post('/upload', { id: msg.id, error: String((error && error.message) || error) }).catch(function () {})
    }
  }

  es.onmessage = function (event) {
    let msg
    try { msg = JSON.parse(event.data) } catch (error) { return }
    if (msg.type === 'state' && msg.doc) {
      doc = msg.doc
      schedule()
    } else if (msg.type === 'render') {
      handleRender(msg)
    } else if (msg.type === 'reveal') {
      try { if (typeof globalThis.__layoutReveal === 'function') globalThis.__layoutReveal() } catch (error) { /* sidebar gone */ }
    }
  }

  headless = {
    close: function () {
      try { es.close() } catch (error) { /* closed */ }
      headless = null
    },
  }
  return headless
}

function apply(ctx) {
  try {
    ctx.effect(function () {
      const style = document.createElement('style')
      style.dataset.plugin = 'dsh-adobe'
      style.textContent = CSS
      document.head.appendChild(style)
      return function () { style.remove() }
    })
  } catch (error) { /* host without effect */ }

  // The plugin lives in the right sidebar so the chat stays on the left. The
  // sidebar services are injected here, not in module.inject, so a kernel
  // without them still loads the rest of the plugin instead of failing boot.
  try {
    if (typeof ctx.inject === 'function') {
      ctx.inject(['sidebarRight', 'sidebarRightTabs'], function (scope) {
        try {
          scope.effect(function () {
            return scope.sidebarRightTabs.register({
              id: 'layout-studio',
              kind: 'layout-studio',
              title: function () { return '排版' },
              keepMounted: true,
            })
          })
          scope.effect(function () {
            return scope.slots.inject('sidebar.right.pane.tab', function () {
              return scope.slots.register({
                name: 'sidebar.right.pane.tab',
                key: 'layout-studio',
                inject: function (sid) { return { sid: sid } },
              }, Studio)
            })
          })
          const open = function () {
            try { scope.sidebarRight.openTab('layout-studio') } catch (error) { /* sidebar not ready */ }
          }
          globalThis.__layoutReveal = open
          // Open once the sidebar has mounted; retry because the right pane may
          // render after the plugin graph applies.
          ;[1200, 3000, 6000].forEach(function (ms) { setTimeout(open, ms) })
        } catch (error) {
          if (typeof console !== 'undefined' && console.warn) console.warn('[dsh-adobe] sidebar registration failed', error)
        }
      })
    }
  } catch (error) {
    if (typeof console !== 'undefined' && console.warn) console.warn('[dsh-adobe] no right sidebar', error)
  }

  try { startHeadless() } catch (error) { /* no DOM */ }

  // Fallback only when the sidebar services are genuinely absent: a full view
  // tab, so the plugin still has a UI on older kernels.
  setTimeout(function () {
    if (globalThis.__layoutReveal) return
    try {
      ctx.slots.inject('conversation.view', function () {
        return ctx.slots.register({ name: 'conversation.view', id: 'layout-studio', order: 45, label: '排版' }, Studio)
      })
    } catch (error) {
      if (typeof console !== 'undefined' && console.warn) console.warn('[dsh-adobe] cannot register fallback view', error)
    }
  }, 3000)
}

module.exports = { name: 'dsh-adobe', inject: ['slots'], apply: apply, Studio: Studio }
