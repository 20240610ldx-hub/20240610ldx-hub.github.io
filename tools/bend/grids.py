"""The study's terrain grids, read back (see the data folder's README)."""
import gzip, json
import numpy as np

def unpack(src, kind, name):
    m = json.loads((src / f"{kind}/{name}.json").read_text(encoding="utf8")); n = m["w"] * m["h"]
    q = np.frombuffer(gzip.decompress((src / f"{kind}/{name}.gz").read_bytes()), "u1").astype("i8")
    v = q[:n] | (q[n:] << 8); d = ((v >> 1) ^ -(v & 1)).reshape(m["h"], m["w"])
    return (np.cumsum(np.cumsum(d, 1), 0) & 65535) / 65535 * (m["zmax"] - m["zmin"]) + m["zmin"], m
