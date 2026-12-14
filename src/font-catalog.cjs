'use strict'

// Open-source fonts the studio offers in the font picker. The font binaries are
// NOT shipped with the plugin — run `node scripts/fetch-fonts.mjs` once and they
// land in ~/.dsh/layout-studio/fonts. Every entry carries its licence, upstream
// repo and whether pdf-lib may subset it.
//
// `subset: false` is not a preference: this pdf-lib/fontkit build drops most
// glyphs when it subsets CJK faces, so those fonts are embedded whole (the file
// gets bigger, the text stays correct). Latin faces subset fine.

const GF = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'

const GROUPS = ['中文 · 黑体', '中文 · 宋体', '中文 · 楷体', '中文 · 标题', '中文 · 手写', '英文 · 无衬线', '英文 · 等宽', '英文 · 标题', '系统字体']

const FONTS = [
  {
    id: 'noto-sans-sc',
    family: 'Noto Sans SC',
    label: '思源黑体',
    group: '中文 · 黑体',
    license: 'OFL-1.1',
    source: 'https://github.com/notofonts/noto-cjk',
    note: '正文首选。可变字体按 400 / 700 实例化，字形覆盖最全。',
    subset: false,
    variants: [
      { weight: 400, file: 'NotoSansSC-400.ttf', url: GF + 'notosanssc/NotoSansSC%5Bwght%5D.ttf', instance: 400, bytes: 10590616 },
      { weight: 700, file: 'NotoSansSC-700.ttf', url: GF + 'notosanssc/NotoSansSC%5Bwght%5D.ttf', instance: 700, bytes: 10590616 },
    ],
  },
  {
    id: 'lxgw-neoxihei',
    family: 'LXGW Neo XiHei',
    label: '霞鹜新晰黑',
    group: '中文 · 黑体',
    license: 'OFL-1.1',
    source: 'https://github.com/lxgw/LxgwNeoXiHei',
    note: '屏显向黑体，笔画比思源更利落，7 MB 静态字体。',
    subset: false,
    variants: [{ weight: 400, file: 'LXGWNeoXiHei.ttf', url: 'https://github.com/lxgw/LxgwNeoXiHei/releases/download/v1.309/LXGWNeoXiHei.ttf' }],
  },
  {
    id: 'noto-serif-sc',
    family: 'Noto Serif SC',
    label: '思源宋体',
    group: '中文 · 宋体',
    license: 'OFL-1.1',
    source: 'https://github.com/notofonts/noto-cjk',
    note: '正式、印刷感强的宋体，适合长正文与小标题。',
    subset: false,
    variants: [
      { weight: 400, file: 'NotoSerifSC-400.ttf', url: GF + 'notoserifsc/NotoSerifSC%5Bwght%5D.ttf', instance: 400 },
      { weight: 700, file: 'NotoSerifSC-700.ttf', url: GF + 'notoserifsc/NotoSerifSC%5Bwght%5D.ttf', instance: 700 },
    ],
  },
  {
    id: 'lxgw-wenkai',
    family: 'LXGW WenKai',
    label: '霞鹜文楷',
    group: '中文 · 楷体',
    license: 'OFL-1.1',
    source: 'https://github.com/lxgw/LxgwWenKai',
    note: '手写味楷体，引言、署名、人文类正文很好用。',
    subset: false,
    variants: [{ weight: 400, file: 'LXGWWenKai-Regular.ttf', url: 'https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Regular.ttf' }],
  },
  {
    id: 'smiley-sans',
    family: 'Smiley Sans',
    label: '得意黑',
    group: '中文 · 标题',
    license: 'OFL-1.1',
    source: 'https://github.com/atelier-anchor/smiley-sans',
    note: '默认斜切的大字标题体，冲击力强，正文慎用。',
    subset: false,
    variants: [{
      weight: 400,
      file: 'SmileySans-Oblique.ttf',
      url: 'https://github.com/atelier-anchor/smiley-sans/releases/download/v2.0.1/smiley-sans-v2.0.1.zip',
      archive: 'SmileySans-Oblique.ttf',
    }],
  },
  {
    id: 'zcool-kuaile',
    family: 'ZCOOL KuaiLe',
    label: '站酷快乐体',
    group: '中文 · 标题',
    license: 'OFL-1.1',
    source: 'https://github.com/google/fonts/tree/main/ofl/zcoolkuaile',
    note: '圆润活泼，活动、亲子、社媒封面。',
    subset: false,
    variants: [{ weight: 400, file: 'ZCOOLKuaiLe-Regular.ttf', url: GF + 'zcoolkuaile/ZCOOLKuaiLe-Regular.ttf' }],
  },
  {
    id: 'zcool-qingke',
    family: 'ZCOOL QingKe HuangYou',
    label: '站酷庆科黄油体',
    group: '中文 · 标题',
    license: 'OFL-1.1',
    source: 'https://github.com/google/fonts/tree/main/ofl/zcoolqingkehuangyou',
    note: '粗壮几何标题体，适合数字与促销信息；缺「入」等少数生僻字。',
    subset: false,
    variants: [{ weight: 400, file: 'ZCOOLQingKeHuangYou-Regular.ttf', url: GF + 'zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf' }],
  },
  {
    id: 'mashanzheng',
    family: 'Ma Shan Zheng',
    label: '马善政毛笔楷书',
    group: '中文 · 手写',
    license: 'OFL-1.1',
    source: 'https://github.com/google/fonts/tree/main/ofl/mashanzheng',
    note: '毛笔楷书，落款、印章、标语可用。',
    subset: false,
    variants: [{ weight: 400, file: 'MaShanZheng-Regular.ttf', url: GF + 'mashanzheng/MaShanZheng-Regular.ttf' }],
  },
  {
    id: 'inter',
    family: 'Inter',
    label: 'Inter',
    group: '英文 · 无衬线',
    license: 'OFL-1.1',
    source: 'https://github.com/rsms/inter',
    note: '界面与正文通用无衬线。',
    subset: true,
    variants: [
      { weight: 400, file: 'Inter-400.ttf', url: GF + 'inter/Inter%5Bopsz,wght%5D.ttf', instance: 400 },
      { weight: 600, file: 'Inter-600.ttf', url: GF + 'inter/Inter%5Bopsz,wght%5D.ttf', instance: 600 },
    ],
  },
  {
    id: 'space-grotesk',
    family: 'Space Grotesk',
    label: 'Space Grotesk',
    group: '英文 · 无衬线',
    license: 'OFL-1.1',
    source: 'https://github.com/floriankarsten/space-grotesk',
    note: '带点怪味的几何无衬线，英文标题好用。',
    subset: true,
    variants: [
      { weight: 400, file: 'SpaceGrotesk-400.ttf', url: GF + 'spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf', instance: 400 },
      { weight: 500, file: 'SpaceGrotesk-500.ttf', url: GF + 'spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf', instance: 500 },
    ],
  },
  {
    id: 'ibm-plex-mono',
    family: 'IBM Plex Mono',
    label: 'IBM Plex Mono',
    group: '英文 · 等宽',
    license: 'OFL-1.1',
    source: 'https://github.com/IBM/plex',
    note: '等宽英文，型号、参数、代码块。',
    subset: true,
    variants: [
      { weight: 400, file: 'IBMPlexMono-Regular.ttf', url: GF + 'ibmplexmono/IBMPlexMono-Regular.ttf' },
      { weight: 600, file: 'IBMPlexMono-SemiBold.ttf', url: GF + 'ibmplexmono/IBMPlexMono-SemiBold.ttf' },
    ],
  },
  {
    id: 'bebas-neue',
    family: 'Bebas Neue',
    label: 'Bebas Neue',
    group: '英文 · 标题',
    license: 'OFL-1.1',
    source: 'https://github.com/google/fonts/tree/main/ofl/bebasneue',
    note: '窄体大写，海报英文大字。',
    subset: true,
    variants: [{ weight: 400, file: 'BebasNeue-Regular.ttf', url: GF + 'bebasneue/BebasNeue-Regular.ttf' }],
  },
]

