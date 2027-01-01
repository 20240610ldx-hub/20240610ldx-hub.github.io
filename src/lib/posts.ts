/**
 * Every piece on the site — articles, works and studies — as one list of posts, for the index views,
 * search and the "related" popover. Built once per language per build.
 */
import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import { articles, slugOf, minutes } from "./writing";
import { WORKS, STAGES, hasPage, workPath, byStage, type Block, type Stage } from "../data/works";
import { collages } from "./collage";
import { STUDIES, FIELDS, studyPath } from "../data/research";
import { formatDate } from "./text";
import { tfidf, neighbours, sharedTerms } from "./vectors";
import { localize, type Lang } from "../i18n/ui";

export type Tone = "peach" | "cactus" | "heather" | "gray";
export type Cover =
  | { kind: "collage"; src: ImageMetadata }
  | { kind: "tile"; name: string; tone: Tone }
  | { kind: "grid"; stage: Stage; slug: string; variant: number }
  /** a study's particle scene (scripts/scenes.ts), painted on its tone */
  | { kind: "scene"; scene: string; tone: Tone; seed: number };

export interface Section {
  h: string;
  paras: string[];
}

export interface Post {
  /** "a:<slug>" for articles, "w:<slug>" for works, "s:<slug>" for studies: unique across all. */
  key: string;
  kind: "article" | "work" | "study";
  slug: string;
  href?: string;
  external: boolean;
  title: string;
  dek: string;
  category: string;
  /** Filter group: a work's stage id, an article's category, a study's field id. */
  group: string;
  time: number;
  when: string;
  /** For sorting a date to the day; works carry a free-text period instead. */
  date?: Date;
  cover: Cover;
  coverLabel: string;
  sections: Section[];
  minutes?: number;
  access?: "public" | "private";
  stack?: string[];
  /** Editorial order: a work's place in the featured set; everything else 99. */
  rank: number;
}

/** Hex fill behind a cover while it loads, and the dot colour in the search spiral. */
export const TONE: Record<Tone, string> = { peach: "#ebc9b7", cactus: "#bcd1ca", heather: "#cbcadb", gray: "#dedcd1" };

/** "2026.05 — 08" → end of the period, so "most recent" means most recently worked on. */
export function periodTime(period: string): number {
  const m = period.match(/(\d{4})(?:\.(\d{1,2}))?(?:\s*[—–-]\s*(?:(\d{4})\.)?(\d{1,2}))?/);
  if (!m) return 0;
  const y = Number(m[3] ?? m[1]);
  const mo = Number(m[4] ?? m[2] ?? 1);
  return Date.UTC(y, mo - 1, 1);
}

/** Markdown body → sections of plain paragraphs (headings split sections; lists become paragraphs). */
export function sectionsOf(md: string, intro = ""): Section[] {
  const plain = (s: string) =>
    s
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]+/g, "")
      .trim();
  const out: Section[] = [{ h: intro, paras: [] }];
  let fence = false;
  for (const block of md.replace(/\r/g, "").split(/\n{2,}/)) {
    const b = block.trim();
    // code fences may span blank lines: skip everything from an opening ``` to its closing one
    if (fence) {
      if (b.endsWith("```")) fence = false;
      continue;
    }
    if (b.startsWith("```")) {
      fence = !(b.length > 3 && b.endsWith("```"));
      continue;
    }
    if (!b || b.startsWith("<")) continue;
    const head = b.match(/^#{2,3}\s+(.+)/);
    if (head) {
      out.push({ h: plain(head[1]), paras: [] });
      const rest = b.split("\n").slice(1).join("\n").trim();
      if (rest) out[out.length - 1].paras.push(plain(rest));
      continue;
    }
    const lines = b.split("\n");
    if (lines.every((l) => /^\s*([-*]|\d+\.)\s/.test(l) || /^\s{2,}/.test(l))) {
      for (const l of lines) out[out.length - 1].paras.push(plain(l.replace(/^\s*([-*]|\d+\.)\s/, "")));
    } else {
      out[out.length - 1].paras.push(plain(b.replace(/^>\s?/gm, "").replace(/\n/g, "")));
    }
  }
  return out.filter((s) => s.h || s.paras.length);
}

const flat = (blocks: Block[]) => blocks.flatMap((b) => (Array.isArray(b) ? b : [b]));

