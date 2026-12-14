# dsh-adobe · DSH 里的 Adobe 式排版工作台

离线、矢量优先的版面编辑器，装在 DeepSeek Harness 里（原名 dsh-layout-studio，数据目录从 `~/.dsh/layout-studio` 迁到 `~/.dsh/adobe`）：画板按毫米、文字按 pt、标尺/版心/出血/吸附齐全，图层可拖可改。**人和 agent 改的是同一份文档**——你拖一下，AI 读到的是坐标；AI 改一笔，你立刻在画布上看到。

> 状态：已装进 desktop profile 的右栏。侧边栏分栏可拖动（左：图层 / 中：画布 / 右：属性）、Ctrl/⌘ + 滚轮按指针缩放、700×1000mm 大画板 PDF/AI 秒级导出、12 款开源字体按分类挑。

![选中文字：位置、字号、行高、字重、字距都能改](docs/preview-selected.png)

![agent 把标题改成「秋日上新」并换了颜色和字号，画布同步](docs/preview-agent.png)

![右栏窄宽度：画布占满，聊天和画布同屏](docs/preview-side.png)

![多画板 + 把导出的 .ai 再置入当参考图](docs/preview-boards.png)

![右栏里的 700×1000mm 海报：左栏图层、中间画布、右栏属性，两侧分栏都能拖](docs/preview-poster-sidebar.png)

![同一份文档导出的 PDF：CMYK 预览、出血框与裁切线、文字是嵌入子集的真文字](docs/poster-final-render.png)

![字体选择器：按中文黑体 / 宋体 / 楷体 / 标题 / 手写、英文无衬线 / 等宽 / 标题分组，每行用它自己的字形预览，行尾标许可](docs/preview-font-picker-hover.png)

![右栏 380px 宽：画布铺满上半屏，属性是可拖动的抽屉，选中文字时先给文字属性](docs/preview-sidebar-narrow.png)

![图层收进抽屉：左上角开关滑出，底部遮罩、右上角关闭](docs/preview-sidebar-drawer.png)

![改名为 dsh-adobe 后的右栏面板：版面和字体选择器都还在](docs/preview-dsh-adobe.png)

## 现在能做什么

- **多画板**：一个文档里多个画板，标签切换、各自尺寸/出血/边距；复制画板（连同元素）、删除、当前画板高亮；PDF/AI 每个画板一页。
- **画板**：mm 为单位，自定义宽高 / 出血 / 版心边距；300dpi；版心与出血虚线、中心线可开关。
- **元素**：文本、矩形、椭圆、直线、图片；拖动、八向缩放、旋转、透明度、层级上下移、复制、删除。
- **文字**：字体、字号（pt）、字重、行高、字距（em）、颜色、左/中/右对齐；双击就地编辑；中文按字断行、英文按词断行。
- **字体**：12 款开源字体（思源黑体 / 思源宋体 / 霞鹜新晰黑 / 霞鹜文楷 / 得意黑 / 站酷快乐体 / 站酷庆科黄油体 / 马善政毛笔楷书 / Inter / Space Grotesk / IBM Plex Mono / Bebas Neue）按分类挑、带许可、每行用自己的字形预览；画布用的是导出时嵌入的同一个字体文件，所见即所得。
- **对齐**：左/水平居中/右/上/垂直居中/下，多选时按选区、单选时按画板；拖动有边/中心吸附，吸附线实时显示。
- **视图**：适应窗口、100%、缩放（2%–500%）、Ctrl/⌘ + 滚轮按指针缩放、上下左右标尺、图层列表（显示/隐藏）、属性面板。侧栏变宽变窄时画布自动重新适应；你手动缩过之后它就不再抢着改。
- **随面板宽度自适应**：布局看的是面板自己的宽度（容器查询），不是窗口宽度。宽的时候是三栏（图层 / 画布 / 属性）；窄到 860px 以下自动变成「画布 + 可拖动的属性抽屉」，图层收进左上角抽屉，点一下滑出、点遮罩或 Esc 收起；460px 以下再收掉缩放预设和多余按钮。
- **导出**：PNG（按画板 dpi 光栅化，A4 300dpi = 2480×3508）、SVG（矢量）、PDF（RGB / CMYK 近似）、**AI（PDF 兼容 .ai，Illustrator 可直接打开）**；PDF/AI 带出血框、裁切线、TrimBox/BleedBox，文字是嵌入子集的真文字。
- **置入 .ai / .pdf**：离线用 pdf.js 把 PDF 兼容 .ai 或 .pdf 的第一页渲染成参考图放进当前画板，按页面物理尺寸缩放；EPS-only 的旧 .ai 会明确报错。
- **无头导出**：客户端插件里有一个常驻导出器，不打开「排版」标签页也能导出；文字换行/高度也由它持续写回文档。
- **agent 工具**：读版面、批量改版面、导出 PNG/SVG/PDF/AI；导出与屏幕用同一套文字换行。
- **协作**：宿主是唯一文档（JSON + revision + undo），人和 agent 的改动都走同一条命令总线；手工拖拽也会落成命令，所以 AI 能读到「标题往左 12mm」。

