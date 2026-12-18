# anthropic.com 前端设计研究笔记

> 采样日期：2026-12-17 · 视口 1440×900（桌面）与 390×844（移动） · 浏览器 Edge/Chromium
> 方法：Playwright 整页截图 + 计算样式抽取（`tools/capture.py`、`tools/measure.py`）+ 直接解析站点 17 个 CSS chunk（约 1.26 MB）。
> 截图与原始 JSON 仅留在本地 `research/screens|data/`（已 gitignore），本文件只沉淀结论与数值。

## 0. 采样页面

| 栏目 | URL | 代表的页面类型 |
|---|---|---|
| 首页 | `/` | 宣言式 hero + 视频主视觉 + 模型卡 + 专题四联 |
| 新闻 | `/news` | 编辑式头版 + 特写轮播 + 全量数据表 |
| 新闻正文 | `/news/model-hardware-standard-arm` | 三栏长文（目录 / 正文 / 元信息） |
| 研究 | `/research` | 团队索引 + 暗色轮播 + 不对称画廊 |
| 研究长文 | `/research/economic-index-december-2026-report` | 带图表、脚注、作者行的报告 |
| 工程博客 | `/engineering` | 网格几何封面的系列化卡片墙 |
| 公司 | `/company` | 分栏 hero + 价值观四联 + 灰底轮播区 |
| 领导层 | `/company/leadership` | 肖像 + 履历卡 |
| 招聘 | `/careers` | 视频 + 原则轮播（手绘插画） |
| 模型发布 | `/claude-opus-5-5` | 电影感拼贴 hero + 衬线导语 |
| 其余 | `/claude/opus` `/conjectures` `/podcast` `/research/team/interpretability` `/economic-futures` `/events` | 产品页、专题页、播客、团队页、活动 |

---

## 1. 设计哲学（从数值反推出的七条原则）

1. **纸，而不是屏幕。** 底色是 `#FAF9F5`（象牙），不是白；所有灰都偏暖（R>G>B，如 `#5E5D59`）。整个站像印在微黄纸上的期刊。
2. **两种声音：无衬线讲"事实"，衬线讲"思想"。** 标题、导航、标签用 Anthropic Sans（粗）；正文长文、导语、宣言后半句用 Anthropic Serif（常规）。首页 hero 一句话里就切换两次字体——粗无衬线的口号 + 常规衬线的解释。
3. **克制到只剩层级。** 几乎没有阴影（全站 box-shadow 只在少数浮层）、没有渐变、圆角极小（媒体 4px、卡片 8–16px、胶囊 999px）。层级完全靠字号、字重、灰阶与留白建立。
4. **编辑排版，而非网格填充。** 12 列栅格上故意不对称：1 列小图与 2 列大图交错、右侧留空、卡片错位起排。像杂志版面，不像电商货架。
5. **系统化插画 = 品牌。** 四个并行的插画家族各自对应内容类型（见 §6），每个家族内部规则极严，跨家族共享同一调色板。
6. **流体而非断点跳变。** 字号在 390→1920px 之间线性插值（`clamp`），间距按 3 个断点分档。
7. **可访问性是默认值。** skip link、视频暂停按钮、127 处 `prefers-reduced-motion` 分支、字体回退做了 `size-adjust` 度量匹配防止布局跳动。

---

## 2. 色彩令牌

### 2.1 暖灰阶（21 级，`--color-gray-*` 与 `--color-slate-*` 同值互为镜像）

