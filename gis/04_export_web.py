"""Đóng gói gis/out/world.* thành web/data/world.bin cho bản chơi trên điện thoại.

Tệp = "PLK1" + độ dài header (u32) + header JSON + các khối nén zlib.
Mảng nhiều byte được tách theo mặt phẳng byte trước khi nén để tệp nhỏ hơn.
Cuối cùng script tự giải nén và so với dữ liệu gốc.
"""
import json, os, struct, zlib
import numpy as np
from common import HERE, OUT

DST = os.path.join(HERE, "..", "web", "data")
CHUNK = 256.0


def pack(arrays, meta):
    head, blob = {}, b""
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); raw = a.view("u1").reshape(-1, a.itemsize).T.tobytes()
        z = zlib.compress(raw, 9); head[k] = [a.dtype.str[1:], list(a.shape), len(blob), len(z)]; blob += z
    h = json.dumps(dict(meta, arrays=head), ensure_ascii=False, separators=(",", ":")).encode()
    return b"PLK1" + struct.pack("<I", len(h)) + h + blob


def unpack(b):
    n = struct.unpack("<I", b[4:8])[0]; h = json.loads(b[8:8 + n]); out = {}
    for k, (t, shp, o, l) in h["arrays"].items():
        r = np.frombuffer(zlib.decompress(b[8 + n + o:8 + n + o + l]), "u1"); s = np.dtype(t).itemsize
        out[k] = r.reshape(s, -1).T.copy().view("<" + t if s > 1 else t).reshape(shp)
    return h, out


def main():
    z = np.load(f"{OUT}/world.npz"); d = {k: z[k] for k in z.files}; m = json.load(open(f"{OUT}/world.json"))
    x0, z0 = m["x0"], m["z0"]; A = {}
    h = np.round(d["height"] * 10).astype("i4"); dh = h.copy(); dh[:, 1:] -= h[:, :-1]; dh[1:, 0] -= h[:-1, 0]
    A["height"] = dh.astype("i2"); A["cover"] = d["cover"]
    # nút: sắp theo ô để nén tốt, rồi đánh số lại
    P = d["node"]; order = np.lexsort((P[:, 0], np.floor((P[:, 1] - z0) / CHUNK), np.floor((P[:, 0] - x0) / CHUNK))); new = np.empty(len(P), int); new[order] = np.arange(len(P))
    N = np.round((P[order] - [x0, z0]) * 10).astype("i4"); A["node"] = np.diff(N, axis=0, prepend=0).astype("i4")
    A["ea"], A["eb"] = new[d["eA"]].astype("u2"), new[d["eB"]].astype("u2")
    A["ec"], A["en"] = d["eC"].astype("u1"), d["eN"].astype("u2")
    A["ef"] = (d["eO"] * 1 + d["eR"] * 2).astype("u1")
    A["ew"], A["es"] = np.round(d["eW"] * 10).astype("u1"), np.round(d["eS"] * 10).astype("u1")
    A["em"] = np.where(d["eM"] < 0, 0, np.clip(np.round(d["eM"] * 5), 1, 255)).astype("u1")
    ptr = d["ePtr"]; npt = np.diff(ptr) - 2; A["ep"] = npt.astype("u1"); assert npt.max() < 256
    Q = np.round((d["eP"] - [x0, z0]) * 10).astype("i4"); dl = np.diff(Q, axis=0, prepend=0)
    inner = np.ones(len(Q), bool); inner[ptr[:-1]] = False; inner[ptr[1:] - 1] = False
    A["pt"] = dl[inner].astype("i2"); assert np.abs(dl[inner]).max() < 32768
    # nhà: sắp theo ô 256 m, toạ độ trong ô 1/256 m
    nx, nz = int((m["x1"] - x0) / CHUNK), int((m["z1"] - z0) / CHUNK)
    bx, bz = d["b_x"] - x0, d["b_z"] - z0; ci, cj = np.floor(bx / CHUNK).astype(int), np.floor(bz / CHUNK).astype(int)
    o = np.lexsort((bx, np.floor(bz / 16), ci, cj)); inv = np.empty(len(o), int); inv[o] = np.arange(len(o))
    A["bn"] = np.bincount((cj * nx + ci), minlength=nx * nz).astype("u2")
    A["bx"], A["bz"] = (np.minimum(np.round((v % CHUNK) * 256), 65535).astype("u2")[o] for v in (bx, bz))
    A["bw"], A["bd"] = (np.clip(np.round(d[k] * 2), 5, 255).astype("u1")[o] for k in ("b_w", "b_d"))
    A["ba"] = (np.round(d["b_a"] / (2 * np.pi) * 65536).astype("i8") % 65536).astype("u2")[o]
    A["bf"] = d["b_f"].astype("u1")[o]; A["bt"] = (d["b_t"] + 16 * np.minimum(d["b_c"], 15)).astype("u1")[o]
    meta = {k: m[k] for k in ("x0", "x1", "z0", "z1", "hx0", "hz0", "cellH", "cellC", "base", "streets", "labels", "places", "areas", "air", "landmarks", "venues", "lakes", "lon0", "lat0")}
    meta.update(chunk=CHUNK, nx=nx, nz=nz, named={str(int(inv[int(k)])): v for k, v in m["named"].items()}, signals=[int(new[i]) for i in m["signals"]], signals_guess=[int(new[i]) for i in m["signals_guess"]])
    b = pack(A, meta); os.makedirs(DST, exist_ok=True); open(f"{DST}/world.bin", "wb").write(b)
    # tự kiểm tra
    H, U = unpack(b); g = U["height"].astype("i4"); g[:, 0] = np.cumsum(g[:, 0]); g = np.cumsum(g, axis=1)
    e1 = np.abs(g / 10 - d["height"]).max(); n2 = np.cumsum(U["node"], axis=0) / 10 + [x0, z0]; e2 = np.abs(n2 - P[order]).max()
    st = np.r_[0, np.cumsum(U["bn"])]; c = np.repeat(np.arange(nx * nz), U["bn"]); e3 = max(np.abs(U["bx"] / 256 + (c % nx) * CHUNK + x0 - d["b_x"][o]).max(), np.abs(U["bz"] / 256 + (c // nx) * CHUNK + z0 - d["b_z"][o]).max())
    k, w = 0, 0.0
    for i in range(len(npt)):
        q = n2[U["ea"][i]].copy()
        for j in range(npt[i]):
            q = q + U["pt"][k] / 10; k += 1; w = max(w, np.abs(q - d["eP"][ptr[i] + 1 + j]).max())
    print({k: f"{v[3]/1e3:.0f}K" for k, v in H["arrays"].items()})
    print(f"world.bin {len(b)/1e6:.2f} MB | sai số lớn nhất: độ cao {e1:.3f} m, nút {e2:.3f} m, điểm đường {w:.3f} m, nhà {e3:.4f} m | nhà {st[-1]} | lớp phủ khớp {np.array_equal(U['cover'], d['cover'])}")
    assert e1 < .06 and e2 < .06 and w < .2 and e3 < .01


if __name__ == "__main__":
    main()
