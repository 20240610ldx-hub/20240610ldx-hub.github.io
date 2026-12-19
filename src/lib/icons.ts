/**
 * One icon set for the whole site, drawn after the reference's system: a 20-unit grid,
 * 1-unit strokes with round ends and joins, shown at 16px beside text (so the line lands
 * near 0.8px) and 20px on their own. The arrow is a long shaft with an open head five
 * units deep; the ↗ sits on a 14-unit grid and is shown at 10px after link text.
 * These are our own paths, not copies — only the proportions follow the reference.
 */
export type IconName =
  | "arrow-right"
  | "arrow-left"
  | "arrow-up-right"
  | "chevron-down"
  | "close"
  | "close-sm"
  | "more"
  | "download"
  | "search"
  | "menu"
  | "return"
  | "sun"
  | "moon";

interface Def {
  /** viewBox edge (square grid) or [w, h] */
  grid: number | [number, number];
  /** stroked path(s) */
  d?: string;
  /** filled path(s), drawn after the strokes */
  fill?: string;
  /** default rendered size in px (width) */
  size: number;
}

export const ICONS: Record<IconName, Def> = {
  "arrow-right": { grid: 20, size: 16, d: "M3.5 10h13M11.5 5l5 5-5 5" },
  "arrow-left": { grid: 20, size: 16, d: "M16.5 10h-13M8.5 5l-5 5 5 5" },
  "arrow-up-right": { grid: 14, size: 10, d: "M2.5 11.5l9-9M4.5 2.5h7v7" },
  "chevron-down": { grid: 20, size: 16, d: "M5.5 7.75L10 12.5l4.5-4.75" },
  close: { grid: 20, size: 20, d: "M5.5 5.5l9 9M14.5 5.5l-9 9" },
  "close-sm": { grid: 8, size: 8, d: "M.5.5l7 7M7.5.5l-7 7" },
  more: { grid: [12, 2], size: 12, fill: "M1 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm5 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm5 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" },
  download: { grid: 20, size: 16, d: "M10 3.5v9M6 8.5l4 4 4-4M3.5 13.5v2a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-2" },
  search: { grid: 20, size: 20, d: "M8.5 2.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM13 13l4.5 4.5" },
  menu: { grid: 20, size: 20, d: "M3.5 5.5h13M3.5 10h13M3.5 14.5h6.5" },
  return: { grid: 20, size: 16, d: "M16.5 4.5v4a2.5 2.5 0 0 1-2.5 2.5H3.5M7.5 7l-4 4 4 4" },
  sun: {
    grid: 20,
    size: 20,
    d: "M10 6.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
    // rays live in their own group so they can pulse on hover
  },
  moon: { grid: 20, size: 20, d: "M16.6 12.4A7 7 0 0 1 7.6 3.4a7 7 0 1 0 9 9z" },
};

/** Sun rays, separate from the disc so CSS can animate them (`.rays`). */
export const SUN_RAYS = "M10 2.5v1.5M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1.06 1.06M14.24 14.24l1.06 1.06M15.3 4.7l-1.06 1.06M5.76 14.24 4.7 15.3";

/** SVG markup for an icon; `size` overrides the default width (height follows the grid). */
export function icon(name: IconName, opts: { size?: number; cls?: string } = {}): string {
  const def = ICONS[name];
  const [gw, gh] = Array.isArray(def.grid) ? def.grid : [def.grid, def.grid];
  const w = opts.size ?? def.size;
  const h = Math.round((w * gh) / gw * 100) / 100;
  const cls = ["ico", `ico-${name}`, opts.cls].filter(Boolean).join(" ");
  const stroke = def.d ? `<path d="${def.d}" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>` : "";
  const rays = name === "sun" ? `<path class="rays" d="${SUN_RAYS}" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>` : "";
  const fill = def.fill ? `<path d="${def.fill}" fill="currentColor"/>` : "";
  return `<svg class="${cls}" width="${w}" height="${h}" viewBox="0 0 ${gw} ${gh}" aria-hidden="true" focusable="false">${stroke}${rays}${fill}</svg>`;
}