| token | hex | 用途 |
|---|---|---|
| 000 | `#FFFFFF` | 极少使用 |
| 050 | `#FAF9F5` | **ivory 页面底色** / slate 主题前景 |
| 100 | `#F5F4ED` | 导航胶囊底（静态） |
| 150 | `#F0EEE6` | 次级背景、卡片底、灰底区块 |
| 200 | `#E8E6DC` | 三级背景、胶囊激活态、`···` 话题键 |
| 250 | `#DEDCD1` | 胶囊描边 |
| 300 | `#D1CFC5` | 细分隔线（`--border-subtle`） |
| 400 | `#B0AEA5` | slate 主题次级文字 |
| 500 | `#87867F` | slate 主题三级文字、页脚手风琴文字 |
| 600 | `#5E5D59` | ivory 主题三级文字（日期、标签、meta） |
| 700 | `#3D3D3A` | 主按钮 hover、页脚分隔线 |
| 750 | `#30302E` | ivory 主题二级文字（卡片摘要） |
| 850 | `#1F1E1D` | slate 次级背景 |
| 950 | `#141413` | **主文字** / slate 页面底色 / 主按钮 |
| 1000 | `#0F0F0E` | 发布页电影感底色 |

### 2.2 两套语义主题（`[data-theme=ivory|slate]`）

| 语义 token | ivory | slate |
|---|---|---|
| foreground-primary | `#141413` | `#FAF9F5` |
| foreground-secondary | `#30302E` | `#B0AEA5` |
| foreground-tertiary | `#5E5D59` | `#87867F` |
| background-primary | `#FAF9F5` | `#141413` |
| background-secondary | `#F0EEE6` | `#1F1E1D` |
| background-tertiary | `#E8E6DC` | `#30302E` |
| border-subtle | `#D1CFC5` | `#5E5D59` |

主题是**区块级**的：页脚、暗色轮播、发布页 hero 用 `data-theme=slate`，其余用 ivory。**粘性头部会根据其下方区块切换主题**（滚到暗色 hero 时头部变黑、按钮变深色胶囊）。

### 2.3 强调色（插画与标签用，界面几乎不用）

| 名 | hex | | 名 | hex |
|---|---|---|---|---|
| clay | `#D97757`（交互态 `#C6613F`） | | oat | `#E3DACC` |
| olive | `#788C5D` | | cactus | `#BCD1CA` |
| sky | `#6A9BCC`（交互态 `#90C3F6`） | | heather | `#CBCADB` |
| fig | `#C46686` | | coral | `#EBCECE` |
| iris / iris-deep | `#DFDBFD` / `#4A3AA7` | | periwinkle / deep | `#CDE2FB` / `#184F95` |
| focus | `#2C84DB` | | error | `#BF4D43` |

**关键观察**：界面本身几乎是纯灰阶，clay 橙只在 logo、极少按钮里出现。色彩全部交给插画——这是它显得"高级"的根本原因。

---

## 3. 字体

### 3.1 三个家族

| 家族 | 角色 | 细节 |
|---|---|---|
| anthropicSans | UI、标题、标签、卡片 | 可变字体，标题 `font-variation-settings: "opsz" 48`（display 光学尺寸），正文 `"opsz" 16` |
| anthropicSerif | 正文长文、导语、宣言、发布页大标题 | 标题用 regular（400），与 Sans 的 bold（700）形成对照；发布页大字 weight 350 + 字距 0.2em 全大写 |
| anthropicMono | 编号、计数、表头、目录序号 | 13px 大写 + 0.01em 字距，如 `225 ARTICLES`、`01 / 05`、`TITLE DESCRIPTION` |
| jetBrainsMono | 代码块 | |

- 全站开启 `font-feature-settings: "pnum","lnum","liga"`（比例数字 + 等高数字），数字与大写字母等高，表格与日期更整齐。
- **回退字体做了度量校准**：`@font-face { font-family: anthropicSans Fallback; src: local(Arial); size-adjust: 106.73%; ascent-override: 92.99%; … }`——字体加载前后行高不变，零布局跳动（CLS）。
- **CJK 策略**：日/韩语页面里，Serif 的回退链落到 *Hiragino Sans / Malgun Gothic* 等**无衬线**字体——他们宁可中日韩文全用黑体，也不让拉丁衬线配一个风格不搭的明朝体。对中文站是重要提示（见 §9）。

### 3.2 流体字阶（390px → 1920px 线性插值）

公式：`font-size: clamp(base, base + (desktop − base) × (100vw − 390px) / 1530px, desktop)`

