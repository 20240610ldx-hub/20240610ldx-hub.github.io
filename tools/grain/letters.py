"""The letters painted on the wall: a cut of Noto Serif SC (SIL Open Font License) at its heaviest, with only the glyphs
the opening and the report's figures use. python tools/grain/letters.py"""
import json, pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = pathlib.Path(__file__).resolve().parents[2]
text = set("0123456789.,:°—–’“”‘()（）：，。、？%-南北人一 " + "".join(map(chr, range(65, 91))) + "".join(map(chr, range(97, 123))))
for f in ["src/components/grain/Opening.astro", "src/data/studies/grain-moves-north.ts"]:
    s = (root / f).read_text("utf8")
    for m in re.findall(r'\bh: "([^"]+)"|title: \{ zh: "([^"]+)"|data-wall="([^"]+)"', s):
        text |= set("".join(m))
for f in (root / "src/components/grain").glob("*.astro"):
    s = f.read_text("utf8")
    for m in re.findall(r'title=\{zh \? "([^"]+)"|<b[^>]*>\{zh \? "([^"]+)"', s): text |= set("".join(m))
text |= set("公里度年千克亿万吨—326")
f = TTFont(sys.argv[1] if len(sys.argv) > 1 else "C:/Windows/Fonts/NotoSerifSC-VF.ttf")
o = subset.Options(layout_features=["kern", "tnum", "palt"], flavor="woff2", name_IDs=[0, 1, 2, 5, 13, 14], hinting=False)
z = subset.Subsetter(o); z.populate(text="".join(text)); z.subset(f)
f = instantiateVariableFont(f, {"wght": 900})
f.flavor = "woff2"
out = root / "public/grain/wall.woff2"
f.save(out)
print(len(text), "glyphs,", out.stat().st_size, "bytes")
