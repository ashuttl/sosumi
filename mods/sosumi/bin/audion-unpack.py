"""The same as audion-unpack.pl, for a computer with python3 and no perl: bin/audion-fetch runs one or the other.

    python3 audion-unpack.py PIECE OUT NAME     writes OUT/NAME/<the face's files>; prints how many
"""
import os
import struct
import sys
import zlib

piece, out, want = sys.argv[1:4]
with open(piece, "rb") as f:
    data = f.read()
p = n = 0
while data[p : p + 4] == b"PK\x03\x04":
    _ver, flag, method, _t, _d, _crc, csize, _usize, nl, xl = struct.unpack("<HHHHHIIIHH", data[p + 4 : p + 30])
    name = data[p + 30 : p + 30 + nl].decode("utf-8", "replace")
    p += 30 + nl + xl
    if method == 8:
        o = zlib.decompressobj(-15)
        body = o.decompress(data[p:])
        p = len(data) - len(o.unused_data)
    else:
        body = data[p : p + csize]
        p += csize
    if flag & 8:
        p += 16 if data[p : p + 4] == b"PK\x07\x08" else 12
    parts = name.split("/")
    if name.endswith("/") or len(parts) < 2 or parts[-2] != want or parts[-1].startswith(".") or ".." in parts or "__MACOSX" in parts:
        continue
    os.makedirs(os.path.join(out, want), exist_ok=True)
    with open(os.path.join(out, want, parts[-1]), "wb") as f:
        f.write(body)
    n += 1
print(n)
sys.exit(0 if n else 3)
