/** Where each title of the Han list stands: six bays of shelves, set side by side on a wide screen and two by two on a tall one. */
export const CW = 1;
export const CH = 1.22;

export interface Bay {
  lue: number;
  /** left edge and top of the shelves */
  x: number;
  y: number;
  cols: number;
  rows: number;
  n: number;
}
export interface Layout {
  tall: boolean;
  bays: Bay[];
  /** per title: cell centre x, y */
  xy: Float32Array;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  floor: number;
}

/** titles come in catalogue order, grouped by division */
export function layout(lues: number[], tall: boolean): Layout {
  const count = [0, 0, 0, 0, 0, 0];
  for (const l of lues) count[l]++;
  const bays: Bay[] = [];
  const gapX = 1.6, gapY = 1.9;
  // which bays stand in which row of the wall
  const tiers = tall ? [[0, 1], [2, 3], [4, 5]] : [[0, 1], [2, 3, 4, 5]];
  let y = 0;
  for (const tier of tiers) {
    const rows = tall ? Math.max(...tier.map((l) => Math.ceil(count[l] / 12))) : 8;
    const cols = tier.map((l) => (tall ? 12 : Math.ceil(count[l] / rows)));
    const width = cols.reduce((a, c) => a + c * CW, 0) + gapX * (tier.length - 1);
    let x = -width / 2;
    tier.forEach((l, i) => {
      bays.push({ lue: l, x, y, cols: cols[i], rows, n: count[l] });
      x += cols[i] * CW + gapX;
    });
    y -= rows * CH + gapY;
  }
  // centre the wall on the origin
  const total = -y - gapY;
  for (const b of bays) b.y += total / 2;
  const xy = new Float32Array(lues.length * 2);
  const seen = [0, 0, 0, 0, 0, 0];
  lues.forEach((l, i) => {
    const b = bays.find((q) => q.lue === l)!, k = seen[l]++;
    xy[i * 2] = b.x + (k % b.cols) * CW + CW / 2;
    xy[i * 2 + 1] = b.y - Math.floor(k / b.cols) * CH - CH / 2;
  });
  const minX = Math.min(...bays.map((b) => b.x)), maxX = Math.max(...bays.map((b) => b.x + b.cols * CW));
  const maxY = Math.max(...bays.map((b) => b.y)), minY = Math.min(...bays.map((b) => b.y - b.rows * CH));
  return { tall, bays, xy, minX, maxX, minY, maxY, floor: minY - 3 };
}
