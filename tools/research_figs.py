"""Figures for the research pages, drawn with the ivory-figures chart helper.

    python -I tools/research_figs.py            # every study, both languages
    python -I tools/research_figs.py contrast   # one figure

Unlike the article figures these carry no title or panel: they sit beside a finding whose
headline already says what they show, on the page's own paper colour, like the reference's
study charts. Every number comes from the study's final report (table and section noted).
Output: public/figures/research/<study-slug>/<name>-<lang>.png
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HELPER = Path(os.environ.get("IVORYPLOT", Path.home() / ".claude/skills/figure-charts/scripts"))
sys.path.insert(0, str(HELPER))
import ivoryplot as ip  # noqa: E402

OUT = ROOT / "public" / "figures" / "research"
PAPER = "#faf9f5"
W, H = 5.6, 4.0  # inches at 200 dpi → 1120 × 800: drawn for a ~600px column, so type stays readable


def fig_ax(margins):
    ip.use("systemcard", lang=LANG)
    fig, ax = ip.figure(None, size=(W, H), margins=margins)
    # transparent: on the page the figure sits over a stippled ground drawn by the particle field
    fig.patch.set_alpha(0)
    ax.patch.set_alpha(0)
    return fig, ax


def save(fig, slug, name):
    path = OUT / slug / f"{name}-{LANG}"
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path.with_suffix(".png"), dpi=200, transparent=True)
    if clipped(path.with_suffix(".png")):
        # a label runs off the canvas (English runs longer than Chinese): draw the whole figure,
        # then fit it back into the same canvas, a little smaller, so the page's sizes still hold
        refit(fig, path.with_suffix(".png"))
    print("wrote", path.with_suffix(".png").relative_to(ROOT))
    darken(path.with_suffix(".png"), path.with_name(path.name + "-dark.png"))


def clipped(png):
    import numpy as np
    from PIL import Image

    a = np.asarray(Image.open(png))[..., 3]
    return bool((a[:, :2] > 60).any() or (a[:, -2:] > 60).any() or (a[:2] > 60).any() or (a[-2:] > 60).any())


def refit(fig, png):
    import io
    from PIL import Image

    buf = io.BytesIO()
    fig.savefig(buf, dpi=200, transparent=True, bbox_inches="tight", pad_inches=0.06)
    full = Image.open(buf).convert("RGBA")
    Wp, Hp = round(W * 200), round(H * 200)
    k = min(Wp / full.width, Hp / full.height, 1)
    if k < 1:
        full = full.resize((round(full.width * k), round(full.height * k)), Image.LANCZOS)
    canvas = Image.new("RGBA", (Wp, Hp), (0, 0, 0, 0))
    canvas.alpha_composite(full, ((Wp - full.width) // 2, (Hp - full.height) // 2))
    canvas.save(png)


def darken(src, dst):
    """The dark-theme twin of a transparent figure: grays turn over (ink to the dark theme's
    light ink, pale fills to a dim gray that still shows on its page), colours stay as drawn.
    A pixel between gray and colour blends the two, by how coloured it is."""
    import numpy as np
    from PIL import Image

    im = np.asarray(Image.open(src).convert("RGBA")).astype(np.float32)
    rgb, a = im[..., :3], im[..., 3:]
    lum = (rgb @ np.array([0.3, 0.59, 0.11], dtype=np.float32)) / 255
    chroma = (rgb.max(-1) - rgb.min(-1))[..., None]
    turned = (0.98 - 0.85 * lum)[..., None] * 255 * np.array([1.0, 0.99, 0.958], dtype=np.float32)
    w = np.clip((chroma - 20) / 30, 0, 1)
    out = np.concatenate([turned * (1 - w) + rgb * w, a], -1)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(dst)
    print("wrote", Path(dst).relative_to(ROOT))


def T(zh, en):
    return zh if LANG == "zh" else en


# --------------------------------------------------------------------------- urban agriculture
UPA = "urban-agriculture-cooling"
# Final report, table 4 (model A, city fixed effects, 95% CI clustered by city), all-surface LCI, K.
TYPES = [  # code, zh, en, est, lo, hi
    ("EDU", "科教基地", "Teaching farms", -0.69, -0.81, -0.58),
    ("HORT", "设施园艺与苗圃", "Horticulture, nurseries", -0.69, -0.81, -0.56),
    ("PICK", "采摘园", "Pick-your-own", -0.56, -0.64, -0.47),
    ("PROD", "其他生产基地", "Other production", -0.49, -0.55, -0.43),
    ("LEIS", "休闲农庄", "Leisure farms", -0.43, -0.53, -0.33),
    ("LIVE", "畜禽养殖", "Livestock farms", -0.43, -0.50, -0.36),
    ("ALLOT", "市民农园（探索性）", "Allotments (exploratory)", -0.42, -0.62, -0.22),
    ("AQUA", "水产养殖（对小水体）", "Aquaculture (vs small water)", -0.11, -0.24, 0.02),
]
# Same table, patch LST difference (K), land-based types only.
PATCH = {"PICK": 0.32, "LEIS": -0.43, "EDU": 0.51, "HORT": 0.46, "LIVE": 0.25, "PROD": 0.08, "ALLOT": -0.23}


def contrast():
    fig, ax = fig_ax({"left": 1.95, "right": 0.25, "bottom": 0.8, "top": 0.15})
    orange = ip.series()[0]
    grey = ip.N["slate-400"]
    labels = [t[1] if LANG == "zh" else t[2] for t in TYPES]
    est, lo, hi = zip(*[(t[3], t[4], t[5]) for t in TYPES])
    ip.coef_plot(ax, labels, est, lo, hi, color=orange, fmt="{:+.2f}")
    # aquaculture has its own reference: grey it out
    y = 0
    ax.plot([lo[-1], hi[-1]], [y, y], color=grey, lw=1.6, zorder=5)
    ax.scatter([est[-1]], [y], s=70, color=grey, zorder=6, linewidth=0)
    ax.set_xlim(-0.95, 0.2)
    ax.set_xlabel(T("相对参照的周边降温差值（K），负值表示降温更弱", "Cooling difference against the reference (K); below zero = weaker cooling"))
    ax.tick_params(axis="y", length=0, labelsize=11)
    save(fig, UPA, "contrast")


def patch():
    fig, ax = fig_ax({"left": 0.85, "right": 0.25, "bottom": 0.8, "top": 0.15})
    orange = ip.series()[0]
    ax.axvline(0, color=ip.FAM["econ"]["spine"], lw=0.9, zorder=1)
    ax.axhline(0, color=ip.FAM["econ"]["spine"], lw=0.9, zorder=1)
    pts = [(c, PATCH[c], e, z if LANG == "zh" else en) for c, z, en, e, _, _ in TYPES if c in PATCH]
    _, xs, ys, _ = zip(*pts)
    ax.scatter(xs, ys, s=90, color=orange, zorder=4, linewidth=0)
    # label placement per point (offset in points, alignment): neighbours sit close together
    place = {"LEIS": ((0, -16), "center", "top"), "ALLOT": ((0, 12), "center", "bottom"),
             "HORT": ((0, -16), "center", "top"), "EDU": ((0, 12), "center", "bottom")}
    for c, x, y, n in pts:
        n = n.replace("（探索性）", "").replace(" (exploratory)", "")
        off, ha, va = place.get(c, ((10, 0), "left", "center"))
        ax.annotate(n, (x, y), xytext=off, textcoords="offset points", ha=ha, va=va, fontsize=10.5,
                    color=ip.A["ink"])
    ax.set_xlim(-0.7, 0.75)
    ax.set_ylim(-0.95, 0.15)
    muted = ip.FAM["systemcard"].get("muted", ip.N["slate-500"])
    ax.text(-0.66, 0.06, T("斑块更凉", "patch cooler"), fontsize=10, color=muted, va="center")
    ax.text(0.71, 0.06, T("斑块更热", "patch warmer"), fontsize=10, color=muted, va="center", ha="right")
    ax.text(0.71, -0.9, T("周边降温也更弱", "and weaker cooling around it"), fontsize=10, color=muted, ha="right")
    ax.set_xlabel(T("斑块自身温度，相对农田（K）", "Patch temperature against farmland (K)"))
    ax.set_ylabel(T("周边降温差值（K）", "Cooling difference around it (K)"))
    save(fig, UPA, "patch")


# Final report, §3.3 / table 7: six land-based types pooled, built-up LCI difference, K.
CLIMATE = [  # code, zh, en, n cities, est, lo, hi
    ("Cw", "Cw 冬干温和", "Cw dry-winter temperate", 25, -0.10, -0.21, 0.01),
    ("Dwb/c", "Dwb/c 冬干凉夏", "Dwb/c cool summer", 6, -0.37, -0.99, 0.26),
    ("Cfa", "Cfa 湿润亚热带", "Cfa humid subtropical", 38, -0.43, -0.59, -0.26),
    ("Dwa", "Dwa 冬干炎夏", "Dwa hot summer", 24, -0.43, -0.53, -0.33),
    ("B", "B 干旱半干旱", "B arid", 9, -0.57, -1.05, -0.08),
]


def climate():
    fig, ax = fig_ax({"left": 1.95, "right": 0.25, "bottom": 0.8, "top": 0.15})
    orange = ip.series()[0]
    labels = [(c[1] if LANG == "zh" else c[2]) + T(f"（{c[3]} 城）", f" ({c[3]})") for c in CLIMATE]
    est, lo, hi = zip(*[(c[4], c[5], c[6]) for c in CLIMATE])
    ip.coef_plot(ax, labels, est, lo, hi, color=orange, fmt="{:+.2f}")
    ax.set_xlim(-1.15, 0.35)
    ax.set_xlabel(T("城郊农业相对农田的建成区降温差值（K）", "Built-up cooling difference, urban agriculture vs farmland (K)"))
    ax.tick_params(axis="y", length=0, labelsize=11)
    save(fig, UPA, "climate")


# Final report, §3.6: person-K cooling, scenario ÷ observed (median city or pooled, 95% CI).
SITING = [  # zh, en, value, lo, hi
    ("观测", "Observed", 1.00, None, None),
    ("热点绿化：被迁移的斑块", "Hot-spot siting: moved patches", 1.41, 1.20, 1.65),
    ("热点绿化：全部城郊农业", "Hot-spot siting: all patches", 1.26, 1.14, 1.42),
    ("农田转化：被迁移的斑块", "Farmland conversion: moved patches", 3.31, 2.88, 3.84),
    ("农田转化：扣除失去的农田降温", "Farmland conversion: net of lost farmland", 0.74, 0.59, 0.87),
]


def siting():
    fig, ax = fig_ax({"left": 2.6, "right": 0.3, "bottom": 0.8, "top": 0.15})
    orange, grey = ip.series()[0], ip.N["slate-300"]
    ys = list(range(len(SITING)))[::-1]
    for y, (z, e, v, lo, hi) in zip(ys, SITING):
        col = grey if lo is None else (orange if v >= 1 else ip.N["slate-600"])
        ax.barh(y, v, height=0.56, color=col, zorder=2)
        if lo is not None:
            ax.plot([lo, hi], [y, y], color=ip.A["ink"], lw=1.0, zorder=3)
        ax.text(max(hi or v, 1.0) + 0.07, y, f"{v:.2f}×", va="center", fontsize=10.5, color=ip.A["ink"])
    ax.axvline(1, color=ip.A["ink"], lw=0.9, ls=(0, (4, 3)), zorder=4)
    ax.set_yticks(ys, [s[0] if LANG == "zh" else s[1] for s in SITING])
    ax.tick_params(axis="y", length=0, labelsize=11)
    ax.set_xlim(0, 4.3)
    ax.set_ylim(-0.6, len(SITING) - 0.4)
    ax.grid(axis="y", visible=False)
    ax.set_xlabel(T("降温量（人·K），情景与观测之比", "Cooling (person-K), scenario ÷ observed"))
    save(fig, UPA, "siting")


# --------------------------------------------------------------------------- Liaoning school-age
LN = "liaoning-school-age"
# Exported from the study's V5 three-scenario tables (C–G) by hand; see tools/data/liaoning.json.
LNDATA = __import__("json").loads((ROOT / "tools" / "data" / "liaoning.json").read_text(encoding="utf-8"))
CITY_EN = {"沈阳市": "Shenyang", "大连市": "Dalian", "鞍山市": "Anshan", "抚顺市": "Fushun", "本溪市": "Benxi",
           "丹东市": "Dandong", "锦州市": "Jinzhou", "营口市": "Yingkou", "阜新市": "Fuxin", "辽阳市": "Liaoyang",
           "盘锦市": "Panjin", "铁岭市": "Tieling", "朝阳市": "Chaoyang", "葫芦岛市": "Huludao"}


def ln_path():
    fig, ax = fig_ax({"left": 0.85, "right": 1.2, "bottom": 0.65, "top": 0.2})
    p = LNDATA["path"]
    clay, slate = ip.series()[0], ip.N["slate-600"]
    hist = {"2020": p["2020普查（省级单岁结构校正）"]["2020"], **p["2021—2025校准路径"]}
    proj = {"2025": hist["2025"], **p["基准情景"]}
    lo, hi = p["P10"], p["P90"]
    for k, col, name in ((0, clay, T("小学 6—11 岁", "Primary, 6–11")), (1, slate, T("初中 12—14 岁", "Lower secondary, 12–14"))):
        hx = [int(y) for y in hist]
        ax.plot(hx, [v[k] / 1e6 for v in hist.values()], color=col, lw=2.2, solid_capstyle="round", zorder=3)
        px = [int(y) for y in proj]
        ax.plot(px, [v[k] / 1e6 for v in proj.values()], color=col, lw=2.2, ls=(0, (4, 3)), zorder=3)
        yrs = [int(y) for y in lo]
        ax.fill_between(yrs, [lo[str(y)][k] / 1e6 for y in yrs], [hi[str(y)][k] / 1e6 for y in yrs], color=col, alpha=0.16, lw=0, zorder=2)
        end = proj["2030"][k] / 1e6
        ax.annotate(f"{name}\n{proj['2030'][k] / 1e4:.0f}{T(' 万', '')}" if LANG == "zh" else f"{name}\n{proj['2030'][k] / 1e6:.2f}M",
                    (2030, end), xytext=(8, 0), textcoords="offset points", va="center", fontsize=10, color=col)
    ax.axvline(2025, color=ip.N["slate-300"], lw=0.9, zorder=1)
    ax.text(2024.85, 2.13, T("校准", "calibrated"), ha="right", fontsize=9.5, color=ip.N["slate-500"])
    ax.text(2025.15, 2.13, T("预测（基准，P10—P90）", "projected (baseline, P10–P90)"), ha="left", fontsize=9.5, color=ip.N["slate-500"])
    ax.set_xlim(2019.6, 2030.4)
    ax.set_ylim(0.7, 2.2)
    ax.set_xticks([2020, 2022, 2024, 2026, 2028, 2030])
    ax.set_ylabel(T("全省常住适龄人口（百万人）", "Resident school-age population (millions)"))
    save(fig, LN, "path")


def ln_decomp():
    fig, ax = fig_ax({"left": 1.15, "right": 0.3, "bottom": 0.75, "top": 0.45})
    cities = sorted(LNDATA["cities"], key=lambda c: c["total"])
    grey, plus, minus = ip.N["slate-300"], ip.N["slate-600"], ip.series()[0]
    ys = list(range(len(cities)))
    for y, c in zip(ys, cities):
        ax.barh(y, c["cohort"], height=0.62, color=grey, zorder=2)
        ax.barh(y, c["migration"], left=c["cohort"], height=0.62, color=plus if c["migration"] > 0 else minus, zorder=3)
        ax.text(min(c["cohort"], c["total"]) - 0.8, y, f"{c['total']:.0f}%", ha="right", va="center", fontsize=9, color=ip.A["ink"])
    ax.set_yticks(ys, [c["name"].replace("市", "") if LANG == "zh" else CITY_EN[c["name"]] for c in cities])
    ax.tick_params(axis="y", length=0, labelsize=10)
    ax.set_xlim(-48, 0.5)
    ax.set_ylim(-0.7, len(cities) - 0.3)
    ax.grid(axis="y", visible=False)
    ax.set_xlabel(T("2025—2030 年小学适龄人口变化（%，基准情景）", "Change in primary-age population, 2025–2030 (%, baseline)"))
    ip.legend_top(ax, [(T("出生队列更替", "Cohort turnover"), grey), (T("迁移，减少", "Migration, loss"), minus), (T("迁移，增加", "Migration, gain"), plus)], fontsize=9.5)
    save(fig, LN, "decomp")


def ln_counties():
    import random
    fig, ax = fig_ax({"left": 0.4, "right": 0.3, "bottom": 0.8, "top": 0.45})
    rnd = random.Random(42)
    plus, minus = ip.N["slate-600"], ip.series()[0]
    cs = sorted(LNDATA["counties"], key=lambda c: c["total"])
    # a simple beeswarm: stack points that fall in the same 1-point bin
    bins = {}
    for c in cs:
        b = round(c["total"])
        k = bins.get(b, 0)
        bins[b] = k + 1
        y = (k // 2 + 0.5) * (1 if k % 2 == 0 else -1) * 0.22
        ax.scatter([c["total"]], [y], s=46, color=plus if c["migration"] > 0 else minus, linewidth=0, zorder=3)
    ax.set_yticks([])
    for s in ("left",):
        ax.spines[s].set_visible(False)
    ax.grid(axis="y", visible=False)
    ax.set_xlim(-54, -10)
    ax.set_ylim(-1.3, 1.3)
    n_pos = sum(1 for c in cs if c["migration"] > 0)
    ip.legend_top(ax, [(T(f"迁移为净流入（{n_pos} 个）", f"Net migration in ({n_pos})"), plus, "o"), (T(f"迁移为净流出（{len(cs) - n_pos} 个）", f"Net migration out ({len(cs) - n_pos})"), minus, "o")], fontsize=9.5)
    ax.set_xlabel(T("100 个县级单元，2025—2030 年小学适龄人口变化（%）", "Change in primary-age population, 2025–2030, 100 county units (%)"))
    save(fig, LN, "counties")


def ln_versions():
    fig, ax = fig_ax({"left": 2.45, "right": 0.45, "bottom": 0.75, "top": 0.2})
    labels_zh = ["首次交付：五岁组内均匀拆分", "复现，改用单岁队列", "再做县际偏离中心化", "再校正到七普全省单岁结构（定稿）", "敏感性：定稿改回均匀拆分"]
    labels_en = ["First delivery: 5-year groups split evenly", "Rerun with single-year cohorts", "Plus county deviations centred", "Plus 2020 single-year structure (final)", "Sensitivity: final, split evenly again"]
    vs = LNDATA["versions"]
    clay, grey = ip.series()[0], ip.N["slate-400"]
    ys = list(range(len(vs)))[::-1]
    for y, v, i in zip(ys, vs, range(len(vs))):
        col = clay if i == 3 else grey
        ax.plot([1.15, v["primary"] / 1e6], [y, y], color=ip.N["slate-200"], lw=1, zorder=1)
        ax.scatter([v["primary"] / 1e6], [y], s=80, color=col, zorder=3, linewidth=0)
        ax.annotate(f"{v['primary']:,}", (v["primary"] / 1e6, y), xytext=(9, 0), textcoords="offset points", va="center", fontsize=10, color=ip.A["ink"])
    ax.set_yticks(ys, labels_zh if LANG == "zh" else labels_en)
    ax.tick_params(axis="y", length=0, labelsize=10)
    ax.set_xlim(1.15, 1.36)
    ax.set_ylim(-0.6, len(vs) - 0.4)
    ax.grid(axis="y", visible=False)
    ax.set_xlabel(T("2030 年全省小学适龄人口，基准情景（百万人）", "Primary-age, 2030 baseline (millions)"))
    save(fig, LN, "versions")


def ln_total():
    """Each city's change in resident population, 2025 to 2030: the baseline as a dot, the low to
    high scenarios as a bar; the province's −4.1% as a rule."""
    fig, ax = fig_ax({"left": 1.15, "right": 0.35, "bottom": 0.75, "top": 0.45})
    t = LNDATA["total"]
    cities = sorted(t["cities"], key=lambda c: c["change"])
    clay, band = ip.series()[0], ip.N["slate-200"]
    ys = list(range(len(cities)))
    pct = lambda c, v: (v / c["y2025"] - 1) * 100
    for y, c in zip(ys, cities):
        lo, hi = pct(c, c["low"]), pct(c, c["high"])
        ax.plot([lo, hi], [y, y], color=band, lw=6, solid_capstyle="round", zorder=2)
        ax.scatter([c["change"]], [y], s=58, color=clay, zorder=3, linewidth=0)
        ax.text(hi + 0.35, y, f"{c['change']:+.1f}%".replace("-", "−"), ha="left", va="center", fontsize=9, color=ip.A["ink"])
    prov = t["province"]["change"]
    ax.axvline(prov, color=ip.N["slate-400"], lw=0.9, ls=(0, (3, 3)), zorder=1)
    ax.text(prov, len(cities) - 0.35, T(f"全省 {prov:.1f}%", f"Province {prov:.1f}%").replace("-", "−"), ha="center", va="bottom", fontsize=9.5, color=ip.N["slate-500"])
    ax.axvline(0, color=ip.N["slate-300"], lw=0.8, zorder=1)
    ax.set_yticks(ys, [c["name"].replace("市", "") if LANG == "zh" else CITY_EN[c["name"]] for c in cities])
    ax.tick_params(axis="y", length=0, labelsize=10)
    ax.set_xlim(-13.5, 5.2)
    ax.set_ylim(-0.7, len(cities) + 0.2)
    ax.grid(axis="y", visible=False)
    ax.set_xlabel(T("2025—2030 年常住人口变化（%）", "Change in resident population, 2025–2030 (%)"))
    ip.legend_top(ax, [(T("基准情景", "Baseline"), clay, "o"), (T("低—高情景", "Low to high scenario"), band)], fontsize=9.5)
    save(fig, LN, "total")


