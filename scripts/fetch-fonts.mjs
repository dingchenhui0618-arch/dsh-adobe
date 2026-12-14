#!/usr/bin/env node
// Downloads the open-source fonts listed in src/font-catalog.cjs into
// ~/.dsh/layout-studio/fonts and records their sha256 in fonts/index.json.
//
// Re-runnable: files that already exist are kept unless --force is passed.
// Variable fonts are instanced to static weights with fontTools when available,
// because the PDF stack here has no reliable way to pick a variation axis.
//
//   node scripts/fetch-fonts.mjs                # everything
//   node scripts/fetch-fonts.mjs --only=inter   # one family
//   node scripts/fetch-fonts.mjs --force        # re-download

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import os from 'node:os'
import { inflateRawSync } from 'node:zlib'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { FONTS } = require(join(root, 'src', 'font-catalog.cjs'))

const HOME = process.env.DSH_LAYOUT_STUDIO_HOME || join(os.homedir(), '.dsh', 'layout-studio')
const DIR = join(HOME, 'fonts')
mkdirSync(DIR, { recursive: true })

const DSH_PYTHON = join(os.homedir(), '.dsh', 'dsh-runtimes', 'dsh-primary-runtime', 'dependencies', 'python', 'python.exe')
const PYTHON = process.env.DSH_PYTHON || (existsSync(DSH_PYTHON) ? DSH_PYTHON : 'python')
const force = process.argv.includes('--force')
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7) || ''

// Minimal ZIP reader: a release ships the TTF inside a zip and this script has
// no dependencies, so pull the one member out of the central directory.
function unzipMember(buf, wanted) {
  let eocd = -1
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('不是合法 zip')
  const count = buf.readUInt16LE(eocd + 10)
  let off = buf.readUInt32LE(eocd + 16)
  for (let i = 0; i < count; i += 1) {
    if (buf.readUInt32LE(off) !== 0x02014b50) break
    const method = buf.readUInt16LE(off + 10)
    const compSize = buf.readUInt32LE(off + 20)
    const nameLen = buf.readUInt16LE(off + 28)
    const extraLen = buf.readUInt16LE(off + 30)
    const commentLen = buf.readUInt16LE(off + 32)
    const localOff = buf.readUInt32LE(off + 42)
    const entryName = buf.toString('utf8', off + 46, off + 46 + nameLen)
    if (entryName === wanted || entryName.endsWith('/' + wanted)) {
      const localNameLen = buf.readUInt16LE(localOff + 26)
      const localExtraLen = buf.readUInt16LE(localOff + 28)
      const start = localOff + 30 + localNameLen + localExtraLen
      const data = buf.subarray(start, start + compSize)
      return method === 0 ? data : inflateRawSync(data)
    }
    off += 46 + nameLen + extraLen + commentLen
  }
  throw new Error('zip 里没有 ' + wanted)
}

async function download(url) {
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok) throw new Error('下载失败 ' + res.status + ' ' + url)
  return Buffer.from(await res.arrayBuffer())
}

function instance(vfPath, outPath, weight) {
  const res = spawnSync(PYTHON, ['-m', 'fontTools.varLib.instancer', vfPath, 'wght=' + weight, '-o', outPath], { encoding: 'utf8' })
  if (res.status !== 0) throw new Error((res.stderr || res.error?.message || 'instancer 失败').split('\n')[0])
}

const manifest = { updatedAt: new Date().toISOString(), files: {} }
const rows = []
let failed = 0

for (const font of FONTS) {
  if (only && font.id !== only) continue
  for (const variant of font.variants) {
    const target = join(DIR, variant.file)
    let action = '已有'
    try {
      if (!existsSync(target) || force) {
        if (variant.instance) {
          const vfName = '_vf-' + (variant.file.split('-')[0] || font.id) + '.ttf'
          const vfPath = join(DIR, vfName)
          if (!existsSync(vfPath) || force) writeFileSync(vfPath, await download(variant.url))
          instance(vfPath, target, variant.instance)
          action = '实例化 wght=' + variant.instance
        } else if (variant.archive) {
          writeFileSync(target, Buffer.from(unzipMember(await download(variant.url), variant.archive)))
          action = '下载(zip)'
        } else {
          writeFileSync(target, await download(variant.url))
          action = '下载'
        }
      }
      const buf = readFileSync(target)
      const sha = createHash('sha256').update(buf).digest('hex')
      manifest.files[variant.file] = {
        sha256: sha, bytes: buf.length, family: font.family, weight: variant.weight,
        license: font.license, source: font.source, subset: font.subset !== false,
      }
      rows.push([font.label.padEnd(10), variant.file.padEnd(30), action, (buf.length / 1048576).toFixed(1) + ' MB'])
    } catch (error) {
      failed += 1
      rows.push([font.label.padEnd(10), variant.file.padEnd(30), '失败', String(error.message || error).slice(0, 60)])
    }
  }
}

writeFileSync(join(DIR, 'index.json'), JSON.stringify(manifest, null, 2))
for (const row of rows) console.log(row.join('  '))
console.log('\n字体目录：' + DIR + (failed ? '（' + failed + ' 个失败）' : ''))
process.exitCode = failed ? 1 : 0