## 快捷键

| 键 | 作用 |
| --- | --- |
| V / T / R / O / L / I | 选择 / 文本 / 矩形 / 椭圆 / 直线 / 置入图片 |
| Ctrl(⌘)+Z / Ctrl+Shift+Z | 撤销 / 重做 |
| Ctrl(⌘)+D | 复制选中元素 |
| Delete / Backspace | 删除选中元素 |
| 方向键 | 移动 0.5mm；Shift 5mm；Alt 0.1mm |
| Esc | 取消当前工具、清空选择、收起图层抽屉 |
| Ctrl(⌘) + 滚轮 | 按指针位置缩放画布 |

## agent 工具

| 工具 | 用途 |
| --- | --- |
| layout_doc | 读当前文档：每个画板的 id / 名称 / 尺寸 / 出血 / 边距、当前画板、每个元素的 id / 类型 / 位置尺寸 / 文字摘要 / 选中状态 |
| layout_edit | 批量命令：artboard.add / update / remove / activate、element.add / update / remove / reorder、elements.align、selection.set、doc.update、history.undo/redo；整批全成或全不改 |
| layout_export | 导出 png / svg（当前画板）或 pdf / ai（全部画板逐页）到本地，返回绝对路径；可传 cmyk、marks；不要求打开「排版」标签页 |
| layout_reveal | 请求打开「排版」面板 |
| layout_fonts | 列出可用的字体族名、分类、许可、是否已安装，以及当前版面在用的字体 |

## 架构

    DSH 宿主插件（lib/index.js）
    ├─ 文档模型（src/model.cjs，CJS，宿主与客户端共用）
    ├─ 唯一文档 + revision + undo 栈 + 自动落盘（~/.dsh/adobe/doc.json）
    ├─ /dsh-adobe/state | events(SSE) | command | asset | save | upload | fonts | font
    ├─ 字体解析：文档里的族名 → ~/.dsh/adobe/fonts 的文件，找不到再回退 Windows 字体
    └─ agent 工具：layout_doc / layout_edit / layout_export / layout_reveal / layout_fonts

    面板（lib/client.js，React + SVG）
    ├─ SVG 画板（mm viewBox），文字/形状/图片同一套渲染
    ├─ 画板标签、选择、拖拽、缩放、吸附、标尺、版心/出血/中心线
    ├─ 图层、属性、文字、对齐、导出、置入 .ai/.pdf
    └─ SSE 接收宿主状态；手工操作 POST /command

    常驻导出器（同一份 client bundle，不在标签页里）
    ├─ 监听 SSE，持续把文字换行/高度写回文档
    ├─ 收到 render 请求时用 DOM-free 的 SVG 生成器 + pdf-lib 出图
    └─ 因此不打开标签页也能 layout_export

导出 PNG 的过程：按文档生成 SVG 字符串（素材内联成 data URL）→ 作为图片画进 canvas（按 dpi 放大）→ POST 回宿主写盘。SVG 导出同一份字符串，文字保持 text 元素；PDF 每个画板一页。

