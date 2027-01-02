// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import soon from "./tools/soon.mjs";

/** Self-hosted OFL files from the installed @fontsource-variable packages (latin subset). */
const fs = (/** @type {string} */ pkg, /** @type {string} */ file) => `@fontsource-variable/${pkg}/files/${file}`;

// Final type choice (2026-12-17): Hanken Grotesk · Newsreader · JetBrains Mono; Noto SC for Chinese.
// Latin faces go through Astro's font API so it can generate metric-matched fallbacks
// (size-adjust / ascent-override) — the same zero-layout-shift trick anthropic.com uses.
// Chinese uses the reader's own system fonts: PingFang / Songti on Apple devices, Microsoft YaHei /
// SimSun on Windows, Noto (Source Han) CJK on most Android phones and Linux. Many Android phones ship
// no Chinese serif, so serif text there falls back to the system sans. "Noto … SC Variable" stays at
// the head of each stack only for the share-card page (og/), which still loads those webfonts;
// ordinary pages never load them, so browsers skip the name.
const cjkSans = ["Noto Sans SC Variable", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", "sans-serif"];
const cjkSerif = ["Noto Serif SC Variable", "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", "serif"];

export default defineConfig({
  site: process.env.SITE_URL || "https://20240610ldx-hub.github.io",
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  trailingSlash: "ignore",
  i18n: {
    defaultLocale: "zh",
    locales: ["zh", "en"],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [soon(), sitemap({ i18n: { defaultLocale: "zh", locales: { zh: "zh-CN", en: "en" } }, filter: (page) => !page.includes("/styleguide") && !page.includes("/lab") })],
  // studies whose overview and analysis have become one page (views/JourneyView.astro and kin)
  redirects: {
    "/research/local-governance/analysis": "/research/local-governance",
    "/en/research/local-governance/analysis": "/en/research/local-governance",
    "/research/smallholder-response/analysis": "/research/smallholder-response",
    "/en/research/smallholder-response/analysis": "/en/research/smallholder-response",
    "/research/spinach-decimal-point/analysis": "/research/spinach-decimal-point",
    "/en/research/spinach-decimal-point/analysis": "/en/research/spinach-decimal-point",
    "/research/promised-years/analysis": "/research/promised-years",
    "/en/research/promised-years/analysis": "/en/research/promised-years",
    "/research/us-china-export-controls/analysis": "/research/us-china-export-controls",
    "/en/research/us-china-export-controls/analysis": "/en/research/us-china-export-controls",
    "/research/necessity-and-chance/analysis": "/research/necessity-and-chance",
    "/en/research/necessity-and-chance/analysis": "/en/research/necessity-and-chance",
    "/research/solar-terms/analysis": "/research/solar-terms",
    "/en/research/solar-terms/analysis": "/en/research/solar-terms",
    "/research/yangtze-ban/analysis": "/research/yangtze-ban",
    "/en/research/yangtze-ban/analysis": "/en/research/yangtze-ban",
    "/research/first-bend/analysis": "/research/first-bend",
    "/en/research/first-bend/analysis": "/en/research/first-bend",
    "/research/kaifeng/analysis": "/research/kaifeng",
    "/en/research/kaifeng/analysis": "/en/research/kaifeng",
    "/research/kaifeng/explore": "/research/kaifeng",
    "/en/research/kaifeng/explore": "/en/research/kaifeng",
  },
  build: { format: "directory" },
  devToolbar: { enabled: false },
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Hanken Grotesk",
      cssVariable: "--font-hanken",
      fallbacks: cjkSans,
      options: {
        variants: [
          { src: [fs("hanken-grotesk", "hanken-grotesk-latin-wght-normal.woff2")], weight: "100 900", style: "normal" },
          { src: [fs("hanken-grotesk", "hanken-grotesk-latin-wght-italic.woff2")], weight: "100 900", style: "italic" },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: "Newsreader",
      cssVariable: "--font-newsreader",
      fallbacks: cjkSerif,
      options: {
        variants: [
          { src: [fs("newsreader", "newsreader-latin-opsz-normal.woff2")], weight: "200 800", style: "normal" },
          { src: [fs("newsreader", "newsreader-latin-opsz-italic.woff2")], weight: "200 800", style: "italic" },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: "JetBrains Mono",
      cssVariable: "--font-jetbrains",
      fallbacks: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      options: {
        variants: [{ src: [fs("jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2")], weight: "100 800", style: "normal" }],
      },
    },
  ],
});
