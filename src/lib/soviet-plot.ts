/** Small helpers for the drawings of the Soviet study, used when the page is built and again in the browser. */

export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
export const logScale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + (Math.log(v / d0) / Math.log(d1 / d0)) * (r1 - r0);
export const f1 = (v: number) => v.toFixed(1);

/** a path through the points that exist, broken where one is missing */
export const path = (xs: number[], ys: (number | null | undefined)[], x: (v: number) => number, y: (v: number) => number) => {
  let d = "", pen = false;
  for (let i = 0; i < xs.length; i++) {
    const v = ys[i];
    if (v == null) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${x(xs[i]).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  }
  return d;
};

export const range = (a: number, b: number, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
