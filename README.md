# 个人主页

以 anthropic.com 的前端设计思想为师、经个人化改造的个人站，通过 GitHub Pages 部署。

## 目录

| 路径 | 内容 |
|---|---|
| `docs/research/` | 设计研究笔记（官网逐栏目拆解：令牌、字阶、栅格、组件、插画系统、动效） |
| `docs/02-personal-site-plan.md` | 个人站方案与里程碑 |
| `tools/` | 研究工具：整页截图与样式抽取、组件测量、参考图下载与缩略总览 |
| `research/` | 本地研究素材（截图、原始数据、参考图）——**不入库**，仅供学习与生图参考 |

## 研究工具

```bash
python -I tools/capture.py research home=https://www.anthropic.com/   # 截图 + 设计数据
python -I tools/measure.py https://www.anthropic.com/news "header nav a"
python -I tools/fetch_refs.py research                                 # 参考图 + 缩略总览
```

依赖：Python 3.12+、`playwright`（使用本机 Edge：`channel="msedge"`）、`Pillow`。

## 版权说明

本仓库只记录对公开页面的观察与分析结论，不包含 Anthropic 的字体、Logo、插画或截图。站点使用开源字体与原创插画。
