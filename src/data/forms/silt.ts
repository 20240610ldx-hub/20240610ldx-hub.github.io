/** Where the cylinders stand along the ledge, in metres, and what is in them (scripts/silt, components/silt). */
import DATA from "../studies/yellow-river-silt-data.json";

/** settled silt weighs this much, kg to a cubic metre: a metre of water with C kg in it leaves C / 1350 m */
export const DRY = 1350;
export const CARD = 0.76; // mm, ISO/IEC 7810
export const YEARS = DATA.years.map(([y, runoff, load, kg, mm]) => ({ y: Number(y), runoff: Number(runoff), load: Number(load), kg: Number(kg), mm: Number(mm) }));
export const mean = (a: number, b: number) => {
  const q = YEARS.filter((r) => r.y >= a && r.y <= b), W = q.reduce((s, r) => s + r.runoff, 0), S = q.reduce((s, r) => s + r.load, 0);
  const kg = (S / W) * 1000;
  return { kg, mm: (kg / DRY) * 1000 };
};
export const THEN = mean(1956, 1969);
export const NOW = mean(2016, 2025);
/** the flood of July 2025: the most silt measured at Tongguan, and two days earlier on the Beiluo */
export const FLOOD = [{ kg: 291, mm: (291 / DRY) * 1000 }, { kg: 1070, mm: (1070 / DRY) * 1000 }];
export const AT = { pair: [0, 0.32], row: 2.6, pitch: 0.215, flood: [20, 20.4], hand: [23.2, 23.52] };
