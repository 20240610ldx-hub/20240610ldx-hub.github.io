/**
 * Square SVG thumbnails for posts without a raster cover: an article's hand-ink tile on its tone,
 * or a work's flat grid art. Used by the related popover, the table view and the search spiral.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { posts, TONE } from "../../lib/posts";
import { tiles } from "../../lib/tiles";
import { artFor, gridSvg } from "../../lib/art";
import { scene } from "../../scripts/scenes";

/** A study's particle scene as a small static picture: the light theme's inks, on a light wash of
 *  its tone (as PostCover paints it), the dots of one ink and opacity drawn as one path. */
const PAL = ["#141413", "#87867f", "#788c5d", "#6a9bcc", "#c46686", "#d97757", "#c99a6b", "#8f8db5"];
const wash = (hex: string, k = 0.42) => {
  const a = hex.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const b = [0xfa, 0xf9, 0xf5];
  return `#${a.map((v, i) => Math.round(v * k + b[i] * (1 - k)).toString(16).padStart(2, "0")).join("")}`;
};
function sceneSvg(name: string, seed: number, tone: string) {
  const { dots, sp } = scene(name, 480, { ink: 0, soft: 1, olive: 2, sky: 3, fig: 4, clay: 5, kraft: 6, heather: 7 }, seed);
  const xs = dots.map((d) => d.x), ys = dots.map((d) => d.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(820 / (x1 - x0), 820 / (y1 - y0));
  const ox = (1000 - (x1 - x0) * k) / 2 - x0 * k, oy = (1000 - (y1 - y0) * k) / 2 - y0 * k;
  const paths = new Map<string, string>();
  for (const d of dots) {
    const key = `${d.c}:${Math.round(Math.max(0, Math.min(1, d.a)) * 10)}`;
    // a dot's radius is given in screen pixels at about 5px spacing; keep that proportion here
    const r = Math.max(2, d.r * sp * k * 0.2);
    const x = ox + d.x * k, y = oy + d.y * k;
    paths.set(key, (paths.get(key) ?? "") + `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`);
  }
  const body = [...paths].map(([key, d]) => {
    const [c, a] = key.split(":").map(Number);
    return `<path d="${d}" fill="${PAL[c] ?? PAL[0]}" fill-opacity="${a / 10}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${wash(tone)}"/>${body.join("")}</svg>`;
}

export const getStaticPaths = (async () => {
  const all = await posts("zh");
  return all
    .filter((p) => p.cover.kind !== "collage")
    .map((p) => {
      const c = p.cover;
      let svg = "";
      if (c.kind === "tile") {
        // the tile's drawing at 82% on its tone, as the hero tile frames it
        const inner = tiles[c.name].replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
        svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${TONE[c.tone]}"/><svg x="90" y="90" width="820" height="820" viewBox="0 0 1000 1000" fill="none">${inner}</svg></svg>`;
      } else if (c.kind === "grid") {
        svg = gridSvg(artFor(c.stage, c.slug, "1/1", c.variant), "1/1");
      } else if (c.kind === "scene") {
        svg = sceneSvg(c.scene, c.seed, TONE[c.tone]);
      }
      return { params: { name: p.key.replace(":", "-") }, props: { svg } };
    });
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => new Response(props.svg as string, { headers: { "Content-Type": "image/svg+xml" } });
