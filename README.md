# 个人主页

以 anthropic.com 的前端设计思想为师、经个人化改造的个人站，通过 GitHub Pages 部署。

## 目录

| 路径 | 内容 |
|---|---|
| `docs/research/` | 设计研究笔记（官网逐栏目拆解：令牌、字阶、栅格、组件、插画系统、动效） |
| `docs/02-personal-site-plan.md` | 个人站方案与里程碑 |
| `src/styles/tokens.css` | 设计令牌：暖灰阶、ivory/slate 主题、流体字阶、栅格、间距、动效 |
| `src/styles/base.css` | 排版角色、长文、中文排版（标点字体、行距、中西文间距） |
| `src/components/` | 头部、页脚、胶囊、按钮、卡片、网格几何插画等组件 |
| `src/pages/styleguide/` | 样式指南与字体样张页 |
| `tools/` | 研究与核验工具：截图与样式抽取、组件测量、参考图、构建产物截图 |
| `research/` | 本地研究素材（截图、原始数据、参考图）——**不入库**，仅供学习与生图参考 |

## 开发

```bash
npm install
npm run dev        # http://127.0.0.1:4321 ，样式指南在 /styleguide
npm run build      # 输出到 dist/
python -I tools/shot.py styleguide/ .scratch/sg.jpg 1440   # 无需服务器，直接渲染 dist/ 截图
```

推送到 `main` 后由 `.github/workflows/deploy.yml` 自动部署到 GitHub Pages。

## 研究工具

```bash
python -I tools/capture.py research home=https://www.anthropic.com/   # 截图 + 设计数据
python -I tools/measure.py https://www.anthropic.com/news "header nav a"
python -I tools/fetch_refs.py research                                 # 参考图 + 缩略总览
```

依赖：Python 3.12+、`playwright`（使用本机 Edge：`channel="msedge"`）、`Pillow`。

## 版权说明

本仓库只记录对公开页面的观察与分析结论，不包含 Anthropic 的字体、Logo、插画或截图。站点使用开源字体与原创插画。

### 分享卡片（Open Graph）

每个页面的 1200×630 分享图在 `public/og/<key>.jpg`，由 `src/pages/og/` 模板渲染。内容变动后重新生成：

```bash
python -I tools/og.py   # OG=1 构建 → 截图到 public/og/ → 清掉 dist/og
npm run build
```

手绘墨线 tile（`src/assets/tiles/`）由 `tools/art/make_tiles.py` 生成，依赖本机安装的 resources-card-illustration skill。
