---
title: Learning layout from anthropic.com
description: Before building this site, I measured 16 pages of anthropic.com. Seven principles drawn from the numbers, and four changes I made for this site.
date: 2026-12-18
category: Design
cover: measured-layout
tone: heather
coverLabel: An ink ruler measuring three cut-paper blocks of a page layout
---

I have long admired the layout of anthropic.com. It uses almost no gradients or shadows and very little motion, yet it reads more like a carefully set journal than most sites do. Before building my own site, I measured it instead of imitating it from memory.

## How I measured it

I picked 16 representative pages — home, news, long-form articles, research, the engineering blog, company, careers and a model launch, among others. With Playwright at 1440px and 390px wide, I captured full-page screenshots and the computed style of every element, then read the site's 17 CSS files directly, about 1.26 MB in all. The screenshots stay on my machine; only the conclusions and the numbers are public.

Measuring catches what looking misses. The home statement measures 40.8px — a fluid size that scales continuously with the window, not a fixed number. The fallback fonts are metric-matched, so line heights don't move by a pixel when the web fonts load.

## Seven principles

**Paper, not screen.** The background is `#FAF9F5`, not white. Apart from pure white, all 21 greys are warm: green always sits above blue, and red never drops below green. The whole site looks printed on faintly yellow paper.

<figure>
  <img src="/figures/learning-layout-from-anthropic/greys-en.png" width="1600" height="980" loading="lazy" alt="Line chart: the x-axis runs through 21 greys from white to near-black; the y-axis shows red minus green and green minus blue. Green minus blue peaks near 10 levels in the light greys and shrinks as they darken; red minus green stays between 0 and 2. Neither line goes below zero." />
  <figcaption><strong>Channel gaps across the 21 greys</strong>From pure white (000) to near-black (1000), with each grey shown as a chip under the axis; the y-axis is the gap between neighbouring channels. Neither line dips below zero, so no step is a cool grey. Drawing this is how I noticed that red and green are equal in several dark steps: “red always above green” was my first impression, and the data says “never below”. Values from the site’s CSS variables.</figcaption>
</figure>

**Two voices.** Sans-serif states facts; serif carries ideas. The home statement opens with a bold sans-serif claim and switches to a regular serif for the explanation — two typefaces in one sentence.

**Nothing but hierarchy.** Almost no shadows or gradients, and only three corner radii: 4px for media, 8–16px for cards, 999px for pills. Hierarchy comes entirely from size, weight, grey and space. Groups are separated by 1px hairlines, not boxes.

**Editorial layout, not a full grid.** The 12-column grid is used asymmetrically: small and large images alternate, the right side stays empty, and cards are staggered. It reads like a magazine spread, not a shelf.

**Colour belongs to the illustrations.** The interface is almost pure greyscale; orange appears only in the logo and a few buttons. Colour goes to four illustration families — archival collage, gridded geometry, hand-drawn ink and block print — each assigned to one kind of content, with strict rules and a shared palette.

**Fluid, not stepped.** Type interpolates linearly between 390 and 1920 pixels; spacing steps at three breakpoints:

| Width (px) | Columns | Margin (px) | Section spacing (px) |
|---|---|---|---|
| under 768 | 4 | 32 | 24 / 32 / 48 |
| 768 and up | 12 | 48 | 32 / 48 / 64 |
| 1280 and up | 12 | 80 | 48 / 64 / 96 |

**Accessibility by default.** The site ships with a skip link, pause buttons on video, 127 `prefers-reduced-motion` branches, and the metric-matched fallback fonts mentioned above.

## Four changes

Copying wasn't an option. The site's typefaces are proprietary, and, more importantly, its typography is designed for Latin text. Adapting the system to my own bilingual site, I changed four things:

1. **Typefaces.** Hanken Grotesk for the sans, Newsreader — which also has an optical-size axis — for the serif, and Noto Sans and Serif SC for Chinese. The build generates metric-matched fallbacks for the Latin faces, so nothing jumps when they load.
2. **Punctuation.** Latin quotation marks and dashes are narrow and look cramped in Chinese. I split those few characters out with `unicode-range` so they use the full-width forms from the Chinese fonts.
3. **Line height and line breaks.** Chinese body text runs at 1.85 and is justified; large headlines may only break between phrases, so a two-character word never splits across lines.
4. **Header colour.** The sticky header switches theme over dark sections. It decides at its own midline, looks only at full-width sections, and adds 6px of hysteresis, so it never flickers at a boundary.

## Constraint makes the layout

The strongest impression after measuring: what looks good is almost always the result of constraint. Few colours make the illustrations stand out. Few radii give each one a job. Type size is a formula, not a list of numbers.

The site you are reading is the result of that measurement. The full research notes, with every design token and component parameter, are in the [repository](https://github.com/20240610ldx-hub/20240610ldx-hub.github.io/blob/main/docs/research/01-anthropic-design-study.md) (in Chinese).
