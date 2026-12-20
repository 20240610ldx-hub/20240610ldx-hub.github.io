"""Bring the studies' own report figures onto the research pages.

The research pages draw their finding figures fresh (tools/research_figs.py) so they read at
half-page width. The methods section instead shows the reports' original figures, full width:
they are denser, and they are the record. This copies them from the local project folders,
crops away panels that must not be published (maps: a public map needs a standard base map and
review), and writes WebP next to the drawn figures:

    public/figures/research/<slug>/m-<name>-<lang>.webp

Run:  python -I tools/research_originals.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "figures" / "research"

UPA_SRC = Path(r"X:\Cooling services of urban and peri-urban agriculture\_package\A_UPA_delivery_20261015_v4\04_figures")
LN_SRC = Path(r"E:\辽宁省县级人口预测与迁移分析（2026—2030）\研究_V5_综合版_20261105")

MAX_W = 2000  # px; shown at most ~1100 CSS px wide, so this covers 2x screens

# name -> (source stem, crop box as fractions (left, top, right, bottom) or None)
UPA = {
    "workflow": ("fig_workflow", None),
    "ring": ("fig_ring_profile", None),
    "contrast": ("fig_national_contrast", None),
    "absolute": ("fig_national_absolute", None),
    "layout": ("fig_rq2_layout", None),
    "exposure": ("fig_rq3_exposure", None),
    # panels a-b are maps of one city's patch locations: keep only the chart panels c-d
    "siting": ("fig_siting", (0, 0.497, 1, 1)),
    "groups": ("fig_groups", None),
}

# Liaoning figures exist in Chinese only; both pages use them, the English caption says so.
LN = {
    "cities": (LN_SRC / "02_三情景" / "02_图" / "图2_14市小学适龄人口三情景路径.png", None),
    "external": (LN_SRC / "04_最终成果" / "01_外部对照" / "03_图" / "图1_全省总量与学龄人口_多来源对照_2020_2030.png", None),
    # panel c (county scatter against a gridded product) is a side issue; keep a-b
    "enrolment": (LN_SRC / "04_最终成果" / "01_外部对照" / "03_图" / "图2_地市在校生变化检验与县级2030变化对照.png", (0, 0, 0.615, 1)),
}


def save(src: Path, crop, dest: Path) -> tuple[int, int]:
    im = Image.open(src).convert("RGB")
    if crop:
        w, h = im.size
        l, t, r, b = crop
        im = im.crop((round(l * w), round(t * h), round(r * w), round(b * h)))
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=88, method=6)
    return im.size


def main() -> None:
    slug = "urban-agriculture-cooling"
    for name, (stem, crop) in UPA.items():
        for lang, path in (("zh", UPA_SRC / "zh" / f"{stem}_zh.png"), ("en", UPA_SRC / "en" / f"{stem}.png")):
            dest = OUT / slug / f"m-{name}-{lang}.webp"
            size = save(path, crop, dest)
            print(dest.relative_to(ROOT), size, dest.stat().st_size // 1024, "KB")
    slug = "liaoning-school-age"
    for name, (path, crop) in LN.items():
        dest = OUT / slug / f"m-{name}-zh.webp"
        size = save(path, crop, dest)
        print(dest.relative_to(ROOT), size, dest.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
