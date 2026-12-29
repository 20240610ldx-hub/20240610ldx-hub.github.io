/** Hand-ink hero tiles (src/assets/tiles/*.svg), by file name. */
const files = import.meta.glob<string>("../assets/tiles/*.svg", { query: "?raw", import: "default", eager: true });

/** The same drawings as files of their own, for places the reader may never open. */
const urls = import.meta.glob<string>("../assets/tiles/*.svg", { query: "?url", import: "default", eager: true });
export const tileUrl = (name: string) => urls[`../assets/tiles/${name}.svg`];

export const tiles: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.split("/").pop()!.replace(/\.svg$/, ""), svg]),
);
