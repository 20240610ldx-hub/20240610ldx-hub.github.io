/** The same layer of ink under four seasons by four hours, each a small picture; choosing one turns the large picture to it. */
import { FIXED, skyAt, type Hour, type Season } from "./sky";

export function initSixteen(root: HTMLElement, art: any, choose: (season: Season, hour: Hour) => void) {
  const all = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-scene]"));
  const ink = document.createElement("canvas"), g = ink.getContext("2d")!;
  let left: HTMLButtonElement[] = [], raf = 0, width = 0;
  const one = () => {
    const b = left.shift();
    if (!b) return void (raf = 0);
    const [season, hour] = b.dataset.scene!.split(" ") as [Season, Hour], c = b.firstElementChild as HTMLCanvasElement;
    const k = (b.clientWidth * Math.min(2, devicePixelRatio || 1)) / art.W;
    [c.width, c.height] = [Math.round(art.W * k), Math.round(art.H * k)];
    art.under(c.getContext("2d")!, k, { ...skyAt(Date.now()), ...FIXED[hour], season, strength: 1 }, ink);
    raf = requestAnimationFrame(one);
  };
  const paint = () => {
    const w = all[0].clientWidth;
    if (!w || w === width) return;
    width = w;
    // the ink once, at twice the size it will be seen at, and tinted for each
    const k = Math.min(1, (w * 2 * Math.min(2, devicePixelRatio || 1)) / art.W);
    [ink.width, ink.height] = [Math.round(art.W * k), Math.round(art.H * k)];
    art.some(g, k, { sky: false, season: false, plain: true });
    left = [...all];
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(one);
  };
  new IntersectionObserver(([e]) => e.isIntersecting && paint(), { rootMargin: "400px" }).observe(root.querySelector("[data-sixteen-of]")!);
  addEventListener("resize", paint);
  all.forEach((b) => b.addEventListener("click", () => choose(...(b.dataset.scene!.split(" ") as [Season, Hour]))));
}
