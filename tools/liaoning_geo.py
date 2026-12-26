"""
Generate high-craft Liaoning stippled geographic dataset (src/data/explore/liaoning-geo.json)
from the verified national county shapefile (gary_district.shp) so that:
  1. Liaoning's coastline (including Liaodong Peninsula & Changhai Islands) is 100% accurate land
     geometry with zero sea-jurisdiction bloat.
  2. Each of the 14 prefecture-level cities is eroded inward before stippling to carve crisp
     Anthropic-style white-space municipal dividing channels.
  3. Stipple density varies organically by county population density (urban cores visibly richer
     and deeper than sparse rural/mountain counties) with every district guaranteed >=10 dots.
  4. Neighboring provinces (Jilin, Inner Mongolia, Hebei, Beijing/Tianjin, Shandong Peninsula)
     are sampled as soft pale-grey background stipples separated from Liaoning by a clean halo.

Output schema:
  - aspect: width / height of projected Liaoning land bounding box
  - xMin, xMax, yMin, yMax: full extent including neighboring province context
  - n: number of Liaoning stippled dots
  - nBg: number of neighboring-province stippled dots
  - dots: base64 Uint16Array of [qx, qy, packed] * n
      qx, qy quantized over [-0.6..aspect+0.6, -0.5..1.5] -> [0..65535]
      packed = countyIdx (0..99) | (tier << 8), where tier in 0..3 encodes local density/variation
  - bgDots: base64 Uint16Array of [qx, qy, fade] * nBg (fade in 0..1000 radial edge opacity)
  - cities: 14 items aligned with liaoning.json["cities"]: { l: [x, y], b: [x0, y0, x1, y1] }
  - counties: 100 items aligned with liaoning.json["counties"]: { l: [x, y], b: [x0, y0, x1, y1] }
"""
from __future__ import annotations

import base64
import json
import math
import struct
from pathlib import Path

import numpy as np
import shapefile
from shapely.geometry import Point, box, shape
from shapely.ops import polylabel, transform, unary_union
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parent.parent
SHP_SRC = Path(r"E:\辽宁省县级人口预测与迁移分析（2026—2030）\空间数据_外部下载_ClaudeScience_边界\gary_district.shp")
LN_JSON = ROOT / "src" / "data" / "explore" / "liaoning.json"
OUT_JSON = ROOT / "src" / "data" / "explore" / "liaoning-geo.json"

# 3 county-to-district adcode renames between 2010/2020 stable codes and latest national shapefile
CODE_MAP = {
    "210122": "210115",  # 辽中县 -> 辽中区
    "210282": "210214",  # 普兰店市 -> 普兰店区
    "211121": "211104",  # 大洼县 -> 大洼区
}


def project_geom(geom, lon0: float, lat0: float, cos_lat: float, scale: float):
    def fn(x, y, z=None):
        return ((x - lon0) * cos_lat * scale, (lat0 - y) * scale)

    return transform(fn, geom)


def main_poly(geom):
    if geom.geom_type == "Polygon":
        return geom
    if geom.geom_type == "MultiPolygon":
        return max(geom.geoms, key=lambda g: g.area)
    return geom


def label_point(geom) -> tuple[float, float]:
    mp = main_poly(geom)
    try:
        pt = polylabel(mp, tolerance=0.002)
    except Exception:
        pt = mp.representative_point()
    return (float(pt.x), float(pt.y))