# --------------------------------------------------------------------------- local governance
GV = "local-governance"
SKY, OLIVE, CLAY, KRAFT = "#6a9bcc", "#788c5d", "#d97757", "#c4a57a"


def gv_timeline():
    """Two careers on one time axis: the roles as bars (in charge of a city in sky, of a county in
    clay, charity in olive, other posts in gray), the checked events as dots. Badong leaving the
    poverty list, after Chen had gone, is a hollow dot. Dossier timelines, grade A only."""
    fig, ax = fig_ax({"left": 0.3, "right": 0.3, "bottom": 0.6, "top": 0.3})
    grey, ink = ip.N["slate-300"], ip.A["ink"]
    lanes = {"ruan": 1.0, "chen": 0.0}
    bars = [
        ("ruan", 1995.7, 2007.9, grey, 5), ("ruan", 2007.95, 2016.95, SKY, 11), ("ruan", 2016.95, 2021.8, grey, 5), ("ruan", 2021.8, 2026.9, grey, 2.5),
        ("chen", 1999.0, 2011.78, grey, 5), ("chen", 2011.79, 2016.92, CLAY, 11), ("chen", 2017.0, 2026.9, OLIVE, 11),
    ]
    for who, a, b, c, lw in bars:
        ax.plot([a, b], [lanes[who]] * 2, color=c, lw=lw, solid_capstyle="butt", zorder=2)
    ev = [  # who, year, zh, en, above?, hollow?, alignment of the label
        ("ruan", 2008.99, "长江隧道", "Yangtze tunnel", True, False, "right"),
        ("ruan", 2011.0, "约 5,000 个工地", "~5,000 sites", False, False, "center"),
        ("ruan", 2012.99, "地铁 2 号线", "Metro line 2", True, False, "left"),
        ("ruan", 2016.5, "内涝", "Floods", False, False, "center"),
        ("ruan", 2020.85, "云南省委书记", "Yunnan party chief", True, False, "center"),
        ("chen", 2015.17, "三笔账讲话", "Speech on the accounts", True, False, "right"),
        ("chen", 2015.5, "全国优秀县委书记", "National award", False, False, "right"),
        ("chen", 2016.92, "辞职", "Resigns", True, False, "left"),
        ("chen", 2020.3, "巴东摘帽（已离任）", "Badong off the list", False, True, "center"),
        ("chen", 2026.05, "不再领薪", "No more salary", True, False, "right"),
    ]
    for who, x, zh, en, up, hollow, ha in ev:
        y = lanes[who]
        ax.scatter([x], [y], s=46, zorder=4, facecolor=PAPER if hollow else ink, edgecolor=ink, linewidth=1.1)
        dy = 0.2 if up else -0.2
        ax.plot([x, x], [y, y + dy * 0.62], color=ip.N["slate-400"], lw=0.7, zorder=3)
        ax.text(x + {"right": 0.25, "left": -0.25, "center": 0}[ha], y + dy, T(zh, en), ha=ha, va="bottom" if up else "top", fontsize=8.6, color=ink)
    ax.text(1995.7, 1.0 + 0.42, T("阮成发 · 武汉", "Ruan Chengfa · Wuhan"), ha="left", va="bottom", fontsize=10.5, color=ink, weight="bold")
    ax.text(1999.0, 0.0 + 0.42, T("陈行甲 · 巴东", "Chen Xingjia · Badong"), ha="left", va="bottom", fontsize=10.5, color=ink, weight="bold")
    ax.set_xlim(1994.5, 2027.6)
    ax.set_ylim(-0.45, 1.62)
    ax.set_yticks([])
    ax.set_xticks([1995, 2000, 2005, 2010, 2015, 2020, 2025])
    ax.grid(axis="y", visible=False)
    for side in ("left", "right", "top"):
        ax.spines[side].set_visible(False)
    ip.legend_top(ax, [(T("主政城市", "Running a city"), SKY), (T("主政县", "Running a county"), CLAY), (T("公益", "Charity"), OLIVE), (T("其他任职", "Other posts"), grey)], fontsize=9)
    save(fig, GV, "timeline")


