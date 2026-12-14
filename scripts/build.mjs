#!/usr/bin/env node
// Dependency-free build: host half is plain ESM copied into lib/, client half is
// one CommonJS module loaded through window.__ModuleLoader__ with the harness
// require().

import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'lib')
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))

await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })
await copyFile(join(root, 'src', 'host.js'), join(out, 'index.js'))
await copyFile(join(root, 'src', 'model.cjs'), join(out, 'model.cjs'))
await copyFile(join(root, 'src', 'font-catalog.cjs'), join(out, 'font-catalog.cjs'))

function inline(source, spec, replacement, label) {
  const needle = "require('" + spec + "')"
  if (source.indexOf(needle) < 0) throw new Error(label + ' is no longer required by src/client.cjs')
  return source.split(needle).join(replacement)
}

const modelSource = await readFile(join(root, 'src', 'model.cjs'), 'utf8')
const pdfLibSource = await readFile(join(root, 'vendor', 'pdf-lib.min.js'), 'utf8')
const fontkitSource = await readFile(join(root, 'vendor', 'fontkit.umd.min.js'), 'utf8')
const pdfjsSource = await readFile(join(root, 'vendor', 'pdf.min.js'), 'utf8')
const pdfWorkerSource = await readFile(join(root, 'vendor', 'pdf.worker.min.js'), 'utf8')
const pdfImportSource = await readFile(join(root, 'src', 'pdf-import.cjs'), 'utf8')
const css = await readFile(join(root, 'src', 'layout.css'), 'utf8')
let client = await readFile(join(root, 'src', 'client.cjs'), 'utf8')
client = inline(client, './model.cjs',
  '(function () {\nvar module = { exports: {} };\nvar exports = module.exports;\n' + modelSource + '\nreturn module.exports;\n})()',
  './model.cjs')
client = inline(client, './layout.css', JSON.stringify(css), './layout.css')
// PDF + fontkit are UMD builds; capture their exports into module-scope vars so
// the client source can use PDFLib / fontkit without touching window.
client = 'var PDFLib = (function () { var module = { exports: {} }; var exports = module.exports;' + pdfLibSource +
  ';return module.exports; })();var fontkit = (function () { var module = { exports: {} }; var exports = module.exports;' + fontkitSource +
  ';return module.exports; })();' +
  'var pdfjsLib = (function () { var module = { exports: {} }; var exports = module.exports;' + pdfjsSource +
  ';return module.exports; })();var PDF_WORKER_SOURCE = ' + JSON.stringify(pdfWorkerSource) + ';' +
  'var PdfImportLib = (function () { var module = { exports: {} }; var exports = module.exports;' + pdfImportSource +
  ';return module.exports; })();var createPdfImporter = PdfImportLib.createPdfImporter;' + client

if (/require\((['"])\.\//.test(client)) throw new Error('src/client.cjs still contains a relative require')

const bundle = [
  '/* ' + pkg.name + ' client bundle - generated from src/client.cjs */',
  'window.__ModuleLoader__.load({',
  '  id: ' + JSON.stringify(pkg.name) + ',',
  '  factory: (require) => {',
  '    var module = { exports: {} };',
  '    var exports = module.exports;',
  client.replace(/\s+$/, ''),
  '    return module.exports;',
  '  },',
  '});',
  '',
].join('\n')

new Function(bundle)
await writeFile(join(out, 'client.js'), bundle)
const host = await import('file://' + join(out, 'index.js').replace(/\\/g, '/'))
if (host.name !== pkg.name || typeof host.apply !== 'function') throw new Error('invalid host plugin export')
console.log('Built ' + pkg.name + ' ' + pkg.version + ': lib/index.js, lib/model.cjs, lib/client.js')
