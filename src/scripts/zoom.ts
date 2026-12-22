/**
 * "Zoom in" on an analysis figure, after the reference's: the figure lifts off the page and grows
 * into a sheet that nearly fills the window, its words and marks with it, and folds back to its
 * place on Escape, on the button or on a click beside it.
 *
 * What is gained differs, so the button is only there when there is something:
 *   a drawing         the same drawing, as large as the window allows (shown from +12% up);
 *   on a phone        its wide setting, which the page has no room for, to be panned across;
 *   the strip of 100  every county named, its dot flying to its row, each a link to its own page.
 *
 * The sheet is a modal <dialog>, so the page behind is inert and the focus stays inside; it is put
 * in the figure's own article, where the palette is defined.
 */
import { wireChart } from "./charts";

const SPRING = "linear(0, 0.055, 0.182, 0.337, 0.491, 0.63, 0.745, 0.837, 0.904, 0.953, 0.984, 1.004, 1.015, 1.019, 1.02, 1.018, 1.015, 1.012, 1.009, 1.007, 1.004, 1.003, 1.002, 1.001, 1)";
const ICON = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5h4.5V8M16.5 3.5 11.5 8.5M8 16.5H3.5V12M3.5 16.5l5-5"/></svg>';
const CLOSE = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>';

export function initZoom() {
  const zh = document.documentElement.lang.startsWith("zh");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const go = (e: Element, frames: Keyframe[], duration: number, delay = 0, fill: FillMode = "backwards") => {
    if (still.matches) return null;
    try {
      return e.animate(frames, { duration, delay, fill, easing: SPRING });
    } catch {
      return e.animate(frames, { duration, delay, fill, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
    }
  };

  /** the sheet's inner room, for a window this size */
  const room = () => {
    const side = Math.min(44, Math.max(10, innerWidth * 0.028));
    const pad = innerWidth < 700 ? 18 : 36;
    return { side, pad, w: Math.min(1720, innerWidth - side * 2) - pad * 2, h: innerHeight - side * 2 - pad * 2 };
  };
  const drawing = (fig: HTMLElement) => Array.from(fig.querySelectorAll<HTMLElement>(".pb svg")).find((s) => s.getBoundingClientRect().width > 0);

  document.querySelectorAll<HTMLElement>("[data-chart]").forEach((fig) => {
    const head = fig.querySelector<HTMLElement>(".ph, .ch");
    if (!head) return;
    const strip = fig.querySelector(".strip [data-name]") !== null;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "zoom-in";
    b.innerHTML = `${ICON}<span>${zh ? (strip ? "放大，看每个县" : "放大") : strip ? "Zoom in on every county" : "Zoom in"}</span>`;
    b.setAttribute("aria-haspopup", "dialog");
    head.append(b);
    const worth = () => {
      const phone = innerWidth < 700, d = drawing(fig);
      let on = strip;
      if (!strip && d) {
        const r = d.getBoundingClientRect(), R = room(), headH = head.offsetHeight + 40;
        on = phone ? fig.querySelector(".pb svg.wide") !== null : Math.min(R.w / r.width, (R.h - headH) / r.height) >= 1.12;
      }
      b.hidden = !on;
    };
    worth();
    let t = 0;
    addEventListener("resize", () => {
      window.clearTimeout(t);
      t = window.setTimeout(worth, 200);
    });
    b.addEventListener("click", () => open(fig, head, b, strip));
  });

  function open(fig: HTMLElement, head: HTMLElement, b: HTMLButtonElement, strip: boolean) {
    const R = room(), phone = innerWidth < 700;
    const dlg = document.createElement("dialog");
    dlg.className = `zoom${strip ? " named" : ""}${phone ? " pan" : ""}`;
    const title = head.querySelector(".pt, .title")?.textContent ?? "";
    dlg.setAttribute("aria-label", title);
    const bg = document.createElement("div");
    bg.className = "zoom-bg";
    const sheet = document.createElement("div");
    sheet.className = "zoom-sheet";
    sheet.style.setProperty("--pad", `${R.pad}px`);
    const x = document.createElement("button");
    x.type = "button";
    x.className = "zoom-x";
    x.setAttribute("aria-label", zh ? "收起" : "Close");
    x.innerHTML = CLOSE;
    const big = fig.cloneNode(true) as HTMLElement;
    big.removeAttribute("id");
    big.querySelectorAll(".zoom-in, details").forEach((e) => e.remove());
    big.classList.remove("near", "linked");
    big.style.visibility = "";
    sheet.append(big);
    dlg.append(bg, sheet, x);
    (fig.closest(".an") ?? document.body).append(dlg);

    const from = fig.getBoundingClientRect(), small = drawing(fig)?.getBoundingClientRect();
    const dots = Array.from(fig.querySelectorAll<HTMLElement>(".sd")).map((d) => d.getBoundingClientRect());
    const bar = innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = "hidden";
    if (bar) document.documentElement.style.paddingRight = `${bar}px`;
    dlg.showModal();
    x.focus({ preventScroll: true });
    // as large as both ways allow: a drawing keeps its shape
    const svg = phone ? big.querySelector<HTMLElement>(".pb svg.wide") : drawing(big);
    if (phone && svg) big.style.width = "1000px";
    else if (svg && small) {
      const rest = big.offsetHeight - svg.getBoundingClientRect().height;
      svg.style.maxWidth = `${Math.min(R.w, ((R.h - rest) * small.width) / small.height)}px`;
      svg.style.marginInline = "auto";
    }
    if (strip) name(big);
    wireChart(big);

    const to = sheet.getBoundingClientRect();
    const shape = (r: DOMRect, s: DOMRect) => `translate(${r.left - s.left}px, ${r.top - s.top}px) scale(${r.width / s.width}, ${r.height / s.height})`;
    const pose = () => {
      const now = big.getBoundingClientRect(), k = from.width / now.width;
      return `translate(${from.left - now.left}px, ${from.top - now.top}px) scale(${k})`;
    };
    if (!still.matches) {
      fig.style.visibility = "hidden";
      const s = bg.getBoundingClientRect();
      go(bg, [{ transform: shape(from, s) }, { transform: "none" }], 560);
      go(x, [{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], 420, 220);
      if (strip) {
        // the rows open up while each dot goes to its new place, left to right
        go(big, [{ opacity: 0 }, { opacity: 1 }], 380, 60);
        const at = Array.from(big.querySelectorAll<HTMLElement>(".sd"));
        at.forEach((d, i) => {
          const r = d.getBoundingClientRect(), f = dots[i];
          if (!f) return;
          const wait = 60 + ((f.left - from.left) / from.width) * 220;
          go(d, [{ transform: `translate(${f.left - r.left}px, ${f.top - r.top}px)` }, { transform: "none" }], 680, wait);
          go(d.querySelector(".nm")!, [{ opacity: 0 }, { opacity: 1 }], 260, wait + 420);
        });
      } else {
        big.style.transformOrigin = "0 0";
        go(big, [{ transform: pose() }, { transform: "none" }], 560);
      }
    }
    void to;

    let closing = false;
    const close = () => {
      if (closing) return;
      closing = true;
      const done = () => {
        dlg.close();
        dlg.remove();
        fig.style.visibility = "";
        document.documentElement.style.overflow = document.documentElement.style.paddingRight = "";
        b.focus({ preventScroll: true });
      };
      if (still.matches) return done();
      dlg.classList.add("going");
      sheet.scrollTo({ top: 0, left: 0 });
      const ease = { duration: 340, easing: "cubic-bezier(0.5, 0, 0.1, 1)", fill: "forwards" as const };
      bg.animate([{ transform: "none" }, { transform: shape(from, bg.getBoundingClientRect()) }], ease);
      x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
      if (strip) big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      else {
        big.style.transformOrigin = "0 0";
        big.animate([{ transform: "none" }, { transform: pose() }], ease);
      }
      window.setTimeout(done, 340);
    };
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    x.addEventListener("click", close);
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target === bg) close();
    });
  }

  /** the strip of counties, each dot with its name beside it: over and under the row by turns */
  function name(fig: HTMLElement) {
    for (const row of fig.querySelectorAll<HTMLElement>(".strip .row")) {
      const track = row.querySelector<HTMLElement>(".track")!;
      const w = track.clientWidth;
      // six lanes, the near ones first; the row is as high as the lanes it uses
      const seat = [-15, 15, -28, 28, -41, 41], lanes: number[] = seat.map(() => -Infinity);
      let up = 1, down = 0;
      const all = Array.from(track.querySelectorAll<HTMLElement>(".sd")).sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left));
      for (const d of all) {
        const a = document.createElement(d.dataset.href ? "a" : "span");
        a.className = "nm";
        a.textContent = d.dataset.name!;
        if (d.dataset.href) (a as HTMLAnchorElement).href = d.dataset.href;
        d.removeAttribute("tabindex");
        d.append(a);
        const c = (parseFloat(d.style.left) / 100) * w, half = a.offsetWidth / 2 + 3;
        // the end names keep inside the sheet
        const shift = Math.max(0, half - c) - Math.max(0, c + half - w);
        const l = c + shift - half, r = c + shift + half;
        let k = lanes.findIndex((x) => x <= l);
        if (k < 0) k = lanes.indexOf(Math.min(...lanes));
        lanes[k] = r;
        if (k % 2) down = Math.max(down, (k + 1) / 2);
        else up = Math.max(up, k / 2 + 1);
        a.style.setProperty("--y", `${seat[k]}px`);
        a.style.setProperty("--x", `${shift}px`);
      }
      row.style.setProperty("--up", String(up));
      row.style.setProperty("--down", String(down));
    }
  }
}
