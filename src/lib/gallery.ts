/**
 * Gallery slots, after the reference's research gallery: rows pair a wide piece with a narrow
 * one, sides alternate, and each narrow piece sits against its row differently (low, high,
 * centred), so the page reads as a layout rather than a grid. Slots repeat every six items; the
 * client re-slots visible items after filtering (scripts/post-index.ts) with the same table.
 */
export type Size = "l" | "m" | "s";
export type Shape = "wide" | "square";
export interface Slot {
  id: string;
  size: Size;
  shape: Shape;
}

export const SLOTS: Slot[] = [
  { id: "a1", size: "l", shape: "wide" }, // row A: large, left
  { id: "a2", size: "s", shape: "wide" }, //        small, right, vertically centred
  { id: "b1", size: "s", shape: "wide" }, // row B: small, left, sitting on the row's floor
  { id: "b2", size: "l", shape: "wide" }, //        large, right
  { id: "c1", size: "m", shape: "wide" }, // row C: medium, left
  { id: "c2", size: "s", shape: "square" }, //      small square, right, dropped a little
];

export const slotFor = (i: number) => SLOTS[i % SLOTS.length];
