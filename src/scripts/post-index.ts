/**
 * PostIndex toolbar: filter, sort, search and view, kept in the URL.
 * Each view list holds the same items (data-key, -group, -time, -title, -text); filtering hides
 * items, sorting re-appends them in order, and the gallery re-slots what is visible so the
 * layout pattern restarts cleanly after a filter (lib/gallery.ts is the slot table).
 */
import { slotFor } from "../lib/gallery";

type View = "gallery" | "table" | "grid";
type Sort = "featured" | "recent" | "oldest" | "title";
interface State {
  view: View;
  sort: Sort;
  group: string;
  q: string;
}

const VIEWS: View[] = ["gallery", "table", "grid"];

export function initPostIndex(root: HTMLElement) {
  const params = new URLSearchParams(location.search);
  const defaultSort = (root.dataset.sort as Sort) || "recent";
  const defaultView = (root.dataset.defaultView as View) || "gallery";
  const state: State = {
    view: VIEWS.includes(params.get("view") as View) ? (params.get("view") as View) : defaultView,
    sort: (["featured", "recent", "oldest", "title"] as const).find((s) => s === params.get("sort")) ?? defaultSort,
    group: params.get("group") ?? "",
    q: params.get("q") ?? "",
  };
  const lists = [...root.querySelectorAll<HTMLElement>("[data-list]")];
  const count = root.querySelector<HTMLElement>("[data-count]")!;
  const empty = root.querySelector<HTMLElement>("[data-empty]")!;
  const input = root.querySelector<HTMLInputElement>("[data-q]")!;
  const segs = [...root.querySelectorAll<HTMLButtonElement>("[data-seg]")];
  const sels = new Map([...root.querySelectorAll<HTMLElement>("[data-sel]")].map((s) => [s.dataset.sel!, s]));
  const collator = new Intl.Collator(document.documentElement.lang || undefined);

  const itemsOf = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>("[data-key]")];
  const container = (list: HTMLElement) => (list.tagName === "DIV" ? list.querySelector("tbody")! : list);

  const apply = (push = true) => {
    root.dataset.view = state.view;
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const list of lists) {
      const items = itemsOf(list);
      const order = [...items].sort((a, b) => {
        if (state.sort === "title") return collator.compare(a.dataset.title!, b.dataset.title!);
        const d = Number(b.dataset.time) - Number(a.dataset.time);
        if (state.sort === "featured") return Number(a.dataset.rank) - Number(b.dataset.rank) || d;
        return state.sort === "oldest" ? -d : d;
      });
      const box = container(list);
      let i = 0;
      const visible: HTMLElement[] = [];
      for (const el of order) {
        const ok = (!state.group || el.dataset.group === state.group) && terms.every((t) => el.dataset.text!.includes(t));
        el.hidden = !ok;
        box.append(el);
        if (ok) visible.push(el);
      }
      if (list.dataset.list === "gallery") {
        for (const el of visible) {
          const s = slotFor(i);
          el.dataset.slot = s.id;
          el.dataset.size = s.size;
          el.dataset.shape = s.shape;
          if (i % 2 === 0 && i === visible.length - 1) el.dataset.alone = "";
          else delete el.dataset.alone;
          i++;
        }
      }
      shown = visible.length;
    }
    count.textContent = String(shown);
    empty.hidden = shown > 0;
    syncSelects();
    if (push) {
      const p = new URLSearchParams(location.search);
      for (const [k, v, def] of [
        ["view", state.view, defaultView],
        ["sort", state.sort, defaultSort],
        ["group", state.group, ""],
        ["q", state.q, ""],
      ] as const)
        v && v !== def ? p.set(k, v) : p.delete(k);
      const qs = p.toString();
      history.replaceState(history.state, "", `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`);
    }
  };

  /* ---- listbox selects ---- */
  const valueOf = (name: string) => (name === "group" ? state.group : name === "sort" ? state.sort : state.view);
  function syncSelects() {
    for (const [name, sel] of sels) {
      const btn = sel.querySelector<HTMLButtonElement>(".sel-btn")!;
      const v = valueOf(name);
      let label = btn.dataset.label ?? "";
      for (const o of sel.querySelectorAll<HTMLElement>("[role=option]")) {
        const on = o.dataset.v === v;
        o.setAttribute("aria-selected", String(on));
        if (on && name !== "group") label = o.dataset.btn ?? o.textContent!.trim();
        if (on && name === "group" && v) label = o.textContent!.trim();
      }
      btn.querySelector(".sel-v")!.textContent = label;
      if (name === "group") btn.toggleAttribute("data-on", Boolean(v));
    }
    for (const b of segs) b.setAttribute("aria-pressed", String(b.dataset.seg === state.group));
  }

  let openSel: HTMLElement | null = null;
  const close = (focus = false) => {
    if (!openSel) return;
    const btn = openSel.querySelector<HTMLButtonElement>(".sel-btn")!;
    openSel.querySelector<HTMLElement>(".sel-list")!.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (focus) btn.focus();
    openSel = null;
  };
  const options = (sel: HTMLElement) => [...sel.querySelectorAll<HTMLElement>("[role=option]")];
  const activate = (sel: HTMLElement, o: HTMLElement | undefined) => {
    for (const x of options(sel)) delete x.dataset.active;
    if (o) o.dataset.active = "";
  };
  const open = (sel: HTMLElement) => {
    if (openSel && openSel !== sel) close();
    openSel = sel;
    sel.querySelector<HTMLElement>(".sel-list")!.hidden = false;
    sel.querySelector(".sel-btn")!.setAttribute("aria-expanded", "true");
    activate(sel, options(sel).find((o) => o.getAttribute("aria-selected") === "true"));
  };
  const choose = (name: string, v: string) => {
    if (name === "group") state.group = v;
    else if (name === "sort") state.sort = v as Sort;
    else state.view = v as View;
    close(true);
    apply();
  };

  for (const [name, sel] of sels) {
    const btn = sel.querySelector<HTMLButtonElement>(".sel-btn")!;
    btn.addEventListener("click", () => (openSel === sel ? close() : open(sel)));
    btn.addEventListener("keydown", (e) => {
      const opts = options(sel);
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && openSel !== sel) {
        e.preventDefault();
        open(sel);
        return;
      }
      if (openSel !== sel) return;
      const i = opts.findIndex((o) => "active" in o.dataset);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        activate(sel, opts[(i + (e.key === "ArrowDown" ? 1 : opts.length - 1)) % opts.length]);
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        activate(sel, opts[e.key === "Home" ? 0 : opts.length - 1]);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (i >= 0) choose(name, opts[i].dataset.v!);
      } else if (e.key === "Escape") {
        e.preventDefault();
        close(true);
      } else if (e.key === "Tab") close();
    });
    sel.querySelector(".sel-list")!.addEventListener("click", (e) => {
      const o = (e.target as Element).closest<HTMLElement>("[role=option]");
      if (o) choose(name, o.dataset.v!);
    });
  }
  document.addEventListener("pointerdown", (e) => {
    if (openSel && !openSel.contains(e.target as Node)) close();
  });

  /* ---- segmented control: All + one per group, the same filter as the Filter menu ---- */
  for (const b of segs)
    b.addEventListener("click", () => {
      state.group = b.dataset.seg ?? "";
      apply();
    });

  /* ---- search ---- */
  input.value = state.q;
  let t = 0;
  input.addEventListener("input", () => {
    clearTimeout(t);
    t = window.setTimeout(() => {
      state.q = input.value.trim();
      apply();
    }, 120);
  });
  root.querySelector("[data-clear]")!.addEventListener("click", () => {
    state.group = "";
    state.q = "";
    input.value = "";
    apply();
  });

  /* outside links can set the filter: <a href="?group=collect#work-index" data-pi-group="collect"> */
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("[data-pi-group]");
    if (!a || !root.id || !a.hash.endsWith(root.id)) return;
    e.preventDefault();
    state.group = a.dataset.piGroup ?? "";
    apply();
    root.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });

  apply(false);
}
