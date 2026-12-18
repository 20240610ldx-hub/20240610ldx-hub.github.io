/** Hand-ink hero tiles (src/assets/tiles/*.svg), by file name. */
const files = import.meta.glob<string>("../assets/tiles/*.svg", { query: "?raw", import: "default", eager: true });

export const tiles: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.split("/").pop()!.replace(/\.svg$/, ""), svg]),
);
