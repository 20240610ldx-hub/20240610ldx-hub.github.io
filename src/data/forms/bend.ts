/**
 * The numbers the First Bend figures are drawn from (tools/bend/make.py, out of the study's public tables),
 * and where things stand on the drawn landscapes (bend-land.json, written with the pictures).
 */
import D from "./bend.json";
import A from "./bend-land.json";

export interface Measured {
  v: number;
  lo?: number;
  hi?: number;
}
export type Valley = "wide" | "river";
export const { river: RIVER, sill: SILL } = D;
export const RISE: Measured = D.rise;
export const LAKE = { m: 2188 };
/** width of each valley 50, 100 and 200 m above its floor: median, quartiles */
export const WIDTHS = D.widths as Record<Valley, (Required<Measured> & { h: number })[]>;
export const LIMESTONE = D.limestone as { at: "longying" | "jinsha"; year: number; lo: number; hi: number }[];

export type Strand = "none" | "unsaid" | "south" | "mekong" | "red";
/** the 24 works in order of year: how far each was read, and which way it sends the old river */
export const WORKS = D.works as { year: number; zh: string; en: string; read: "full" | "part" | "quoted"; to: Strand }[];
/** Each number in millions of years ago. Null means no bound on that side. */
export const DATES = D.dates;

export const ANGLE = A.angle;

type Cut<T> = Record<"wide" | "tall", { w: number; h: number } & T>;
/** the drawn landscapes, in their own pixels: `m` and `py` are pixels to a metre of height, `km` and `px` along the ground */
export const LAND = A as unknown as {
  long: Cut<{ river: number; sill: [x: number, y: number]; m: number; km: number; floor: [km: number, x: number, y: number][] }>;
} & Record<"sill" | "river", Cut<{ floor: number; px: number; py: number; line: [metres: number, height: number][] }>> & {
  answers: Cut<{ stones: [x: number, y: number][]; strands: Record<Strand, [x: number, y: number][]> }>;
  /** `x0`, `y0`: kilometres east and north of Shigu at the drawing's corner; `km` pixels to a kilometre */
  turn: Cut<{ km: number; x0: number; y0: number; lens: [x: number, y: number, r: number] }>;
  basins: Cut<{ km: number; x0: number; y0: number }>;
  dates: Cut<{ top: number; my: number }>;
  caves: Cut<{ river: number; sill: [number, number]; caves: [metres: number, x: number, y: number][]; cave: [length: number, height: number] }>;
};
