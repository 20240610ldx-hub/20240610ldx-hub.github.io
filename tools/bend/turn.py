"""Recheck the published turn against the study's centreline. No DEM or web calls needed."""

import json
from pathlib import Path

import numpy as np


def bearings(lines):
    def reach(which):
        f = Path(lines) / f"jinsha_{which}_shigu.json"
        return np.asarray(json.loads(f.read_text(encoding="utf-8"))["points"])[:, :2]

    xy = np.vstack([reach("above"), reach("below")])
    chainage = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    chainage -= chainage[np.argmin(np.hypot(*xy.T))]

    def fit(start, stop):
        # Weight by length, not by how many vertices each reach has. A least-squares
        # line normal to the short axis is well defined even for a north-south reach.
        samples = np.arange(start, stop + 1, 25)
        p = np.column_stack([np.interp(samples, chainage, c) for c in xy.T])
        centre = p.mean(axis=0)
        direction = np.linalg.svd(p - centre, full_matrices=False)[2][0]
        direction *= np.sign(direction @ (p[-1] - p[0]))
        return centre, direction, np.degrees(np.arctan2(*direction)) % 360

    sweep = {}
    for km in (1, 2, 3, 5, 8):
        a, v, into = fit(-500 - km * 1000, -500)
        b, u, out = fit(500, 500 + km * 1000)
        sweep[km] = round(float(into - out))
        if km == 3:
            t = np.linalg.solve(np.column_stack((v, -u)), b - a)[0]
            primary = dict(
                enter=round(float(into), 2), leave=round(float(out), 2), cross=((a + t * v) / 1000).round(4).tolist()
            )
    return dict(**primary, sweep=sweep)
