import type { ImageMetadata } from "astro";

/** Hand-picked collage covers, keyed by work slug (src/assets/collage/<slug>.jpg). */
const files = import.meta.glob<{ default: ImageMetadata }>("../assets/collage/*.{jpg,png,webp}", { eager: true });

export const collages: Record<string, ImageMetadata> = Object.fromEntries(
  Object.entries(files).map(([path, mod]) => [path.split("/").pop()!.replace(/\.\w+$/, ""), mod.default]),
);
