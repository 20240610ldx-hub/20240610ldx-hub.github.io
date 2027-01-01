/**
 * What the sample paid for these goods, April–July 2026 against a year before, each cell's change in value split into
 * price (at this year's quantity) and quantity (at last year's unit value). Rare gases, whose weights are patchy, are left out.
 */
import D from "./supply-chain-data.json";

export interface Bill {
  id: string;
  v0: number;
  v1: number;
  price: number;
  qty: number;
}

type Cell = { r: string; c: string; w0: number; w1: number; v0: number; v1: number };

function sum(key: "r" | "c"): Bill[] {
  const out = new Map<string, Bill>();
  for (const d of D.cells as Cell[]) {
    if (d.c === "raregas" || !(d.w0 && d.w1 && d.v0 && d.v1)) continue;
    const p0 = d.v0 / d.w0, p1 = d.v1 / d.w1;
    const a = out.get(d[key]) ?? { id: d[key], v0: 0, v1: 0, price: 0, qty: 0 };
    a.v0 += d.v0;
    a.v1 += d.v1;
    a.price += (p1 - p0) * d.w1;
    a.qty += p0 * (d.w1 - d.w0);
    out.set(d[key], a);
  }
  return [...out.values()].sort((x, y) => y.v1 - y.v0 - (x.v1 - x.v0));
}

export const byImporter = sum("r");
export const byCommodity = sum("c");
export const total = byImporter.reduce((t, a) => ({ id: "all", v0: t.v0 + a.v0, v1: t.v1 + a.v1, price: t.price + a.price, qty: t.qty + a.qty }), { id: "all", v0: 0, v1: 0, price: 0, qty: 0 });