# --------------------------------------------------------------------------- smallholders
SH = "smallholder-response"


def sh_literature():
    """The ten core papers by year and by the question they answer; solid where the paper rests on
    farm-household survey data, hollow for arguments, strategy studies and regional assessments."""
    fig, ax = fig_ax({"left": 1.55, "right": 0.3, "bottom": 0.6, "top": 0.45})
    rows = [
        (T("技术怎样到村", "How tools reach\nthe village"), SKY, [(2019, "赵春江", "Zhao", False), (2020, "殷浩栋等", "Yin et al.", False), (2021, "孙凝晖等", "Sun et al.", False)]),
        (T("小农户与数字素养", "Smallholders and\ndigital literacy"), OLIVE, [(2018, "叶敬忠等", "Ye et al.", False), (2022, "苏岚岚、彭艳玲", "Su & Peng", True), (2023, "杜凤君等", "Du et al.", True)]),
        (T("黑土地上的采纳", "Adoption on\nblack soil"), OLIVE, [(2022, "李文欢、王桂霞", "Li & Wang", True), (2024, "尤诗雨等", "You et al.", True)]),
        (T("什么措施管用", "What measures\nwork"), KRAFT, [(2021, "冯朝睿、徐宏宇", "Feng & Xu", False), (2025, "刘晓洁等", "Liu et al.", False)]),
    ]
    ink = ip.A["ink"]
    ys = list(range(len(rows)))[::-1]
    for y, (name, col, pts) in zip(ys, rows):
        ax.axhline(y, color=ip.N["slate-200"], lw=0.8, zorder=1)
        ups: list[bool] = []
        for k, (x, zh, en, solid) in enumerate(pts):
            ax.scatter([x], [y], s=150, zorder=3, facecolor=col if solid else PAPER, edgecolor=col, linewidth=2.2)
            # neighbours a year apart take turns below and above, so their names do not meet
            up = k > 0 and x - pts[k - 1][0] <= 1 and not ups[-1]
            ups.append(up)
            ax.text(x, y + (0.25 if up else -0.25), T(zh, en), ha="center", va="bottom" if up else "top", fontsize=8.6, color=ink)
    ax.set_yticks(ys, [r[0] for r in rows])
    ax.tick_params(axis="y", length=0, labelsize=10)
    ax.set_xlim(2017.4, 2025.6)
    ax.set_ylim(-0.75, len(rows) - 0.4)
    ax.set_xticks(range(2018, 2026))
    ax.grid(axis="y", visible=False)
    ax.set_xlabel(T("发表年份", "Year of publication"))
    g = ip.N["slate-500"]
    # the key by hand: a solid and a hollow dot, which a patch legend cannot show
    for i, (lab, solid) in enumerate([(T("实心：农户调查实证", "Solid: survey-based empirical"), True), (T("空心：论述、战略或评估", "Hollow: argument, strategy or assessment"), False)]):
        x0 = 0.02 + i * 0.47
        ax.scatter([x0], [1.07], s=70, transform=ax.transAxes, clip_on=False, facecolor=g if solid else PAPER, edgecolor=g, linewidth=1.8)
        ax.text(x0 + 0.03, 1.07, lab, transform=ax.transAxes, va="center", ha="left", fontsize=9, color=ink)
    save(fig, SH, "literature")


FIGS = {"contrast": contrast, "patch": patch, "climate": climate, "siting": siting,
        "ln_total": ln_total, "ln_path": ln_path, "ln_decomp": ln_decomp, "ln_counties": ln_counties, "ln_versions": ln_versions,
        "gv_timeline": gv_timeline, "sh_literature": sh_literature}
LANG = "zh"

if __name__ == "__main__":
    for name in sys.argv[1:] or list(FIGS):
        for LANG in ("zh", "en"):
            FIGS[name]()
