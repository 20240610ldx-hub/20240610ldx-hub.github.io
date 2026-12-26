---
title: Learning layout from anthropic.com
description: "Before building this site, I measured 16 pages of anthropic.com: seven principles drawn from the numbers, four changes made for Chinese, and one rule learned the hard way: replicate first, then improve."
date: 2026-12-18
category: Design
cover: measured-layout
tone: heather
coverLabel: An ink ruler measuring three cut-paper blocks of a page layout
---

I have long admired the layout of anthropic.com. It uses almost no gradients or shadows and very little motion, yet it reads more like a carefully set journal than most sites do. Admiring it is one thing; if you can't say what makes it good, you can't learn from it. Before building my own site, I measured it instead of imitating it from memory.

Measuring showed that most of what reads as “good-looking” is a set of numbers and a few rules behind them. This piece is about those numbers and rules, and about the mistakes I still made by trusting my eye when I set out to follow them.

## How I measured it

I picked 16 representative pages — home, news, long-form articles, research, the engineering blog, company, careers and a model launch, among others. With Playwright at 1440px and 390px wide, I captured full-page screenshots and the computed style of every element, then read the site's 17 CSS files directly, about 1.26 MB in all. The screenshots stay on my machine; only the conclusions and the numbers are public.

Measuring catches what looking misses. The home statement measures 40.8px — a fluid size that scales continuously with the window, not a fixed number. The fallback fonts are metric-matched, so line heights don't move by a pixel when the web fonts load. Even motion can be counted: across the site's transitions, 0.2 seconds appears 85 times, 0.15 seconds 48 times, 0.3 seconds 46 times and 0.25 seconds 33 times. Nearly all interaction feedback lands between 150 and 300 milliseconds — quick enough not to get in the way, slow enough to be seen.

## Seven principles

**Paper, not screen.** The background is `#FAF9F5`, not white. Apart from pure white, all 21 greys are warm: green always sits above blue, and red never drops below green. The whole site looks printed on faintly yellow paper.

<figure>
  <img src="/figures/learning-layout-from-anthropic/greys-en.png" width="1600" height="980" loading="lazy" alt="Line chart: the x-axis runs through 21 greys from white to near-black; the y-axis shows red minus green and green minus blue. Green minus blue peaks near 10 levels in the light greys and shrinks as they darken; red minus green stays between 0 and 2. Neither line goes below zero." />
  <figcaption><strong>Channel gaps across the 21 greys</strong>From pure white (000) to near-black (1000), with each grey shown as a chip under the axis; the y-axis is the gap between neighbouring channels. Neither line dips below zero, so no step is a cool grey. Drawing this is how I noticed that red and green are equal in several dark steps: “red always above green” was my first impression, and the data says “never below”. Values from the site’s CSS variables.</figcaption>
</figure>

**Two voices.** Sans-serif states facts; serif carries ideas. The home statement opens with a bold sans-serif claim and switches to a regular serif for the explanation — two typefaces in one sentence. Long articles divide the work the same way: body text in serif; headings, metadata and buttons in sans. What you read and what you press are told apart at a glance.

**Nothing but hierarchy.** Almost no shadows or gradients, and only three corner radii: 4px for media, 8–16px for cards, 999px for pills. Hierarchy comes entirely from size, weight, grey and space. Groups are separated by 1px hairlines, not boxes. Even shape carries meaning: navigation and tags are pills, buttons have small 8px corners. Pills say “go somewhere”, squarer corners say “do something”, and your hand knows which is which before you read the label.

**Editorial layout, not a full grid.** The 12-column grid is used asymmetrically: small and large images alternate, the right side stays empty, and cards are staggered. It reads like a magazine spread, not a shelf. The grid itself, though, is exact: margins, gutters and column counts live in a handful of variables, and every block starts on one column and ends on another.

<figure>
  <img src="/figures/learning-layout-from-anthropic/grid-en.webp" width="1600" height="980" loading="lazy" alt="Two screenshots of this site's home page with orange column bands drawn over them. On the left, 1440px wide: 12 columns, an 80px margin and 16px gutters, with the statement and the featured carousel aligned to the columns. On the right, 390px wide: 4 columns, a 32px margin and 16px gutters." />
  <figcaption><strong>The grid under this site's home page</strong>Screenshots from this site's own build, with orange column bands drawn from the grid variables in the page's CSS. Twelve columns on a wide screen, four on a phone; the gutter stays the same while the margin steps at each breakpoint.</figcaption>
