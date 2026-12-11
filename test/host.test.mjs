import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const home = await mkdtemp(path.join(os.tmpdir(), 'dsh-layout-studio-'))
process.env.DSH_LAYOUT_STUDIO_HOME = home

const host = await import('../src/host.js')
const tools = new Map()
const routes = []
const ctx = {
  effect(fn) { const d = fn(); return d },
  webServer: { register(options) { routes.push(options); return function () {} } },
  tools: { register(def) { tools.set(def.name, def); return function () {} } },
}
host.apply(ctx, {})

test('host registers its routes and four tools', () => {
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, '/dsh-layout-studio')
  for (const name of ['layout_doc', 'layout_edit', 'layout_export', 'layout_reveal']) assert.ok(tools.has(name), name)
})

test('layout_doc reports an empty A4 board', async () => {
  const value = await tools.get('layout_doc').execute({}, {})
  assert.match(value.text, /210×297mm/)
  assert.match(value.text, /空画板/)
})

test('layout_edit adds and updates text, one undo step per batch', async () => {
  const edit = tools.get('layout_edit')
  let value = await edit.execute({ commands: [
    { type: 'element.add', element: { type: 'text', text: '标题', x: 10, y: 20, w: 80, h: 20, fontSize: 40 } },
  ] }, {})
  assert.match(value.text, /主标题|标题/)
  const id = value.text.match(/\d+\. (e[a-z0-9]+)/)[1]
  value = await edit.execute({ commands: [
    { type: 'element.update', id: id, patch: { text: '主标题' } },
    { type: 'elements.align', ids: [id], mode: 'hcenter' },
  ] }, {})
  assert.match(value.text, /主标题/)
  value = await edit.execute({ commands: [{ type: 'history.undo' }] }, {})
  assert.doesNotMatch(value.text, /主标题/)
})

test('layout_export refuses without a connected DSH page', async () => {
  await assert.rejects(tools.get('layout_export').execute({ format: 'png' }, {}), /DSH 页面没有连接/)
})

test('cleanup', async () => { await rm(home, { recursive: true, force: true }) })
