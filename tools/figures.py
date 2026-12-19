"""Article figures, drawn with the ivory-figures chart helper (index family).

    python -I tools/figures.py            # all figures, both languages
    python -I tools/figures.py greys      # one figure

Every number here comes from the article it illustrates; schematic figures say so in their caption.
Output: public/figures/<article-slug>/<name>-<lang>.png (2x the 624px text column).
The helper lives in the local skill folder; point IVORYPLOT at another copy if needed.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HELPER = Path(os.environ.get("IVORYPLOT", Path.home() / ".claude/skills/figure-charts/scripts"))
sys.path.insert(0, str(HELPER))
import ivoryplot as ip  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch  # noqa: E402

OUT = ROOT / "public" / "figures"
W = 8.0  # inches; saved at 200 dpi → 1600 px


def save(fig, slug, name, lang):
    path = OUT / slug / f"{name}-{lang}"
    ip.save(fig, path, formats=("png",), dpi=200)
    print("wrote", path.with_suffix(".png").relative_to(ROOT))


# --------------------------------------------------------------------------- procurement

def window(lang):
    """The monitoring window, stretched both ways: intentions ~30 days ahead, awards after.
    Schematic: only the 30-day lead comes from the rules; the award gap varies."""
    zh = lang == "zh"
    ip.use("index", lang=lang)
    f = ip.FAM["index"]
    orange = ip.series()[0]
    fig, ax = ip.figure("监控范围向两端拉长" if zh else "Stretching the watch at both ends",
                        size=(W, 4.1), margins={"left": 1.15, "right": 0.5, "top": 1.05, "bottom": 0.3})
    ax.set_xlim(-40, 42)
    ax.set_ylim(-1.0, 1.55)
    for s in ("left", "bottom"):
        ax.spines[s].set_visible(False)
    ax.grid(False)
    ax.set_xticks([])
    ax.set_yticks([1, 0], ["原方案" if zh else "Original", "调整后" if zh else "Revised"])
    ax.tick_params(axis="y", length=0, pad=10, labelsize=11.5, labelcolor=ip.A["ink"])
    events = [(-30, "采购意向\n公开" if zh else "Intention\npublished"),
              (0, "招标公告\n发布" if zh else "Tender\nnotice"),
              (30, "中标结果\n公示" if zh else "Award\nannounced")]
    for x, t in events:
        ip.event_line(ax, x, t, rise=40)
    # the stretch where specifications are still open
    ax.axvspan(-30, 0, ymin=0.02, ymax=0.98, color=ip._mix(orange, f["panel"], 0.08), lw=0, zorder=0)
    ax.plot([-1.6, 2.6], [1, 1], color=f["rest"], lw=11, solid_capstyle="round", zorder=3)
    ax.plot([-30, 30], [0, 0], color=orange, lw=11, solid_capstyle="round", zorder=3)
    ax.annotate("", (-29.6, -0.36), xytext=(-0.4, -0.36),
                arrowprops=dict(arrowstyle="<->", color=f["muted"], lw=0.9, shrinkA=0, shrinkB=0))
    ax.text(-15, -0.5, "约 30 天：参数还没写定" if zh else "about 30 days: specs still open",
            ha="center", va="top", fontsize=10.5, fontweight="bold", color=f["muted"])
    ax.annotate("", (0.4, -0.36), xytext=(29.6, -0.36),
                arrowprops=dict(arrowstyle="<->", color=f["muted"], lw=0.9, shrinkA=0, shrinkB=0))
    ax.text(15, -0.5, "看清项目最后落到谁手里" if zh else "see who won, check the early call",
            ha="center", va="top", fontsize=10.5, color=f["muted"])
    ax.text(4.4, 1, "只盯招标公告" if zh else "tender notices only", ha="left", va="center",
            fontsize=10.5, color=f["muted"])
    save(fig, "procurement-intelligence-retrospective", "window", lang)


# --------------------------------------------------------------------------- layout

def greys(lang):
    """anthropic.com's 21 greys: red ≥ green ≥ blue at every step but white (measured values)."""
    zh = lang == "zh"
    ip.use("index", lang=lang)
    f = ip.FAM["index"]
    keys = sorted(ip.N, key=lambda k: int(k.split("-")[1]))           # slate-000 … slate-1000
    rgb = [tuple(int(ip.N[k][i:i + 2], 16) for i in (1, 3, 5)) for k in keys]
    rg = [r - g for r, g, b in rgb]
    gb = [g - b for r, g, b in rgb]
    x = list(range(len(keys)))
    orange, gold = ip.series()[0], ip.series()[2]
    fig, ax = ip.figure("21 级灰阶，没有一级是冷的" if zh else "Not one of the 21 greys is cool",
                        size=(W, 4.9), margins={"left": 1.0, "right": 1.05, "bottom": 1.05, "top": 0.55})
    ip.line(ax, x, gb, color=gold, markers=True)
    ip.line(ax, x, rg, color=orange, markers=True)
    ax.axhline(0, color=f["zero"], lw=0.9, zorder=1.5)
    ax.set_xlim(-0.6, len(x) - 0.4)
    ax.set_ylim(-1, 12.5)
    ax.set_yticks(range(0, 13, 2))
    ax.set_xticks(x, [k.split("-")[1] for k in keys], fontsize=8.5)
    ax.set_ylabel("通道差（0–255 中的级数）" if zh else "Channel gap (levels of 255)")
    ip.subtitle(ax, "相邻颜色通道之差，从纯白到近黑" if zh else "Gap between colour channels, white to near-black")
    ip.end_labels(ax, [(x[-1], gb[-1], "绿 − 蓝" if zh else "G − B", gold),
                       (x[-1], rg[-1], "红 − 绿" if zh else "R − G", orange)])
    # the greys themselves, as a strip of chips under the axis
    tr = ax.get_xaxis_transform()
    for xi, k in zip(x, keys):
        ax.add_patch(FancyBboxPatch((xi - 0.36, -0.2), 0.72, 0.075, transform=tr, clip_on=False,
                                    boxstyle="round,pad=0,rounding_size=0.012", lw=0.6,
                                    ec=ip.N["slate-250"], fc=ip.N[k]))
    ax.tick_params(axis="x", length=0, pad=6)
    save(fig, "learning-layout-from-anthropic", "greys", lang)


