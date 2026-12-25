/** The drawn animals as pictures, each made once, when it is first wanted. */
import { BOX, KINDS, draw, type Kind, type Shape, type Tint } from "./fish";
import { drawGuest, type Guest } from "./guests";

const done = new Map<string, HTMLCanvasElement>();
/** `wide` pixels across; the height follows from the room a fish takes */
export function picture(id: Kind | Guest, wide: number): HTMLCanvasElement {
  const key = `${id} ${wide}`, had = done.get(key);
  if (had) return had;
  const f: { tints: Record<Tint, string>; shapes: Shape[] } = KINDS.some((k) => k.id === id) ? draw(id as Kind) : drawGuest(id as Guest);
  const e = document.createElement("canvas"), z = wide / BOX[2];
  e.width = wide;
  e.height = tall(wide);
  const c = e.getContext("2d")!;
  c.setTransform(z, 0, 0, z, -BOX[0] * z, -BOX[1] * z);
  if (id === "boat" || id === "turned") {
    // it stands on the ground
    c.fillStyle = "rgba(22, 18, 10, 0.42)";
    c.beginPath();
    c.ellipse(500, id === "boat" ? 146 : 152, id === "boat" ? 330 : 450, 15, 0, 0, 7);
    c.fill();
  }
  for (const s of f.shapes) {
    c.globalAlpha = s.a;
    c.fillStyle = f.tints[s.c];
    c.fill(new Path2D(s.d));
  }
  done.set(key, e);
  return e;
}
export const tall = (wide: number) => Math.round((wide * BOX[3]) / BOX[2]);
/** work that can wait, a piece at a time, so that the page never stops for it */
export function byAndBy(jobs: (() => void)[]) {
  const idle = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 30));
  const next = () => {
    jobs.shift()?.();
    if (jobs.length) idle(next);
  };
  idle(next);
}
