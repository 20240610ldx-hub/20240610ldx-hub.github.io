/** A board on the page (components/board/Board.astro), turned to the year it is asked for. */
import { FIRST, LAST, RUNS, TRAINS, rowAt, tagText } from "../../data/forms/board";
import type { Lang } from "../../i18n/ui";
import { Flap } from "./flaps";

export class Board {
  readonly lang: Lang;
  readonly still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  year = LAST;
  private rows: Flap[][];
  private clock: Flap[];
  private when: HTMLElement | null;

  constructor(readonly root: HTMLElement) {
    this.lang = root.dataset.lang === "en" ? "en" : "zh";
    const flaps = (el: Element) => Array.from(el.querySelectorAll<HTMLElement>("[data-fl]"), (f) => new Flap(f));
    this.rows = Array.from(root.querySelectorAll("[data-row]"), flaps);
    this.clock = flaps(root.querySelector(".clock") as Element);
    this.when = root.querySelector("[data-when]");
  }

  show(y: number) {
    const year = Math.max(FIRST, Math.min(LAST, Math.round(y)));
    if (year === this.year) return;
    this.year = year;
    const { still, lang } = this;
    [...String(year)].forEach((c, i) => this.clock[i].to(c, "", i * 26, still));
    if (this.when) this.when.textContent = year === LAST ? (lang === "zh" ? "今天" : "today") : lang === "zh" ? "年底" : "at year's end";
    this.rows.forEach((flaps, i) => {
      const r = rowAt(RUNS[i], year), t = TRAINS[i];
      const faces = [r.tag === "none" ? "" : `${t.who[lang]}|${t.to[lang]}`, ...r.first.padStart(4, " "), ...r.due.padStart(4, " "), r.moves, tagText(r, lang)];
      // the turn runs down the board and along the row, never quite in step
      faces.forEach((v, k) => flaps[k].to(v, k === faces.length - 1 ? r.tag : "", 30 + i * 24 + k * 17 + ((i * 37 + k * 53) % 41), still));
    });
  }
}
