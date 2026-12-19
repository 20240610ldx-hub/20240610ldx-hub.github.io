/**
 * Square SVG thumbnails for posts without a raster cover: an article's hand-ink tile on its tone,
 * or a work's flat grid art. Used by the related popover, the table view and the search spiral.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { posts, TONE } from "../../lib/posts";
import { tiles } from "../../lib/tiles";
import { artFor, gridSvg } from "../../lib/art";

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
      }
      return { params: { name: p.key.replace(":", "-") }, props: { svg } };
    });
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => new Response(props.svg as string, { headers: { "Content-Type": "image/svg+xml" } });
