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
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch  # noqa: E402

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


def receipt(lang):
    """The coverage receipt: one bare sentence (as the spec had it) against the same conclusion
    with four lines of coverage. Schematic: the source count and the filtered count are illustrative."""
    zh = lang == "zh"
    ip.use("index", lang=lang)
    f = ip.FAM["index"]
    orange = ip.series()[0]
    ink, muted = ip.A["ink"], f["muted"]
    fig, ax = ip.figure("“没有”附上一张回执" if zh else "A receipt for “nothing”",
                        size=(W, 4.6), margins={"left": 0.25, "right": 0.25, "bottom": 0.25, "top": 0.2})
    ax.axis("off")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.6)

    def card(x, y, w, h):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=0.14",
                                    fc="white", ec=f["legend_edge"], lw=0.9, zorder=2))

    head = "06:00 · 采购情报日报" if zh else "06:00 · Procurement daily"
    ax.text(1.95, 5.3, "需求原文的写法" if zh else "As the spec had it", ha="center", fontsize=11,
            fontweight="bold", color=muted)
    card(0.25, 2.75, 3.4, 2.2)
    ax.text(0.5, 4.62, head, fontsize=9, color=muted, va="center")
    ax.text(0.5, 3.95, "今日无重大商机。" if zh else "No major leads today.", fontsize=12.5,
            fontweight="bold", color=ink, va="center")
    ax.text(1.95, 2.35, "爬虫崩溃、IP 被封、网站改版，\n收到的也是这一句" if zh
            else "A crashed crawler, a blocked IP\nor a redesigned site reads the same",
            ha="center", va="top", fontsize=9.5, color=muted, linespacing=1.5)

    ax.text(6.8, 5.3, "附上回执（设想）" if zh else "With a receipt (proposed)", ha="center", fontsize=11,
            fontweight="bold", color=muted)
    card(4.05, 0.3, 5.7, 4.65)
    ax.text(4.3, 4.62, head, fontsize=9, color=muted, va="center")
    ax.text(4.3, 4.08, "已查 11 个来源中的 10 个，没有发现重大商机" if zh
            else "Checked 10 of 11 sources; no major leads", fontsize=11.5, fontweight="bold",
            color=ink, va="center")
    ax.plot([4.3, 9.5], [3.68, 3.68], color=ip.N["slate-250"], lw=0.8, zorder=3)
    rows = [
        ("看了哪里", "10 个正常返回，1 个失联", False),
        ("时间窗口", "昨日 06:00 至今日 06:00 发布的公告", False),
        ("哪里没看到", "某省公共资源交易平台：连续两次超时", True),
        ("替你拦下了", "37 条，多为设备维保类；抽样 3 条附原文", False),
    ] if zh else [
        ("Looked at", "10 sources answered, 1 went dark", False),
        ("Window", "published 06:00 yesterday to 06:00 today", False),
        ("Didn’t see", "a provincial platform: timed out twice", True),
        ("Held back", "37 items, mostly maintenance; 3 samples linked", False),
    ]
    y = 3.25
    for label, value, flag in rows:
        ax.text(4.3, y, label, fontsize=9.5, fontweight="bold", color=muted, va="center")
        ax.text(5.65, y, value, fontsize=10 if zh else 9.5, color=ink, va="center")
        if flag:
            ax.add_patch(Circle((9.42, y), 0.07, color=orange, zorder=4))
        y -= 0.62
    ax.text(4.3, 0.62, "盲区写在结论旁边，而不是藏进日志" if zh else "The blind spots sit next to the conclusion, not in a log",
            fontsize=9.5, color=orange, fontweight="bold", va="center")
    save(fig, "procurement-intelligence-retrospective", "receipt", lang)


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


def ocr(lang):
    """OCR calibration (the factory's methodology doc, rapidocr, four fonts pooled): character error
    rate against the share of quotes that can no longer be found verbatim (100 − verbatim survival)."""
    zh = lang == "zh"
    ip.use("index", lang=lang)
    f = ip.FAM["index"]
    orange = ip.series()[0]
    grey = f["rest"]
    levels = ["无", "轻", "重", "严重"] if zh else ["None", "Light", "Heavy", "Severe"]
    data = [("横排" if zh else "Horizontal", [0.2, 0.4, 1.3, 6.8], [0.5, 0, 3, 51]),
            ("竖排" if zh else "Vertical", [2.5, 4.6, 6.7, 27.3], [2, 7, 12, 83])]
    fig, axes = ip.figure("字错得不多，引文却丢得多" if zh else "Few wrong characters, many lost quotes",
                          size=(W, 4.9), ncols=2, sharey=True, wspace=0.12,
                          margins={"left": 0.75, "right": 0.3, "bottom": 0.85, "top": 0.95})
    ip.legend_top(fig, [("字错率" if zh else "Character error rate", grey),
                        ("找不回原文的引文" if zh else "Quotes no longer found verbatim", orange)])
    for ax, (name, cer, lost) in zip(axes, data):
        xs = range(len(levels))
        ip.bar(ax, None, cer, colors=[grey] * 4, x=[i - 0.19 for i in xs], width=0.36, fmt="{:g}", label_size=9.5)
        ip.bar(ax, None, lost, colors=[orange] * 4, x=[i + 0.19 for i in xs], width=0.36, fmt="{:g}", label_size=9.5)
        ax.set_xticks(list(xs), levels)
        ax.tick_params(axis="x", length=0, pad=6)
        ax.set_ylim(0, 95)
        ax.set_title(name, fontsize=11.5, fontweight="bold", color=ip.A["ink"], pad=8)
        ax.set_xlabel("退化程度" if zh else "Degradation", fontsize=10, color=f["muted"])
    axes[0].set_ylabel("%")
    save(fig, "mind-distill-factory-retrospective", "ocr", lang)


FIGS = {"window": window, "receipt": receipt, "greys": greys, "loop": loop, "ocr": ocr}

if __name__ == "__main__":
    names = sys.argv[1:] or list(FIGS)
    for n in names:
        for lang in ("zh", "en"):
            FIGS[n](lang)