</figure>

**Colour belongs to the illustrations.** The interface is almost pure greyscale; orange appears only in the logo and a few buttons. Colour goes to four illustration families — archival collage, gridded geometry, hand-drawn ink and block print — each assigned to one kind of content, with strict rules and a shared palette. The quieter the interface, the more the illustrations stand out.

**Fluid, not stepped.** Type interpolates linearly between 390 and 1920 pixels; spacing steps at three breakpoints:

| Width (px) | Columns | Margin (px) | Section spacing (px) |
|---|---|---|---|
| under 768 | 4 | 32 | 24 / 32 / 48 |
| 768 and up | 12 | 48 | 32 / 48 / 64 |
| 1280 and up | 12 | 80 | 48 / 64 / 96 |

Motion keeps the same restraint. On hover, only colour or opacity changes, or an arrow moves a few pixels; cards almost never grow. The boldest moment is the home page's video: it starts as a rounded card inside the page margins and, as you scroll, grows to full bleed — and how far it grows is computed from the margin variable itself.

**Accessibility by default.** The site ships with a skip link, pause buttons on video, 127 `prefers-reduced-motion` branches, and the metric-matched fallback fonts mentioned above. Image descriptions describe the whole picture instead of repeating the headline. Link underlines are 1px, set 0.18em below the text, and on hover the colour changes while the underline stays.

## Four changes

Copying wasn't an option. The site's typefaces are proprietary, and, more importantly, its typography is designed for Latin text. Adapting the system to my own bilingual site, I changed four things:

1. **Typefaces.** Hanken Grotesk for the sans, Newsreader — which also has an optical-size axis — for the serif, and Noto Sans and Serif SC for Chinese. The build generates metric-matched fallbacks for the Latin faces, so nothing jumps when they load.
2. **Punctuation.** Latin quotation marks and dashes are narrow and look cramped in Chinese. I split those few characters out with `unicode-range` so they use the full-width forms from the Chinese fonts.
3. **Line height and line breaks.** Chinese body text runs at 1.85 and is justified; large headlines may only break between phrases, so a two-character word never splits across lines.
4. **Header colour.** The sticky header switches theme over dark sections. It decides at its own midline, looks only at full-width sections, and adds 6px of hysteresis, so it never flickers at a boundary.

## Replicate first, then improve

Principles are easy to write down and full of traps once they meet a page. I set the first version of the article page from memory: roughly the right columns, roughly the right space, close enough, I thought. Placed next to the original, it was off by more than a little. The text column sat on the wrong columns, clicking the table of contents jumped instead of easing, the header stayed put when it should have tucked away, and the navigation pills sat a few pixels askew. Each was small. Together they took away the composure.

Since then I have kept one rule: **replicate first, then improve**. Before changing any part of a page, I measure that part of the original in a browser — the position and size of each box, the gaps, type sizes, colours, the curve and duration of each transition — at 375, 1280, 1440 and 2000 pixels wide. I build to those numbers, measure my own page with the same probes, and put the two screenshots side by side. Only when the numbers match is there anything to improve on.

The numbers often disagreed with memory. I had set the phone margin to 24px; it measures 32. The statement at the top of a research team page measures 40.78px, almost exactly the home statement's 40.8 — both follow the same type formula.

Some differences can't be measured, only tried. In a carousel, pressing “next” changed the picture but left keyboard focus on the previous slide: the incoming slide was still fading in and counted as invisible, so focus couldn't land on it. The fix was to make visibility switch the instant the slide changes and let opacity fade afterwards. Side by side the two pages looked identical; one press of Tab showed where they differed.

Replicating is not copying, either. The original's home page is short, with a single row of four cards; mine keeps a staggered gallery of six featured works and runs more than twice as long. That is deliberate: the original introduces a company, while mine sets out a body of work. Deciding where to differ after measuring is not the same as differing because you guessed.

## Constraint makes the layout

The strongest impression after measuring: what looks good is almost always the result of constraint. Few colours make the illustrations stand out. Few radii give each one a job. Type size is a formula, not a list of numbers.

The site you are reading is the result of that measurement. The full research notes, with every design token and component parameter, are in the [repository](https://github.com/20240610ldx-hub/20240610ldx-hub.github.io/blob/main/docs/research/01-anthropic-design-study.md) (in Chinese).