| 样式 | 移动 | 桌面 | 行高 | 字重 | 实际用法 |
|---|---|---|---|---|---|
| headline-1 | 48 | 80 | 112% | Sans 700 / Serif 400 | 公司页大标题 |
| headline-2 | 40 | 71 | 114% | 同上 | |
| headline-3 | 32 | 61 | 116% | 同上 | |
| subheadline-1 | 30 | 48 | 120% | 700 | 首页宣言（实测 40.8px@1440） |
| subheadline-2 | 25 | 36 | 120% | 700 | 文章 H1（实测 32.5px@1440） |
| subheadline-3 | 22 | 28 | 125% | 700 | 文章 H2（实测 26.1px@1440） |
| body-1 | 20 | 22 | 145% | 400 | 衬线导语 |
| body-2 | 18 | 20 | 150% | 400 | 卡片标题（21.4px 粗体） |
| body-3 | 16 | 17 | 153% | 400 | **正文**（实测 16.7px / 25.5px） |
| body-4 | 14 | 15 | 150% | 400 | 卡片摘要（14.7px） |
| caption | — | 13 | 154% | 400 | 日期、标签、导航（字距 0.13px） |
| caption-2 | — | 11 | 150% | 400 | 小标签（字距 0.018em） |

- 段落间距随字号走：body-1 `28px`、body-2 `24px`、body-3 `20px`；列表项间距 12/10/8px。
- 标题 `text-wrap: balance`（48 处），正文 `text-wrap: pretty`（46 处）——标题多行均衡、正文避免孤字。
- **标题组合技**：`粗体 Sans 主标题：` + 换行 + `常规 Serif 副标题`（如 "Anthropic Economic Index report:" / "Undercurrents"）。

---

## 4. 栅格、间距与尺寸

### 4.1 栅格（`:root` 变量随断点切换）

| 断点 | 列数 | 页边距 | 槽宽 | 区块间距 sm/md/lg | 页顶留白 |
|---|---|---|---|---|---|
| <768 | 4 | 32 | 16 | 24 / 32 / 48 | 48 |
| ≥768 | 12 | 48 | 16 | 32 / 48 / 64 | 64 |
| ≥1280 | 12 | **80** | 16 | 48 / 64 / **96** | 80 |

- 最大宽度 `1920px`；阅读栏 `--grid-reading-max-width: 720px`（约 75 个英文字符）。
- 1440 视口：内容宽 1265px，12 列 × 90.75px + 11 × 16px 槽。
- 常用断点：768（473 次）、1280（421 次）、640、1512、992。另有 9 处容器查询 `@container`。

### 4.2 间距刻度

`2 · 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 80 · 96 · 128 · 200`——4 的倍数，越大越稀疏。

### 4.3 圆角与描边

- 媒体图片 `4px`（`--radius-media`）；卡片 `8 / 12 / 16px`；胶囊 `999px`；图表内微元素 2–3px。
- 分隔线永远是 **1px 发丝线**：ivory 下 `#D1CFC5`，slate 下 `#3D3D3A`。列表、目录、元信息、页脚全部用"上边线"分组，而非卡片框。

---

## 5. 组件清单（含实测参数）

