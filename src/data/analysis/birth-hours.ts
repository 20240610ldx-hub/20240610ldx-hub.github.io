import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";
import type { AnalysisLayout } from "./layout";

const stub = (lang: Lang): Analysis => ({
  title: "stub", dek: "stub", date: "2026", minutes: 1,
  blocks: [{ h: "why", id: "why" }, "stub text", { h: "a", id: "a" }, "stub"],
  notes: [],
});
export const birth: Record<Lang, Analysis> = { zh: stub("zh"), en: stub("en") };
const lay: AnalysisLayout = { intro: "why", patterns: [], setup: [], findings: [{ id: "a", h: "a" }], after: [], appendix: [], authors: ["x"] };
export const birthLayout: Record<Lang, AnalysisLayout> = { zh: lay, en: lay };