## 本地跑

    node scripts/build.mjs        # 生成 lib/index.js、lib/model.cjs、lib/client.js（vendor 已随仓库提供）
    node scripts/fetch-fonts.mjs  # 下载开源字体到 ~/.dsh/adobe/fonts（约 100 MB，只需跑一次）
    node scripts/preview.mjs      # 独立预览（真实宿主路由 + 真实客户端），默认 3123 端口
    node --test test/*.test.mjs

预览使用 .dev/ 作为数据目录，不碰 ~/.dsh。截图脚本：scripts/shot.py、scripts/interact.py（需要带 Playwright 的 Python）。

## 置入 .ai / .pdf

- 画布上方「置入」按钮或图片工具：选 `.ai` / `.pdf`，浏览器里用 pdf.js 3.11.174 渲染第一页（worker 从 Blob URL 跑，不联网），按页面物理尺寸缩放进当前画板。
- 只支持 **PDF 兼容**的 .ai（Illustrator 另存时勾选 Create PDF Compatible File）；旧 EPS 版会报错。只取第一页；导入的是参考图，不是可编辑图层。
- 原生可编辑 .ai 导入不做承诺：AI 私有图层/文字只有 Illustrator 认，PDF 兼容层只能还原一部分，复杂稿会丢效果、字体、画板结构。

## 字体库

字体二进制不进仓库，按需下载到 `~/.dsh/adobe/fonts`：

    node scripts/fetch-fonts.mjs            # 全部
    node scripts/fetch-fonts.mjs --only=inter

| 分类 | 字体 | 许可 | 来源 |
| --- | --- | --- | --- |
| 中文 · 黑体 | 思源黑体 Noto Sans SC（400/700） | OFL-1.1 | notofonts/noto-cjk |
| 中文 · 黑体 | 霞鹜新晰黑 LXGW Neo XiHei | OFL-1.1 | lxgw/LxgwNeoXiHei |
| 中文 · 宋体 | 思源宋体 Noto Serif SC（400/700） | OFL-1.1 | notofonts/noto-cjk |
| 中文 · 楷体 | 霞鹜文楷 LXGW WenKai | OFL-1.1 | lxgw/LxgwWenKai |
| 中文 · 标题 | 得意黑 Smiley Sans | OFL-1.1 | atelier-anchor/smiley-sans |
| 中文 · 标题 | 站酷快乐体 / 站酷庆科黄油体 | OFL-1.1 | google/fonts |
| 中文 · 手写 | 马善政毛笔楷书 | OFL-1.1 | google/fonts |
| 英文 | Inter（400/600）、Space Grotesk（400/500）、IBM Plex Mono（400/600）、Bebas Neue | OFL-1.1 | google/fonts、rsms/inter |

全部 OFL-1.1，可商用、可修改、可再分发；对外发行字体文件时要附 OFL 文本。系统字体（阿里巴巴普惠体 / 中易黑体 / 中易宋体 / 微软雅黑）继续可用，用来看老文档。

两个实现上的坑，都是实测踩出来的：

- **可变字体先实例化**。`NotoSansSC[wght].ttf` 这类 VF 直接喂给 pdf-lib 只会得到默认实例（渲染出来是 Thin），所以 `fetch-fonts.mjs` 用 fontTools `varLib.instancer` 按 400/700 生成静态 TTF 再入库。
- **中文字体整份嵌入，不做子集**。这个 pdf-lib + fontkit 组合给 CJK 做子集时会丢字（同一句话只画出两三个字，而且各家字体丢的字还不一样）；关掉子集后全部正常。代价是 PDF 变大约 2 MB（得意黑）到 15 MB（思源宋体），换来的是印出来不会缺字。英文字体照常子集。

## 安装

在 DSH 的「插件 → 添加插件」里填：

    github:dingchenhui0618-arch/dsh-adobe

或本机绝对路径。启用后新建/打开会话，点「排版」标签；右栏模式（聊天与画布同屏）走 DSH 的 sidebarRightTabs，没这个服务时自动降级为主视图标签。安装/启用需要一次重启。

本机还没有在真实 DSH 里装过；所有截图来自仓库内的独立预览（真实宿主路由 + 真实客户端），不是 DSH 内截图。CI 会跑构建与测试。

## PDF / AI / 印刷

- PDF 用 pdf-lib + fontkit 在浏览器里生成；字体取自字体库（`/font` 路由按族名 + 字重解析文件）。中文字体整份嵌入（子集会丢字，见「字体库」），英文字体按用到的字做子集。
- 图片按**源图分辨率**嵌入、不放大：700 mm 宽的海报只用源图的 1536 px，而不是伪造 2800 px；不透明图走 JPEG 直嵌，带 alpha 的 logo 才保持 PNG。
- CMYK 是**近似转换**（无 ICC、无专色、无叠印设置）；纯黑走 100K，彩色按 1-max(r,g,b) 算。要真正的印刷级 CMYK 需要下一步接 ICC（lcms）与输出意图。
- 图片在 PDF 里保持 RGB（PNG/JPEG），CMYK 模式只转换矢量填充/文字；印刷厂若要全 CMYK 图，需后续做像素级转换。
- 裁切线是四角 4mm 短线；页面 MediaBox 含出血 + 5mm 标记区，TrimBox/BleedBox 已写入。
- **.ai 导出是 PDF 兼容文件**：Illustrator 能直接打开、文字可继续选中编辑；但它不是原生 AI 文档，没有 AI 的图层/画板/符号等私有数据。真正的原生 .ai 需要 Illustrator 本身。
- 本机没有 Illustrator，所以 .ai 只用 PDF 解析器（PyMuPDF）验过页面、文字、色值；没有在 Illustrator 里做真机打开验收。

## 还没做（按优先级）

1. 右栏模式：DSH 右侧栏常驻标签已经写进客户端，但没在真实 DSH 里验；窄宽度下图层/属性收进抽屉（现在隐藏）。
2. ICC / 印刷级 CMYK、图片 CMYK 转换、叠印与专色（现在是近似 CMYK）。
3. 段落样式、字距对 CJK 的标点挤压（现在只做了行首标点回拉）、两端对齐。
4. 多文档 / 项目文件（现在全局单文档）。
5. 原生可编辑 .ai 导入（目前只有参考图置入）。
6. 图片裁切/圆角遮罩、图层锁定、对齐分布（多选等距）。

## 安全与数据

- 所有文件在本机：~/.dsh/adobe/{doc.json,assets,exports}；不上传、不调用模型。
- 插件路由挂在 DSH 自己的 webServer 上，沿用 DSH 的登录态；素材路径只允许 assets 目录内的文件。
- agent 只能通过 layout_edit 的结构化命令改版面，不执行任意脚本。
- 客户端 bundle 内联了 pdf-lib、fontkit、pdf.js 与 worker（MIT）；置入的 .ai/.pdf 只在本机浏览器里解析，不上传。

## License

MIT
