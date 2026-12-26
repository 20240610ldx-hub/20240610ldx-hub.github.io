/**
 * Interactive controller for CountryPicker.astro — Anthropic-style Filter Modal.
 * Supports region pills, instant bilingual search, 1950 income-tier filter, progressive "Show all"
 * disclosure, multi-select up to `data-max`, and dispatches `picker-change` with `{ selected: number[] }`.
 */
import { N, nameOf } from "../../data/forms/cloth";
import type { Lang } from "../../i18n/ui";

export interface PickerElement extends HTMLElement {
  setPickerDisabled?: (disabled: boolean) => void;
  getPickerValue?: () => number[];
}

export function initCountryPicker(root: PickerElement) {
  const lang = (root.dataset.lang as Lang) || "zh";
  const zh = lang === "zh";
  const max = Number(root.dataset.max || "6");
  const defaultLabel = root.dataset.defaultLabel || (zh ? "筛选国家和地区" : "Filter");

  const openBtn = root.querySelector<HTMLButtonElement>("[data-cp-open]")!;
  const labelEl = root.querySelector<HTMLElement>("[data-cp-label]")!;
  const badgeEl = root.querySelector<HTMLElement>("[data-cp-badge]")!;
  const quickClear = root.querySelector<HTMLButtonElement>("[data-cp-quick-clear]")!;
  const dialog = root.querySelector<HTMLDialogElement>("[data-cp-dialog]")!;
  const closeBtn = root.querySelector<HTMLButtonElement>("[data-cp-close]")!;
  const doneBtn = root.querySelector<HTMLButtonElement>("[data-cp-done]")!;
  const clearBtn = root.querySelector<HTMLButtonElement>("[data-cp-clear]")!;
  const moreBtn = root.querySelector<HTMLButtonElement>("[data-cp-more]")!;
  const emptyEl = root.querySelector<HTMLElement>("[data-cp-empty]")!;
  const countEl = root.querySelector<HTMLElement>("[data-cp-count]")!;
  const hintEl = root.querySelector<HTMLElement>("[data-cp-hint]")!;
  const searchInput = root.querySelector<HTMLInputElement>("[data-cp-search]")!;
  const searchClear = root.querySelector<HTMLButtonElement>("[data-cp-search-clear]")!;
  const regionBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cp-region]"));
  const tierBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cp-tier]"));
  const grid = root.querySelector<HTMLElement>("[data-cp-grid]")!;
  const opts = Array.from(root.querySelectorAll<HTMLLabelElement>("[data-cp-opt]"));

  const selected = new Set<number>();
  const activeRegions = new Set<string>();
  let activeTier = "all";
  let query = "";
  let expanded = false;

  // Keep DOM order snapshot so collapsed featured order vs alphabetical order stays deterministic
  const alphaOrder = [...opts];

  const emit = () => {
    const list = [...selected];
    root.dispatchEvent(new CustomEvent("picker-change", { detail: { selected: list }, bubbles: true }));
  };

  const syncTrigger = () => {
    const list = [...selected];
    if (!list.length) {
      labelEl.textContent = defaultLabel;
      badgeEl.hidden = true;
      openBtn.removeAttribute("data-has-value");
      quickClear.hidden = true;
      return;
    }
    const names = list.map((k) => nameOf(k, lang));
    if (list.length === 1) {
      labelEl.textContent = names[0];
      badgeEl.hidden = true;
    } else if (list.length === 2) {
      labelEl.textContent = names.join(zh ? "、" : ", ");
      badgeEl.hidden = true;
    } else {
      labelEl.textContent = names.slice(0, 2).join(zh ? "、" : ", ");
      badgeEl.textContent = `+${list.length - 2}`;
      badgeEl.hidden = false;
    }
    openBtn.setAttribute("data-has-value", "");
    quickClear.hidden = openBtn.disabled;
  };

  const renderList = () => {
    const q = query.trim().toLowerCase();
    const filtering = q.length > 0 || activeRegions.size > 0 || activeTier !== "all";
    const showAll = expanded || filtering;
    const atLimit = selected.size >= max;

    let matched = 0;
    const matchedOpts: HTMLLabelElement[] = [];

    for (const opt of alphaOrder) {
      const k = Number(opt.dataset.k);
      const regionOk = !activeRegions.size || activeRegions.has(opt.dataset.region!);
      const tierOk = activeTier === "all" || opt.dataset.tier === activeTier;
      const queryOk = !q || (opt.dataset.search ?? "").includes(q);
      const isMatch = regionOk && tierOk && queryOk;

      const cb = opt.querySelector<HTMLInputElement>("[data-cp-check]")!;
      const isChecked = selected.has(k);
      cb.checked = isChecked;
      const lock = atLimit && !isChecked;
      cb.disabled = lock;
      opt.toggleAttribute("data-disabled", lock);

      if (isMatch) {
        matched++;
        matchedOpts.push(opt);
      }
      opt.hidden = true;
    }

    if (showAll) {
      // Restore clean alphabetical/pinyin order and show all matched
      for (const opt of alphaOrder) grid.appendChild(opt);
      for (const opt of matchedOpts) opt.hidden = false;
    } else {
      // Collapsed view: show selected items first + featured 8 items in curated order
      const featured = matchedOpts
        .filter((o) => o.dataset.featured !== undefined && !selected.has(Number(o.dataset.k)))
        .sort((a, b) => Number(a.dataset.featured) - Number(b.dataset.featured));
      const picked = matchedOpts.filter((o) => selected.has(Number(o.dataset.k)));
      const initial = [...picked, ...featured].slice(0, Math.max(8, picked.length));
      for (const opt of initial) {
        grid.appendChild(opt);
        opt.hidden = false;
      }
    }

    emptyEl.hidden = matched > 0;
    searchClear.hidden = !query.length;

    // Progressive disclosure button
    if (filtering || matched <= 8) {
      moreBtn.hidden = true;
    } else {
      moreBtn.hidden = false;
      moreBtn.textContent = expanded
        ? zh
          ? "收起列表"
          : "Show fewer"
        : zh
          ? `显示全部 ${N} 个国家和地区`
          : `Show all ${N} countries`;
    }

    // Hint & footer count
    hintEl.toggleAttribute("data-limit", atLimit);
    hintEl.textContent = atLimit
      ? zh
        ? `已达上限（${max} 根线）`
        : `Limit reached (${max})`
      : zh
        ? `最多同选 ${max} 根线`
        : `Up to ${max} threads`;

    if (selected.size > 0) {
      countEl.textContent = zh
        ? `已选 ${selected.size} 根 · 匹配 ${matched} 个`
        : `${selected.size} selected · ${matched} shown`;
    } else if (filtering) {
      countEl.textContent = zh ? `匹配 ${matched} / ${N} 个国家和地区` : `${matched} of ${N} countries`;
    } else {
      countEl.textContent = zh ? `${N} 个国家和地区` : `${N} countries`;
    }

    clearBtn.disabled = selected.size === 0 && !filtering;
    syncTrigger();
  };

  const open = () => {
    if (openBtn.disabled) return;
    renderList();
    dialog.showModal();
    openBtn.setAttribute("aria-expanded", "true");
    // Avoid jumping mobile keyboards automatically; keep focus cleanly on dialog/close
    requestAnimationFrame(() => {
      if (matchMedia("(pointer: fine)").matches) searchInput.focus({ preventScroll: true });
    });
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };

  openBtn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  doneBtn.addEventListener("click", close);

  dialog.addEventListener("close", () => {
    openBtn.setAttribute("aria-expanded", "false");
  });

  // Clicking on the backdrop (outside .cp-panel) closes the modal
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });

  regionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.cpRegion!;
      if (activeRegions.has(id)) activeRegions.delete(id);
      else activeRegions.add(id);
      btn.setAttribute("aria-pressed", String(activeRegions.has(id)));
      renderList();
    });
  });

  tierBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTier = btn.dataset.cpTier!;
      tierBtns.forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
      renderList();
    });
  });

  searchInput.addEventListener("input", () => {
    query = searchInput.value;
    renderList();
  });

  searchClear.addEventListener("click", () => {
    query = "";
    searchInput.value = "";
    renderList();
    searchInput.focus();
  });

  moreBtn.addEventListener("click", () => {
    expanded = !expanded;
    renderList();
  });

  grid.addEventListener("change", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches("[data-cp-check]")) return;
    const k = Number(input.value);
    if (input.checked) {
      if (selected.size < max) selected.add(k);
    } else {
      selected.delete(k);
    }
    renderList();
    emit();
  });

  const resetAll = () => {
    selected.clear();
    activeRegions.clear();
    activeTier = "all";
    query = "";
    expanded = false;
    searchInput.value = "";
    regionBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
    tierBtns.forEach((b, idx) => b.setAttribute("aria-checked", String(idx === 0)));
    renderList();
    emit();
  };

  clearBtn.addEventListener("click", resetAll);

  quickClear.addEventListener("click", () => {
    selected.clear();
    renderList();
    emit();
  });

  root.setPickerDisabled = (disabled: boolean) => {
    openBtn.disabled = disabled;
    quickClear.hidden = disabled || selected.size === 0;
  };
  root.getPickerValue = () => [...selected];

  if (root.hasAttribute("data-picker-disabled")) openBtn.disabled = true;
  renderList();
}