### 5.1 头部（sticky，84px）
- 布局：**左**一级栏目胶囊（News / Research ▾ / Policy ▾ / Commitments ▾），**中**居中字标 `ANTHROP\C`（170×24），**右** Company ▾ / Try Claude ▾ / 搜索 / 菜单。
- 胶囊：高 28、内边距 `8px 16px`（带下拉箭头为 `8px 12px 8px 16px`）、字号 13、底色 `#F5F4ED` + 描边 `#E8E6DC`；当前栏目底色加深到 `#E8E6DC` + 描边 `#DEDCD1`。过渡 `border-color/box-shadow/background-color .15–.2s ease-in-out`。
- 滚动后字标收缩为 `A\` 图形标；遇到暗色区块整条头部切换为 slate 主题；`transform .3s` 用于滚动隐藏/出现。
- 移动端：仅字标 + Try Claude + 搜索 + 汉堡；菜单为全屏抽屉，栏目为手风琴，中间夹一条"Featured"新闻轮播。

### 5.2 宣言式 Hero（首页）
- 一段 40.8px 文字：前半句 Sans 600 粗体口号，后半句 Serif 400 解释；字距 −0.01em。
- 入场动画 `words-in`：文字由浅灰逐词变黑。

### 5.3 话题胶囊 `···` + 元信息行
- 每张卡片顶部：`[···]`（36×18 胶囊，底 `#E8E6DC`）+ 类别 + 日期，13px，`#5E5D59`，横向间距 16px。
- `···` 是可点击的"更多操作/话题"入口——统一的小标记让信息流节奏一致。

### 5.4 内容卡片
- **新闻卡**：图（4px 圆角）→ 21.4px 粗体标题（行高 1.25）→ 14.7px 摘要（`#30302E`）。无边框、无阴影、无底色。
- **模型卡**（首页）：`#F0EEE6` 底、16px 圆角、内部用发丝线分出 "Model Details → / System Card ↓" 两行属性，底部整宽灰按钮。
- hover：标题颜色变化 `.2s ease-out`；箭头右移 4–8px；少数插画图 `scale(1.05)`。

### 5.5 编辑式画廊（研究页 / 新闻头版）
- 12 列上自由排布：`1列小图 | 2列大图`、`2列大图 | 空 | 1列小图`、整行横幅……刻意留白、上下错位。
- 新闻头版：左 1 列（两条小新闻）| 中 2 列（头条大图 + 32px 标题 + 衬线摘要）| 右 1 列（两条）。

### 5.6 数据表列表（新闻 "All news"）
- 表头 Mono 13px 大写：`TITLE / DESCRIPTION / CATEGORY / DATE / ●`；行高约 33px，行间发丝线；标题 13px 600；描述截断并右侧渐隐。
- 上方工具条：`Filter ▾` | `Most recent ▾` `Gallery view ▾` `[Enter search… 🔍]`；分段切换 `All | Product | Company`（黑底白字为选中）。
- 底部 `See more ↓` 胶囊按钮分页。

### 5.7 长文三栏（文章 / 报告）
- 左：目录，Mono 序号 `01 02 03` + 13px 条目，条目之间发丝线（约 2 列宽）。
- 中：720px 阅读栏，衬线 16.7/25.5，H2 26px 粗体 Sans；链接 1px 下划线、偏移 0.18em。
- 右：元信息表 `Published / Category / Topics`（标签列 + 值列，发丝线分隔），底部 "Related articles" 卡（带一个小的节点连线图标）。
- 报告：标题下作者行（斜体 13px）、"Read the PDF" 胶囊按钮、脚注为小号上标数字、引用块为深色代码块。

### 5.8 人物卡（领导层）
- 2 列 × (肖像 1 列 + 履历 1 列)：肖像暖棕纯色背景、统一打光；履历区上下发丝线，`职位（灰 15px）→ 姓名（粗 17px）→ 衬线简介 → Read full bio ⌄`（展开）。

### 5.9 分栏 Hero（公司 / 招聘 / 领导层）
- 左 6 列：超大 Sans 粗体标题（48→80px）；右 6 列：衬线导语（20–22px）+ 黑底胶囊主按钮 + 浅灰次按钮。

### 5.10 灰底轮播区（公司 / 招聘）
- `#F0EEE6` 底的大圆角块：左标题与说明 | 中图片/插画 | 右下标题 + 说明 + `← 01 / 04 →` 控件（Mono 计数，方形小箭头按钮）。

### 5.11 按钮体系

| 级别 | ivory | hover |
|---|---|---|
| primary | 底 `#141413` / 字 `#FAF9F5` | 底 `#3D3D3A` |
| secondary | 1px `#141413` 描边 / 字 `#141413` | 反转为黑底白字 |
| tertiary | 底 `#F0EEE6` / 描边 `#D1CFC5` / 字 `#5E5D59` | 底 `#E8E6DC` |