async function build(lang: Lang): Promise<Post[]> {
  const stageName = (id: Stage) => STAGES.find((s) => s.id === id)!.name[lang];

  const arts: Post[] = (await articles(lang)).map((a) => {
    const slug = slugOf(a);
    const d = a.data;
    return {
      key: `a:${slug}`,
      kind: "article",
      slug,
      href: localize(`/writing/${slug}`, lang),
      external: false,
      title: d.title,
      dek: d.description,
      category: d.category,
      group: d.category,
      time: d.date.getTime(),
      when: formatDate(d.date, lang),
      date: d.date,
      cover: { kind: "tile", name: d.cover, tone: d.tone },
      coverLabel: d.coverLabel,
      sections: sectionsOf(a.body ?? ""),
      minutes: minutes(a, lang),
      rank: 99,
    };
  });

  const works: Post[] = WORKS.map((w) => {
    const pub = w.visibility === "public" ? w.links?.[0] : undefined;
    const href = hasPage(w) ? localize(workPath(w), lang) : pub?.href;
    const collage = collages[w.slug];
    return {
      key: `w:${w.slug}`,
      kind: "work",
      slug: w.slug,
      href,
      external: !hasPage(w) && Boolean(pub),
      title: w.title[lang],
      dek: w.summary[lang],
      category: stageName(w.stage),
      group: w.stage,
      time: periodTime(w.period),
      when: w.period,
      cover: collage ? { kind: "collage", src: collage } : { kind: "grid", stage: w.stage, slug: w.slug, variant: byStage(w.stage).indexOf(w) },
      coverLabel: w.coverLabel?.[lang] ?? "",
      sections: [
        ...(w.lede ? [{ h: "", paras: [w.lede[lang]] }] : []),
        ...(w.sections ?? []).map((s) => ({ h: s.title[lang], paras: flat(s.body[lang]) })),
      ],
      access: w.visibility,
      stack: w.stack,
      rank: w.featured ?? 99,
    };
  });

  const studies: Post[] = STUDIES.map((s, i) => {
    const date = new Date(`${s.date}T00:00:00Z`);
    return {
      key: `s:${s.slug}`,
      kind: "study",
      slug: s.slug,
      href: localize(studyPath(s.slug), lang),
      external: false,
      title: s.title[lang],
      dek: s.dek[lang],
      category: FIELDS.find((f) => f.id === s.topic)!.name[lang],
      group: s.topic,
      time: date.getTime(),
      when: formatDate(date, lang),
      date,
      // the generated collage (src/assets/collage/study-<slug>.jpg) where there is one, else the particle scene
      cover: collages[`study-${s.slug}`] ? { kind: "collage", src: collages[`study-${s.slug}`] } : { kind: "scene", scene: s.cover.scene, tone: s.cover.tone, seed: 17 + i },
      coverLabel: s.coverLabel?.[lang] ?? "",
      sections: [{ h: "", paras: s.hero.map((h) => h.text[lang]) }, ...s.findings.map((f) => ({ h: f.title[lang], paras: f.body.map((b) => b[lang]) }))],
      // listed by date everywhere; the research home features them in STUDIES order itself
      rank: 99,
    };
  });

  return [...arts, ...works, ...studies].sort((a, b) => b.time - a.time || a.key.localeCompare(b.key));
}

const cache = new Map<Lang, Promise<Post[]>>();
/** All posts in one language, newest first. */
export const posts = (lang: Lang) => {
  if (!cache.has(lang)) cache.set(lang, build(lang));
  return cache.get(lang)!;
};

/** A small square picture of a post's cover: a resized collage, or the generated SVG at /thumb/. */
export async function thumbOf(p: Post, size = 128): Promise<string> {
  if (p.cover.kind === "collage") {
    const img = await getImage({ src: p.cover.src, width: size, height: size, fit: "cover", format: "webp", quality: 70 });
    return img.src;
  }
  return `/thumb/${p.key.replace(":", "-")}.svg`;
}

/** Text a post is "about", for its vector: title and summary weigh double. */
const textOf = (p: Post) => [p.title, p.title, p.dek, p.dek, p.category, ...(p.stack ?? []), ...p.sections.flatMap((s) => [s.h, ...s.paras])].join("\n");

export interface RelCard {
  title: string;
  category: string;
  when: string;
  href?: string;
  external: boolean;
  thumb: string;
  tone: string;
}
export interface RelData {
  cards: Record<string, RelCard>;
  /** key → neighbours [key, similarity] (best first) and the words they share most. */
  links: Record<string, { n: [string, number][]; terms: string[] }>;
}

const relCache = new Map<Lang, Promise<RelData>>();
/** Related posts by TF-IDF cosine similarity, plus the card data the popover shows. */
export function related(lang: Lang): Promise<RelData> {
  if (!relCache.has(lang))
    relCache.set(
      lang,
      (async () => {
        const all = await posts(lang);
        const vecs = tfidf(all.map(textOf));
        const nb = neighbours(vecs, 4);
        const cards: RelData["cards"] = {};
        const links: RelData["links"] = {};
        for (const [i, p] of all.entries()) {
          cards[p.key] = {
            title: p.title,
            category: p.category,
            when: p.when,
            href: p.href,
            external: p.external,
            thumb: await thumbOf(p),
            tone: p.cover.kind === "tile" ? TONE[p.cover.tone] : "#e3dacc",
          };
          const terms = new Set<string>();
          const text = textOf(p);
          // vectors are lower-cased; show a Latin term as the post spells it ("Skill", not "skill")
          const cased = (t: string) => (/[a-z]/.test(t) ? (text.match(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"))?.[0] ?? t) : t);
          for (const n of nb[i].slice(0, 2)) for (const t of sharedTerms(vecs[i], vecs[n.index], 2)) terms.add(cased(t));
          links[p.key] = { n: nb[i].map((n) => [all[n.index].key, Math.round(n.sim * 1000) / 1000]), terms: [...terms].slice(0, 3) };
        }
        return { cards, links };
      })(),
    );
  return relCache.get(lang)!;
}
