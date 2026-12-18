---
title: Learning layout from anthropic.com
description: Before building this site, I measured 16 pages of anthropic.com. Seven principles, each read back from the numbers — and four things I changed for Chinese.
date: 2026-12-18
category: Design
cover: measured-layout
tone: heather
coverLabel: An ink ruler measuring three cut-paper blocks of a page layout
---

I have long admired the layout of anthropic.com. It uses no gradients, almost no shadows and very little motion, yet it reads more like a carefully set journal than most sites do. Before building my own site, I decided to measure it rather than imitate it from memory.

## How I measured it

I picked 16 representative pages — home, news, long-form articles, research, the engineering blog, company, careers, a model launch and more — and captured each at 1440 and 390 pixels wide with Playwright: full-page screenshots, the computed style of every element, and the site's 17 CSS files, about 1.26 MB in all. The screenshots stay on my machine; only the conclusions and the numbers are public.

Measuring shows more than looking does. The home statement measures 40.8px — not a fixed number but a fluid size that changes continuously with the window. The fallback fonts are metric-matched, so line heights don't move by a pixel when the web fonts arrive.

## Seven principles

**Paper, not screen.** The background is `#FAF9F5`, not white. Apart from pure white, all 21 greys are warm: red is always above green, and green above blue. The whole site looks printed on faintly yellow paper.

**Two voices.** Sans-serif states facts; serif carries ideas. The home statement opens with a bold sans-serif claim and switches to a regular serif for the explanation — two typefaces in one sentence.

**Restraint down to hierarchy.** Almost no shadows or gradients, and only three corner radii: 4px for media, 8–16px for cards, 999px for pills. Hierarchy comes entirely from size, weight, grey and space. Groups are separated by 1px hairlines, not boxes.

**Editorial, not filled.** The 12-column grid is used asymmetrically: small and large images alternate, the right side is left empty, cards start out of step. It reads like a magazine spread, not a shelf.

**Colour belongs to the illustrations.** The interface is almost pure greyscale; the orange appears only in the logo and a few buttons. Colour is handed to four illustration families — archival collage, gridded geometry, hand-drawn ink and block print — each with its own content, strict rules and a shared palette.

**Fluid, not stepped.** Type interpolates linearly between 390 and 1920 pixels; spacing steps at three breakpoints:

| Width | Columns | Margin | Section spacing |
|---|---|---|---|
| under 768 | 4 | 32 | 24 / 32 / 48 |
| 768 and up | 12 | 48 | 32 / 48 / 64 |
| 1280 and up | 12 | 80 | 48 / 64 / 96 |

**Accessibility by default.** A skip link, pause buttons on video, 127 `prefers-reduced-motion` branches, and the metric-matched fallback fonts mentioned above.

## What I changed for Chinese

Copying wasn't an option. The site's typefaces are proprietary, and, more importantly, its typography is designed for Latin text. I changed four things:

1. **Typefaces.** Hanken Grotesk for the sans, Newsreader — which also has an optical-size axis — for the serif, and Noto Sans and Serif SC for Chinese. The build generates metric-matched fallbacks for the Latin faces, so nothing jumps when they load.
2. **Punctuation.** Latin quotation marks and dashes are narrow and look cramped in Chinese. I split those few characters out with `unicode-range` so they use the full-width forms from the Chinese fonts.
3. **Line height and line breaks.** Chinese body text runs at 1.85 and is justified; large headlines may only break between phrases, so a two-character word never splits across lines.
4. **Header colour.** The sticky header switches theme over dark sections. It decides at its own midline, only looks at full-width sections, and waits for a 6px margin, so it never flickers at a boundary.

## What stayed with me

The strongest impression after measuring: what looks good is almost always the result of constraint. Few colours, so the illustrations stand out. Few radii, so each one means something. Type size is a formula, not a list of numbers.

This site is the result of that study. The full research notes, with every token and component parameter, are in the [repository](https://github.com/20240610ldx-hub/20240610ldx-hub.github.io/blob/main/docs/research/01-anthropic-design-study.md) (in Chinese).