小尺寸按钮 8px 圆角（非胶囊），胶囊只用于导航与标签——**形状本身就在区分"去哪里"和"做什么"**。

### 5.12 页脚（slate）
- `#141413` 底；右侧 8 列宽的手风琴（每项 52px、上边线 `#3D3D3A`、文字 `#87867F`）；底部三栏：版权+社交 | 使命陈述 | 登录链接 ↗。

### 5.13 发布页
- 全屏电影感 hero：中心照片 + 两侧撕纸拼贴条；衬线大标题带颗粒；日期全大写小字 + 字距；目录 `(1) ───── Introduction`（括号序号 + 虚引线）。
- 正文前一段 26px 衬线导语。

---

## 6. 插画系统（生图参考的核心）

四个并行的插画家族 + 子品牌变体，**按内容类型分配**，跨家族共享 §2.3 调色板。本地整理的参考图见 `research/assets/ref/curated/{collage,grid-geometry,stamp,ink}/`（manifest.json 含官方 alt 文本，可直接改写为提示词）。

### A. 档案拼贴 Archival Collage — 新闻、研究、发布
- 构成：画面切成 2–6 个矩形面板（双联/三联/六宫格），**档案材料**（19 世纪黑白照片、版画、技术制图、X 光片、星空底片、大理石纹纸、旧账本纸）与**高饱和平涂色块**（翠绿、玫粉、钴蓝、明黄、橙红）拼接。
- 叠加：方格纸网格、手绘黑色单线（环线、箭头、波浪）、彩色圆点（像贴纸或印章）、轻微错版。
- 质感：纸张颗粒、印刷网点、扫描瑕疵；**没有**渐变、3D、光影。
- 官方 alt 文本就是极好的提示词范本，例如：
  - *"Collage of a technical drawing of a nut and bolt, an orange C-clamp, both ends of a wrench, a blue Ethernet cable, and an X-ray of a circuit board."*
  - *"Collage of a looping black line drawn across a pink grid, continuing into a green engraving of a textured, branching landscape."*
  - *"Two-panel illustration: a black-and-white photograph of a large boulder, tinted yellow, balanced on smaller rocks; on the right, a blue line drawing of mountains…"*

### B. 网格几何 Gridded Geometry — 工程博客
- 构成：单一平涂底色（鼠尾草绿、橄榄、天蓝、紫、玫瑰、陶土红、赭黄、米色）上放 1–8 个**基本几何体**（圆、方、半圆、条带），几何体内部**填满手绘黑色方格线**。
- 叠合处用正片叠底（红+绿→墨绿），偶有错位双印（红方块与蓝方块错开 10°）。
- 质感：riso 印刷感颗粒、轻微不规整的网格线。
- 系列感极强：同一套语法可无限扩展——**最适合用 SVG 程序化生成**。

### C. 手绘墨线 Hand-drawn Ink — 价值观、原则、旧版新闻
- 构成：满版柔和色底（cactus/heather/oat/coral…）+ 不规则象牙白承载形 + 近黑粗手绘线（手、地球、房子、灯泡）。
- 已有现成工具：`~/.codex/skills/anthropic-art`（磐隐项目沉淀，三张官方 SVG 作参考）。

### D. 版画印章 Block Stamp — 团队页（可解释性）
- 平涂底色（cactus、olive、oat、clay、sky、lilac）上用**黑色方块印章**排出棋盘、十字、菱形阵列；或用单线手绘的方框组成像素化图形。
- 每个"像素"边缘毛糙，像橡皮章或麻胶版；整体介于网格几何与手绘墨线之间——**"手工的像素"**。
- 同页还有拼图块（实物照片抠图）放在点阵纸上、颅相图上叠彩色圆点等，说明拼贴家族可以向"单件实物 + 纸底"收敛。

