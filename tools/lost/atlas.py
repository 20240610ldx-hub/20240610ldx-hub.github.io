"""Bake the opening's lettering: one tag per title of the Han list, the six division boards and a few slips,
drawn once into an atlas so that no reader has to fetch a Chinese font.

Usage: python -I tools/lost/atlas.py
Needs: src/data/studies/lost-works-data.json, the site's node_modules (for the font), Playwright with Edge.
Writes public/lost/tags.avif and src/data/forms/lost-atlas.json.
"""
import base64
import io
import json
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
DATA = REPO / "src/data/studies/lost-works-data.json"
OUT = REPO / "public/lost"
META = REPO / "src/data/forms/lost-atlas.json"
# node_modules may sit above a worktree
FONT = next(d / "node_modules/@fontsource-variable/noto-serif-sc" for d in (REPO, *REPO.parents) if (d / "node_modules/@fontsource-variable/noto-serif-sc/wght.css").is_file())
SIZE, CW, CH = 1632, 32, 148


def main():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    titles = [r[2] for r in data["han"]["rows"]]
    divisions = [b["zh"] for b in data["han"]["by"]]
    css = (FONT / "wght.css").read_text(encoding="utf-8").replace("url(./files/", f"url(http://font.test/files/")
    OUT.mkdir(parents=True, exist_ok=True)
    cols = SIZE // CW
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        page = b.new_page()
        page.route("http://font.test/**", lambda r: r.fulfill(body=(FONT / r.request.url.split("font.test/")[1]).read_bytes(), headers={"content-type": "font/woff2", "access-control-allow-origin": "*"}))
        rows = -(-len(titles) // cols)
        page.set_content(f"<style>{css}</style><canvas id=c width={SIZE} height={rows * CH + 84}></canvas>")
        url = page.evaluate(
            """async ([titles, divisions, cols, CW, CH]) => {
              const text = titles.join('') + divisions.join('') + '…';
              await document.fonts.load('600 24px "Noto Serif SC Variable"', text);
              const c = document.getElementById('c'), g = c.getContext('2d');
              g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
              const put = (chars, x, y, h, size) => {
                let cs = [...chars];
                const fit = Math.floor((h - 6) / (size * 1.04));
                if (cs.length > fit) cs = [...cs.slice(0, fit - 1), '…'];
                g.font = `600 ${size}px "Noto Serif SC Variable"`;
                const step = size * 1.04, top = y + (h - step * cs.length) / 2 + step / 2;
                cs.forEach((ch, i) => g.fillText(ch, x + CW / 2, top + i * step));
              };
              titles.map((t) => t.replace(/（.*?）/g, '')).forEach((t, i) => put(t, (i % cols) * CW, Math.floor(i / cols) * CH, CH, t.length > 6 ? 18 : 24));
              const rows = Math.ceil(titles.length / cols);
              divisions.forEach((d, i) => {
                g.font = '600 46px "Noto Serif SC Variable"';
                g.fillText(d, 135 + i * 270, rows * CH + 40);
              });
              return { url: c.toDataURL('image/png'), rows };
            }""",
            [titles, divisions, cols, CW, CH],
        )
        b.close()
    img = Image.open(io.BytesIO(base64.b64decode(url["url"].split(",")[1]))).getchannel("A")
    used = url["rows"] * CH + 84
    img = img.crop((0, 0, SIZE, used))
    img.save(OUT / "tags.avif", quality=38, speed=1)
    META.write_text(json.dumps({"w": SIZE, "h": used, "cw": CW, "ch": CH, "cols": cols, "board": {"y": url["rows"] * CH, "h": 80, "step": 270, "w": 260}}) + "\n", encoding="utf-8")
    print((OUT / "tags.avif").stat().st_size, "bytes", SIZE, used)


if __name__ == "__main__":
    main()
