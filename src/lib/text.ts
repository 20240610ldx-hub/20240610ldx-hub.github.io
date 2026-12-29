/**
 * Chinese display lines may only break between phrases (after 、，。—— etc.), never inside a
 * word like 来源. Wrap each phrase in an inline-block span. Latin text passes through whole.
 * A phrase may also break before an opening quote (区分 / “没有”和“没采到”), except straight
 * after a joining word, so “没有”和“没采到” stays one piece.
 */
export const phrases = (text: string) =>
  (text.match(/[^、，。；：！？]+?(?:[、，。；：！？]|——|$)/g) ?? [text]).flatMap((p) => p.split(/(?<=[^和与或及“])(?=“)/));

/**
 * For long Chinese headings, where a phrase is wider than the line: a break may fall between any two
 * words, never inside one (降温多 / 少), nor so that a particle opens a line or a small word is left
 * at its end. Gives HTML with <wbr> where a break may be, for an element with `word-break: keep-all`.
 */
const seg = new Intl.Segmenter("zh-CN", { granularity: "word" });
/** words of these studies that the segmenter does not know */
const TERMS = /二十四节气|节气|降温|斑块|学龄|适龄|地级市|县级|陆地型|不等于|不变|四倍|无一例外|[\d,.%—–-]+(?: ?(?:K|万|年|岁|个|以上|以下))*/g;
const NOT_BEFORE = /^[、，。；：！？”）》%—\s的地得了着过上下里中们个以]/;
const NOT_AFTER = /[“（《—\s才又也都不只更很将会比与和对从为在到把被换挪这那每]$/;
export const words = (text: string) => {
  const cuts = new Set(Array.from(seg.segment(text), (s) => s.index).filter((i) => i > 0 && !NOT_BEFORE.test(text.slice(i)) && !NOT_AFTER.test(text.slice(0, i))));
  for (const m of text.matchAll(TERMS)) for (let i = m.index + 1; i < m.index + m[0].length; i++) cuts.delete(i);
  return Array.from(text, (c) => ({ "&": "&amp;", "<": "&lt;" })[c] ?? c).map((c, i) => (cuts.has(i) ? `<wbr>${c}` : c)).join("");
};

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
