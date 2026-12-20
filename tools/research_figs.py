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


FIGS = {"contrast": contrast, "patch": patch, "climate": climate, "siting": siting,
        "ln_path": ln_path, "ln_decomp": ln_decomp, "ln_counties": ln_counties, "ln_versions": ln_versions}
LANG = "zh"

if __name__ == "__main__":
    for name in sys.argv[1:] or list(FIGS):
        for LANG in ("zh", "en"):
            FIGS[name]()
