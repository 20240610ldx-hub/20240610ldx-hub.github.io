/**
 * The dyes: undyed silk for a year in which nothing changed, indigo for growth, madder for a fall,
 * deeper the larger. The colours are the page's own (views/ClothView.astro), light or dark.
 */
import { rgb, type V3 } from "../gl";

export const STOPS = [0, 2.5, 6, 12];
export const DYES = ["--undyed", "--indigo-1", "--indigo-2", "--indigo-3", "--madder-1", "--madder-2", "--madder-3", "--weld-1", "--weld-2", "--warp", "--shade"] as const;
export type Dyes = Record<(typeof DYES)[number], V3>;
export const dyes = (el: Element) => {
  const cs = getComputedStyle(el);
  return Object.fromEntries(DYES.map((d) => [d, rgb(cs.getPropertyValue(d))])) as Dyes;
};
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** the colour of a year's growth */
export function dye(g: number, D: Dyes): V3 {
  const a = Math.min(Math.abs(g), 12);
  const w = g < 0 ? ([D["--undyed"], D["--madder-1"], D["--madder-2"], D["--madder-3"]] as V3[]) : [D["--undyed"], D["--indigo-1"], D["--indigo-2"], D["--indigo-3"]];
  const i = a < STOPS[1] ? 0 : a < STOPS[2] ? 1 : 2;
  return mix(w[i], w[i + 1], (a - STOPS[i]) / (STOPS[i + 1] - STOPS[i]));
}
export const css = (c: V3) => `rgb(${c.map((x) => Math.round(x * 255)).join(" ")})`;
