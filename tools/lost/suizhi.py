"""Read the Book of Sui's bibliography (隋书·经籍志) line by line.

An entry line is one book the court library still had. Its note may name earlier books of the same kind with
“梁有……亡” (listed under the Liang, since lost). We count the titles named that way, category by category, and set
them beside the treatise's own totals. Transcription slips and the compilers' own arithmetic make a few differ.
"""
import json
import re
from pathlib import Path

# The 23 classes that close with two totals of their own: (still held, including lost).
STATED = {
    "易": (69, 94), "書": (32, 41), "詩": (39, 76), "禮": (136, 211), "樂": (42, 46), "春秋": (97, 130), "孝經": (18, 59),
    "論語": (73, 116), "經緯": (13, 32), "小學": (108, 135), "正史": (67, 80), "雜史": (72, 73), "霸史": (27, 33), "職官": (27, 36), "儀注": (59, 69), "刑法": (35, 38), "雜傳": (217, 219),
    "地理": (139, 140), "譜系": (41, 53), "儒": (62, 67), "楚詞": (10, 11), "別集": (437, 886), "總集": (107, 249),
}
# classes of the histories and of the masters that give only the number still held
HELD_ONLY = {"古史": 34, "起居注": 44, "舊事": 25, "簿錄": 30, "道": 78, "法": 6, "名": 4, "墨": 3, "從橫": 2, "雜": 97, "農": 5, "小說": 25, "兵": 133,
             "天文": 97, "暦數": 100, "五行": 272, "醫方": 256}
# the closing total of the four divisions: 部 still held, and including those lost
GRAND = (3127, 4191)
PART = {"suishu32": "经", "suishu33": "史", "suishu34": "子", "suishu35": "集"}
TRIGGER = re.compile(r"梁又有|梁有|又有|亦有|復有|梁代有|梁世有|今亡者有")


def plain(s):
    s = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    return re.sub(r"<[^>]+>", "", s).strip()


def lost_titles(s):
    out, pos = [], 0
    while m := TRIGGER.search(s, pos):
        end = s.find("亡", m.start())
        if end < 0:
            break
        out += re.findall(r"《([^》]*)》", s[m.start():end])
        pos = end + 1
    return out


def entries(raw: Path):
    out, revs = [], []
    for name, part in PART.items():
        page = json.loads((raw / f"wikisource/{name}.json").read_text(encoding="utf-8"))["query"]["pages"][0]["revisions"][0]
        revs.append(page["revid"])
        sec = None
        for line in page["slots"]["main"]["content"].split("\n"):
            s = plain(line)
            m = re.match(r"^(=+)\s*(.*?)\s*=+$", s)
            if m:
                if len(m.group(1)) != 2:
                    sec = m.group(2)
                continue
            if not sec or not s or s.startswith(("右", "凡")):
                continue
            i = s.find("《")
            if 0 <= i <= 28 and re.search(r"[一二三四五六七八九十百千]+(卷|篇|帙|合)", s[:80]) and not re.match(r"《[^》]{1,4}》(曰|云)", s):
                out.append({"part": part, "sec": sec, "text": s, "lost": lost_titles(s)})
    return out, revs


def categories(rows):
    out = []
    for r in rows:
        if not out or out[-1]["sec"] != r["sec"]:
            out.append({"part": r["part"], "sec": r["sec"], "held": 0, "lost": 0})
        out[-1]["held"] += 1
        out[-1]["lost"] += len(r["lost"])
    for c in out:
        c["stated"] = STATED.get(c["sec"])
        c["held_only"] = HELD_ONLY.get(c["sec"])
    return [c for c in out if c["sec"] != "【結】"]
