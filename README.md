# dsh-layout-studio · DSH 排版工作台

离线、矢量优先的版面编辑器，装在 DeepSeek Harness 里：画板按毫米、文字按 pt、标尺/版心/出血/吸附齐全，图层可拖可改。**人和 agent 改的是同一份文档**——你拖一下，AI 读到的是坐标；AI 改一笔，你立刻在画布上看到。

> 状态：P0 跑通（本地预览 + 真实渲染 + agent 工具端到端）。还没装进 DSH profile，也没做 PDF/CMYK 与右栏模式，见「还没做」。

![选中文字：位置、字号、行高、字重、字距都能改](docs/preview-selected.png)

![agent 把标题改成「秋日上新」并换了颜色和字号，画布同步](docs/preview-agent.png)

![右栏窄宽度：画布占满，聊天和画布同屏](docs/preview-side.png)

## 现在能做什么

- **画板**：mm 为单位，自定义宽高 / 出血 / 版心边距；300dpi；版心与出血虚线、中心线可开关。
- **元素**：文本、矩形、椭圆、直线、图片；拖动、八向缩放、旋转、透明度、层级上下移、复制、删除。
- **文字**：字体、字号（pt）、字重、行高、字距（em）、颜色、左/中/右对齐；双击就地编辑；中文按字断行、英文按词断行。
- **对齐**：左/水平居中/右/上/垂直居中/下，多选时按选区、单选时按画板；拖动有边/中心吸附，吸附线实时显示。
- **视图**：适应窗口、100%、缩放（5%–500%）、上下左右标尺、图层列表（显示/隐藏）、属性面板。
- **导出**：PNG（按画板 dpi 光栅化，A4 300dpi = 2480×3508）、SVG（矢量）、PDF（RGB / CMYK 近似）、**AI（PDF 兼容 .ai，Illustrator 可直接打开）**；PDF/AI 带出血框、裁切线、TrimBox/BleedBox，文字是嵌入子集的真文字。
- **agent 工具**：读版面、批量改版面、导出 PNG/SVG、请求打开面板；导出由面板用真实字体渲染，保证和用户看到的一致。
- **协作**：宿主是唯一文档（JSON + revision + undo），人和 agent 的改动都走同一条命令总线；手工拖拽也会落成命令，所以 AI 能读到「标题往左 12mm」。

## agent 工具

| 工具 | 用途 |
| --- | --- |
| layout_doc | 读当前版面：画板尺寸、出血/边距、每个元素的 id / 类型 / 位置尺寸 / 文字摘要 / 选中状态 |
| layout_edit | 批量命令：element.add / update / remove / reorder、elements.align、selection.set、doc.update、history.undo/redo；整批全成或全不改 |
| layout_export | 导出 png / svg / pdf / ai 到本地，返回绝对路径；可传 cmyk、marks；需要「排版」面板开着（由面板渲染） |
| layout_reveal | 请求打开「排版」面板 |

## 架构

    DSH 宿主插件（lib/index.js）
    ├─ 文档模型（src/model.cjs，CJS，宿主与客户端共用）
    ├─ 唯一文档 + revision + undo 栈 + 自动落盘（~/.dsh/layout-studio/doc.json）
    ├─ /dsh-layout-studio/state | events(SSE) | command | asset | save | upload
    └─ agent 工具：layout_doc / layout_edit / layout_export / layout_reveal

    面板（lib/client.js，React + SVG）
    ├─ SVG 画板（mm viewBox），文字/形状/图片同一套渲染
    ├─ 选择、拖拽、缩放、吸附、标尺、版心/出血/中心线
    ├─ 图层、属性、文字、对齐、导出
    └─ SSE 接收宿主状态；手工操作 POST /command

导出 PNG 的过程：序列化当前 SVG（把本地素材内联成 data URL）→ 作为图片画进 canvas（按 dpi 放大）→ POST 回宿主写盘。SVG 导出同一份序列化结果，文字保持 text 元素。

## 本地跑

    node scripts/build.mjs     # 生成 lib/index.js、lib/model.cjs、lib/client.js
    node scripts/preview.mjs   # 独立预览（真实宿主路由 + 真实客户端），默认 3123 端口
    node --test test/*.test.mjs

预览使用 .dev/ 作为数据目录，不碰 ~/.dsh。截图脚本：scripts/shot.py、scripts/interact.py（需要带 Playwright 的 Python）。

## 装进 DSH（下一步）

DSH 桌面端的插件页支持「添加插件」填本地绝对路径。装上后启用「排版」标签页。**还没装**——安装/启用要重启一次，会中断当前会话，所以留到下一轮。右栏注册代码已经写好（走 DSH 的 sidebarRightTabs + sidebar.right.pane.tab，没服务时自动降级为主视图标签），但真实 DSH 里还没验过。

## PDF / AI / 印刷

- PDF 用 pdf-lib + fontkit 在浏览器里生成；中文用本机 TTF（Alibaba PuHuiTi / 思源 / 黑体 / 宋体），字体按用到的字做子集嵌入。
- CMYK 是**近似转换**（无 ICC、无专色、无叠印设置）；纯黑走 100K，彩色按 1-max(r,g,b) 算。要真正的印刷级 CMYK 需要下一步接 ICC（lcms）与输出意图。
- 图片在 PDF 里保持 RGB（PNG/JPEG），CMYK 模式只转换矢量填充/文字；印刷厂若要全 CMYK 图，需后续做像素级转换。
- 裁切线是四角 4mm 短线；页面 MediaBox 含出血 + 5mm 标记区，TrimBox/BleedBox 已写入。
- **.ai 导出是 PDF 兼容文件**：Illustrator 能直接打开、文字可继续选中编辑；但它不是原生 AI 文档，没有 AI 的图层/画板/符号等私有数据。真正的原生 .ai 需要 Illustrator 本身。
- 本机没有 Illustrator，所以 .ai 只用 PDF 解析器（PyMuPDF）验过页面、文字、色值；没有在 Illustrator 里做真机打开验收。

## 还没做（按优先级）

1. 右栏模式：DSH 右侧栏常驻标签已经写进客户端，但没在真实 DSH 里验；窄宽度下图层/属性目前隐藏，要收进抽屉。
2. ICC / 印刷级 CMYK、图片 CMYK 转换、叠印与专色（现在是近似 CMYK）。
3. 段落样式、字距对 CJK 的标点挤压（现在只做了行首标点回拉）、两端对齐。
4. 多画板、多文档、项目文件（现在全局单文档）。
5. **.ai 放入**：可做「置入参考图」（把 PDF 兼容 .ai 渲染成一张底图），还没接；原生可编辑 .ai 导入不做承诺（AI 私有数据只有 Illustrator 认）。
6. 面板没打开时的无头导出（现在必须面板开着才能渲染）。
7. 图片裁切/圆角遮罩、图层锁定、对齐分布（多选等距）。

## 安全与数据

- 所有文件在本机：~/.dsh/layout-studio/{doc.json,assets,exports}；不上传、不调用模型。
- 插件路由挂在 DSH 自己的 webServer 上，沿用 DSH 的登录态；素材路径只允许 assets 目录内的文件。
- agent 只能通过 layout_edit 的结构化命令改版面，不执行任意脚本。

## License

MIT
