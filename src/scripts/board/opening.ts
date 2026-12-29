/** The board on the study's stage (views/BoardView.astro): the scroll sets its clock. The scroll,
 *  the lines and the controls are scripts/opening.ts. */
import { LAST, STEPS } from "../../data/forms/board";
import { clamp01, runOpening } from "../opening";
import { Board } from "./board";

/** the year at a place on the stage: today under the title, then each line's year in turn */
const yearAt = (at: number) => {
  if (at < 0.1) return LAST;
  const k = Math.min(STEPS.length - 1, Math.floor(at)), from = STEPS[Math.max(0, k - 1)].year;
  return Math.round(from + (STEPS[k].year - from) * clamp01((at - k) / 0.6));
};

export function initBoard(root: HTMLElement) {
  const el = root.querySelector<HTMLElement>("[data-board]");
  if (!el) return;
  const board = new Board(el);
  runOpening(root, {
    lens: STEPS.map((s) => s.len),
    lag: 0.1,
    draw(at) {
      if (root.getBoundingClientRect().bottom > 0) board.show(yearAt(at));
    },
  });
  root.dataset.ready = "";
}
