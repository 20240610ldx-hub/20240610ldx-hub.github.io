/**
 * Site-wide logical parent map for the Back button (Plan A: deterministic parent in the site tree,
 * upgraded at runtime by scripts/back-nav.ts when the reader came from another page on this site).
 *
 * Hierarchy:
 *   /
 *   ├── /work
 *   │   ├── /work/stage/[id]            → /work
 *   │   ├── /work/[slug]                → /work/stage/[stage]
 *   │   └── /ascii                      → /work
 *   ├── /writing
 *   │   └── /writing/[slug]             → /writing
 *   └── /research
 *       ├── /research/field/[id]        → /research
 *       └── /research/[slug]            → /research/field/[topic]
 *           ├── .../analysis            → /research/[slug]
 *           ├── .../explore             → /research/[slug]
 *           └── .../download            → /research/[slug]
 */
import { localize, type Lang } from "../i18n/ui";
import { FIELDS, STUDIES, fieldPath, studyPath } from "../data/research";
import { STAGES, WORKS, stagePath } from "../data/works";

export interface BackTarget {
  href: string;
  label: string;
  tip: string;
}

const shortTitle = (title: string) => {
  const cut = title.search(/[：:，,]\s*/);
  const head = cut > 0 ? title.slice(0, cut).trim() : title.trim();
  return head.length > 18 ? `${head.slice(0, 16)}…` : head;
};

export const formatBackTip = (label: string, lang: Lang) => (lang === "zh" ? `返回 ${label}` : `Back to ${label}`);

const make = (path: string, label: string, lang: Lang): BackTarget => ({
  href: localize(path, lang),
  label,
  tip: formatBackTip(label, lang),
});

const stripLang = (pathname: string) => {
  const c = pathname.replace(/\/$/, "") || "/";
  if (c === "/en") return "/";
  return c.startsWith("/en/") ? c.slice(3) : c;
};

/** Logical parent for any route on the site, or null on top-level pages. */
export function backTargetFor(pathname: string, lang: Lang): BackTarget | null {
  const zh = lang === "zh";
  const clean = stripLang(pathname).replace(/\/$/, "") || "/";

  // Top-level & utility routes do not carry a back button.
  if (["/", "/work", "/writing", "/research", "/about", "/search", "/404", "/lab", "/styleguide", "/styleguide/fonts"].includes(clean)) {
    return null;
  }

  // /ascii → /work
  if (clean === "/ascii") {
    return make("/work", zh ? "作品" : "Work", lang);
  }

  // /work/stage/[id] → /work
  if (clean.startsWith("/work/stage/")) {
    return make("/work", zh ? "作品" : "Work", lang);
  }

  // /work/[slug] → /work/stage/[stage]
  const workMatch = clean.match(/^\/work\/([^/]+)$/);
  if (workMatch) {
    const w = WORKS.find((x) => x.slug === workMatch[1]);
    const stage = w && STAGES.find((s) => s.id === w.stage);
    if (stage) return make(stagePath(stage.id), stage.name[lang], lang);
    return make("/work", zh ? "作品" : "Work", lang);
  }

  // /writing/[slug] → /writing
  if (/^\/writing\/[^/]+$/.test(clean)) {
    return make("/writing", zh ? "写作" : "Writing", lang);
  }

  // /research/field/[id] → /research
  if (clean.startsWith("/research/field/")) {
    return make("/research", zh ? "研究" : "Research", lang);
  }

  // /research/[slug]/(analysis|explore|download) → /research/[slug]
  const subStudy = clean.match(/^\/research\/([^/]+)\/(analysis|explore|download)$/);
  if (subStudy) {
    const s = STUDIES.find((x) => x.slug === subStudy[1]);
    const label = s ? shortTitle(s.title[lang]) : zh ? "研究" : "Study";
    return make(studyPath(subStudy[1]), label, lang);
  }

  // /research/[slug] → /research/field/[topic]
  const studyMatch = clean.match(/^\/research\/([^/]+)$/);
  if (studyMatch) {
    const s = STUDIES.find((x) => x.slug === studyMatch[1]);
    const field = s && FIELDS.find((f) => f.id === s.topic);
    if (field) return make(fieldPath(field.id), field.name[lang], lang);
    return make("/research", zh ? "研究" : "Research", lang);
  }

  return null;
}

/** Compact path → label dictionary for client-side referrer matching (Plan A). */
export function referrerLabels(lang: Lang): Record<string, string> {
  const zh = lang === "zh";
  const map: Record<string, string> = {
    "/": zh ? "首页" : "Home",
    "/work": zh ? "作品" : "Work",
    "/writing": zh ? "写作" : "Writing",
    "/research": zh ? "研究" : "Research",
    "/about": zh ? "关于" : "About",
    "/search": zh ? "检索" : "Search",
    "/research/international": zh ? "国际专栏" : "International series",
    "/research/archive": zh ? "研究档案" : "Research archive",
    "/ascii": zh ? "字山水" : "Landscape in Type",
  };
  for (const s of STAGES) map[stagePath(s.id)] = s.name[lang];
  for (const f of FIELDS) map[fieldPath(f.id)] = f.name[lang];
  for (const st of STUDIES) map[studyPath(st.slug)] = shortTitle(st.title[lang]);
  return map;
}
