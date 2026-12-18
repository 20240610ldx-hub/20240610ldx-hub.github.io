"""Hero tiles for the personal site, drawn with the resources-card-illustration tile library."""
# Needs the resources-card-illustration skill installed locally (its tile library); output goes to src/assets/tiles/.
# Usage: python tools/art/make_tiles.py src/assets/tiles
import sys
from pathlib import Path

SKILL = Path(r"C:\Users\xx\.claude\skills\resources-card-illustration\scripts")
sys.path[:0] = [str(SKILL / "tile"), str(SKILL / "pictogram")]
from shapely.ops import unary_union  # noqa: E402
from tile import Brush, cut, disc, offset, asset, to_svg, W  # noqa: E402
from pictogram import cubic  # noqa: E402

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)


def traced_claim(seed=7):
    """About: a conclusion card tied by an ink thread back to the one line of its source it rests on.
    Paper jobs: page body + card body (no outlines). The cited line is circled in ink."""
    pen = Brush(seed, width=23)
    page = cut([(70, 74), (560, 60), (584, 700), (84, 716)], seed=seed)
    card = cut([(604, 640), (934, 618), (944, 904), (616, 930)], seed=seed + 1)
    lines = []
    for y, x1 in ((180, 470), (272, 505), (364, 430), (456, 490), (548, 360)):
        dx, dy = pen.jitter(5)
        lines.append(pen.line([(136 + dx, y), (x1, y + dy)], amp=2))
    on_card = [pen.line([(668, 742), (870, 736)], amp=2), pen.line([(668, 826), (812, 822)], amp=2)]
    ring, _ = pen.ring(284, 364, 205, 62, start=3.6)
    thread = pen.line(cubic((488, 352), (760, 280), (920, 470), (772, 646)), amp=1.5)
    return asset(accent=[page, card], ink=[*lines, *on_card, ring, thread])


def measured_layout(seed=23):
    """Writing cover: a page layout cut in paper (blocks only, no outlines) under an ink ruler."""
    pen = Brush(seed)
    hero = cut([(96, 300), (900, 286), (906, 470), (104, 482)], seed=seed)
    col_a = cut([(100, 536), (468, 528), (476, 904), (108, 912)], seed=seed + 1)
    col_b = cut([(530, 530), (904, 522), (898, 720), (536, 728)], seed=seed + 2)
    ruler = [pen.line([(96, 170), (904, 164)], amp=1.5)]
    for i in range(11):
        x = 96 + i * 80.8
        h = 62 if i % 5 == 0 else 34
        ruler.append(pen.line([(x, 170 - (i * 0.6)), (x + pen.jitter(3)[0], 170 + h)], amp=1))
    text = [pen.line([(160, 372), (640, 366)], amp=2), pen.line([(160, 430), (470, 426)], amp=2)]
    col_text = [pen.line([(586, 600), (820, 596)], amp=2), pen.line([(586, 660), (740, 657)], amp=2)]
    return asset(accent=[hero, col_a, col_b], ink=[*ruler, *text, *col_text])


def distilled(seed=41):
    """Retrospective: distillation as a funnel. Paper pages (the sources) tumble into an ink funnel;
    one paper drop (the Skill) falls from the spout. Paper stays out of register with the ink."""
    pen = Brush(seed, width=23)
    page_a = cut([(150, 116), (420, 84), (452, 384), (178, 414)], seed=seed)
    page_b = cut([(470, 72), (742, 96), (716, 372), (446, 350)], seed=seed + 1)
    page_c = cut([(640, 190), (880, 236), (840, 452), (604, 410)], seed=seed + 2)
    lines = [
        pen.line([(212, 188), (380, 170)], amp=2),
        pen.line([(222, 266), (350, 252)], amp=2),
        pen.line([(530, 156), (680, 170)], amp=2),
        pen.line([(522, 232), (640, 242)], amp=2),
    ]
    rim, _ = pen.ring(500, 470, 330, 54, start=2.8)
    left = pen.line([(176, 482), (452, 760), (456, 852)], amp=1.5)
    right = pen.line([(824, 482), (548, 760), (544, 852)], amp=1.5)
    drop = offset(disc(500, 898, 40, seed=seed + 3), 14, 0)
    return asset(accent=[page_a, page_b, page_c, drop], ink=[*lines, rim, left, right])


for name, fn in (("traced-claim", traced_claim), ("measured-layout", measured_layout), ("distilled", distilled)):
    (OUT / f"{name}.svg").write_text(to_svg(fn()), encoding="utf-8")
    print("wrote", OUT / f"{name}.svg")
