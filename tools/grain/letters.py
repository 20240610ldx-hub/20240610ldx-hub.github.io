"""The letters painted on the wall: a cut of Noto Serif SC (SIL Open Font License) at its heaviest, with only the glyphs
the opening and the report's figures use; and for each language the few of its title and of the two ends of the pole,
small enough to come with the page itself. python tools/grain/letters.py"""
import base64, json, pathlib, re, sys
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

def cut(letters, out, names):
    f = TTFont(sys.argv[1] if len(sys.argv) > 1 else "C:/Windows/Fonts/NotoSerifSC-VF.ttf")
    o = subset.Options(layout_features=["kern", "tnum", "palt"], flavor="woff2", name_IDs=names, hinting=False)
    z = subset.Subsetter(o); z.populate(text="".join(sorted(letters))); z.subset(f)
    f = instantiateVariableFont(f, {"wght": 900})
    f.flavor = "woff2"
    f.save(out)

out = root / "public/grain/wall.woff2"
cut(text, out, [0, 1, 2, 5, 13, 14])
print(len(text), "glyphs,", out.stat().st_size, "bytes")
s = (root / "src/data/studies/grain-moves-north.ts").read_text("utf8")
zh, en = re.search(r'title: \{ zh: "([^"]+)", en: "([^"]+)"', s).groups()
both, tmp = {}, root / "public/grain/title.tmp"
for lang, t in (("zh", zh + "南北"), ("en", en + "SN")):
    cut(set(t), tmp, [0, 13])
    both[lang] = base64.b64encode(tmp.read_bytes()).decode()
    print(lang, len(set(t)), "glyphs,", len(both[lang]), "characters")
tmp.unlink()
(root / "src/data/forms/grain-title.json").write_text(json.dumps(both), "utf8")
