/**
 * The interview explorer (views/DormExplore.astro). The interviews stand in the page as text; this
 * takes the pieces and lays them out: the cards of one question or one theme, two people side by
 * side, and the reading view of a single interview.
 *
 * Every view has an address: #q-why, #t-people, #p-08, #p-08-feel, #vs-02-15.
 */
import { arrow } from "../../lib/icons";

const two = (n: number) => String(n).padStart(2, "0");

export function initVoices(root: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string, el: ParentNode = root) => el.querySelector(s) as T;
  const $$ = <T extends HTMLElement = HTMLElement>(s: string, el: ParentNode = root) => Array.from(el.querySelectorAll<T>(s));
  const zh = root.lang.startsWith("zh");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const talks = new Map($$(".talk").map((t) => [Number(t.dataset.n), t]));
  const N = talks.size;
  const rows = $$<HTMLButtonElement>("[data-q]"), themes = $$<HTMLButtonElement>("[data-theme-of]");
  const asks = new Map(rows.map((r, i) => [r.dataset.q!, { no: i + 1, h: r.lastElementChild!.textContent!.trim() }]));
  const main = $("[data-main]"), read = $("[data-read]"), cards = $("[data-cards]"), score = $("[data-score]");
  const askOf = (q: string) => $(".talk section:not(.again)[data-of='" + q + "'] .ask");
  // the pieces move into the views, so the text itself need not be shown twice
  $("[data-talks]").hidden = true;

  // ---------------------------------------------------------------- the score
  const voices = $$(".voice"), axis = $("[data-axis]"), tip = $("[data-tip]");
  const segs = new Map(voices.map((v) => [Number(v.dataset.n), $$<HTMLAnchorElement>("[data-seg]", v)]));
  const longest = Number(getComputedStyle(root).getPropertyValue("--longest"));
  let view: { q?: string; t?: string } = { q: "why" };
  const slide = () => {
    const tape = $(".tape"), w = tape.clientWidth, box = score.getBoundingClientRect(), left = tape.getBoundingClientRect().left - box.left;
    if (!w) return;
    // with a question chosen the strips are drawn larger, and may run past either edge
    const px = (w / longest) * (view.q ? 1.5 : 1), line = w * 0.36;
    score.style.setProperty("--px", `${px}px`);
    axis.style.translate = `${left + line - 1}px 0`;
    axis.toggleAttribute("data-on", !!view.q);
    score.toggleAttribute("data-lined", !!view.q);
    for (const v of voices) {
      const own = segs.get(Number(v.dataset.n))!, reel = $(".reel", v);
      const hit = own.find((s) => s.dataset.seg === view.q);
      const at = hit ? Number(hit.style.getPropertyValue("--at")) * px : 0;
      const all = own.reduce((n, s) => n + Number(s.style.getPropertyValue("--w")), 0) * px;
      // someone whose answer is missing keeps their strip where the answer would have come
      reel.style.translate = view.q ? `${hit ? line - at : line - all}px 0` : "0 0";
      own.forEach((s) => s.toggleAttribute("data-on", view.q ? s.dataset.seg === view.q : s.dataset.t!.split(" ").includes(view.t!)));
      v.toggleAttribute("data-none", !own.some((s) => s.hasAttribute("data-on")));
    }
  };
  score.addEventListener("pointermove", (e) => {
    const s = (e.target as HTMLElement).closest<HTMLElement>("[data-seg]");
    if (!s) return void (tip.hidden = true);
    const n = Number(s.closest<HTMLElement>(".voice")!.dataset.n), talk = talks.get(n)!;
    const sec = $$("section", talk)[Number(s.dataset.i)], marks = $$("mark", sec).map((m) => m.textContent), key = `${n}-${s.dataset.i}`;
    if (tip.dataset.key !== key) {
      tip.dataset.key = key;
      const say = $(".say", sec).textContent!;
      const words = marks.length ? marks.join(zh ? "……" : " … ") : say;
      tip.innerHTML = "";
      const b = document.createElement("b"), p = document.createElement("p");
      b.textContent = `${$("h2", talk).textContent!.trim().replace(/\s+/g, " ")} · ${asks.get(s.dataset.seg!)!.h}`;
      p.textContent = words.length > (zh ? 64 : 150) ? `${words.slice(0, zh ? 62 : 146)}…` : words;
      tip.append(b, p);
    }
    tip.hidden = false;
    const box = score.getBoundingClientRect(), r = s.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    const x = Math.max(0, Math.min(box.width - w, e.clientX - box.left - w / 2)), below = r.bottom - box.top + 10;
    tip.style.translate = `${x}px ${r.top - h - 12 < 64 ? below : r.top - box.top - h - 10}px`;
  });
  score.addEventListener("pointerleave", () => (tip.hidden = true));

  // ---------------------------------------------------------------- the cards
  const name = (n: number) => $("h2", talks.get(n)!).textContent!.trim().replace(/\s+/g, " ");
  const card = (n: number, sec: HTMLElement, withQ: boolean) => {
    const li = document.createElement("li"), a = document.createElement("a"), q = sec.dataset.of!;
    li.className = "card";
    a.className = "hit";
    a.href = `#p-${two(n)}-${q}`;
    const who = document.createElement("p");
    who.className = "cw";
    who.innerHTML = `<i class="win ${$(`.voice[data-n="${n}"] .win`).classList.contains("yes") ? "yes" : "no"}" aria-hidden="true"></i>`;
    who.append(withQ ? `${name(n)} · ${asks.get(q)!.h}` : name(n));
    a.append(who);
    // a follow-up is shown with what was asked; the question itself is already the heading
    if (sec.classList.contains("again")) a.append($(".ask", sec).cloneNode(true));
    a.append($(".say", sec).cloneNode(true));
    const codes = sec.querySelector(".codes");
    if (codes) a.append(codes.cloneNode(true));
    li.append(a);
    return li;
  };
  const deal = () => {
    const list: HTMLElement[] = [], people = new Set<number>();
    for (const [n, t] of talks)
      for (const s of $$("section", t))
        if (view.q ? s.dataset.of === view.q : s.dataset.t!.split(" ").includes(view.t!)) {
          list.push(card(n, s, !view.q));
          people.add(n);
        }
    cards.replaceChildren(...list);
    const no = $("[data-no]"), theme = themes.find((t) => t.dataset.themeOf === view.t);
    no.hidden = !view.q;
    if (view.q) no.textContent = String(asks.get(view.q)!.no);
    $("[data-crumb]").textContent = view.q ? asks.get(view.q)!.h : theme!.dataset.name!;
    $("[data-count]").textContent = zh ? `${people.size} 人${list.length > people.size ? `，${list.length} 段` : ""}` : `${people.size} people${list.length > people.size ? `, ${list.length} answers` : ""}`;
    $("[data-al]").hidden = !view.q;
    $("[data-asked]").textContent = view.q ? askOf(view.q).textContent : zh ? "同一件事，会在不同的问题里说到。" : "The same thing comes up under different questions.";
  };
  const glow = $("[data-glow]");
  const press = () => {
    rows.forEach((r) => r.setAttribute("aria-pressed", String(r.dataset.q === view.q)));
    themes.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.themeOf === view.t)));
    const on = rows.find((r) => r.dataset.q === view.q);
    glow.style.opacity = on ? "1" : "0";
    if (on) {
      glow.style.translate = `${on.offsetLeft}px ${on.offsetTop}px`;
      glow.style.width = `${on.offsetWidth}px`;
      glow.style.height = `${on.offsetHeight}px`;
    }
  };
  const show = (v: typeof view) => {
    view = v;
    press();
    slide();
    deal();
  };
  $$<HTMLButtonElement>("[data-as]").forEach((b) =>
    b.addEventListener("click", () => {
      cards.dataset.layout = b.dataset.as;
      $$("[data-as]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }),
  );

  // ---------------------------------------------------------------- two side by side
  let pair: [number, number] = [8, 9];
  const beside = () => {
    $$("[data-side]").forEach((el, k) => {
      $$("[data-pick]", el).forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.pick) === pair[k])));
      $("[data-who]", el).replaceChildren(...Array.from($("header", talks.get(pair[k])!).children, (c) => c.cloneNode(true)));
    });
    $("[data-pairs]").replaceChildren(
      ...rows.map((r) => {
        const q = r.dataset.q!, s = document.createElement("section"), h = document.createElement("h3");
        h.innerHTML = `<span class="qn">${asks.get(q)!.no}</span>`;
        h.append(asks.get(q)!.h);
        s.append(h);
        for (const n of pair) {
          const d = document.createElement("div"), own = $$(`section[data-of="${q}"]`, talks.get(n)!);
          d.className = "half";
          d.dataset.name = name(n);
          if (!own.length) {
            const p = document.createElement("p");
            p.className = "none";
            p.textContent = zh ? "没有录上。" : "Not recorded.";
            d.append(p);
          }
          own.forEach((o) => {
            if (o.classList.contains("again")) d.append($(".ask", o).cloneNode(true));
            d.append($(".say", o).cloneNode(true));
            const c = o.querySelector(".codes");
            if (c) d.append(c.cloneNode(true));
          });
          s.append(d);
        }
        return s;
      }),
    );
  };

  // ---------------------------------------------------------------- one interview
  const seen = new Set<number>();
  let watch: IntersectionObserver | undefined, back = "#q-why";
  const open = (n: number, q?: string) => {
    const t = talks.get(n)!, text = $("[data-rtext]");
    const head = $("header", t).cloneNode(true) as HTMLElement;
    $("[data-rwho]").replaceChildren(...Array.from(head.children).filter((c) => !c.classList.contains("tl")));
    const line = head.querySelector(".tl");
    const parts = $$("section", t).map((s) => {
      const c = s.cloneNode(true) as HTMLElement;
      c.removeAttribute("id");
      return c;
    });
    text.replaceChildren(...(line ? [line] : []), ...parts);
    $("[data-back]").innerHTML = `${arrow({ dir: "left" })}<span>${zh ? "回到十六份访谈" : "Back to the interviews"}</span>`;
    const list = $("[data-rt]"), own = parts.filter((p) => !p.classList.contains("again"));
    list.replaceChildren(
      ...own.map((p) => {
        const li = document.createElement("li"), a = document.createElement("a"), id = p.dataset.of!;
        a.href = `#p-${two(n)}-${id}`;
        a.dataset.to = id;
        a.innerHTML = `<span class="qn">${asks.get(id)!.no}</span>`;
        a.append(asks.get(id)!.h);
        li.append(a);
        return li;
      }),
    );
    seen.add(n);
    const near = (d: number) => `#p-${two(((n - 1 + d + N) % N) + 1)}`;
    const [prev, next] = [$<HTMLAnchorElement>("[data-prev]"), $<HTMLAnchorElement>("[data-next]")];
    prev.href = near(-1);
    next.href = near(1);
    prev.innerHTML = `${arrow({ dir: "left" })}${zh ? "上一份" : "Previous"}`;
    next.innerHTML = `${zh ? "下一份" : "Next"}${arrow()}`;
    $("[data-of]").textContent = zh ? `${n} / ${N}` : `${n} of ${N}`;
    main.hidden = true;
    read.hidden = false;
    const mark = (id: string) => {
      $$("[data-to]").forEach((a) => (a.dataset.to === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      $("[data-tag]").textContent = asks.get(id)!.h;
    };
    watch?.disconnect();
    const upon = () => {
      const top = own.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.4).pop() ?? own[0];
      mark(top.dataset.of!);
    };
    watch = new IntersectionObserver(upon, { rootMargin: "-10% 0px -40% 0px", threshold: [0, 0.2, 0.5, 1] });
    own.forEach((s) => watch!.observe(s));
    const to = own.find((p) => p.dataset.of === q);
    parts.forEach((p) => p.toggleAttribute("data-lit", !!q && p.dataset.of === q));
    if (to) to.scrollIntoView({ block: "start", behavior: "instant" });
    else scrollTo({ top: Math.min(scrollY, root.getBoundingClientRect().top + scrollY - 60), behavior: "instant" });
    mark(q ?? own[0].dataset.of!);
  };
  $("[data-back]").addEventListener("click", () => {
    location.hash = back;
  });
  // moving about inside an open interview glides instead of building it again
  read.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("[data-to]");
    if (!a) return;
    e.preventDefault();
    history.replaceState(history.state, "", a.hash);
    $(`[data-rtext] section[data-of="${a.dataset.to}"]`).scrollIntoView({ block: "start", behavior: still.matches ? "instant" : "smooth" });
  });

  // ---------------------------------------------------------------- addresses
  const knob = $("[data-knob]"), ways = $$<HTMLButtonElement>("[data-way]");
  const way = (id: string) => {
    ways.forEach((w) => w.setAttribute("aria-selected", String(w.dataset.way === id)));
    $$("[data-pane]").forEach((p) => (p.hidden = p.dataset.pane !== id));
    const on = ways.find((w) => w.dataset.way === id)!;
    knob.style.translate = `${on.offsetLeft}px 0`;
    knob.style.width = `${on.offsetWidth}px`;
  };
  let place = 0;
  const route = (first = false) => {
    const h = location.hash.slice(1);
    const p = h.match(/^p-(\d\d)(?:-(\w+))?$/), vs = h.match(/^vs-(\d\d)-(\d\d)$/), q = h.match(/^q-(\w+)$/), t = h.match(/^t-(\w+)$/);
    const was = !read.hidden;
    const go = () => {
      if (p && talks.has(Number(p[1]))) {
        if (!was) place = scrollY;
        return open(Number(p[1]), p[2] && asks.has(p[2]) ? p[2] : undefined);
      }
      watch?.disconnect();
      read.hidden = true;
      main.hidden = false;
      if (vs && talks.has(Number(vs[1])) && talks.has(Number(vs[2]))) {
        pair = [Number(vs[1]), Number(vs[2])];
        way("pair");
        beside();
      } else {
        way("ask");
        show(q && asks.has(q[1]) ? { q: q[1] } : t && themes.some((x) => x.dataset.themeOf === t[1]) ? { t: t[1] } : was || !first ? view : { q: "why" });
      }
      if (h) back = `#${h}`;
      if (was) scrollTo({ top: place, behavior: "instant" });
    };
    const opening = !!p !== was && !first;
    if (opening && !still.matches && document.startViewTransition) document.startViewTransition(go);
    else go();
  };
  const to = (hash: string) => {
    history.replaceState(history.state, "", hash);
    route();
  };
  rows.forEach((r) => r.addEventListener("click", () => to(`#q-${r.dataset.q}`)));
  themes.forEach((t) => t.addEventListener("click", () => to(t.getAttribute("aria-pressed") === "true" ? "#q-why" : `#t-${t.dataset.themeOf}`)));
  ways.forEach((w) => w.addEventListener("click", () => to(w.dataset.way === "pair" ? `#vs-${two(pair[0])}-${two(pair[1])}` : view.q ? `#q-${view.q}` : `#t-${view.t}`)));
  $$("[data-side]").forEach((el, k) =>
    el.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-pick]");
      if (!b) return;
      const n = Number(b.dataset.pick), next: [number, number] = [...pair];
      // choosing the person already on the other side changes places
      if (next[1 - k] === n) next[1 - k] = next[k];
      next[k] = n;
      to(`#vs-${two(next[0])}-${two(next[1])}`);
    }),
  );
  root.addEventListener("keydown", (e) => {
    if (read.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft") $<HTMLAnchorElement>("[data-prev]").click();
    if (e.key === "ArrowRight") $<HTMLAnchorElement>("[data-next]").click();
    if (e.key === "Escape") location.hash = back;
  });
  addEventListener("hashchange", () => route());
  new ResizeObserver(() => {
    if (main.hidden) return;
    press();
    slide();
    const on = ways.find((w) => w.getAttribute("aria-selected") === "true");
    if (on) way(on.dataset.way!);
  }).observe(root);
  route(true);
  requestAnimationFrame(() => root.setAttribute("data-moving", ""));
  document.fonts?.ready.then(() => !main.hidden && (press(), slide()));
}
