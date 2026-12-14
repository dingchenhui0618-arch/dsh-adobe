import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const catalog = require('../src/font-catalog.cjs')

test('catalog entries are complete enough to render a picker', () => {
  assert.ok(catalog.FONTS.length >= 10)
  const families = new Set()
  for (const font of catalog.FONTS) {
    assert.ok(font.id && font.family && font.label, 'entry needs id/family/label')
    assert.ok(catalog.GROUPS.includes(font.group), font.family + ' has an unknown group')
    assert.ok(/^(OFL|Apache|MIT|免费)/.test(font.license), font.family + ' needs a usable licence')
    assert.ok(font.source.startsWith('https://'), font.family + ' needs an upstream link')
    assert.ok(font.variants.length > 0)
    for (const variant of font.variants) {
      assert.ok(/\.(ttf|otf)$/.test(variant.file), variant.file + ' must be a ttf/otf')
      assert.ok(variant.weight >= 100 && variant.weight <= 900)
      assert.ok(variant.url.startsWith('https://') || variant.archive, variant.file + ' needs a source')
    }
    assert.ok(!families.has(font.family), 'duplicate family ' + font.family)
    families.add(font.family)
  }
})

test('findFont matches by family name and stays forgiving about case', () => {
  assert.equal(catalog.findFont('Smiley Sans').id, 'smiley-sans')
  assert.equal(catalog.findFont('smiley sans').id, 'smiley-sans')
  assert.equal(catalog.findFont('Noto Sans SC').id, 'noto-sans-sc')
  assert.equal(catalog.findFont('SimHei').id, 'simhei')
  assert.equal(catalog.findFont(''), null)
  assert.equal(catalog.findFont('No Such Face'), null)
})

test('pickVariant chooses the nearest weight and never returns nothing', () => {
  const inter = catalog.findFont('Inter')
  assert.equal(catalog.pickVariant(inter, 400).weight, 400)
  assert.equal(catalog.pickVariant(inter, 550).weight, 600)
  assert.equal(catalog.pickVariant(inter, 900).weight, 600)
  const single = catalog.findFont('Smiley Sans')
  assert.equal(catalog.pickVariant(single, 700).file, 'SmileySans-Oblique.ttf')
  assert.equal(catalog.pickVariant(null, 400), null)
})

test('CJK faces are marked as full-embed, Latin ones may be subset', () => {
  for (const family of ['Noto Sans SC', 'LXGW Neo XiHei', 'Smiley Sans', 'ZCOOL KuaiLe']) {
    assert.equal(catalog.findFont(family).subset, false, family + ' must not be subset')
  }
  for (const family of ['Inter', 'Bebas Neue', 'IBM Plex Mono']) {
    assert.equal(catalog.findFont(family).subset, true, family + ' can be subset')
  }
})
