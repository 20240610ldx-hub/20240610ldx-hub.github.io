/**
 * Interactive controller for the Kaifeng 3-tab Explore workspace (KaifengExplore.astro).
 * Handles tab switching + hash sync, numbered question grouping + drill-down, live search &
 * grid/list toggle, interactive nested-wall spatial map, side-by-side comparison studio with
 * independent local 0 m rulers, and the Record Reader dialog with keyboard Prev/Next/Esc.
 */
import type { KaifengExplorePayload } from "../data/explore/kaifeng";

type Way = "groups" | "map" | "compare";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function initKaifengExplore() {
  const root = document.querySelector<HTMLElement>("[data-kf-explore]");
  const raw = document.getElementById("kaifeng-explore-data")?.textContent;
  if (!root || !raw) return;

  const data = JSON.parse(raw) as KaifengExplorePayload;
  const zh = data.lang === "zh";
  const recById = new Map(data.records.map((r) => [r.id, r]));
  const siteById = new Map(data.sites.map((s) => [s.id, s]));
  const srcById = new Map(data.sources.map((s) => [s.id, s]));
  const cityByNo = new Map(data.cities.map((c) => [c.entry, c]));

  const lead = root.querySelector<HTMLElement>("[data-kx-lead]")!;
  const knob = root.querySelector<HTMLElement>("[data-kx-knob]")!;
  const wayBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-kx-way]")];
  const panes = [...root.querySelectorAll<HTMLElement>("[data-kx-pane]")];

  const WAY_ORDER: Way[] = ["groups", "map", "compare"];
  let currentWay: Way = "groups";

  const setWay = (w: Way, updateHash = true) => {
    currentWay = w;
    const idx = WAY_ORDER.indexOf(w);
    knob.style.transform = `translateX(${idx * 100}%)`;
    wayBtns.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.kxWay === w)));
    panes.forEach((p) => (p.hidden = p.dataset.kxPane !== w));
    const nextLead = lead.getAttribute(`data-lead-${w}`);
    if (nextLead) lead.textContent = nextLead;
    if (updateHash) history.replaceState(null, "", `#${w}`);
  };

  wayBtns.forEach((b) => b.addEventListener("click", () => setWay(b.dataset.kxWay as Way)));

  /* ---------------- TAB 1: GROUPS ---------------- */
  let activeQ = data.questions[0].id;
  let activeGroup: string | null = null;
  let query = "";

  const qaEl = root.querySelector<HTMLElement>("[data-kx-qa]")!;
  const qtxtEl = root.querySelector<HTMLElement>("[data-kx-qtxt]")!;
  const insideEl = root.querySelector<HTMLElement>("[data-kx-inside]")!;
  const inTitleEl = root.querySelector<HTMLElement>("[data-kx-in-title]")!;
  const inSubEl = root.querySelector<HTMLElement>("[data-kx-in-sub]")!;
  const tallyEl = root.querySelector<HTMLElement>("[data-kx-tally]")!;
  const bucketsEl = root.querySelector<HTMLElement>("[data-kx-buckets]")!;
  const crumbNoEl = root.querySelector<HTMLElement>("[data-kx-crumb-no]")!;
  const crumbEl = root.querySelector<HTMLElement>("[data-kx-crumb]")!;
  const cardsEl = root.querySelector<HTMLElement>("[data-kx-cards]")!;
  const emptyEl = root.querySelector<HTMLElement>("[data-kx-empty]")!;
  const findInput = root.querySelector<HTMLInputElement>("[data-kx-find]")!;
  const cardEls = [...root.querySelectorAll<HTMLLIElement>("[data-kx-card]")];

  const visibleOrder = (): string[] =>
    cardEls.filter((el) => !el.hidden).map((el) => el.dataset.kxCard!);

  const renderGroups = () => {
    const q = data.questions.find((x) => x.id === activeQ)!;
    root.querySelectorAll<HTMLButtonElement>("[data-kx-q]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.kxQ === activeQ));
    });

    qaEl.textContent = q.ask;
    qtxtEl.textContent = q.note;

    const gObj = activeGroup ? q.groups.find((g) => g.id === activeGroup) ?? null : null;
    if (gObj) {
      insideEl.hidden = false;
      inTitleEl.textContent = `${gObj.label} · ${gObj.recordIds.length}`;
      inSubEl.textContent = gObj.sub;
    } else {
      insideEl.hidden = true;
    }

    bucketsEl.innerHTML = q.groups
      .map((g) => {
        const dots = g.recordIds
          .map((rid) => {
            const rec = recById.get(rid)!;
            return `<i class="kdot ${rec.tone}" title="${esc(rid)}"></i>`;
          })
          .join("");
        const active = activeGroup === g.id ? " active" : "";
        return `<button type="button" class="kx-bucket${active}" data-kx-g="${esc(g.id)}">
          <span class="kx-bh"><b>${esc(g.label)}</b><em>${g.recordIds.length}</em></span>
          <span class="kx-bsub">${esc(g.sub)}</span>
          <span class="kx-dots" aria-hidden="true">${dots}</span>
        </button>`;
      })
      .join("");

    bucketsEl.querySelectorAll<HTMLButtonElement>("[data-kx-g]").forEach((b) => {
      b.addEventListener("click", () => {
        const gid = b.dataset.kxG!;
        activeGroup = activeGroup === gid ? null : gid;
        renderGroups();
      });
    });

    const allowedIds = gObj ? new Set(gObj.recordIds) : null;
    const term = query.trim().toLowerCase();
    let shown = 0;

    for (const el of cardEls) {
      const id = el.dataset.kxCard!;
      const hitGroup = !allowedIds || allowedIds.has(id);
      const hitQuery = !term || (el.dataset.search ?? "").includes(term);
      const show = hitGroup && hitQuery;
      el.hidden = !show;
      if (show) shown++;
    }

    crumbNoEl.textContent = String(q.no);
    crumbEl.textContent = gObj
      ? zh
        ? `${gObj.label} · ${shown} 条`
        : `${gObj.label} · ${shown} shown`
      : zh
        ? `${q.label} · 共 ${shown} 条记录`
        : `${q.label} · ${shown} records`;
    tallyEl.textContent = zh
      ? `当前显示 ${shown} / ${data.records.length} 条记录`
      : `Showing ${shown} / ${data.records.length} records`;
    emptyEl.hidden = shown > 0;
  };

  root.querySelectorAll<HTMLButtonElement>("[data-kx-q]").forEach((b) => {
    b.addEventListener("click", () => {
      activeQ = b.dataset.kxQ!;
      activeGroup = null;
      renderGroups();
    });
  });

  root.querySelector("[data-kx-clear-group]")?.addEventListener("click", () => {
    activeGroup = null;
    renderGroups();
  });

  findInput.addEventListener("input", () => {
    query = findInput.value;
    renderGroups();
  });

  root.querySelectorAll<HTMLButtonElement>("[data-kx-as]").forEach((b) => {
    b.addEventListener("click", () => {
      const layout = b.dataset.kxAs!;
      cardsEl.dataset.layout = layout;
      root.querySelectorAll<HTMLButtonElement>("[data-kx-as]").forEach((x) => {
        x.setAttribute("aria-pressed", String(x === b));
      });
    });
  });

  /* ---------------- RECORD READER DIALOG ---------------- */
  const dlg = root.querySelector<HTMLDialogElement>("[data-kx-dialog]")!;
  const dlgId = root.querySelector<HTMLElement>("[data-kx-dlg-id]")!;
  const dlgLvl = root.querySelector<HTMLElement>("[data-kx-dlg-lvl]")!;
  const dlgTitle = root.querySelector<HTMLElement>("[data-kx-dlg-title]")!;
  const dlgClaim = root.querySelector<HTMLElement>("[data-kx-dlg-claim]")!;
  const dlgDl = root.querySelector<HTMLElement>("[data-kx-dlg-dl]")!;
  const dlgSrc = root.querySelector<HTMLElement>("[data-kx-dlg-src]")!;
  const dlgPos = root.querySelector<HTMLElement>("[data-kx-dlg-pos]")!;
  let activeDlgId: string | null = null;
  let dlgSequence: string[] = data.records.map((r) => r.id);

  const toneColor = (tone: string) =>
    tone === "depth" ? "var(--rust)" : tone === "dim" ? "#b3833f" : tone === "elev" ? "#4d788b" : "#6b7d5b";

  const openRecord = (id: string, sequence?: string[]) => {
    const r = recById.get(id);
    if (!r) return;
    if (sequence && sequence.length) dlgSequence = sequence;
    activeDlgId = id;
    const src = srcById.get(r.source);
    const cityTags = r.cities
      .map((no) => cityByNo.get(no))
      .filter(Boolean)
      .map((c) => `${c!.entry}. ${c!.name}`)
      .join(" / ");

    dlgId.textContent = r.id;
    dlgId.style.background = toneColor(r.tone);
    dlgLvl.textContent = r.levelLabel;
    dlgTitle.textContent = r.site;
    dlgClaim.textContent = r.claim;

    const rows: [string, string][] = [
      [zh ? "所涉年代" : "Period", r.period],
      [zh ? "量测结果" : "Reading", `${r.reading}（${r.measureLabel}）`],
      [zh ? "起算基准" : "Datum", r.referenceLabel],
      [zh ? "对应六城" : "Cities table", cityTags || (zh ? "未直接列入六城索引" : "Not listed directly in cities table")],
    ];
    dlgDl.innerHTML = rows
      .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
      .join("");

    dlgSrc.innerHTML = src
      ? `<b>${esc(src.id)} · ${esc(src.author)}（${src.year}）</b><br>${esc(src.title)}<br><span>${zh ? "定位：" : "Locator: "}${esc(r.locator)}</span> · <a href="${esc(src.url)}" target="_blank" rel="noopener">${zh ? "查看出处 ↗" : "Open source ↗"}</a><br><span style="color:var(--ink-3)">${esc(src.read)}</span>`
      : esc(`${r.source} · ${r.locator}`);

    const idx = dlgSequence.indexOf(id);
    dlgPos.textContent = idx >= 0 ? `${idx + 1} / ${dlgSequence.length}` : "";
    if (!dlg.open) dlg.showModal();
  };

  const stepDialog = (delta: number) => {
    if (!activeDlgId || !dlgSequence.length) return;
    const idx = dlgSequence.indexOf(activeDlgId);
    const next = dlgSequence[(idx + delta + dlgSequence.length) % dlgSequence.length];
    openRecord(next, dlgSequence);
  };

  root.querySelectorAll<HTMLElement>("[data-kx-open]").forEach((el) => {
    el.addEventListener("click", () => {
      const seq = currentWay === "groups" ? visibleOrder() : data.records.map((r) => r.id);
      openRecord(el.dataset.kxOpen!, seq);
    });
  });

  root.querySelector("[data-kx-dlg-close]")?.addEventListener("click", () => dlg.close());
  root.querySelector("[data-kx-dlg-prev]")?.addEventListener("click", () => stepDialog(-1));
  root.querySelector("[data-kx-dlg-next]")?.addEventListener("click", () => stepDialog(1));
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") stepDialog(-1);
    if (e.key === "ArrowRight") stepDialog(1);
  });

  /* ---------------- TAB 2: SPATIAL MAP ---------------- */
  let mapFilter = "all";
  let activeNodeId = "t1";
  const mcrumbEl = root.querySelector<HTMLElement>("[data-kx-mcrumb]")!;
  const inspectorEl = root.querySelector<HTMLElement>("[data-kx-inspector]")!;
  const nodeEls = [...root.querySelectorAll<SVGGElement>("[data-kx-node]")];

  const siteMatchesFilter = (siteId: string) => {
    const s = siteById.get(siteId);
    if (!s) return false;
    if (mapFilter === "all") return true;
    if (mapFilter === "depth") return s.recordIds.some((id) => recById.get(id)?.measure === "depth");
    if (mapFilter === "reuse") return s.hasReuse;
    if (mapFilter === "flood") return s.hasFlood;
    return true;
  };

  const renderMap = () => {
    let matchedCount = 0;
    for (const el of nodeEls) {
      const id = el.dataset.kxNode!;
      const ok = siteMatchesFilter(id);
      if (ok) matchedCount++;
      el.classList.toggle("dimmed", !ok);
      el.classList.toggle("active", id === activeNodeId);
    }

    const filterLabel =
      root.querySelector<HTMLButtonElement>(`[data-kx-mf="${mapFilter}"]`)?.textContent ?? "";
    mcrumbEl.textContent = zh
      ? `当前显示：${filterLabel}（${matchedCount} / ${data.sites.length} 处）`
      : `Showing: ${filterLabel} (${matchedCount} / ${data.sites.length} loci)`;

    const s = siteById.get(activeNodeId)!;
    const recs = s.recordIds.map((id) => recById.get(id)!);
    inspectorEl.innerHTML = `<p class="ins-kicker">${esc(s.zone)}</p>
      <h2 class="ins-name">${esc(s.name)}</h2>
      <p class="ins-sum">${esc(s.summary)}</p>
      <ul class="ins-list" role="list">
        ${recs
          .map(
            (r) => `<li>
              <button type="button" class="ins-btn" data-ins-open="${esc(r.id)}">
                <div class="ins-rtop">
                  <b style="color:${toneColor(r.tone)}">${esc(r.id)} · ${esc(r.period)}</b>
                  <span>${esc(r.reading)}</span>
                </div>
                <p class="ins-claim">${esc(r.claim)}</p>
              </button>
            </li>`,
          )
          .join("")}
      </ul>`;

    inspectorEl.querySelectorAll<HTMLButtonElement>("[data-ins-open]").forEach((b) => {
      b.addEventListener("click", () => openRecord(b.dataset.insOpen!, s.recordIds));
    });
  };

  root.querySelectorAll<HTMLButtonElement>("[data-kx-mf]").forEach((b) => {
    b.addEventListener("click", () => {
      mapFilter = b.dataset.kxMf!;
      root.querySelectorAll<HTMLButtonElement>("[data-kx-mf]").forEach((x) => {
        x.setAttribute("aria-pressed", String(x === b));
      });
      if (!siteMatchesFilter(activeNodeId)) {
        const firstOk = data.sites.find((s) => siteMatchesFilter(s.id));
        if (firstOk) activeNodeId = firstOk.id;
      }
      renderMap();
    });
  });

  nodeEls.forEach((el) => {
    const pick = () => {
      activeNodeId = el.dataset.kxNode!;
      renderMap();
    };
    el.addEventListener("click", pick);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick();
      }
    });
  });

  /* ---------------- TAB 3: COMPARE STUDIO ---------------- */
  const selLeft = root.querySelector<HTMLSelectElement>('[data-kx-sel="left"]')!;
  const selRight = root.querySelector<HTMLSelectElement>('[data-kx-sel="right"]')!;
  const colLeft = root.querySelector<HTMLElement>('[data-kx-cmp-col="left"]')!;
  const colRight = root.querySelector<HTMLElement>('[data-kx-cmp-col="right"]')!;
  const presetBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-kx-preset]")];

  const renderLocalRulerSvg = (recs: KaifengExplorePayload["records"]) => {
    const depths = recs.filter((r) => r.measure === "depth" && r.lowM !== null);
    if (!depths.length) {
      return `<p style="margin:0;font-size:12px;color:var(--ink-3)">${zh ? "此处无埋深米数（多为尺寸、关系或推测记录）。" : "No depth-in-metres records at this locus."}</p>`;
    }
    const maxD = 15;
    const h = 210;
    const padT = 18;
    const padB = 14;
    const sy = (m: number) => padT + (m / maxD) * (h - padT - padB);

    const ticks = [0, 3, 6, 9, 12, 15]
      .map(
        (m) =>
          `<line x1="38" y1="${sy(m).toFixed(1)}" x2="310" y2="${sy(m).toFixed(1)}" stroke="currentColor" stroke-opacity="${m === 0 ? 0.5 : 0.12}" />
           <text x="32" y="${(sy(m) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" font-family="monospace" fill="currentColor" opacity="0.62">${m === 0 ? "0 m" : m}</text>`,
      )
      .join("");

    const marks = depths
      .map((r, i) => {
        const y1 = sy(r.lowM!);
        const isInt = r.highM !== null && r.highM !== r.lowM;
        const x = 58 + (i % 4) * 58;
        if (isInt) {
          const y2 = sy(r.highM!);
          return `<g>
            <rect x="${x - 8}" y="${y1.toFixed(1)}" width="16" height="${Math.max(4, y2 - y1).toFixed(1)}" fill="var(--rust)" fill-opacity="0.72" />
            <text x="${x}" y="${(y1 - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-family="monospace" font-weight="700" fill="currentColor">${esc(r.id)}</text>
          </g>`;
        }
        return `<g>
          <circle cx="${x}" cy="${y1.toFixed(1)}" r="5" fill="${r.reference === "street" ? "#b3833f" : "var(--rust)"}" />
          <text x="${x}" y="${(y1 - 8).toFixed(1)}" text-anchor="middle" font-size="9" font-family="monospace" font-weight="700" fill="currentColor">${esc(r.id)}</text>
        </g>`;
      })
      .join("");

    return `<svg viewBox="0 0 320 ${h}" style="width:100%;height:auto;display:block;color:var(--ink)" aria-hidden="true">${ticks}${marks}</svg>`;
  };

  const renderCompareCol = (el: HTMLElement, siteId: string) => {
    const s = siteById.get(siteId)!;
    const recs = s.recordIds.map((id) => recById.get(id)!);
    const observed = recs.filter((r) => r.level === "observed").length;
    const depths = recs.filter((r) => r.measure === "depth").length;
    const srcCount = new Set(recs.map((r) => r.source)).size;

    el.innerHTML = `<p class="cc-zone">${esc(s.zone)}</p>
      <h3 class="cc-name">${esc(s.name)}</h3>
      <div class="cc-kpis">
        <div><b>${recs.length}</b><span>${zh ? "记录数" : "Records"}</span></div>
        <div><b>${observed}</b><span>${zh ? "实测所见" : "Observed"}</span></div>
        <div><b>${depths} / ${srcCount}</b><span>${zh ? "埋深 / 出处" : "Depth / Src"}</span></div>
      </div>
      <div class="cc-ruler">
        <p class="cc-ruler-h">${zh ? "独立 0 m 标尺（仅本点埋深，非跨点等高）" : "LOCAL 0 m RULER (this locus only)"}</p>
        ${renderLocalRulerSvg(recs)}
      </div>
      <ul class="cc-list" role="list">
        ${recs
          .map(
            (r) => `<li>
              <button type="button" class="cc-btn" data-cmp-open="${esc(r.id)}">
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px">
                  <b style="font-family:var(--font-mono);color:${toneColor(r.tone)}">${esc(r.id)} · ${esc(r.period)}</b>
                  <span style="font-family:var(--font-mono)">${esc(r.reading)}</span>
                </div>
                <span style="color:var(--ink-2)">${esc(r.claim)}</span>
              </button>
            </li>`,
          )
          .join("")}
      </ul>`;

    el.querySelectorAll<HTMLButtonElement>("[data-cmp-open]").forEach((b) => {
      b.addEventListener("click", () => openRecord(b.dataset.cmpOpen!, s.recordIds));
    });
  };

  const renderCompare = () => {
    renderCompareCol(colLeft, selLeft.value);
    renderCompareCol(colRight, selRight.value);
    presetBtns.forEach((b) => {
      b.classList.toggle("active", b.dataset.left === selLeft.value && b.dataset.right === selRight.value);
    });
  };

  selLeft.addEventListener("change", renderCompare);
  selRight.addEventListener("change", renderCompare);
  presetBtns.forEach((b) => {
    b.addEventListener("click", () => {
      selLeft.value = b.dataset.left!;
      selRight.value = b.dataset.right!;
      renderCompare();
    });
  });

  // Initial render + URL hash restore
  const hash = location.hash.slice(1) as Way;
  setWay(WAY_ORDER.includes(hash) ? hash : "groups", false);
  renderGroups();
  renderMap();
  renderCompare();
}