### E. 子品牌微站（播客 Inside Anthropic）
- 独立的极简头部（`A\` 图形标 + 胶囊标题 + Subscribe / Episodes）。
- 主视觉：网点印刷的蓝天 + 透视方格隧道，中间是象牙色卡片承载粗体标题——**拼贴语言用于品牌标识**。
- 节目列表：`Episode 01 · 日期` → 粗体标题 → 摘要 → 嘉宾行 → 黑色 `Listen ▷` + 平台小图标；条目间发丝线。

### F. 摄影
- 人像：暖棕纯色背景、柔光、半身、自然表情——统一得像一组。
- 现场/纪实：低饱和、自然光、宽画幅（新闻特写轮播）。

### 数据图表
- 报告内图表统一为 ivory 底、细线、暖灰网格、少量强调色，配长 alt 文本描述数据（可访问性）。已有 `figure-charts` skill 覆盖这套风格。

---

## 7. 动效

| token | 值 | 用途推测 |
|---|---|---|
| `--ease` / `--ease-draw` | `cubic-bezier(.65,0,.35,1)` | 对称缓入缓出，线条绘制 |
| `--ease-out-cc` | `cubic-bezier(.2,.7,.2,1)` | 通用退出 |
| `--ease-out-quart` | `cubic-bezier(.165,.84,.44,1)` | 展开、浮现 |
| `--ease-power2-out` | `cubic-bezier(.215,.61,.355,1)` | |
| Material 标准 | `cubic-bezier(.4,0,.2,1)` | 出现 8 次 |

- 时长分布：`.2s`（85）> `.15s`（48）> `.3s`（46）> `.25s`（33）——**交互反馈几乎都在 150–300ms**。
- hover 只动颜色/透明度/箭头位移，几乎不缩放卡片。
- 入场：`words-in`（逐词显现）、`reveal`、`drift`（主视觉缓慢漂移）、`ring-draw`（线条描绘）。
- 首页视频主视觉随滚动从"页边距内的圆角卡片"**生长为满版**（`clip-path: inset(... calc(var(--grid-margin) * (1 - var(--grow))) ...)`）。
- 所有动画都有 `prefers-reduced-motion` 分支；视频有显式暂停按钮。

---

## 8. 可访问性与工程细节

- Skip to main content 链接；`aria-label` 齐全的轮播控件；焦点环 `#2C84DB`（暗色下 `#90C3F6`）。
- 图片 alt 是完整的画面描述，而非标题复读。
- 字体 `font-display: swap` + 度量校准回退，零 CLS。
- 链接下划线 `1px`、偏移 `.18em`、颜色跟随文字；hover 改颜色而非去掉下划线。
- 技术栈：Next.js + CSS Modules（类名哈希如 `mHAjEq_text-body-1`）+ Sanity CMS（图片 `assets.claude.com/<sha1>.jpg?w=&q=&fm=webp`）。

---

## 9. 对个人站的启示（取 / 舍 / 改）

**直接继承**
- 象牙底 + 暖灰阶 + ivory/slate 区块主题；界面灰阶化、色彩交给插画。
- Sans 粗体讲事实 / Serif 常规讲思想的双声部。
- 12 列不对称编辑排版、720px 阅读栏、发丝线分组、Mono 编号。
- 流体字阶公式、8 的倍数间距、150–300ms 动效、reduced-motion。

**必须替换**
- **字体**：Anthropic Sans/Serif/Mono 是专有字体，公开站点不能分发。需选开源替代（见方案文档）。
- **logo / 插画原作**：只学语法，不搬图。官方图片仅作生图风格参考，留在本地，不进仓库。

**为中文改造**
- 官方对日韩文"衬线回退到黑体"——中文站需要决定：正文用宋体（书卷气）还是黑体（与官方一致）。中文字体体积大，需按 unicode-range 分片或子集化。
- 中文排版：行高需比英文大（正文 1.75–1.8）、标点挤压、中西文间距、`text-wrap: pretty` 对中文无效需另作处理。
