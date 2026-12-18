import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** Articles live in src/content/writing/<lang>/<slug>.md; the same slug in both languages is one article. */
const writing = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    category: z.string(),
    /** A hand-ink tile from src/assets/tiles/ (file name without .svg). */
    cover: z.string(),
    tone: z.enum(["peach", "cactus", "heather", "gray"]).default("peach"),
    coverLabel: z.string(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { writing };