// Fonts that ship with Windows. Kept so documents written before the library
// existed still resolve, and so the picker can say what is already installed.
const SYSTEM_FONTS = [
  { id: 'alibaba', family: 'Alibaba PuHuiTi', label: '阿里巴巴普惠体', group: '系统字体', license: '免费商用', source: 'https://fonts.alibabagroup.com/', note: '随 Windows 安装；字重不足时回退黑体。', subset: true, variants: [] },
  { id: 'simhei', family: 'SimHei', label: '中易黑体', group: '系统字体', license: '随 Windows', source: '', note: 'Windows 自带黑体，字重只有一档。', subset: true, variants: [] },
  { id: 'simsun', family: 'SimSun', label: '中易宋体', group: '系统字体', license: '随 Windows', source: '', note: 'Windows 自带宋体。', subset: true, variants: [] },
  { id: 'yahei', family: 'Microsoft YaHei', label: '微软雅黑', group: '系统字体', license: '随 Windows', source: '', note: 'Windows 自带界面字体。', subset: true, variants: [] },
]

function findFont(family) {
  const name = String(family || '').toLowerCase()
  if (!name) return null
  return FONTS.find((f) => f.family.toLowerCase() === name)
    || SYSTEM_FONTS.find((f) => f.family.toLowerCase() === name)
    || FONTS.find((f) => f.family.toLowerCase().indexOf(name) === 0)
    || null
}

function pickVariant(entry, weight) {
  if (!entry || !entry.variants || !entry.variants.length) return null
  if (entry.variants.length === 1) return entry.variants[0]
  const wanted = Number(weight) || 400
  return entry.variants.reduce((best, v) => (Math.abs(v.weight - wanted) < Math.abs(best.weight - wanted) ? v : best), entry.variants[0])
}

module.exports = { FONTS, SYSTEM_FONTS, GROUPS, findFont, pickVariant }
