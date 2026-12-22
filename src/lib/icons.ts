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
  | "moon"
  | "chevron-left"
  | "chevron-right"
  | "arrow-down"
  | "grid"
  | "list"
  | "pause"
  | "play"
  | "home"
  | "chart"
  | "note"
  | "flow"
  | "stack"
  | "book"
  | "compass"
  | "pause-bare"
  | "play-bare";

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
  eye: { grid: 20, size: 20, d: "M1.8 10S4.8 4.9 10 4.9 18.2 10 18.2 10 15.2 15.1 10 15.1 1.8 10 1.8 10zM10 7.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z" },
  expand: { grid: 20, size: 14, d: "M11.8 3.5h4.7v4.7M16.2 3.8l-5 5M8.2 16.5H3.5v-4.7M3.8 16.2l5-5" },
  menu: { grid: 20, size: 20, d: "M3.5 5.5h13M3.5 10h13M3.5 14.5h6.5" },
  return: { grid: 20, size: 16, d: "M16.5 4.5v4a2.5 2.5 0 0 1-2.5 2.5H3.5M7.5 7l-4 4 4 4" },
  sun: {
    grid: 20,
    size: 20,
    d: "M10 6.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
    // rays live in their own group so they can pulse on hover
  },
  moon: { grid: 20, size: 20, d: "M16.6 12.4A7 7 0 0 1 7.6 3.4a7 7 0 1 0 9 9z" },
  "chevron-left": { grid: 20, size: 16, d: "M12.25 5.5L7.5 10l4.75 4.5" },
  "chevron-right": { grid: 20, size: 16, d: "M7.75 5.5L12.5 10l-4.75 4.5" },
  grid: { grid: 20, size: 20, d: "M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM11.5 11.5h5v5h-5z" },
  list: { grid: 20, size: 20, d: "M3.5 5.5h13M3.5 10h13M3.5 14.5h13" },
  "arrow-down": { grid: 20, size: 20, d: "M10 3.5v13M5 11.5l5 5 5-5" },
  pause: { grid: 20, size: 20, d: "M10 2.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM8.5 7.5v5M11.5 7.5v5" },
  play: { grid: 20, size: 20, d: "M10 2.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM8.5 7.25v5.5l4.25-2.75z" },
  // study bar: overview, findings, notes, all studies
  home: { grid: 20, size: 18, d: "M3.5 9L10 3.5 16.5 9M5 8v8.5h3.5v-4.5h3v4.5H15V8" },
  chart: { grid: 20, size: 18, d: "M3.5 3.5v13h13M7 13.5v-3M10.5 13.5v-6M14 13.5v-8" },
  note: { grid: 20, size: 18, d: "M5 3.5h7l3 3v10H5zM12 3.5v3h3M7.5 10h5M7.5 13h5" },
  flow: { grid: 20, size: 18, d: "M3.5 3.5h5v5h-5zM11.5 11.5h5v5h-5zM6 8.5v3.5a1.5 1.5 0 0 0 1.5 1.5h4" },
  stack: { grid: 20, size: 18, d: "M10 3.5l6.5 3.25L10 10 3.5 6.75zM3.5 10L10 13.25 16.5 10M3.5 13.25L10 16.5l6.5-3.25" },
  book: { grid: 20, size: 18, d: "M10 5.5C8.5 4.3 6.5 3.8 3.5 4v11c3-.2 5 .3 6.5 1.5 1.5-1.2 3.5-1.7 6.5-1.5V4c-3-.2-5 .3-6.5 1.5zM10 5.5v11" },
  // the study bar's Explore: a compass, its needle tilted
  compass: { grid: 20, size: 18, d: "M10 3.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM12.75 7.25l-1.6 3.9-3.9 1.6 1.6-3.9z" },
  // the hero's pause and play, inside the fuse ring (the ring is drawn by the page)
  "pause-bare": { grid: 20, size: 14, d: "M8 6.5v7M12 6.5v7" },
  "play-bare": { grid: 20, size: 14, d: "M7.75 6v8l6.25-4z" },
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
