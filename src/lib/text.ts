/**
 * Chinese display lines may only break between phrases (after 、，。—— etc.), never inside a
 * word like 来源. Wrap each phrase in an inline-block span. Latin text passes through whole.
 * A phrase may also break before an opening quote (区分 / “没有”和“没采到”), except straight
 * after a joining word, so “没有”和“没采到” stays one piece.
 */
export const phrases = (text: string) =>
  (text.match(/[^、，。；：！？]+?(?:[、，。；：！？]|——|$)/g) ?? [text]).flatMap((p) => p.split(/(?<=[^和与或及“])(?=“)/));

/** Calendar dates parse as UTC midnight: format in UTC so the build machine's timezone never shifts them. */
export const formatDate = (d: Date, lang: "zh" | "en") =>
  lang === "zh"
    ? `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