def main():
    ln = json.loads(LN_JSON.read_text(encoding="utf-8"))
    sf = shapefile.Reader(str(SHP_SRC))

    ln_by_code = {}
    neighbor_by_prov: dict[str, list] = {}

    # Context lon/lat window generous enough for full Geography view + Compare 2/3 globes
    LON_LO, LON_HI = 114.8, 129.5
    LAT_LO, LAT_HI = 36.2, 46.2

    for sr in sf.iterShapeRecords():
        rec = sr.record.as_dict()
        pr = rec["pr_adcode"]
        b = sr.shape.bbox
        if pr == "210000":
            ln_by_code[rec["dt_adcode"]] = shape(sr.shape.__geo_interface__).buffer(0)
        elif b[2] >= LON_LO and b[0] <= LON_HI and b[3] >= LAT_LO and b[1] <= LAT_HI:
            neighbor_by_prov.setdefault(pr, []).append(shape(sr.shape.__geo_interface__).buffer(0))

    raw_geoms = []
    for c in ln["counties"]:
        code = CODE_MAP.get(c["code"], c["code"])
        assert code in ln_by_code, f"Missing polygon for {c['code']} ({c['name']})"
        raw_geoms.append(ln_by_code[code])

    # Project using exact Liaoning land bounding box and mid-latitude cos(lat)
    ln_union_raw = unary_union(raw_geoms)
    minx, miny, maxx, maxy = ln_union_raw.bounds
    lat_mid = (miny + maxy) / 2.0
    cos_lat = math.cos(math.radians(lat_mid))
    span_x = (maxx - minx) * cos_lat
    span_y = maxy - miny
    aspect = span_x / span_y
    scale = 1.0 / span_y

    geoms = [project_geom(g, minx, maxy, cos_lat, scale) for g in raw_geoms]
    ln_union = unary_union(geoms)

    # Quantization bounds covering Liaoning + generous neighbor context
    X_MIN, X_MAX = -0.54, aspect + 0.54
    Y_MIN, Y_MAX = -0.36, 1.36

    # Group counties into the 14 prefecture-level cities
    city_names = [c["name"] for c in ln["cities"]]
    city_idx_map = {n: i for i, n in enumerate(city_names)}
    city_county_ids: list[list[int]] = [[] for _ in city_names]
    for i, c in enumerate(ln["counties"]):
        city_county_ids[city_idx_map[c["city"]]].append(i)

    city_unions = [unary_union([geoms[i] for i in ids]) for ids in city_county_ids]

    # Carve crisp Anthropic-style white-space municipal dividing channels between cities!
    # Erode each city polygon inward by CITY_GAP, preserving tiny islands (like Changhai).
    CITY_GAP = 0.0046
    city_clipped = []
    for ci, u in enumerate(city_unions):
        eroded = u.buffer(-CITY_GAP)
        # Preserve small island components (like Changhai) that would vanish under full erosion
        if u.geom_type == "MultiPolygon":
            kept_islands = []
            for p in u.geoms:
                if p.area < 0.0012:
                    pe = p.buffer(-0.0007)
                    kept_islands.append(pe if not pe.is_empty else p)
            if kept_islands:
                eroded = unary_union([eroded, *kept_islands])
        city_clipped.append(eroded if not eroded.is_empty else u)

    # Intersect each county with its eroded city mask (plus subtle inner county hairline channel for large counties)
    sample_geoms = []
    for i, g in enumerate(geoms):
        ci = city_idx_map[ln["counties"][i]["city"]]
        cg = g.intersection(city_clipped[ci])
        if cg.is_empty or cg.area < g.area * 0.2:
            cg = g
        # Subtle inner margin between large adjacent counties inside the same city
        if cg.area > 0.0035:
            sub = cg.buffer(-0.0011)
            if not sub.is_empty:
                cg = sub
        sample_geoms.append(cg)

    # Compute real population density per county (log-scaled to [0..1]) for organic multi-density hierarchy!
    raw_dens = [math.log1p(ln["counties"][i]["primary"]["y2025"] / max(geoms[i].area, 1e-5)) for i in range(len(geoms))]
    d_lo, d_hi = min(raw_dens), max(raw_dens)
    dens_norm = [(d - d_lo) / max(d_hi - d_lo, 1e-6) for d in raw_dens]

    tree = STRtree(sample_geoms)
    rng = np.random.default_rng(20261226)

    dots: list[tuple[float, float, int, int]] = []  # (x, y, countyIdx, densityTier 0..3)
    counts = [0] * len(geoms)

    # Layer 1: Crisp organic hex lattice across all 14 cities (clean silhouettes + clear municipal gaps)
    step1 = 0.0074
    dy1 = step1 * math.sqrt(3) / 2.0
    for row, y0 in enumerate(np.arange(0.0, 1.0 + dy1, dy1)):
        off = (step1 * 0.5) if (row % 2 == 1) else 0.0
        for x0 in np.arange(0.0, aspect + step1, step1):
            px = float(x0 + off + rng.uniform(-0.26, 0.26) * step1)
            py = float(y0 + rng.uniform(-0.26, 0.26) * dy1)
            if px < 0 or px > aspect or py < 0 or py > 1.0:
                continue
            pt = Point(px, py)
            hits = tree.query(pt, predicate="intersects")
            if len(hits) > 0:
                idx = int(hits[0])
                # Organic thinning in low-density rural/mountain counties creates real visual hierarchy
                dn = dens_norm[idx]
                if dn < 0.34 and rng.random() < (0.34 - dn) * 0.95:
                    continue
                tier = min(3, int(dn * 3.6 + rng.uniform(-0.25, 0.25)))
                dots.append((px, py, idx, max(0, tier)))
                counts[idx] += 1

    # Layer 2: Variable-density infill for populous urban & mid-density counties (visual layering!)
    step2 = 0.0056
    dy2 = step2 * math.sqrt(3) / 2.0
    for row, y0 in enumerate(np.arange(0.0025, 1.0 + dy2, dy2)):
        off = (step2 * 0.5) if (row % 2 == 1) else 0.0
        for x0 in np.arange(0.0025, aspect + step2, step2):
            px = float(x0 + off + rng.uniform(-0.3, 0.3) * step2)
            py = float(y0 + rng.uniform(-0.3, 0.3) * dy2)
            if px < 0 or px > aspect or py < 0 or py > 1.0:
                continue
            pt = Point(px, py)
            hits = tree.query(pt, predicate="intersects")
            if len(hits) > 0:
                idx = int(hits[0])
                dn = dens_norm[idx]
                keep_p = max(0.0, (dn - 0.32) * 1.25)
                if keep_p > 0 and rng.random() < keep_p:
                    tier = min(3, max(1, int(dn * 3.8)))
                    dots.append((px, py, idx, tier))
                    counts[idx] += 1

    # Guarantee every compact urban core district has >= 10 crisp stipple dots
    for idx, g in enumerate(sample_geoms):
        need = 10 - counts[idx]
        if need <= 0:
            continue
        bx0, by0, bx1, by1 = g.bounds
        added = 0
        tries = 0
        tier = min(3, max(1, int(dens_norm[idx] * 3.8)))
        while added < need and tries < 2500:
            tries += 1
            px = float(rng.uniform(bx0, bx1))
            py = float(rng.uniform(by0, by1))
            if g.contains(Point(px, py)):
                dots.append((px, py, idx, tier))
                counts[idx] += 1
                added += 1
        if added == 0:
            pt = g.representative_point()
            dots.append((float(pt.x), float(pt.y), idx, tier))
            counts[idx] += 1

    # ───────── Neighboring Provinces in Soft Pale-Grey Stipples ─────────
    # Keep a crisp negative-space border halo around Liaoning so the provincial boundary shines
    clip_box = box(X_MIN, Y_MIN, X_MAX, Y_MAX)
    ln_halo = ln_union.buffer(0.0072)
    neighbor_polys = []
    for pr, raw_list in neighbor_by_prov.items():
        u = unary_union(raw_list)
        pu = project_geom(u, minx, maxy, cos_lat, scale).buffer(0)
        pu = pu.intersection(clip_box).difference(ln_halo)
        if pu.is_empty:
            continue
        # Subtle white-space channel between neighboring provinces too
        pe = pu.buffer(-0.0032)
        if not pe.is_empty:
            neighbor_polys.append(pe)

    bg_tree = STRtree(neighbor_polys)
    bg_dots: list[tuple[float, float, float]] = []
    step_bg = 0.0152
    dy_bg = step_bg * math.sqrt(3) / 2.0
    cx_ln, cy_ln = aspect * 0.5, 0.5
    for row, y0 in enumerate(np.arange(Y_MIN, Y_MAX, dy_bg)):
        off = (step_bg * 0.5) if (row % 2 == 1) else 0.0
        for x0 in np.arange(X_MIN, X_MAX, step_bg):
            px = float(x0 + off + rng.uniform(-0.26, 0.26) * step_bg)
            py = float(y0 + rng.uniform(-0.26, 0.26) * dy_bg)
            pt = Point(px, py)
            hits = bg_tree.query(pt, predicate="intersects")
            if len(hits) > 0:
                rx = (px - cx_ln) / (aspect * 0.5 + 0.48)
                ry = (py - cy_ln) / (0.5 + 0.34)
                r = math.hypot(rx * 0.92, ry * 0.96)
                fade = max(0.0, min(1.0, 1.0 - max(0.0, r - 0.54) / 0.46))
                if fade > 0.06:
                    bg_dots.append((px, py, fade))

    # ───────── 14 City & 100 County Visual Label Anchors & Bounding Boxes ─────────
    NUDGE: dict[str, tuple[float, float]] = {
        "辽阳市": (0.012, 0.008),
        "鞍山市": (-0.014, 0.018),
        "本溪市": (0.016, 0.006),
        "抚顺市": (0.010, -0.008),
        "盘锦市": (-0.012, 0.006),
        "营口市": (0.010, 0.008),
    }
    cities_out = []
    for ci, name in enumerate(city_names):
        u = city_unions[ci]
        lx, ly = label_point(u)
        dx, dy_n = NUDGE.get(name, (0.0, 0.0))
        lx, ly = lx + dx, ly + dy_n
        mp = main_poly(u)
        bx0, by0, bx1, by1 = mp.bounds if name == "大连市" else u.bounds
        cities_out.append({
            "l": [round(lx, 4), round(ly, 4)],
            "b": [round(bx0, 4), round(by0, 4), round(bx1, 4), round(by1, 4)],
        })

    counties_out = []
    for g in geoms:
        lx, ly = label_point(g)
        bx0, by0, bx1, by1 = g.bounds
        counties_out.append({
            "l": [round(lx, 4), round(ly, 4)],
            "b": [round(bx0, 4), round(by0, 4), round(bx1, 4), round(by1, 4)],
        })

    def qx_fn(v: float) -> int:
        return max(0, min(65535, int(round((v - X_MIN) / (X_MAX - X_MIN) * 65535))))

    def qy_fn(v: float) -> int:
        return max(0, min(65535, int(round((v - Y_MIN) / (Y_MAX - Y_MIN) * 65535))))

    buf = bytearray(len(dots) * 6)
    for i, (px, py, cidx, tier) in enumerate(dots):
        struct.pack_into("<HHH", buf, i * 6, qx_fn(px), qy_fn(py), cidx | (tier << 8))

    bg_buf = bytearray(len(bg_dots) * 6)
    for i, (px, py, fade) in enumerate(bg_dots):
        struct.pack_into("<HHH", bg_buf, i * 6, qx_fn(px), qy_fn(py), int(round(fade * 1000)))

    out = {
        "aspect": round(aspect, 4),
        "bounds": [round(X_MIN, 4), round(X_MAX, 4), round(Y_MIN, 4), round(Y_MAX, 4)],
        "n": len(dots),
        "nBg": len(bg_dots),
        "dots": base64.b64encode(bytes(buf)).decode("ascii"),
        "bgDots": base64.b64encode(bytes(bg_buf)).decode("ascii"),
        "cities": cities_out,
        "counties": counties_out,
    }
    OUT_JSON.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {OUT_JSON} ({OUT_JSON.stat().st_size:,} bytes)")
    print(f"Aspect: {aspect:.4f}, Liaoning dots: {len(dots)} (min/county: {min(counts)}, max: {max(counts)}), Neighbor dots: {len(bg_dots)}")


if __name__ == "__main__":
    main()
