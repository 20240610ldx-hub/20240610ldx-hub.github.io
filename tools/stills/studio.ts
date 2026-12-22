/**
 * The bench the home page's stills are taken on (see bake.py): the two WebGL openings, held at one
 * moment and drawn at any size, on any paper. Bundled by esbuild for the bake only; no page loads it.
 */
import { HeatField, type View } from "../../src/scripts/heatfield";
import { Terrain, type Key } from "../../src/scripts/terrain";

type Shot = { w: number; h: number; ss: number; tones: Record<string, string>; night: number; shift: [number, number]; fov: number };
const sheet = (o: Shot) => {
  const c = document.createElement("canvas");
  document.body.replaceChildren(c);
  return c;
};
const still = async (c: HTMLCanvasElement, draw: () => void) => {
  draw();
  await new Promise(requestAnimationFrame);
  draw();
  return c.toDataURL("image/png");
};

async function heat(o: Shot, view: Partial<View> & Pick<View, "eye" | "at">, places: [number, number, number][] = []) {
  const c = sheet(o);
  const F = HeatField.make(c, () => o.tones)!;
  F.size(o.w, o.h, o.ss);
  F.night = o.night;
  await F.ready;
  const v = { scan: 0, farms: 0, swap: 0, stand: 0, rings: 0, people: 0, move: 0, convert: 0, ...view } as View;
  const png = await still(c, () => F.draw(v, o.shift, o.fov));
  return { png, at: places.map((p) => F.project(...p)) };
}
async function land(o: Shot, key: Key, places: [number, number, number][] = []) {
  const c = sheet(o);
  const L = Terrain.make(c, () => o.tones)!;
  L.size(o.w, o.h, o.ss);
  L.night = o.night;
  await L.ready;
  const k = { contour: 0, city: 0, sites: 0, metro: 0, roads: 0, ...key };
  const png = await still(c, () => L.draw(k, o.shift, o.fov));
  return { png, at: places.map((p) => L.project(...p)) };
}
Object.assign(window, { heat, land });
