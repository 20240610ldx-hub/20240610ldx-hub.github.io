/** The board in the reader's hands (components/board/BoardDesk.astro): a rail, two steps, a run
 *  through the years, and rows that show their dates. */
import { FIRST, LAST, saysAt } from "../../data/forms/board";
import { Board } from "./board";

export function initDesk(root: HTMLElement) {
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s) as T;
  const board = new Board(q("[data-board]"));
  const rail = q<HTMLInputElement>("[data-rail]"), play = q<HTMLButtonElement>("[data-run]"), say = q("[data-say]");
  const steps = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-by]"));
  q("[data-ctl]").hidden = false;

  let timer = 0;
  const set = (y: number, quiet = false) => {
    board.show(y);
    rail.value = String(board.year);
    rail.setAttribute("aria-valuetext", String(board.year));
    steps.forEach((b) => (b.disabled = board.year === (Number(b.dataset.by) < 0 ? FIRST : LAST)));
    // while it runs by itself the sentence changes on screen but is not read out year by year
    say.setAttribute("aria-live", quiet ? "off" : "polite");
    say.textContent = saysAt(board.year, board.lang);
  };
  const stop = () => {
    clearTimeout(timer);
    timer = 0;
    play.setAttribute("aria-pressed", "false");
  };
  const run = () => {
    if (board.year >= LAST) return stop();
    set(board.year + 1, true);
    timer = window.setTimeout(run, 1250);
  };
  rail.addEventListener("input", () => {
    stop();
    set(Number(rail.value));
  });
  steps.forEach((b) =>
    b.addEventListener("click", () => {
      stop();
      set(board.year + Number(b.dataset.by));
    }),
  );
  play.addEventListener("click", () => {
    if (timer) return stop();
    if (board.year === LAST) set(FIRST, true);
    play.setAttribute("aria-pressed", "true");
    timer = window.setTimeout(run, 1700);
  });

  const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-row]"));
  const dates = Array.from(root.querySelectorAll<HTMLElement>("[data-dates]"));
  rows.forEach((r, k) =>
    r.addEventListener("click", () => {
      rows.forEach((x) => x.setAttribute("aria-pressed", String(x === r)));
      dates.forEach((d, n) => (d.hidden = n !== k));
      const el = dates[k], b = el.getBoundingClientRect();
      if (b.top > innerHeight - 120) el.scrollIntoView({ block: "nearest", behavior: board.still ? "auto" : "smooth" });
    }),
  );
  set(LAST);
}
