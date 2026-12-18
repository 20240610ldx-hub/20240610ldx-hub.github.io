import type { ImageMetadata } from "astro";

type Glob = Record<string, { default: ImageMetadata }>;
const byName = (files: Glob): Record<string, ImageMetadata> =>
  Object.fromEntries(Object.entries(files).map(([path, mod]) => [path.split("/").pop()!.replace(/\.\w+$/, ""), mod.default]));

/** Collage covers, keyed by work slug (src/assets/collage/<slug>.jpg). */
export const collages = byName(import.meta.glob("../assets/collage/*.{jpg,png,webp}", { eager: true }));

/** Handscroll panels, keyed by stage id (src/assets/scroll/<stage>.jpg); side by side they make one scroll. */
export const scrollPanels = byName(import.meta.glob("../assets/scroll/*.{jpg,png,webp}", { eager: true }));