# --------------------------------------------------------------------------- mind distill

def loop(lang):
    """The loop that turns each defect into a rule (schematic of the process in the text)."""
    zh = lang == "zh"
    ip.use("index", lang=lang)
    f = ip.FAM["index"]
    orange = ip.series()[0]
    fig, ax = ip.figure("把缺陷沉淀成规则的回路" if zh else "The loop that turns defects into rules",
                        size=(W, 5.6), margins={"left": 0.3, "right": 0.3, "bottom": 0.3, "top": 0.3})
    ax.axis("off")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6.2)
    steps = ([("真实对话测试", "暴露缺陷"), ("定位条款", "五种根因之一"), ("改写成动作", "“做 Y”，不说“别做 X”"),
              ("两个 Skill 验证有效", "才算数"), ("写进模板", "下一个人物起点更高")] if zh else
             [("Real conversations", "expose a defect"), ("Find the clause", "one of five root causes"),
              ("Rewrite as an action", "“do Y”, not “don’t do X”"), ("Works on two Skills", "or it doesn’t count"),
              ("Into the template", "the next figure starts higher")])
    pos = [(5.0, 5.25), (8.25, 3.75), (7.0, 1.0), (3.0, 1.0), (1.75, 3.75)]
    bw, bh = 2.75, 0.95
    boxes = []
    for i, ((head, sub), (cx, cy)) in enumerate(zip(steps, pos)):
        gate = i == 3
        boxes.append(ax.add_patch(FancyBboxPatch((cx - bw / 2, cy - bh / 2), bw, bh,
                                  boxstyle="round,pad=0,rounding_size=0.16",
                                  fc=orange if gate else "white", ec=orange if gate else f["legend_edge"],
                                  lw=0.9, zorder=3)))
        ax.text(cx, cy + 0.14, head, ha="center", va="center", fontsize=11.5, fontweight="bold",
                color="white" if gate else ip.A["ink"], zorder=4)
        ax.text(cx, cy - 0.2, sub, ha="center", va="center", fontsize=9.5,
                color="white" if gate else f["muted"], zorder=4)
    for i in range(5):
        (x0, y0), (x1, y1) = pos[i], pos[(i + 1) % 5]
        ax.add_patch(FancyArrowPatch((x0, y0), (x1, y1), connectionstyle="arc3,rad=-0.22",
                                     arrowstyle="-|>,head_length=5,head_width=3", mutation_scale=1.6,
                                     color=f["spine"], lw=1.0, patchA=boxes[i], patchB=boxes[(i + 1) % 5],
                                     shrinkA=3, shrinkB=3, zorder=4))
    ax.text(5, 3.4, "每一轮同时改两层" if zh else "Every round fixes two layers", ha="center", va="center",
            fontsize=10.5, fontweight="bold", color=f["muted"])
    ax.text(5, 2.85, "治标：当前这个 Skill\n治本：模板与管线" if zh else "the symptom: this Skill\nthe cause: template and pipeline",
            ha="center", va="center", fontsize=10, color=f["muted"], linespacing=1.35)
    save(fig, "mind-distill-factory-retrospective", "loop", lang)


FIGS = {"window": window, "greys": greys, "loop": loop}

if __name__ == "__main__":
    names = sys.argv[1:] or list(FIGS)
    for n in names:
        for lang in ("zh", "en"):
            FIGS[n](lang)
