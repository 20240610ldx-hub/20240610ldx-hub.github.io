"""Split the Book of Han's bibliography (汉书·艺文志) into one row per title and mark what survives.

The text comes from Wikisource; the statuses are this study's own coding (hanzhi_status.py), reviewed
entry by entry. Every override must hit exactly the number of rows it names, or the build stops.
"""
import json
import re
from pathlib import Path

from hanzhi_status import OVERRIDES, SUI

NUM = "[一二三四五六七八九十百千]+"
UNIT = "[篇卷章技]"


def plain(s):
    s = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)
    return s.replace("=", "").strip()


def number(s):
    d = dict(zip("一二三四五六七八九", range(1, 10)))
    total = cur = 0
    for c in s:
        if c in d:
            cur = d[c]
        else:
            total += (cur or 1) * {"十": 10, "百": 100, "千": 1000}[c]
            cur = 0
    return total + cur


def rows(raw: Path):
    page = json.loads((raw / "wikisource/hanshu030.json").read_text(encoding="utf-8"))["query"]["pages"][0]
    text = page["revisions"][0]["slots"]["main"]["content"]
    out, stated = [], []
    lue = lei = None
    for line in text.split("\n"):
        line = line.strip()
        if line.startswith("==="):
            name = plain(line)
            if name != "總結":
                lei = name
            continue
        if line.startswith("=="):
            name = plain(line)
            if name.startswith("大凡"):
                lue = None
            else:
                lue, lei = name, None
            continue
        if not lue or not line:
            continue
        s = plain(line)
        m = re.match(rf"(?:凡|右)([^，]*?)({NUM})家，({NUM})({UNIT})", s)
        if m:
            if s.startswith("右"):
                stated.append((lue, lei, number(m.group(2)), number(m.group(3))))
            elif lue in ("六藝略",):
                stated.append((lue, lei, number(m.group(2)), number(m.group(3))))
            continue
        if re.search("曰|者流|^凡|^序|者，", s) or len(s) > 420:
            continue
        # 太公 is one title with three parts listed after a colon
        if s.startswith("太公二百三十七篇"):
            s = "太公二百三十七篇。"
        for piece in re.split("[，；。]", s):
            piece = piece.strip()
            if not piece:
                continue
            # 「天一六卷」「泰一二十九卷」: 一 belongs to the title
            fixed = re.match(rf"(天一|泰一)({NUM})({UNIT})$", piece)
            found = fixed and re.compile(rf"({NUM})({UNIT})").search(piece, 2) or re.search(rf"({NUM})({UNIT})", piece)
            if not found:
                # 「施、孟、梁丘三家」「圖一」 are notes on the entry before
                if out and out[-1]["lei"] == lei:
                    out[-1]["extra"] += piece
                continue
            title = piece[: found.start()].removesuffix("各") or piece
            out.append({"lue": lue, "lei": lei, "title": title, "n": number(found.group(1)), "unit": found.group(2), "text": piece, "extra": ""})
    # two entries are written as one count for several titles
    for r in out:
        r["status"], r["note"], r["sui"] = "L", "", ""
    for lei, title, status, note, *count in OVERRIDES:
        hit = [r for r in out if r["lei"] == lei and r["title"] == title]
        want = count[0] if count else 1
        if len(hit) != want:
            raise SystemExit(f"override {lei} {title}: {len(hit)} rows, expected {want}")
        for r in hit:
            r["status"], r["note"] = status, note
    for lei, title, sui in SUI:
        hit = [r for r in out if r["lei"] == lei and r["title"] == title]
        if not hit:
            raise SystemExit(f"Sui match {lei} {title}: no row")
        hit[0]["sui"] = sui
    return out, stated, page["revisions"][0]["revid"]
