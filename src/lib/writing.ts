import { getCollection, type CollectionEntry } from "astro:content";
import type { Lang } from "../i18n/ui";

export type Article = CollectionEntry<"writing">;

/** Published articles in one language, newest first. */
export async function articles(lang: Lang): Promise<Article[]> {
  const all = await getCollection("writing", (e) => e.id.startsWith(`${lang}/`) && !e.data.draft);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** "zh/learning-layout" → "learning-layout" */
export const slugOf = (a: Article) => a.id.slice(a.id.indexOf("/") + 1);

/** Rough reading time: ~400 Chinese characters or ~230 English words a minute. */
export function minutes(a: Article, lang: Lang) {
  const text = a.body ?? "";
  const n = lang === "zh" ? (text.match(/[\u4e00-\u9fff]/g) ?? []).length / 400 : text.split(/\s+/).length / 230;
  return Math.max(1, Math.round(n));
}

/** Articles that are about one work: article slug → work slug. */
export const relatedWork: Record<string, string> = {
  "mind-distill-factory-retrospective": "mind-distill-factory",
  "procurement-intelligence-retrospective": "procurement-intelligence",
};
