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

/**
 * Keep a number on the same line as what it counts or measures: "0.69 K", "30 m", "103 座",
 * "2026 年". The space after a figure becomes a no-break space when a unit or a Chinese
 * character follows it, so a line never ends on a bare number. Other spaces are left alone.
 */
const UNIT = String.raw`(?:K|°C|km|m|ha|kB|MB|GB|cm|mm|kg|t)(?![A-Za-z])`;
const GLUE = new RegExp(String.raw`(\d) (?=${UNIT}|[\u3400-\u9fff])`, "g");
export const glue = (text: string) => text.replace(GLUE, "$1\u00a0");

/** The same for HTML: only text between tags is touched, never a tag or its attributes. */
export const glueHtml = (html: string) => html.replace(/(^|>)([^<]+)/g, (_, open: string, text: string) => open + glue(text));
