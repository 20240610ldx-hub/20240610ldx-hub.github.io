/**
 * Reading mode (the eye in the header), after the reference's focus mode. styles/focus.css strips
 * the page to its text; this script flips the state, keeps the reader's place while the layout
 * changes under them, keeps the state in the URL, and hangs the figures in the margin as
 * numbered thumbnails that open full screen. Escape, the eye or the seal leads back out.
 */
import { icon } from "../lib/icons";

const FIGURES = ".report-col figure:not(.report-hero, .quote), .an .an-chart, .an figure.fig, [data-read-figure]";
/** what a line of text can be anchored to */
const BLOCKS = ":is(.report-col, .an, [data-read]) :is(p, h1, h2, h3, li, table)";

export function initFocus() {
  const toggles = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-focus-toggle]"));
  if (toggles.length === 0) return;
  const html = document.documentElement;
  const zh = html.lang.startsWith("zh");
  const eye = toggles.find((b) => b.classList.contains("eye"));
  let thumbs: { fig: HTMLElement; btn: HTMLButtonElement; art: HTMLElement; live: HTMLElement | null; w: number; h: number }[] = [];
  let zoom: HTMLDialogElement | null = null;

  const captionOf = (fig: HTMLElement) => {
    const c = fig.querySelector("figcaption");
    const t = fig.querySelector(".ttl, .title, h4");
    return ((c?.textContent ?? "").trim() || (t?.textContent ?? "").trim()).replace(/\s+/g, " ").replace(/^(图|表|Figure)\s*\d+[.。：:]?\s*/, "");
  };

  /** one thumbnail per figure, made the first time reading mode opens */
  const makeThumbs = () => {
    if (thumbs.length > 0) return;
    const figs = Array.from(document.querySelectorAll<HTMLElement>(FIGURES)).filter((f) => f.getClientRects().length > 0 && !f.parentElement?.closest(FIGURES));
    // measure them all as they stand, before any is hidden
    const sizes = figs.map((f) => ({ w: f.offsetWidth, h: f.offsetHeight }));
    figs.forEach((fig, i) => {
      const n = zh ? `图 ${i + 1}` : `Figure ${i + 1}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fthumb";
      btn.setAttribute("aria-label", zh ? `放大${n}` : `Enlarge ${n}`);
      const art = document.createElement("span");
      art.className = "ft-art";
      let live: HTMLElement | null = null;
      const imgs = Array.from(fig.querySelectorAll("img"));
      if (imgs.length > 0) {
        for (const im of imgs) {
          const c = im.cloneNode() as HTMLImageElement;
          c.alt = "";
          c.loading = "lazy";
          c.removeAttribute("style");
          art.append(c);
        }
      } else {
        // a live chart: a small, silent copy of it
        live = fig.cloneNode(true) as HTMLElement;
        live.classList.add("ft-live");
        live.removeAttribute("id");
        live.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
        live.querySelectorAll("figcaption, details").forEach((e) => e.remove());
        live.setAttribute("aria-hidden", "true");
        live.inert = true;
        art.append(live);
      }
      const top = document.createElement("span");
      top.className = "ft-top";
      top.innerHTML = `<span>${n}</span><i>${icon("expand", { size: 14 })}</i>`;
      const cap = document.createElement("span");
      cap.className = "ft-cap";
      cap.textContent = captionOf(fig);
      btn.append(top, art, cap);
      fig.before(btn);
      btn.addEventListener("click", () => open(fig, n));
      thumbs.push({ fig, btn, art, live, ...sizes[i] });
    });
  };

  /** hang the thumbnails in the left margin where there is one, none on top of another */
  const place = () => {
    if (!("focus" in html.dataset)) return;
    const margin = parseFloat(getComputedStyle(html).getPropertyValue("--grid-margin")) || 24;
    const bar = document.querySelector(".site-header .bar");
    const left = bar ? bar.getBoundingClientRect().left + parseFloat(getComputedStyle(bar).paddingLeft) : margin;
    let floor = -Infinity;
    for (const t of thumbs) {
      const col = t.btn.closest<HTMLElement>(".report-col, .an-prose, [data-read]") ?? t.btn.parentElement!;
      const room = col.getBoundingClientRect().left - left - 40;
      const hang = room >= 128;
      t.btn.toggleAttribute("data-hang", hang);
      const w = hang ? Math.min(200, room) : 132;
      t.btn.style.setProperty("--ft-w", `${w}px`);
      t.btn.style.left = "";
      t.btn.style.marginTop = "";
      if (t.live) {
        const k = w / t.w;
        t.live.style.width = `${t.w}px`;
        t.live.style.transform = `scale(${k})`;
        t.art.style.height = `${Math.round(Math.min(t.live.offsetHeight || t.h, t.h) * k)}px`;
      }
      if (hang) {
        const base = (t.btn.offsetParent as HTMLElement | null)?.getBoundingClientRect().left ?? 0;
        t.btn.style.left = `${left - base}px`;
        const r = t.btn.getBoundingClientRect();
        const y = r.top + scrollY;
        const push = Math.max(0, floor + 24 - y);
        if (push > 0) t.btn.style.marginTop = `${push}px`;
        floor = y + push + r.height;
      }
    }
  };

  const open = (fig: HTMLElement, n: string) => {
    if (!zoom) {
      zoom = document.createElement("dialog");
      zoom.className = "fzoom";
      zoom.innerHTML = `<div class="fz-head"><span class="fz-no"></span><p class="fz-cap"></p><button type="button" class="fz-close" aria-label="${zh ? "关闭" : "Close"}">${icon("close", { size: 18 })}</button></div><div class="fz-body"></div>`;
      zoom.querySelector(".fz-close")?.addEventListener("click", () => zoom?.close());
      document.body.append(zoom);
    }
    const d = zoom;
    (d.querySelector(".fz-no") as HTMLElement).textContent = n;
    (d.querySelector(".fz-cap") as HTMLElement).textContent = captionOf(fig);
    // the figure itself goes in, so a live chart stays live, and comes back when it closes
    const mark = document.createComment("figure");
    fig.before(mark);
    fig.removeAttribute("data-thumbed");
    (d.querySelector(".fz-body") as HTMLElement).replaceChildren(fig);
    d.addEventListener(
      "close",
      () => {
        mark.replaceWith(fig);
        fig.setAttribute("data-thumbed", "");
      },
      { once: true },
    );
    d.showModal();
  };

  const set = (on: boolean) => {
    // the first line of text on screen stays where it is
    const bar = 84;
    const at = scrollY < 40 ? null : Array.from(document.querySelectorAll<HTMLElement>(BLOCKS)).find((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().bottom > bar + 8 && !e.closest("[data-read-hide]"));
    const y = at?.getBoundingClientRect().top ?? 0;
    if (on) makeThumbs();
    html.toggleAttribute("data-focus", on);
    for (const t of thumbs) t.fig.toggleAttribute("data-thumbed", on);
    if (eye) {
      const label = (on ? eye.dataset.off : eye.dataset.on) ?? "";
      eye.setAttribute("aria-pressed", String(on));
      eye.setAttribute("aria-label", label);
      eye.dataset.tooltip = label;
    }
    const u = new URL(location.href);
    if (on) u.searchParams.set("focus", "true");
    else u.searchParams.delete("focus");
    history.replaceState(history.state, "", u);
    place();
    if (at) scrollBy({ top: at.getBoundingClientRect().top - y, behavior: "instant" });
    // pages that lay themselves out in script (sticky scenes, canvases) measure again
    dispatchEvent(new Event("resize"));
    dispatchEvent(new CustomEvent("focusmode", { detail: on }));
  };

  const flip = () => {
    const on = !("focus" in html.dataset);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm && document.startViewTransition) {
      html.dataset.vt = "focus";
      document.startViewTransition(() => set(on)).finished.finally(() => delete html.dataset.vt);
    } else set(on);
  };
  for (const b of toggles) b.addEventListener("click", flip);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && "focus" in html.dataset && !zoom?.open && !document.querySelector(":popover-open, dialog[open]")) flip();
  });
  let timer = 0;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = window.setTimeout(place, 120);
  });
  if ("focus" in html.dataset) {
    // opened from a link: the figures are measured in the full layout first
    html.removeAttribute("data-focus");
    set(true);
    addEventListener("load", place);
    document.fonts?.ready.then(place);
  }
}
