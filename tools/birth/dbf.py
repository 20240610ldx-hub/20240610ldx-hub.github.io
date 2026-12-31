"""A small reader for DATASUS files: .dbc is a compressed .dbf, and .dbf is fixed-width.

Needs pyreaddbc (prebuilt wheels up to Python 3.12):
uv run --no-project --python 3.12 --with pyreaddbc==2.0.4 python -I -X utf8 tools/birth/read_br.py ...
"""
import struct
from pathlib import Path

from pyreaddbc import dbc2dbf


def expand(dbc: str, dbf: str) -> str:
    if not Path(dbf).exists() or Path(dbf).stat().st_mtime < Path(dbc).stat().st_mtime:
        dbc2dbf(dbc, dbf)
    return dbf


def header(path: str):
    with open(path, "rb") as f:
        head = f.read(32)
        count, header_len, record_len = struct.unpack("<IHH", head[4:12])
        fields, offset = {}, 1
        while f.tell() + 32 <= header_len:
            d = f.read(32)
            if d[0] == 13:
                break
            name = d[:11].split(b"\0")[0].decode("latin-1")
            fields[name] = (offset, d[16])
            offset += d[16]
    return count, header_len, record_len, fields


def records(path: str, names: list[str]):
    """Yield tuples of the named columns as stripped strings ('' where the column is missing)."""
    count, header_len, record_len, fields = header(path)
    spans = [fields.get(n) for n in names]
    with open(path, "rb") as f:
        f.seek(header_len)
        left = count
        while left:
            block = f.read(record_len * min(left, 20000))
            got = len(block) // record_len
            if not got:
                break
            left -= got
            for i in range(got):
                row = block[i * record_len:(i + 1) * record_len]
                if row[:1] == b"*":
                    continue
                yield tuple(row[s[0]:s[0] + s[1]].decode("latin-1").strip() if s else "" for s in spans)
