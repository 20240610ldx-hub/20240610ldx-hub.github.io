/**
 * Interactive controller for the pure-code Kaifeng 3-tab Explore workspace (zero AI illustrations!):
 *   1. Evidence Graph:  4-tier spring-physics Force Graph (6 Cities ↔ 9 Loci ↔ 39 Records ↔ 9 Sources)
 *                       with live citation-chain highlighting + toggleable 60fps Cluster Flight particles
 *                       + synchronized Dynasty Timeline Scrubber & search.
 *   2. CAD Topology:    Zoom/pan pure-vector nested-wall blueprint SVG with 6 layer toggles
 *                       + Two-Point Transect Slicer computing live datum compatibility.
 *   3. Datum Lab:       3-column Dual-Core ΔH Studio + Connected 4-Axis Slope Bridge SVG.
 */
import type { KaifengExplorePayload } from "../data/explore/kaifeng";

type Way = "groups" | "map" | "compare";
type GMode = "force" | "cluster";

type SiteWithPos = KaifengExplorePayload["sites"][number] & {
  ax: number;
  ay: number;
  depthTag: string;
};

interface Payload extends Omit<KaifengExplorePayload, "sites"> {
  sites: SiteWithPos[];
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const quart = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

const DYNASTY_IDS = ["all", "wei", "tang", "song", "jin", "yuan", "ming", "qing"] as const;

function matchesDynasty(r: Payload["records"][number], d: string): boolean {
  if (d === "all") return true;
  if (d === "wei") return r.periodKey === "daliang";
  if (d === "tang") return r.periodKey === "tang" || r.periodKey === "tang-song";
  if (d === "song") return r.periodKey === "song" || r.periodKey === "tang-song" || r.periodKey === "multi";
  if (d === "jin") return r.periodKey === "jin" || r.id === "J1";
  if (d === "yuan") return r.periodKey === "yuan" || r.id === "G2";
  if (d === "ming") return r.periodKey === "ming" || r.id === "R1" || r.id === "G2" || r.id === "F5";
  if (d === "qing") return r.periodKey === "qing" || r.id === "R1" || r.id === "G2" || r.id === "F5";
  return true;
}

export function initKaifengExplore() {
  const root = document.querySelector<HTMLElement>("[data-kf-explore]");
  const raw = document.getElementById("kaifeng-explore-data")?.textContent;
  if (!root || !raw) return;

  const data = JSON.parse(raw) as Payload;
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
  let gMode: GMode = "force";

  const setWay = (w: Way, updateHash = true) => {
    currentWay = w;
    const idx = WAY_ORDER.indexOf(w);
    knob.style.transform = `translateX(${idx * 100}%)`;
    wayBtns.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.kxWay === w)));
    panes.forEach((p) => (p.hidden = p.dataset.kxPane !== w));
    const nextLead = lead.getAttribute(`data-lead-${w}`);
    if (nextLead) lead.textContent = nextLead;
    if (updateHash) history.replaceState(null, "", `#${w}`);
    if (w === "groups") {
      requestAnimationFrame(() => {
        if (gMode === "force") {
          resizeForceCanvas();
          kickForce(0.35);
        } else {
          layoutParticles(false);
        }
      });
    } else if (w === "map") {
      requestAnimationFrame(() => applyTransform());
    }
  };

  wayBtns.forEach((b) => b.addEventListener("click", () => setWay(b.dataset.kxWay as Way)));

  const toneColor = (tone: string) => {
    const dark = document.documentElement.dataset.mode === "dark";
    if (tone === "depth") return dark ? "#e08358" : "#ad4d2f";
    if (tone === "dim") return dark ? "#d9a95e" : "#b3833f";
    if (tone === "elev") return dark ? "#76b8cf" : "#4d788b";
    return dark ? "#9ab082" : "#6b7d5b";
  };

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
    dlgDl.innerHTML = rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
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
    openRecord(dlgSequence[(idx + delta + dlgSequence.length) % dlgSequence.length], dlgSequence);
  };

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

  /* ---------------- SHARED TAB 1 STATE ---------------- */
  let activeQ = data.questions[0].id;
  let activeGroup: string | null = null;
  let activeEra = "all";
  let eraTimer: number | null = null;
  let query = "";

  const fgGuide = root.querySelector<HTMLElement>("[data-kx-fg-guide]")!;
  const clGuide = root.querySelector<HTMLElement>("[data-kx-cl-guide]")!;
  const fgStage = root.querySelector<HTMLElement>("[data-kx-fg-stage]")!;
  const clStage = root.querySelector<HTMLElement>("[data-kx-stage]")!;
  const gModeBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-kx-gmode]")];

  const qaEl = root.querySelector<HTMLElement>("[data-kx-qa]")!;
  const qtxtEl = root.querySelector<HTMLElement>("[data-kx-qtxt]")!;
  const insideEl = root.querySelector<HTMLElement>("[data-kx-inside]")!;
  const inTitleEl = root.querySelector<HTMLElement>("[data-kx-in-title]")!;
  const inSubEl = root.querySelector<HTMLElement>("[data-kx-in-sub]")!;
  const tallyEl = root.querySelector<HTMLElement>("[data-kx-tally]")!;
  const eraRange = root.querySelector<HTMLInputElement>("[data-kx-era-range]")!;
  const eraRead = root.querySelector<HTMLElement>("[data-kx-era-read]")!;
  const playBtn = root.querySelector<HTMLButtonElement>("[data-kx-play]")!;
  const pico = root.querySelector<HTMLElement>("[data-kx-pico]")!;
  const ptxt = root.querySelector<HTMLElement>("[data-kx-ptxt]")!;
  const crumbNoEl = root.querySelector<HTMLElement>("[data-kx-crumb-no]")!;
  const crumbEl = root.querySelector<HTMLElement>("[data-kx-crumb]")!;
  const cardsEl = root.querySelector<HTMLElement>("[data-kx-cards]")!;
  const emptyEl = root.querySelector<HTMLElement>("[data-kx-empty]")!;
  const findInput = root.querySelector<HTMLInputElement>("[data-kx-find]")!;
  const cardEls = [...root.querySelectorAll<HTMLLIElement>("[data-kx-card]")];

  const setGMode = (m: GMode) => {
    gMode = m;
    gModeBtns.forEach((b) => b.classList.toggle("active", b.dataset.kxGmode === m));
    fgGuide.hidden = m !== "force";
    fgStage.hidden = m !== "force";
    clGuide.hidden = m !== "cluster";
    clStage.hidden = m !== "cluster";
    if (m === "force") {
      requestAnimationFrame(() => {
        resizeForceCanvas();
        kickForce(0.45);
      });
    } else {
      requestAnimationFrame(() => layoutParticles(true));
    }
  };
  gModeBtns.forEach((b) => b.addEventListener("click", () => setGMode(b.dataset.kxGmode as GMode)));

  /* ---------------- TAB 1A: 4-TIER FORCE-DIRECTED EVIDENCE GRAPH ---------------- */
  type FNodeKind = "city" | "site" | "rec" | "src";
  interface FNode {
    id: string;
    kind: FNodeKind;
    label: string;
    short: string;
    tier: number; // 0 city, 1 site, 2 rec, 3 src
    r: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rec?: Payload["records"][number];
    homeY: number;
    pinned?: boolean;
  }
  interface FEdge {
    a: FNode;
    b: FNode;
    kind: "city-rec" | "site-rec" | "rec-src";
  }

  const fgCv = root.querySelector<HTMLCanvasElement>("[data-kx-fg-cv]")!;
  const fgCtx = fgCv.getContext("2d")!;
  const fgTip = root.querySelector<HTMLElement>("[data-kx-fgtip]")!;
  const chainLbl = root.querySelector<HTMLElement>("[data-kx-chain-lbl]")!;
  const chainReset = root.querySelector<HTMLButtonElement>("[data-kx-chain-reset]")!;

  const fNodes: FNode[] = [];
  const fNodeMap = new Map<string, FNode>();
  const fEdges: FEdge[] = [];
  const adj = new Map<string, Set<string>>();

  const addFNode = (n: FNode) => {
    fNodes.push(n);
    fNodeMap.set(n.id, n);
    adj.set(n.id, new Set());
  };
  const addFEdge = (aId: string, bId: string, kind: FEdge["kind"]) => {
    const a = fNodeMap.get(aId);
    const b = fNodeMap.get(bId);
    if (!a || !b) return;
    fEdges.push({ a, b, kind });
    adj.get(aId)!.add(bId);
    adj.get(bId)!.add(aId);
  };

  // Seed deterministic 4-column tiered layout (relaxes organically with springs!)
  const cityShort = (c: Payload["cities"][number]) => {
    const p = c.period.includes("战国")
      ? zh ? "魏" : "Wei"
      : c.period.includes("唐")
        ? zh ? "唐" : "Tang"
        : c.period.includes("宋")
          ? zh ? "宋" : "Song"
          : c.period.includes("金")
            ? zh ? "金" : "Jin"
            : c.period.includes("明")
              ? zh ? "明" : "Ming"
              : c.period.includes("清")
                ? zh ? "清" : "Qing"
                : "";
    const n = c.name.length > 4 ? c.name.slice(0, 4) : c.name;
    return p ? `${p}·${n}` : n;
  };
  data.cities.forEach((c, i) => {
    const yNorm = (i + 0.7) / (data.cities.length + 0.4);
    addFNode({
      id: `city:${c.entry}`,
      kind: "city",
      label: `${c.entry}. ${c.name}（${c.period}）`,
      short: cityShort(c),
      tier: 0,
      r: 12,
      x: 0.13,
      y: yNorm,
      vx: 0,
      vy: 0,
      homeY: yNorm,
    });
  });

  data.sites.forEach((s, i) => {
    const yNorm = (i + 0.65) / (data.sites.length + 0.3);
    addFNode({
      id: `site:${s.id}`,
      kind: "site",
      label: `${s.name} · ${s.recordIds.length} ${zh ? "条记录" : "rec"}`,
      short: s.short,
      tier: 1,
      r: 11,
      x: 0.34,
      y: yNorm,
      vx: 0,
      vy: 0,
      homeY: yNorm,
    });
  });

  data.records.forEach((rec, i) => {
    const yNorm = (i + 0.8) / (data.records.length + 0.6);
    addFNode({
      id: `rec:${rec.id}`,
      kind: "rec",
      label: `${rec.id} · ${rec.reading} · ${rec.period}`,
      short: rec.id,
      tier: 2,
      r: 6.2,
      x: 0.63 + ((i % 3) - 1) * 0.045,
      y: yNorm,
      vx: 0,
      vy: 0,
      homeY: yNorm,
      rec,
    });
  });

  data.sources.forEach((s, i) => {
    const yNorm = (i + 0.65) / (data.sources.length + 0.3);
    addFNode({
      id: `src:${s.id}`,
      kind: "src",
      label: `${s.id} · ${s.author} (${s.year})`,
      short: s.id,
      tier: 3,
      r: 10.5,
      x: 0.89,
      y: yNorm,
      vx: 0,
      vy: 0,
      homeY: yNorm,
    });
  });

  for (const c of data.cities) {
    for (const rid of c.records) addFEdge(`city:${c.entry}`, `rec:${rid}`, "city-rec");
  }
  for (const r of data.records) {
    addFEdge(`site:${r.siteId}`, `rec:${r.id}`, "site-rec");
    addFEdge(`rec:${r.id}`, `src:${r.source}`, "rec-src");
  }

  let fgW = 680;
  let fgH = 440;
  let fgSized = false;
  let fgAlpha = 1;
  let fgRaf = 0;
  let fgHover: FNode | null = null;
  let fgSelectedId: string | null = null;
  let fgHighlightSet: Set<string> | null = null;
  let fgDragNode: FNode | null = null;
  let fgDragMoved = false;

  const resizeForceCanvas = () => {
    const rect = fgStage.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;
    const prevW = fgW;
    const prevH = fgH;
    fgW = Math.round(rect.width);
    fgH = Math.round(rect.height);
    const dpr = Math.min(2, devicePixelRatio || 1);
    fgCv.width = Math.round(fgW * dpr);
    fgCv.height = Math.round(fgH * dpr);
    if (!fgSized) {
      fNodes.forEach((n) => {
        n.x = Math.max(36, Math.min(fgW - 36, n.x * fgW));
        n.y = Math.max(26, Math.min(fgH - 42, 22 + n.y * (fgH - 64)));
        n.homeY = n.y;
      });
      fgSized = true;
    } else if (prevW > 0 && prevH > 0) {
      const sx = fgW / prevW;
      const sy = fgH / prevH;
      fNodes.forEach((n) => {
        n.x *= sx;
        n.y *= sy;
        n.homeY *= sy;
      });
    }
  };

  const tierX = (t: number) => {
    if (t === 0) return fgW * 0.125;
    if (t === 1) return fgW * 0.34;
    if (t === 2) return fgW * 0.63;
    return fgW * 0.89;
  };

  const buildChain = (startId: string | null) => {
    fgSelectedId = startId;
    if (!startId) {
      fgHighlightSet = null;
      chainLbl.textContent = zh
        ? "未选中节点 · 显示全部 63 个实体"
        : "No node pinned · all 63 entities";
      chainReset.hidden = true;
      renderGroups(false);
      drawForce();
      return;
    }
    const n0 = fNodeMap.get(startId);
    if (!n0) return;
    const set = new Set<string>([startId]);

    if (n0.kind === "rec") {
      // Exact direct citation chain: cities + site + rec + source
      for (const nb of adj.get(startId) || []) set.add(nb);
    } else {
      // 1-hop records, plus all peers linked to those records!
      const recs = [...(adj.get(startId) || [])];
      for (const rid of recs) {
        set.add(rid);
        for (const peer of adj.get(rid) || []) set.add(peer);
      }
    }
    fgHighlightSet = set;
    const recCount = [...set].filter((k) => k.startsWith("rec:")).length;
    chainLbl.textContent = zh
      ? `已锁定「${n0.short}」· 关联 ${recCount} 条记录 / ${set.size} 个实体`
      : `Pinned "${n0.short}" · ${recCount} records / ${set.size} nodes`;
    chainReset.hidden = false;
    drawForce();
  };

  const drawHex = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  const drawForce = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fgCtx.clearRect(0, 0, fgW, fgH);
    const dark = document.documentElement.dataset.mode === "dark";
    const term = query.trim().toLowerCase();

    // Subtle column guide labels
    const cols: [number, string][] = [
      [tierX(0), zh ? "六座城 (6)" : "CITIES (6)"],
      [tierX(1), zh ? "点位 (9)" : "LOCI (9)"],
      [tierX(2), zh ? "证据记录 (39)" : "RECORDS (39)"],
      [tierX(3), zh ? "出处 (9)" : "SOURCES (9)"],
    ];
    fgCtx.font = "600 9.5px ui-monospace, SFMono-Regular, monospace";
    fgCtx.textAlign = "center";
    fgCtx.fillStyle = dark ? "rgba(246,239,223,0.34)" : "rgba(43,39,31,0.38)";
    for (const [cx, lbl] of cols) fgCtx.fillText(lbl, cx, 15);

    const recActive = (r: Payload["records"][number]) =>
      matchesDynasty(r, activeEra) &&
      (!term || `${r.id} ${r.site} ${r.period} ${r.claim} ${r.source}`.toLowerCase().includes(term));

    // Edges
    for (const e of fEdges) {
      const recNode = e.a.kind === "rec" ? e.a : e.b;
      const eraOk = recNode.rec ? recActive(recNode.rec) : true;
      const inChain = !fgHighlightSet || (fgHighlightSet.has(e.a.id) && fgHighlightSet.has(e.b.id));
      const hotEdge =
        fgHover && (e.a.id === fgHover.id || e.b.id === fgHover.id);

      const alpha = hotEdge ? 0.92 : inChain && eraOk ? (fgHighlightSet ? 0.62 : 0.22) : 0.045;
      fgCtx.save();
      fgCtx.globalAlpha = alpha;
      fgCtx.strokeStyle =
        hotEdge || (fgHighlightSet && inChain)
          ? e.kind === "city-rec"
            ? dark ? "#f6efdf" : "#2b271f"
            : e.kind === "site-rec"
              ? dark ? "#6fb5c9" : "#2d6f82"
              : dark ? "#e08358" : "#ad4d2f"
          : dark ? "#b9b09e" : "#706757";
      fgCtx.lineWidth = hotEdge ? 1.9 : fgHighlightSet && inChain ? 1.35 : 0.9;
      const mx = (e.a.x + e.b.x) * 0.5;
      fgCtx.beginPath();
      fgCtx.moveTo(e.a.x, e.a.y);
      fgCtx.bezierCurveTo(mx, e.a.y, mx, e.b.y, e.b.x, e.b.y);
      fgCtx.stroke();
      fgCtx.restore();
    }

    // Nodes
    const isNarrow = fgW < 520;
    for (const n of fNodes) {
      const eraOk = n.kind === "rec" && n.rec ? recActive(n.rec) : true;
      const inChain = !fgHighlightSet || fgHighlightSet.has(n.id);
      const isHot = fgHover?.id === n.id || fgSelectedId === n.id;
      const alpha = isHot ? 1 : inChain && eraOk ? 0.96 : 0.14;
      fgCtx.save();
      fgCtx.globalAlpha = alpha;

      if (n.kind === "city") {
        const sz = isHot ? n.r * 1.9 : n.r * 1.65;
        fgCtx.fillStyle = dark ? "#f6efdf" : "#2b271f";
        fgCtx.fillRect(n.x - sz / 2, n.y - sz / 2, sz, sz);
        if (isHot) {
          fgCtx.strokeStyle = dark ? "#e08358" : "#ad4d2f";
          fgCtx.lineWidth = 2;
          fgCtx.strokeRect(n.x - sz / 2 - 2, n.y - sz / 2 - 2, sz + 4, sz + 4);
        }
        fgCtx.font = `600 ${isNarrow ? 9 : 10}px ui-sans-serif, system-ui, sans-serif`;
        fgCtx.textAlign = "right";
        fgCtx.textBaseline = "middle";
        fgCtx.fillStyle = dark ? "#f6efdf" : "#2b271f";
        fgCtx.fillText(n.short, n.x - sz / 2 - 6, n.y);
      } else if (n.kind === "site") {
        drawHex(fgCtx, n.x, n.y, isHot ? n.r + 2 : n.r);
        fgCtx.fillStyle = dark ? "#6fb5c9" : "#2d6f82";
        fgCtx.fill();
        fgCtx.strokeStyle = dark ? "#16181a" : "#f7f4eb";
        fgCtx.lineWidth = 1.4;
        fgCtx.stroke();
        if (!isNarrow || isHot || (fgHighlightSet && inChain)) {
          fgCtx.font = `600 ${isNarrow ? 8.5 : 9.5}px ui-sans-serif, system-ui, sans-serif`;
          fgCtx.textAlign = "left";
          fgCtx.textBaseline = "middle";
          const lx = n.x + n.r + 6;
          const tw = fgCtx.measureText(n.short).width + 6;
          fgCtx.fillStyle = dark ? "rgba(22,24,26,0.82)" : "rgba(247,244,235,0.86)";
          fgCtx.fillRect(lx - 3, n.y - 7, tw, 14);
          fgCtx.fillStyle = dark ? "#e9e2d2" : "#2b271f";
          fgCtx.fillText(n.short, lx, n.y);
        }
      } else if (n.kind === "src") {
        const s = isHot ? n.r + 2 : n.r;
        fgCtx.beginPath();
        fgCtx.moveTo(n.x, n.y - s);
        fgCtx.lineTo(n.x + s, n.y);
        fgCtx.lineTo(n.x, n.y + s);
        fgCtx.lineTo(n.x - s, n.y);
        fgCtx.closePath();
        fgCtx.fillStyle = dark ? "#d9a95e" : "#b3833f";
        fgCtx.fill();
        fgCtx.strokeStyle = dark ? "#16181a" : "#f7f4eb";
        fgCtx.lineWidth = 1.2;
        fgCtx.stroke();
        fgCtx.font = "700 9px ui-monospace, monospace";
        fgCtx.textAlign = "left";
        fgCtx.textBaseline = "middle";
        fgCtx.fillStyle = dark ? "#f6efdf" : "#2b271f";
        fgCtx.fillText(n.short, n.x + s + 5, n.y);
      } else if (n.rec) {
        const col = toneColor(n.rec.tone);
        const rad = isHot ? 8.5 : fgHighlightSet && inChain ? 7.2 : n.r;
        fgCtx.beginPath();
        fgCtx.arc(n.x, n.y, rad, 0, Math.PI * 2);
        if (n.rec.level === "observed") {
          fgCtx.fillStyle = col;
          fgCtx.fill();
          if (isHot) {
            fgCtx.lineWidth = 2;
            fgCtx.strokeStyle = dark ? "#f6efdf" : "#2b271f";
            fgCtx.stroke();
          }
        } else {
          fgCtx.fillStyle = dark ? "#16181a" : "#f7f4eb";
          fgCtx.fill();
          fgCtx.lineWidth = isHot ? 2.8 : 2;
          fgCtx.strokeStyle = col;
          fgCtx.stroke();
        }
        if (isHot || (fgHighlightSet && inChain && fgHighlightSet.size <= 22)) {
          fgCtx.font = "700 8.5px ui-monospace, monospace";
          fgCtx.textAlign = "left";
          fgCtx.textBaseline = "middle";
          fgCtx.fillStyle = dark ? "#f6efdf" : "#2b271f";
          fgCtx.fillText(n.short, n.x + rad + 4, n.y);
        }
      }
      fgCtx.restore();
    }
  };

  const stepForce = () => {
    fgRaf = 0;
    if (currentWay !== "groups" || gMode !== "force") return;
    if (!fgSized) resizeForceCanvas();

    // Forces: tier X attraction, spring Y toward connected neighbors, node repulsion, gentle homeY pull
    const k = fgAlpha;
    for (let i = 0; i < fNodes.length; i++) {
      const a = fNodes[i];
      if (a.pinned) continue;
      // Soft column pull
      a.vx += (tierX(a.tier) - a.x) * 0.095 * k;
      // Soft home vertical anchor keeps graph balanced and crisp
      a.vy += (a.homeY - a.y) * 0.012 * k;

      for (let j = i + 1; j < fNodes.length; j++) {
        const b = fNodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy + 16;
        const minD = a.kind === "rec" && b.kind === "rec" ? 21 : 34;
        if (d2 < minD * minD * 3.8) {
          const d = Math.sqrt(d2);
          const f = ((minD * minD) / d2) * 0.26 * k;
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          if (!a.pinned) {
            a.vx -= fx;
            a.vy -= fy;
          }
          if (!b.pinned) {
            b.vx += fx;
            b.vy += fy;
          }
        }
      }
    }

    for (const e of fEdges) {
      const dy = e.b.y - e.a.y;
      const pull = dy * 0.015 * k;
      if (!e.a.pinned) e.a.vy += pull;
      if (!e.b.pinned) e.b.vy -= pull;
    }

    for (const n of fNodes) {
      if (n.pinned) continue;
      n.vx *= 0.72;
      n.vy *= 0.72;
      n.x += n.vx;
      n.y += n.vy;
      // Keep inside viewport bounds with room for labels
      const padL = n.kind === "city" ? 76 : 18;
      const padR = n.kind === "src" ? 30 : 18;
      n.x = Math.max(padL, Math.min(fgW - padR, n.x));
      n.y = Math.max(28, Math.min(fgH - 36, n.y));
    }

    drawForce();
    fgAlpha *= 0.965;
    if (fgAlpha > 0.02 || fgDragNode) {
      fgRaf = requestAnimationFrame(stepForce);
    }
  };

  const kickForce = (strength = 0.75) => {
    fgAlpha = Math.max(fgAlpha, strength);
    if (!fgRaf) fgRaf = requestAnimationFrame(stepForce);
  };

  const hitForceNode = (clientX: number, clientY: number): FNode | null => {
    const rect = fgCv.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: FNode | null = null;
    let bestD = 18;
    for (const n of fNodes) {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  };

  fgCv.addEventListener("pointerdown", (e) => {
    const hit = hitForceNode(e.clientX, e.clientY);
    if (!hit) {
      if (fgSelectedId) buildChain(null);
      return;
    }
    fgDragNode = hit;
    fgDragNode.pinned = true;
    fgDragMoved = false;
    fgCv.setPointerCapture(e.pointerId);
  });

  fgCv.addEventListener("pointermove", (e) => {
    if (fgDragNode) {
      const rect = fgCv.getBoundingClientRect();
      fgDragNode.x = Math.max(24, Math.min(fgW - 24, e.clientX - rect.left));
      fgDragNode.y = Math.max(28, Math.min(fgH - 36, e.clientY - rect.top));
      fgDragNode.homeY = fgDragNode.y;
      fgDragMoved = true;
      kickForce(0.28);
      return;
    }
    const hit = hitForceNode(e.clientX, e.clientY);
    fgHover = hit;
    if (hit) {
      fgCv.style.cursor = "pointer";
      const rect = fgStage.getBoundingClientRect();
      const tx = Math.min(rect.width - 230, Math.max(8, e.clientX - rect.left + 12));
      const ty = Math.max(8, e.clientY - rect.top - 48);
      const kindTag =
        hit.kind === "city"
          ? zh ? "六城条目" : "City"
          : hit.kind === "site"
            ? zh ? "发掘点位" : "Locus"
            : hit.kind === "src"
              ? zh ? "文献出处" : "Source"
              : hit.rec?.levelLabel ?? "";
      fgTip.innerHTML = `<span style="opacity:.72;font-family:monospace;font-size:10px">${esc(kindTag)}</span><br>${esc(hit.label)}`;
      fgTip.style.left = `${tx}px`;
      fgTip.style.top = `${ty}px`;
      fgTip.hidden = false;
    } else {
      fgCv.style.cursor = "default";
      fgTip.hidden = true;
    }
    drawForce();
  });

  const endFgDrag = () => {
    if (!fgDragNode) return;
    const clicked = fgDragNode;
    const moved = fgDragMoved;
    fgDragNode.pinned = false;
    fgDragNode = null;
    if (!moved) {
      if (clicked.kind === "rec" && clicked.rec) {
        if (fgSelectedId === clicked.id) {
          openRecord(clicked.rec.id, visibleOrder());
        } else {
          buildChain(clicked.id);
        }
      } else {
        buildChain(fgSelectedId === clicked.id ? null : clicked.id);
      }
    }
    kickForce(0.25);
  };
  fgCv.addEventListener("pointerup", endFgDrag);
  fgCv.addEventListener("pointercancel", endFgDrag);
  fgCv.addEventListener("pointerleave", () => {
    if (!fgDragNode) {
      fgHover = null;
      fgTip.hidden = true;
      drawForce();
    }
  });

  chainReset.addEventListener("click", () => buildChain(null));
  root.querySelector("[data-kx-fg-reheat]")?.addEventListener("click", () => {
    fNodes.forEach((n, idx) => {
      const count = n.tier === 0 ? data.cities.length : n.tier === 1 ? data.sites.length : n.tier === 2 ? data.records.length : data.sources.length;
      const localIdx =
        n.tier === 0
          ? idx
          : n.tier === 1
            ? idx - data.cities.length
            : n.tier === 2
              ? idx - data.cities.length - data.sites.length
              : idx - data.cities.length - data.sites.length - data.records.length;
      n.homeY = 24 + ((localIdx + 0.65) / (count + 0.3)) * (fgH - 64);
      n.vx = (Math.random() - 0.5) * 3;
      n.vy = (Math.random() - 0.5) * 3;
    });
    kickForce(1);
  });
  root.querySelectorAll<HTMLButtonElement>("[data-kx-trace]").forEach((btn) => {
    btn.addEventListener("click", () => buildChain(btn.dataset.kxTrace!));
  });

  /* ---------------- TAB 1B: 60FPS CANVAS CURVED-FLIGHT PARTICLE FIELD ---------------- */
  const cv = root.querySelector<HTMLCanvasElement>("[data-kx-cv]")!;
  const ctx = cv.getContext("2d")!;
  const clabelsEl = root.querySelector<HTMLElement>("[data-kx-clabels]")!;
  const ptipEl = root.querySelector<HTMLElement>("[data-kx-ptip]")!;

  interface Particle {
    rec: Payload["records"][number];
    x: number;
    y: number;
    fx: number;
    fy: number;
    tx: number;
    ty: number;
    sway: number;
    delay: number;
  }
  const particles: Particle[] = data.records.map((rec, i) => ({
    rec,
    x: 200,
    y: 200,
    fx: 200,
    fy: 200,
    tx: 200,
    ty: 200,
    sway: ((i * 0.618) % 1) - 0.5,
    delay: (i % 12) * 0.015,
  }));

  let hoveredId: string | null = null;
  let animStart = 0;
  let animDur = 900;
  let rafId = 0;
  let cw = 0;
  let ch = 0;
  let clusterMeta: { id: string; cx: number; cy: number; r: number }[] = [];

  const drawFrame = (now: number) => {
    rafId = 0;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const rect = clStage.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    if (cw !== Math.round(rect.width) || ch !== Math.round(rect.height)) {
      cw = Math.round(rect.width);
      ch = Math.round(rect.height);
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(ch * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    const rawT = Math.min(1, (now - animStart) / animDur);
    let moving = false;

    const q = data.questions.find((x) => x.id === activeQ)!;
    const gObj = activeGroup ? q.groups.find((g) => g.id === activeGroup) ?? null : null;
    const groupSet = gObj ? new Set(gObj.recordIds) : null;
    const dark = document.documentElement.dataset.mode === "dark";

    ctx.save();
    for (const c of clusterMeta) {
      const dim = gObj && gObj.id !== c.id;
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
      ctx.fillStyle = dark
        ? dim ? "rgba(255,255,255,0.015)" : "rgba(255,244,224,0.04)"
        : dim ? "rgba(43,39,31,0.018)" : "rgba(43,39,31,0.042)";
      ctx.fill();
      ctx.strokeStyle = dark
        ? dim ? "rgba(255,255,255,0.05)" : "rgba(224,131,88,0.28)"
        : dim ? "rgba(43,39,31,0.08)" : "rgba(173,77,47,0.28)";
      ctx.lineWidth = gObj?.id === c.id ? 1.5 : 1;
      ctx.setLineDash(gObj?.id === c.id ? [] : [4, 4]);
      ctx.stroke();
    }
    ctx.restore();

    for (const p of particles) {
      const t = Math.max(0, Math.min(1, (rawT - p.delay) / (1 - 0.18)));
      if (t < 1) moving = true;
      const e = quart(t);
      const dx = p.tx - p.fx;
      const dy = p.ty - p.fy;
      const len = Math.hypot(dx, dy);
      const nx = len > 1 ? -dy / len : 0;
      const ny = len > 1 ? dx / len : 0;
      const arc = Math.sin(Math.PI * e) * len * p.sway * 0.45;
      p.x = p.fx + dx * e + nx * arc;
      p.y = p.fy + dy * e + ny * arc;

      const inGroup = !groupSet || groupSet.has(p.rec.id);
      const inEra = matchesDynasty(p.rec, activeEra);
      const isHot = hoveredId === p.rec.id;
      const alpha = isHot ? 1 : inGroup && inEra ? 0.94 : inGroup ? 0.16 : 0.12;
      const col = toneColor(p.rec.tone);
      const rad = isHot ? 11 : gObj && inGroup ? 10 : cw < 520 ? 7.5 : 8.5;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.rec.level === "observed") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad - 0.8, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "#16181a" : "#f7f4eb";
        ctx.fill();
        ctx.lineWidth = isHot ? 3 : 2.3;
        ctx.strokeStyle = col;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (moving) rafId = requestAnimationFrame(drawFrame);
  };

  const layoutParticles = (animate = true) => {
    const rect = clStage.getBoundingClientRect();
    if (rect.width < 20) return;
    const W = rect.width;
    const H = rect.height;
    const q = data.questions.find((x) => x.id === activeQ)!;
    const gObj = activeGroup ? q.groups.find((g) => g.id === activeGroup) ?? null : null;

    if (gObj) {
      const cx = W * 0.5;
      const cy = H * 0.52;
      const n = gObj.recordIds.length;
      const rCluster = Math.min(W, H) * 0.36;
      clusterMeta = [{ id: gObj.id, cx, cy, r: rCluster }];
      const idToPos = new Map<string, [number, number]>();
      gObj.recordIds.forEach((rid, idx) => {
        const angle = idx * 2.39996;
        const rr = n === 1 ? 0 : Math.sqrt((idx + 0.5) / n) * (rCluster - 22);
        idToPos.set(rid, [cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr]);
      });
      particles.forEach((p, idx) => {
        p.fx = p.x;
        p.fy = p.y;
        const pt = idToPos.get(p.rec.id);
        if (pt) {
          p.tx = pt[0];
          p.ty = pt[1];
        } else {
          const edgeAngle = (idx / particles.length) * Math.PI * 2;
          p.tx = cx + Math.cos(edgeAngle) * (Math.max(W, H) * 0.44);
          p.ty = cy + Math.sin(edgeAngle) * (H * 0.42);
        }
      });
      clabelsEl.innerHTML = `<button type="button" class="clab active" style="left:${cx}px;top:${Math.max(30, cy - rCluster - 8)}px" data-clab="${esc(gObj.id)}"><b>${esc(gObj.label)}</b><em>${n}</em></button>`;
    } else {
      const gs = q.groups.filter((g) => g.recordIds.length > 0);
      const count = gs.length;
      const cols = count <= 3 ? count : count <= 4 ? 2 : count <= 6 ? 3 : W < 520 ? 3 : 4;
      const rows = Math.ceil(count / cols);
      const cellW = W / cols;
      const cellH = (H - 22) / rows;
      const idToPos = new Map<string, [number, number]>();
      clusterMeta = [];
      const labelsHtml: string[] = [];
      gs.forEach((g, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = (col + 0.5) * cellW;
        const cy = 22 + (row + 0.55) * cellH;
        const maxR = Math.min(cellW * 0.36, cellH * 0.34, 72);
        const r = Math.max(24, Math.min(maxR, 19 + Math.sqrt(g.recordIds.length) * (W < 520 ? 11 : 15)));
        clusterMeta.push({ id: g.id, cx, cy, r });
        g.recordIds.forEach((rid, j) => {
          const angle = j * 2.39996 + idx * 0.5;
          const rr = g.recordIds.length === 1 ? 0 : Math.sqrt((j + 0.45) / g.recordIds.length) * (r - 11);
          idToPos.set(rid, [cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr]);
        });
        labelsHtml.push(
          `<button type="button" class="clab" style="left:${cx.toFixed(1)}px;top:${Math.max(26, cy - r - 6).toFixed(1)}px" data-clab="${esc(g.id)}"><b>${esc(g.label)}</b><em>${g.recordIds.length}</em></button>`,
        );
      });
      particles.forEach((p) => {
        p.fx = p.x;
        p.fy = p.y;
        const pt = idToPos.get(p.rec.id);
        if (pt) {
          p.tx = pt[0];
          p.ty = pt[1];
        }
      });
      clabelsEl.innerHTML = labelsHtml.join("");
    }

    clabelsEl.querySelectorAll<HTMLButtonElement>("[data-clab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = btn.dataset.clab!;
        activeGroup = activeGroup === gid ? null : gid;
        renderGroups(true);
      });
    });

    if (!animate) {
      particles.forEach((p) => {
        p.x = p.fx = p.tx;
        p.y = p.fy = p.ty;
      });
      animDur = 1;
      animStart = performance.now() - 10;
    } else {
      animDur = 820;
      animStart = performance.now();
    }
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(drawFrame);
  };

  const hitParticle = (clientX: number, clientY: number): Particle | null => {
    const rect = cv.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: Particle | null = null;
    let bestD = 16;
    for (const p of particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  };

  cv.addEventListener("pointermove", (e) => {
    const hit = hitParticle(e.clientX, e.clientY);
    if (hit) {
      hoveredId = hit.rec.id;
      const rect = clStage.getBoundingClientRect();
      ptipEl.innerHTML = `<b>${esc(hit.rec.id)}</b> · ${esc(hit.rec.reading)}<br>${esc(hit.rec.site)}`;
      ptipEl.style.left = `${Math.min(rect.width - 210, Math.max(8, e.clientX - rect.left + 12))}px`;
      ptipEl.style.top = `${Math.max(8, e.clientY - rect.top - 48)}px`;
      ptipEl.hidden = false;
    } else {
      hoveredId = null;
      ptipEl.hidden = true;
    }
    if (!rafId) rafId = requestAnimationFrame(drawFrame);
  });
  cv.addEventListener("pointerleave", () => {
    hoveredId = null;
    ptipEl.hidden = true;
    if (!rafId) rafId = requestAnimationFrame(drawFrame);
  });
  cv.addEventListener("click", (e) => {
    const hit = hitParticle(e.clientX, e.clientY);
    if (hit) openRecord(hit.rec.id, visibleOrder());
  });

  const visibleOrder = (): string[] => cardEls.filter((el) => !el.hidden).map((el) => el.dataset.kxCard!);

  const renderGroups = (animateCanvas = false) => {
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

    const allowedIds = gObj ? new Set(gObj.recordIds) : null;
    const term = query.trim().toLowerCase();
    let shown = 0;

    for (const el of cardEls) {
      const id = el.dataset.kxCard!;
      const rec = recById.get(id)!;
      const show =
        (!allowedIds || allowedIds.has(id)) &&
        matchesDynasty(rec, activeEra) &&
        (!term || (el.dataset.search ?? "").includes(term));
      el.hidden = !show;
      if (show) shown++;
    }

    crumbNoEl.textContent = String(q.no);
    crumbEl.textContent = gObj
      ? zh ? `${gObj.label} · ${shown} 条` : `${gObj.label} · ${shown} shown`
      : zh ? `${q.label} · 共 ${shown} 条记录` : `${q.label} · ${shown} records`;
    tallyEl.textContent = zh
      ? `当前高亮 ${shown} / ${data.records.length} 条记录`
      : `Highlighting ${shown} / ${data.records.length} records`;
    emptyEl.hidden = shown > 0;

    const eraIdx = DYNASTY_IDS.indexOf(activeEra as (typeof DYNASTY_IDS)[number]);
    eraRange.value = String(eraIdx);
    root.querySelectorAll<HTMLButtonElement>("[data-kx-era-btn]").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.kxEraBtn) === eraIdx);
    });
    const eraMatchCount = data.records.filter((r) => matchesDynasty(r, activeEra)).length;
    const eraLbl = root.querySelector(`[data-kx-era-btn="${eraIdx}"]`)?.textContent ?? "";
    eraRead.textContent = `${eraLbl} · ${eraMatchCount} ${zh ? "条" : "rec"}`;

    if (gMode === "force") {
      if (fgSized) drawForce();
    } else {
      layoutParticles(animateCanvas);
    }
  };

  root.querySelectorAll<HTMLButtonElement>("[data-kx-q]").forEach((b) => {
    b.addEventListener("click", () => {
      activeQ = b.dataset.kxQ!;
      activeGroup = null;
      renderGroups(true);
    });
  });
  root.querySelector("[data-kx-clear-group]")?.addEventListener("click", () => {
    activeGroup = null;
    renderGroups(true);
  });

  const stopEra = () => {
    if (eraTimer !== null) {
      clearInterval(eraTimer);
      eraTimer = null;
    }
    pico.textContent = "▶";
    ptxt.textContent = zh ? "演进" : "Play";
  };

  playBtn.addEventListener("click", () => {
    if (eraTimer !== null) {
      stopEra();
      return;
    }
    let idx = 1;
    activeEra = DYNASTY_IDS[idx];
    renderGroups(false);
    pico.textContent = "❚❚";
    ptxt.textContent = zh ? "暂停" : "Pause";
    eraTimer = window.setInterval(() => {
      idx++;
      if (idx >= DYNASTY_IDS.length) {
        activeEra = "all";
        renderGroups(false);
        stopEra();
        return;
      }
      activeEra = DYNASTY_IDS[idx];
      renderGroups(false);
    }, 1050);
  });

  eraRange.addEventListener("input", () => {
    stopEra();
    activeEra = DYNASTY_IDS[Number(eraRange.value)];
    renderGroups(false);
  });
  root.querySelectorAll<HTMLButtonElement>("[data-kx-era-btn]").forEach((b) => {
    b.addEventListener("click", () => {
      stopEra();
      activeEra = DYNASTY_IDS[Number(b.dataset.kxEraBtn)];
      renderGroups(false);
    });
  });

  findInput.addEventListener("input", () => {
    query = findInput.value;
    renderGroups(false);
  });
  root.querySelectorAll<HTMLButtonElement>("[data-kx-as]").forEach((b) => {
    b.addEventListener("click", () => {
      cardsEl.dataset.layout = b.dataset.kxAs!;
      root.querySelectorAll<HTMLButtonElement>("[data-kx-as]").forEach((x) => {
        x.setAttribute("aria-pressed", String(x === b));
      });
    });
  });
  root.querySelectorAll<HTMLElement>("[data-kx-open]").forEach((el) => {
    el.addEventListener("click", () => {
      const seq = currentWay === "groups" ? visibleOrder() : data.records.map((r) => r.id);
      openRecord(el.dataset.kxOpen!, seq);
    });
  });

  /* ---------------- TAB 2: PURE-CODE CAD BLUEPRINT + TRANSECT SLICER ---------------- */
  const vpEl = root.querySelector<HTMLElement>("[data-kx-viewport]")!;
  const planeEl = root.querySelector<HTMLElement>("[data-kx-pan-plane]")!;
  const cadSvg = root.querySelector<SVGSVGElement>("[data-kx-cad-svg]")!;
  const transectG = root.querySelector<SVGGElement>("[data-kx-transect-g]")!;
  const inspectorEl = root.querySelector<HTMLElement>("[data-kx-inspector]")!;
  const zInBtn = root.querySelector<HTMLButtonElement>("[data-kx-zin]")!;
  const zOutBtn = root.querySelector<HTMLButtonElement>("[data-kx-zout]")!;
  const zResetBtn = root.querySelector<HTMLButtonElement>("[data-kx-zreset]")!;
  const sliceToggle = root.querySelector<HTMLButtonElement>("[data-kx-slice-toggle]")!;
  const sliceLbl = root.querySelector<HTMLElement>("[data-kx-slice-label]")!;
  const beaconEls = [...root.querySelectorAll<HTMLButtonElement>("[data-kx-node]")];

  let activeNodeId = "zhouqiao";
  let slicing = false;
  let transectPts: string[] = [];
  let scale = 1;
  let panX = 0;
  let panY = 0;
  let dragStart: { x: number; y: number; px: number; py: number } | null = null;

  const applyTransform = () => {
    const maxPanX = ((scale - 1) * vpEl.clientWidth) / 2;
    const maxPanY = ((scale - 1) * vpEl.clientHeight) / 2;
    panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
    panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
    planeEl.style.transform = `translate(${panX.toFixed(1)}px, ${panY.toFixed(1)}px) scale(${scale.toFixed(2)})`;
    zOutBtn.disabled = scale <= 1.01;
    zResetBtn.disabled = scale <= 1.01 && Math.abs(panX) < 1 && Math.abs(panY) < 1;
  };

  zInBtn.addEventListener("click", () => {
    scale = Math.min(2.6, +(scale + 0.4).toFixed(2));
    applyTransform();
  });
  zOutBtn.addEventListener("click", () => {
    scale = Math.max(1, +(scale - 0.4).toFixed(2));
    applyTransform();
  });
  zResetBtn.addEventListener("click", () => {
    scale = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  });

  vpEl.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      scale = Math.max(1, Math.min(2.6, +(scale - Math.sign(e.deltaY) * 0.25).toFixed(2)));
      applyTransform();
    },
    { passive: false },
  );

  vpEl.addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest("[data-kx-node], .kx-zoom-ctl")) return;
    if (scale <= 1.01) return;
    dragStart = { x: e.clientX, y: e.clientY, px: panX, py: panY };
    vpEl.classList.add("dragging");
    vpEl.setPointerCapture(e.pointerId);
  });
  vpEl.addEventListener("pointermove", (e) => {
    if (!dragStart) return;
    panX = dragStart.px + (e.clientX - dragStart.x);
    panY = dragStart.py + (e.clientY - dragStart.y);
    applyTransform();
  });
  const endDrag = () => {
    dragStart = null;
    vpEl.classList.remove("dragging");
  };
  vpEl.addEventListener("pointerup", endDrag);
  vpEl.addEventListener("pointercancel", endDrag);

  root.querySelectorAll<HTMLButtonElement>("[data-kx-layer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.kxLayer!;
      const next = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(next));
      const g = cadSvg.querySelector(`[data-cad-g="${id}"]`);
      if (g) g.classList.toggle("is-off", !next);
    });
  });

  sliceToggle.addEventListener("click", () => {
    slicing = !slicing;
    sliceToggle.setAttribute("aria-pressed", String(slicing));
    vpEl.classList.toggle("slicing", slicing);
    if (slicing) {
      transectPts = [activeNodeId];
      sliceLbl.textContent = zh ? "请选择第 2 个点位…" : "Pick 2nd locus…";
    } else {
      transectPts = [];
      sliceLbl.textContent = zh ? "剖面连线模式" : "Transect Slicer";
    }
    renderMap();
  });

  const siteDatums = (siteId: string) => {
    const s = siteById.get(siteId)!;
    const recs = s.recordIds.map((id) => recById.get(id)!);
    const refs = new Set<string>();
    const periods = new Set<string>();
    const sources = new Set<string>();
    for (const r of recs) {
      if (r.reference === "ground" || r.reference === "street" || r.reference === "amsl") refs.add(r.reference);
      periods.add(r.periodKey);
      sources.add(r.source);
    }
    return { s, recs, refs, periods, sources };
  };

  const renderMiniCore = (recs: Payload["records"]) => {
    const depths = recs.filter((r) => r.measure === "depth" && r.lowM !== null);
    if (!depths.length) return "";
    const my = (m: number) => 12 + (m / 15) * 96;
    const ticks = [0, 5, 10, 15]
      .map(
        (m) =>
          `<line x1="28" y1="${my(m).toFixed(1)}" x2="260" y2="${my(m).toFixed(1)}" stroke="currentColor" stroke-opacity="${m === 0 ? 0.5 : 0.14}"/><text x="24" y="${(my(m) + 3).toFixed(1)}" text-anchor="end" font-size="7.5" font-family="monospace" fill="currentColor" opacity="0.6">${m}m</text>`,
      )
      .join("");
    const marks = depths
      .map((r, i) => {
        const y1 = my(r.lowM!);
        const x = 48 + (i % 4) * 52;
        if (r.highM !== null && r.highM !== r.lowM) {
          return `<rect x="${x - 8}" y="${y1.toFixed(1)}" width="16" height="${Math.max(4, my(r.highM) - y1).toFixed(1)}" fill="var(--rust)" fill-opacity="0.78"/><text x="${x}" y="${(y1 - 3).toFixed(1)}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="currentColor">${esc(r.id)}</text>`;
        }
        return `<circle cx="${x}" cy="${y1.toFixed(1)}" r="4" fill="${r.reference === "street" ? "#b3833f" : "var(--rust)"}"/><text x="${x}" y="${(y1 - 6).toFixed(1)}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="currentColor">${esc(r.id)}</text>`;
      })
      .join("");
    return `<div class="ins-core"><svg viewBox="0 0 268 120" style="width:100%;height:auto;display:block;color:var(--ink)">${ticks}${marks}</svg></div>`;
  };

  const renderMap = () => {
    for (const el of beaconEls) {
      const id = el.dataset.kxNode!;
      el.classList.toggle("active", !slicing && id === activeNodeId);
      el.classList.toggle("transect-end", transectPts.includes(id));
    }

    // Draw transect cutline A--B if 2 loci selected
    if (transectPts.length === 2) {
      const A = siteById.get(transectPts[0])!;
      const B = siteById.get(transectPts[1])!;
      const x1 = A.ax * 10;
      const y1 = A.ay * 5.625;
      const x2 = B.ax * 10;
      const y2 = B.ay * 5.625;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      transectG.innerHTML = `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2d6f82" stroke-width="3.2" stroke-dasharray="10 6" />
        <rect x="${mx - 58}" y="${my - 13}" width="116" height="22" rx="3" fill="#2d6f82" />
        <text x="${mx}" y="${my + 1.5}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="#fffaf0">SECTION A — B</text>
      `;

      const dA = siteDatums(A.id);
      const dB = siteDatums(B.id);
      const sharedRef = [...dA.refs].filter((r) => dB.refs.has(r));
      const sharedSrc = [...dA.sources].filter((s) => dB.sources.has(s));
      const sharedPer = [...dA.periods].filter((p) => dB.periods.has(p));
      const sameSingleDatum = dA.refs.size === 1 && dB.refs.size === 1 && sharedRef.length === 1;
      const fmtRefs = (set: Set<string>) =>
        set.size
          ? [...set]
              .map((r) =>
                r === "ground"
                  ? zh ? "当地地表" : "ground"
                  : r === "street"
                    ? zh ? "当时路面" : "street"
                    : "AMSL",
              )
              .join(" / ")
          : zh ? "无埋深基准" : "No datum";

      inspectorEl.innerHTML = `
        <p class="ins-kicker">${zh ? "剖面兼容性诊断 · SECTION A–B" : "TRANSECT COMPATIBILITY · A–B"}</p>
        <h2 class="ins-name">${esc(A.short)} — ${esc(B.short)}</h2>
        <span class="tr-badge ${sameSingleDatum ? "ok" : "warn"}">
          ${
            sameSingleDatum
              ? zh ? "同属单一基准类型（仍缺地表高程联测）" : "Same datum class (surface still unaligned)"
              : zh ? "警告：起算基准混杂，不可拉通水平地层线" : "WARNING: mixed datums — cannot draw flat line"
          }
        </span>
        <div class="tr-grid">
          <div class="tr-box">
            <b>A · ${esc(A.short)}</b>
            <span>${zh ? "基准" : "Datum"}: ${esc(fmtRefs(dA.refs))}</span>
            <span>${zh ? "记录" : "Records"}: ${dA.recs.length}</span>
          </div>
          <div class="tr-box">
            <b>B · ${esc(B.short)}</b>
            <span>${zh ? "基准" : "Datum"}: ${esc(fmtRefs(dB.refs))}</span>
            <span>${zh ? "记录" : "Records"}: ${dB.recs.length}</span>
          </div>
        </div>
        <p class="tr-why">
          ${
            zh
              ? `共有出处：<b>${sharedSrc.length ? sharedSrc.join(" · ") : "无"}</b>；共有年代桶：<b>${sharedPer.length}</b> 个。${
                  !A.mapped || !B.mapped
                    ? "其中包含「魏大梁」推测点，尚无实测钻孔，不能纳入连续地层剖面。"
                    : sameSingleDatum
                      ? "虽同以地表起量，但各探方地表海拔未联测，直接水平相连仍会引入假坡度。"
                      : "两端使用了不同的起算面（地表 / 路面 / 海拔），强行画一条连续水平线在考古学上无效。"
                }`
              : `Shared sources: <b>${sharedSrc.length ? sharedSrc.join(" · ") : "None"}</b>; shared period buckets: <b>${sharedPer.length}</b>. ${
                  !A.mapped || !B.mapped
                    ? "Includes estimated Daliang without a verified borehole."
                    : sameSingleDatum
                      ? "Same datum class, yet local ground elevations remain unaligned."
                      : "Incompatible vertical datums prohibit projecting a continuous flat stratum line."
                }`
          }
        </p>
        <button type="button" class="tr-cta" data-tr-jump>
          ${zh ? "送入「标尺实验」双核对比 →" : "Open pair in Datum Lab →"}
        </button>
      `;
      inspectorEl.querySelector("[data-tr-jump]")?.addEventListener("click", () => {
        selLeft.value = A.id;
        selRight.value = B.id;
        renderCompare();
        setWay("compare");
      });
      return;
    }

    transectG.innerHTML = "";
    const s = siteById.get(activeNodeId)!;
    const recs = s.recordIds.map((id) => recById.get(id)!);
    inspectorEl.innerHTML = `<p class="ins-kicker">${esc(s.zone)}</p>
      <h2 class="ins-name">${esc(s.name)}</h2>
      <p class="ins-sum">${esc(s.summary)}</p>
      ${renderMiniCore(recs)}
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

  beaconEls.forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.kxNode!;
      if (slicing) {
        if (transectPts.length === 0 || transectPts.length === 2) {
          transectPts = [id];
          sliceLbl.textContent = zh ? "请选择第 2 个点位…" : "Pick 2nd locus…";
        } else if (transectPts[0] !== id) {
          transectPts = [transectPts[0], id];
          sliceLbl.textContent = zh ? "已生成 A–B 剖面（点击重选）" : "Section A–B active";
        }
        renderMap();
        return;
      }
      activeNodeId = id;
      renderMap();
    });
  });

  /* ---------------- TAB 3: 3-COL DUAL-CORE ΔH STUDIO + SLOPE BRIDGE ---------------- */
  const selLeft = root.querySelector<HTMLSelectElement>('[data-kx-sel="left"]')!;
  const selRight = root.querySelector<HTMLSelectElement>('[data-kx-sel="right"]')!;
  const colLeft = root.querySelector<HTMLElement>('[data-kx-cmp-col="left"]')!;
  const colRight = root.querySelector<HTMLElement>('[data-kx-cmp-col="right"]')!;
  const slopeCol = root.querySelector<HTMLElement>("[data-kx-slope-col]")!;
  const dhInput = root.querySelector<HTMLInputElement>("[data-kx-cmp-dh]")!;
  const dhOut = root.querySelector<HTMLElement>("[data-kx-cmp-dh-out]")!;
  const presetBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-kx-preset]")];
  let cmpDh = 0;

  const siteStats = (siteId: string) => {
    const s = siteById.get(siteId)!;
    const recs = s.recordIds.map((id) => recById.get(id)!);
    const obs = recs.filter((r) => r.level === "observed").length;
    const obsPct = recs.length ? Math.round((obs / recs.length) * 100) : 0;
    const maxD = Math.max(0, ...recs.filter((r) => r.measure === "depth").map((r) => r.highM ?? r.lowM ?? 0));
    const periods = new Set(recs.map((r) => r.periodKey)).size;
    const sources = new Set(recs.map((r) => r.source));
    return { s, recs, n: recs.length, obs, obsPct, maxD, periods, sources };
  };

  const renderLocalRulerSvg = (recs: Payload["records"], offsetM: number, accent: string) => {
    const depths = recs.filter((r) => r.measure === "depth" && r.lowM !== null);
    if (!depths.length) {
      return `<p style="margin:0;font-size:12px;color:var(--ink-3)">${zh ? "此处无埋深米数（多为尺寸、关系或推测）。" : "No depth-in-metres records at this locus."}</p>`;
    }
    const minM = -4;
    const maxM = 16;
    const h = 210;
    const sy = (m: number) => 16 + ((m - minM) / (maxM - minM)) * (h - 28);
    const groundY = sy(-offsetM);

    const ticks = [0, 4, 8, 12, 16]
      .map(
        (m) => `<line x1="36" y1="${sy(m - offsetM).toFixed(1)}" x2="296" y2="${sy(m - offsetM).toFixed(1)}" stroke="currentColor" stroke-opacity="${m === 0 ? 0.55 : 0.12}" />
          <text x="30" y="${(sy(m - offsetM) + 3).toFixed(1)}" text-anchor="end" font-size="9" font-family="monospace" fill="currentColor" opacity="0.62">${m === 0 ? "0m" : m}</text>`,
      )
      .join("");

    const marks = depths
      .map((r, i) => {
        const y1 = sy(r.lowM! - offsetM);
        const x = 62 + (i % 4) * 58;
        if (r.highM !== null && r.highM !== r.lowM) {
          return `<rect x="${x - 8}" y="${y1.toFixed(1)}" width="16" height="${Math.max(5, sy(r.highM - offsetM) - y1).toFixed(1)}" fill="${accent}" fill-opacity="0.78" />
            <text x="${x}" y="${(y1 - 4).toFixed(1)}" text-anchor="middle" font-size="8.5" font-family="monospace" font-weight="700" fill="currentColor">${esc(r.id)}</text>`;
        }
        return `<circle cx="${x}" cy="${y1.toFixed(1)}" r="5" fill="${accent}" stroke="var(--ground)" stroke-width="1.5" />
          <text x="${x}" y="${(y1 - 8).toFixed(1)}" text-anchor="middle" font-size="8.5" font-family="monospace" font-weight="700" fill="currentColor">${esc(r.id)}</text>`;
      })
      .join("");

    return `<svg viewBox="0 0 306 ${h}" style="width:100%;height:auto;display:block;color:var(--ink)" aria-hidden="true">
      <line x1="36" y1="${groundY.toFixed(1)}" x2="296" y2="${groundY.toFixed(1)}" stroke="${accent}" stroke-width="2" />
      ${ticks}${marks}
    </svg>`;
  };

  const renderCompareCol = (el: HTMLElement, siteId: string, offsetM: number, isRight: boolean) => {
    const st = siteStats(siteId);
    const accent = isRight ? "var(--kf-teal)" : "var(--rust)";
    el.innerHTML = `<p class="cc-zone">${esc(st.s.zone)}</p>
      <h3 class="cc-name">${esc(st.s.name)}</h3>
      <div class="cc-kpis">
        <div><b>${st.n}</b><span>${zh ? "记录数" : "Records"}</span></div>
        <div><b>${st.obsPct}%</b><span>${zh ? "实测占比" : "Observed"}</span></div>
        <div><b>${st.maxD > 0 ? `${st.maxD}m` : "—"}</b><span>${zh ? "最大埋深" : "Max depth"}</span></div>
      </div>
      <div class="cc-ruler">
        <p class="cc-ruler-h">${isRight && offsetM !== 0 ? (zh ? `独立标尺（假设偏移 ${offsetM > 0 ? "+" : ""}${offsetM.toFixed(1)} m）` : `LOCAL RULER (offset ${offsetM > 0 ? "+" : ""}${offsetM.toFixed(1)} m)`) : (zh ? "独立 0 m 标尺（仅本点埋深）" : "LOCAL 0 m RULER")}</p>
        ${renderLocalRulerSvg(st.recs, offsetM, accent)}
      </div>
      <ul class="cc-list" role="list">
        ${st.recs
          .map(
            (r) => `<li>
              <button type="button" class="cc-btn" data-cmp-open="${esc(r.id)}">
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:2px">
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
      b.addEventListener("click", () => openRecord(b.dataset.cmpOpen!, st.s.recordIds));
    });
  };

  const renderSlopeBridge = (leftId: string, rightId: string) => {
    const A = siteStats(leftId);
    const B = siteStats(rightId);
    const metrics = [
      { label: zh ? "记录数" : "Records", vL: A.n, vR: B.n, max: 10, fmt: (v: number) => `${v}` },
      { label: zh ? "实测占比" : "Observed", vL: A.obsPct, vR: B.obsPct, max: 100, fmt: (v: number) => `${v}%` },
      { label: zh ? "最大埋深" : "Max depth", vL: A.maxD, vR: B.maxD, max: 15, fmt: (v: number) => `${v}m` },
      { label: zh ? "跨朝代" : "Periods", vL: A.periods, vR: B.periods, max: 6, fmt: (v: number) => `${v}` },
    ];
    const sharedSrc = [...A.sources].filter((x) => B.sources.has(x));
    const H = 260;
    const xL = 74;
    const xR = 176;
    const rowsSvg = metrics
      .map((m, i) => {
        const baseY = 34 + i * 58;
        const yL = baseY + 18 - (m.vL / m.max) * 28;
        const yR = baseY + 18 - (m.vR / m.max) * 28;
        return `<g>
          <text x="125" y="${baseY - 12}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.58">${esc(m.label)}</text>
          <line x1="${xL}" y1="${yL.toFixed(1)}" x2="${xR}" y2="${yR.toFixed(1)}" stroke="currentColor" stroke-opacity="0.32" stroke-width="1.8" />
          <circle cx="${xL}" cy="${yL.toFixed(1)}" r="4.5" fill="var(--rust)" />
          <text x="${xL - 10}" y="${(yL + 3.5).toFixed(1)}" text-anchor="end" font-size="11" font-family="monospace" font-weight="700" fill="var(--rust)">${m.fmt(m.vL)}</text>
          <circle cx="${xR}" cy="${yR.toFixed(1)}" r="4.5" fill="var(--kf-teal)" />
          <text x="${xR + 10}" y="${(yR + 3.5).toFixed(1)}" text-anchor="start" font-size="11" font-family="monospace" font-weight="700" fill="var(--kf-teal)">${m.fmt(m.vR)}</text>
        </g>`;
      })
      .join("");

    slopeCol.innerHTML = `<p class="sl-head">${zh ? "四维指标斜率桥" : "4-AXIS SLOPE BRIDGE"}</p>
      <svg viewBox="0 0 250 ${H}" style="width:100%;height:auto;display:block;color:var(--ink)">
        <line x1="${xL}" y1="14" x2="${xL}" y2="${H - 12}" stroke="currentColor" stroke-opacity="0.14" />
        <line x1="${xR}" y1="14" x2="${xR}" y2="${H - 12}" stroke="currentColor" stroke-opacity="0.14" />
        ${rowsSvg}
      </svg>
      <div class="sl-pills">
        <span class="sl-pill">${zh ? "共有出处" : "Shared sources"}: <b>${sharedSrc.length ? sharedSrc.join(" · ") : (zh ? "无" : "None")}</b></span>
      </div>`;
  };

  const renderCompare = () => {
    dhOut.textContent = `${cmpDh > 0 ? "+" : ""}${cmpDh.toFixed(1)} m`;
    renderCompareCol(colLeft, selLeft.value, 0, false);
    renderCompareCol(colRight, selRight.value, cmpDh, true);
    renderSlopeBridge(selLeft.value, selRight.value);
    presetBtns.forEach((b) => {
      b.classList.toggle("active", b.dataset.left === selLeft.value && b.dataset.right === selRight.value);
    });
  };

  dhInput.addEventListener("input", () => {
    cmpDh = Number(dhInput.value);
    renderCompare();
  });
  selLeft.addEventListener("change", renderCompare);
  selRight.addEventListener("change", renderCompare);
  presetBtns.forEach((b) => {
    b.addEventListener("click", () => {
      selLeft.value = b.dataset.left!;
      selRight.value = b.dataset.right!;
      renderCompare();
    });
  });

  // Resize & dark-mode observers
  window.addEventListener("resize", () => {
    if (currentWay === "groups") {
      if (gMode === "force") {
        resizeForceCanvas();
        kickForce(0.25);
      } else {
        layoutParticles(false);
      }
    }
    if (currentWay === "map") applyTransform();
  });
  new MutationObserver(() => {
    if (currentWay === "groups") {
      if (gMode === "force") drawForce();
      else if (!rafId) rafId = requestAnimationFrame(drawFrame);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });

  // Initial boot
  const hash = location.hash.slice(1) as Way;
  setWay(WAY_ORDER.includes(hash) ? hash : "groups", false);
  renderGroups(false);
  renderMap();
  renderCompare();
  if (currentWay === "groups" && gMode === "force") {
    resizeForceCanvas();
    kickForce(0.95);
  }
}
