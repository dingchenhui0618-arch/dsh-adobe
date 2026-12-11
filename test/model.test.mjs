import test from 'node:test'
import assert from 'node:assert/strict'
import model from '../src/model.cjs'

const { createDoc, applyCommand, normalizeElement, summarize } = model

test('createDoc fills an A4 artboard and keeps order', () => {
  const doc = createDoc({ artboard: { width: 210, height: 297 } })
  assert.equal(doc.artboards[0].width, 210)
  assert.equal(doc.artboards[0].height, 297)
  assert.equal(doc.elements.length, 0)
})

test('add text, update it and align to artboard', () => {
  let doc = createDoc()
  let r = applyCommand(doc, { type: 'element.add', element: { type: 'text', text: '标题', x: 12, y: 20, w: 100, h: 20 } })
  assert.ok(r.ok)
  doc = r.doc
  assert.equal(doc.elements.length, 1)
  const id = doc.elements[0].id
  assert.equal(doc.selection[0], id)

  r = applyCommand(doc, { type: 'element.update', id, patch: { text: '主标题', fontSize: 42, color: '#c8102e' } })
  assert.ok(r.ok)
  doc = r.doc
  assert.equal(doc.elements[0].text, '主标题')
  assert.equal(doc.elements[0].fontSize, 42)

  r = applyCommand(doc, { type: 'elements.align', ids: [id], mode: 'hcenter' })
  assert.ok(r.ok)
  doc = r.doc
  assert.equal(doc.elements[0].x, (210 - 100) / 2)
})

test('multiple artboards, active board, move and remove', () => {
  let doc = createDoc()
  const first = doc.artboards[0].id
  let r = applyCommand(doc, { type: 'artboard.add', artboard: { name: '小红书', width: 105, height: 140 } })
  assert.ok(r.ok)
  doc = r.doc
  assert.equal(doc.artboards.length, 2)
  const second = doc.activeBoard
  assert.notEqual(second, first)

  r = applyCommand(doc, { type: 'element.add', element: { type: 'rect', x: 1, y: 2, w: 10, h: 10 } })
  doc = r.doc
  assert.equal(doc.elements[0].board, second)

  r = applyCommand(doc, { type: 'element.update', id: doc.elements[0].id, patch: { board: first } })
  assert.ok(r.ok)
  doc = r.doc
  assert.equal(doc.elements[0].board, first)

  r = applyCommand(doc, { type: 'artboard.activate', id: second })
  assert.ok(r.ok)
  doc = r.doc
  assert.equal(doc.activeBoard, second)
  assert.equal(doc.selection.length, 0)

  r = applyCommand(doc, { type: 'artboard.remove', id: first })
  doc = r.doc
  assert.equal(doc.artboards.length, 1)
  assert.equal(doc.elements.length, 0)
  assert.equal(doc.activeBoard, second)
})

test('reorder and remove', () => {
  let doc = createDoc()
  for (const name of ['a', 'b', 'c']) {
    doc = applyCommand(doc, { type: 'element.add', element: { type: 'rect', name } }).doc
  }
  const ids = doc.elements.map((el) => el.id)
  doc = applyCommand(doc, { type: 'element.reorder', id: ids[0], to: 2 }).doc
  assert.deepEqual(doc.elements.map((el) => el.name), ['b', 'c', 'a'])
  doc = applyCommand(doc, { type: 'element.remove', ids: [ids[1]] }).doc
  assert.deepEqual(doc.elements.map((el) => el.name), ['c', 'a'])
})

test('normalizeElement clamps geometry and unknown type is rejected', () => {
  assert.equal(normalizeElement({ type: 'nope' }), null)
  const el = normalizeElement({ type: 'rect', w: -5, h: 0, opacity: 8 })
  assert.equal(el.w, 1)
  assert.equal(el.h, 1)
  assert.equal(el.opacity, 1)
})

test('text defaults to auto height with an empty composition cache', () => {
  const el = normalizeElement({ type: 'text', text: '你好' })
  assert.equal(el.autoHeight, true)
  assert.deepEqual(el.lines, [])
  const fixed = normalizeElement({ type: 'text', autoHeight: false, h: 8 })
  assert.equal(fixed.autoHeight, false)
  assert.equal(fixed.h, 8)
})

test('summarize lists elements and selection', () => {
  let doc = createDoc()
  doc = applyCommand(doc, { type: 'element.add', element: { type: 'text', text: '你好', x: 10, y: 10 } }).doc
  const text = summarize(doc)
  assert.match(text, /210×297mm/)
  assert.match(text, /你好/)
  assert.match(text, /\[选中\]/)
})
