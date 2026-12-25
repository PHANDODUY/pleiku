"""Dựng dữ liệu thế giới game tỷ lệ 1:1 từ GIS thật của Pleiku.

Đầu vào : gis/raw/*  (Overture/OSM, Copernicus DEM, ESA WorldCover, Sentinel-2)
Đầu ra  : gis/out/world.npz + world.json  (nguồn chung cho bản web và bản Unreal)
"""
import json, os, time
import numpy as np
import duckdb, rasterio, shapely
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from common import *

T0 = time.time()
log = lambda *a: print(f"[{time.time()-T0:5.1f}s]", *a, flush=True)
BASE = 700.0                                                   # y = 0 ứng với 700 m so với mực nước biển
X0, X1, Z0, Z1 = -5632.0, 13056.0, -18432.0, 8192.0            # vùng chơi được (bội số 256 m)
HX0, HX1, HZ0, HZ1 = -13400.0, 24800.0, -26000.0, 13400.0      # vùng địa hình (thêm núi phía xa)
CH, CC = 40.0, 20.0                                            # ô độ cao, ô lớp phủ (m)
rng = np.random.default_rng(1932)
con = duckdb.connect()
lo, hi = g2ll([X0, X1], [Z1, Z0])
REG = f"bbox.xmin<{hi[0]} and bbox.xmax>{lo[0]} and bbox.ymin<{hi[1]} and bbox.ymax>{lo[1]}"


def table(name, cols, where="true"):
    t = con.sql(f"select {cols}, geometry g from '{RAW}/overture_{name}.parquet' where {REG} and ({where})").to_arrow_table()
    out = [t.column(i).to_pylist() for i in range(t.num_columns)]
    out[-1] = np.array([shapely.from_wkb(bytes(b)) if not isinstance(b, shapely.Geometry) else b for b in out[-1]], dtype=object)
    return out


def polys(g):
    return [g] if g.geom_type == "Polygon" else [q for q in getattr(g, "geoms", []) for q in polys(q)]


def game_poly(p):
    return shapely.Polygon(ll2g(*np.array(p.exterior.coords).T)).buffer(0)


def grid(x0, x1, z0, z1, c):
    return np.meshgrid(np.arange(x0, x1 + .1, c), np.arange(z0, z1 + .1, c))


def sample(path, XX, ZZ, bands=1, order=1, pre=None):
    ll = g2ll(XX.ravel(), ZZ.ravel())
    with rasterio.open(path) as s:
        x, y = ll.T
        if s.crs.to_epsg() != 4326:
            x, y = Transformer.from_crs("EPSG:4326", s.crs, always_xy=True).transform(x, y)
        inv = ~s.transform
        rc = [inv.d * x + inv.e * y + inv.f - .5, inv.a * x + inv.b * y + inv.c - .5]
        res = []
        for b in ([bands] if isinstance(bands, int) else bands):
            a = s.read(b).astype("float32") if order else s.read(b)
            res.append(map_coordinates(pre(a) if pre else a, rc, order=order, mode="nearest").reshape(XX.shape))
    return res[0] if isinstance(bands, int) else np.stack(res)


def in_poly(P, XX, ZZ, pad=0):
    x0, z0, x1, z1 = P.bounds
    sel = np.where((XX.ravel() > x0 - pad) & (XX.ravel() < x1 + pad) & (ZZ.ravel() > z0 - pad) & (ZZ.ravel() < z1 + pad))[0]
    pts = shapely.points(XX.ravel()[sel], ZZ.ravel()[sel])
    return sel, pts, shapely.contains(P, pts)


# ---------------------------------------------------------------- hồ + độ cao
def build_lakes():
    nm, geo = table("water", "names.primary", "subtype in ('lake','reservoir')")
    L = []
    for n, g in zip(nm, geo):
        for p in polys(g):
            P = game_poly(p)
            for P in polys(P):
                c = P.representative_point()
                if P.area > 1500 and X0 < c.x < X1 and Z0 < c.y < Z1:
                    L.append(dict(name=n or "", poly=P.simplify(1.8).buffer(0)))
    return L


def build_height(lakes):
    XX, ZZ = grid(HX0, HX1, HZ0, HZ1, CH)
    # DEM là mô hình bề mặt (có cả mái nhà, tán cây) nên làm mượt; vùng địa danh đồi núi giữ chi tiết hơn
    h1 = sample(f"{RAW}/dem.tif", XX, ZZ, pre=lambda a: gaussian_filter(a, 1.7))
    h2 = sample(f"{RAW}/dem.tif", XX, ZZ, pre=lambda a: gaussian_filter(a, .7))
    k = np.zeros_like(h1)
    for n, r in (("nui_da", 260), ("chu_dang_ya", 1200), ("glar", 700), ("doi_thong", 500)):
        d = np.hypot(XX - LM[n][0], ZZ - LM[n][1]); k = np.maximum(k, np.clip((r * 1.5 - d) / (r * .5), 0, 1))
    y = h1 * (1 - k) + h2 * k - BASE
    # hạ các gờ nhà/cây trong đô thị: lấy mức thấp cục bộ
    for L in lakes:
        P = L["poly"]; big = P.area > 2e5
        sel, pts, ins = in_poly(P, XX, ZZ, 120)
        raw = sample(f"{RAW}/dem.tif", *[a.ravel()[sel].reshape(1, -1) for a in (XX, ZZ)])[0] - BASE
        lev = float(np.median(raw[ins])) if ins.sum() > 2 else float(raw.min())
        d = shapely.distance(P.exterior, pts)
        L["level"] = lev
        depth = np.minimum(.12 * d + 1.2, 19 if big else 4)
        t = np.clip(d / 110, 0, 1)
        shore = np.maximum(y.ravel()[sel] * t + (lev + 1.2 + d * .12) * (1 - t), lev + 1.2)
        y.ravel()[sel] = np.where(ins, lev - depth, np.where(d < 120, shore, y.ravel()[sel]))
    # mặt bằng quảng trường: phẳng, dốc nhẹ
    d = np.hypot(XX - 20, ZZ - 0)
    m = float(np.median(y[d < 150])); t = np.clip((230 - d) / 90, 0, 1); t = t * t * (3 - 2 * t)
    y = y * (1 - t) + (m + (y - m) * .12) * t
    log(f"độ cao {y.shape}: {y.min()+BASE:.0f} → {y.max()+BASE:.0f} m;  quảng trường {m+BASE:.0f} m;  Biển Hồ {[round(L['level']+BASE,1) for L in lakes if L['name']=='Biển Hồ']} m")
    return y.astype("float32")


def cubic_sampler(y):
    """Nội suy B-spline bậc 3 (không prefilter) - phải khớp với công thức trong shader và physics của game."""
    def H(x, z):
        return map_coordinates(y, [(np.asarray(z, float) - HZ0) / CH, (np.asarray(x, float) - HX0) / CH], order=3, prefilter=False, mode="nearest")
    return H


# ---------------------------------------------------------------- đường
CLS = ["trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "service", "track", "path"]
CID = {c: i for i, c in enumerate(CLS)}
CID.update(living_street=4, footway=8, steps=8, unknown=5, pedestrian=8)
W2 = np.array([14., 12.5, 11., 8.5, 5.5, 5.5, 3.6, 3.2, 1.8])      # lòng đường hai chiều
W1 = np.array([8.5, 7.8, 6.8, 6.0, 4.5, 5.0, 3.4, 3.2, 1.8])       # mỗi chiều của đường đôi / một chiều
SW = np.array([1.5, 3.4, 3.0, 2.2, 0., 0., 0., 0., 0.])            # vỉa hè


def build_roads(bld_tree, bld):
    cl, nm, cn, ar, sc, fl, geo = table("segment", "class, names.primary, connectors, access_restrictions, subclass, road_flags", "subtype='road' and class is not null")
    E, cid = [], {}
    for c, n, k, a, s_, f, g in zip(cl, nm, cn, ar, sc, fl, geo):
        if c not in CID or g.geom_type != "LineString" or s_ in ("sidewalk", "crosswalk", "driveway", "parking_aisle"):
            continue
        m = ll2g(*np.array(g.coords).T)
        cum = np.r_[0, np.cumsum(np.hypot(*np.diff(m, axis=0).T))]
        if cum[-1] < 1:
            continue
        ow = any(r["access_type"] == "denied" and r["when"] and r["when"]["heading"] == "backward" and not r["when"]["mode"] for r in (a or []))
        br = any("is_bridge" in (r["values"] or []) for r in (f or []))
        cuts = sorted((x["at"] * cum[-1], x["connector_id"]) for x in k)
        for (d0, i0), (d1, i1) in zip(cuts[:-1], cuts[1:]):
            if d1 - d0 < .05:
                continue
            t = np.r_[d0, cum[(cum > d0 + .2) & (cum < d1 - .2)], d1]
            p = np.stack([np.interp(t, cum, m[:, 0]), np.interp(t, cum, m[:, 1])], -1)
            if ((p[:, 0] < X0 + 8) | (p[:, 0] > X1 - 8) | (p[:, 1] < Z0 + 8) | (p[:, 1] > Z1 - 8)).any():
                continue
            E.append(dict(c=CID[c], n=n or "", ow=ow, br=br, a=cid.setdefault(i0, len(cid)), b=cid.setdefault(i1, len(cid)), p=p, L=d1 - d0))
    log(f"{len(E)} đoạn đường, {sum(e['L'] for e in E)/1000:.0f} km")
    n = len(cid)
    A = lambda k: np.array([e[k] for e in E])
    _, lab = connected_components(coo_matrix((np.ones(len(E)), (A("a"), A("b"))), shape=(n, n)), directed=False)
    main = np.bincount(lab[A("a")], A("L")).argmax()
    E = [e for e, l in zip(E, lab[A("a")]) if l == main]
    for _ in range(2):
        E = merge_deg2(E, n)
    ids, pos = {}, []
    for e in E:
        for k, pt in (("a", e["p"][0]), ("b", e["p"][-1])):
            if e[k] not in ids:
                ids[e[k]] = len(ids); pos.append(pt)
            e[k] = ids[e[k]]
    pos = np.array(pos)
    # độ rộng thật: đo khoảng trống từ tim đường tới nhà gần nhất hai bên
    for e in E:
        c = e["c"]
        core = np.hypot(*(e["p"].mean(0) - np.array([-600, 500]))) < 3200
        e["p"] = np.array(shapely.LineString(e["p"]).simplify(.5 if core else 1.0).coords)
        base = (W1 if e["ow"] else W2)[c]
        sw = SW[c]
        if 3 <= c <= 6 or (c <= 2 and not e["ow"]):
            t = np.linspace(0, 1, max(3, int(e["L"] / 9)))
            q = shapely.line_interpolate_point(shapely.LineString(e["p"]), t, normalized=True)
            i, j = bld_tree.query_nearest(q, max_distance=16, all_matches=False)
            if len(i) >= 3:
                d = shapely.distance(q[i], bld[j]); d20 = np.percentile(np.r_[d, np.full(len(q) - len(i), 16.)], 22)
                if c >= 4:
                    base = float(np.clip(2 * (d20 - .45), 2.6, base * 1.25))
                else:
                    tot = np.clip(d20 - .3, base * .36, base / 2 + sw + .8)
                    sw = float(np.clip(tot - base / 2, .9, sw)); base = float(np.clip(2 * (tot - sw), 5.6, base * 1.15))
        e["w"], e["sw"] = base, sw
    log(f"đồ thị đường: {len(pos)} nút, {len(E)} cạnh, {sum(len(e['p']) for e in E)} đỉnh")
    return E, pos


def mark_median(E):
    """Đường đôi: hai chiều là hai cạnh một chiều ngược hướng. Xe đi bên phải nên chiều ngược lại nằm bên trái.
    Ghi e["m"] = bề rộng dải phân cách (m), -1 nếu không phải đường đôi; thu hẹp lòng đường nếu hai chiều chồng nhau."""
    I = [i for i, e in enumerate(E) if e["ow"] and e["c"] <= 3 and e["L"] > 6]
    A, B, own = [], [], []
    for i in I:
        A.append(E[i]["p"][:-1]); B.append(E[i]["p"][1:]); own += [i] * (len(E[i]["p"]) - 1)
    A, B, own = np.concatenate(A), np.concatenate(B), np.array(own)
    d = B - A; d /= np.maximum(np.hypot(*d.T), 1e-9)[:, None]
    tree = shapely.STRtree(shapely.linestrings(np.stack([A, B], 1)))
    found = {}
    for i in I:
        e = E[i]; ls = shapely.LineString(e["p"]); ts = np.linspace(.12, .88, max(3, int(e["L"] / 14))); hit = []
        for t in ts:
            q = np.array(shapely.line_interpolate_point(ls, t, normalized=True).coords[0]); q2 = np.array(shapely.line_interpolate_point(ls, min(t + .05, 1), normalized=True).coords[0])
            u = q2 - q; u /= max(np.hypot(*u), 1e-9); left = np.array([u[1], -u[0]])
            best = None
            for k in tree.query(shapely.Point(q).buffer(30)):
                if own[k] == i or d[k] @ u > -.85:
                    continue
                f = A[k] + d[k] * np.clip((q - A[k]) @ d[k], 0, np.hypot(*(B[k] - A[k]))); s_ = (f - q) @ left
                if 3 < s_ < 30 and abs((f - q) @ u) < 4 and (best is None or s_ < best[0]):
                    best = (s_, own[k])
            if best:
                hit.append(best)
        if len(hit) >= .6 * len(ts):
            found[i] = (float(np.median([h[0] for h in hit])), max({h[1] for h in hit}, key=lambda j: E[j]["w"]))
    for e in E:
        e["m"] = -1.0
    for i, (D, j) in found.items():
        w = min(E[i]["w"], D - 1.2); E[i]["w"] = max(w, 4.2)
    for i, (D, j) in found.items():
        E[i]["m"] = max(D - (E[i]["w"] + E[j]["w"]) / 2, .6)
    log(f"đường đôi: {len(found)} cạnh, dải phân cách TB {np.mean([E[i]['m'] for i in found]):.1f} m")


def guess_signals(E, pos, real):
    """OSM chỉ có đèn ở 3 giao lộ. Thêm đèn ở ngã tư lớn trong nội thành; danh sách này là ƯỚC ĐOÁN."""
    inc = [[] for _ in pos]
    for i, e in enumerate(E):
        inc[e["a"]].append(i); inc[e["b"]].append(i)
    cand = []
    for v, ii in enumerate(inc):
        c = sorted(E[i]["c"] for i in ii); nm = {E[i]["n"] for i in ii if E[i]["n"] and E[i]["c"] <= 3}
        if len(ii) >= 4 and len(nm) >= 2 and c[3] <= 3 and np.hypot(pos[v][0] + 500, pos[v][1] - 400) < 3600:
            cand.append((sum(c[:4]), v))
    keep = []
    taken = [pos[v] for v in real] + [LM["hoa_lu"], LM["phu_dong"]]
    for _, v in sorted(cand):
        if all(np.hypot(*(pos[v] - q)) > 170 for q in taken):
            keep.append(v); taken.append(pos[v])
    log(f"đèn giao thông ước đoán: {len(keep)} nút")
    return keep


def merge_deg2(E, n):
    inc = [[] for _ in range(n)]
    for i, e in enumerate(E):
        inc[e["a"]].append(i); inc[e["b"]].append(i)
    alive = [True] * len(E)
    for v in range(n):
        ii = [i for i in inc[v] if alive[i]]
        if len(ii) != 2 or ii[0] == ii[1]:
            continue
        a, b = E[ii[0]], E[ii[1]]
        if a["c"] != b["c"] or a["n"] != b["n"] or a["ow"] != b["ow"] or a["br"] != b["br"] or a["L"] + b["L"] > 600:
            continue
        if a["ow"]:
            if b["b"] == v and a["a"] == v:
                a, b, ii = b, a, ii[::-1]
            elif not (a["b"] == v and b["a"] == v):
                continue
            pa, pb, na, nb = a["p"], b["p"], a["a"], b["b"]
        else:
            pa, na = (a["p"], a["a"]) if a["b"] == v else (a["p"][::-1], a["b"])
            pb, nb = (b["p"], b["b"]) if b["a"] == v else (b["p"][::-1], b["a"])
        if na == nb:
            continue
        a["p"] = np.concatenate([pa, pb[1:]]); a["a"], a["b"] = na, nb
        a["L"] += b["L"]; alive[ii[1]] = False
        inc[nb] = [ii[0] if x == ii[1] else x for x in inc[nb]]; inc[v] = []
    return [e for e, k in zip(E, alive) if k]


# ---------------------------------------------------------------- lớp phủ
C_GRASS, C_URBAN, C_COFFEE, C_TEA, C_PINE, C_TREE, C_RED, C_WATER, C_CROP, C_PINK, C_ROCK, C_PADDY, C_DAQUY, C_PLAZA, C_LAWN = range(15)


def build_cover(lakes):
    XX, ZZ = grid(X0, X1, Z0, Z1, CC)
    wc = sample(f"{RAW}/worldcover.tif", XX, ZZ, order=0)
    r, g, b, n = sample(f"{RAW}/s2_rgbn.tif", XX, ZZ, bands=[1, 2, 3, 4], pre=lambda a: gaussian_filter(a, .8))
    ndvi, red, dark = (n - r) / np.maximum(n + r, 1), r / np.maximum(g, 1), (r + g + b) / 3
    noise = gaussian_filter(rng.standard_normal(XX.shape), 2.5); noise /= noise.std()
    D = lambda k: np.hypot(XX - LM[k][0], ZZ - LM[k][1])
    core = np.hypot(XX + 600, ZZ - 500) < 2600
    c = np.full(XX.shape, C_GRASS, "uint8")
    c[wc == 10] = C_COFFEE                                       # vườn cây quanh Pleiku phần lớn là cà phê, hồ tiêu
    c[(wc == 10) & ((noise > .9) | core | ((dark < 330) & (ndvi > .74)))] = C_TREE
    c[wc == 40] = C_CROP
    c[(wc == 40) & (noise > .7) & ~core] = C_COFFEE
    c[(wc == 30) & (ndvi > .62) & (noise > .3)] = C_CROP
    c[(red > 1.42) & (ndvi < .38) & np.isin(wc, (30, 40, 10, 60))] = C_RED
    c[wc == 60] = C_RED
    c[wc == 50] = C_URBAN
    green = (ndvi > .52) & (dark < 560) & (wc != 80) & (wc != 50)
    c[(D("doi_thong") < 800) & green] = C_PINE
    c[(D("doi_thong") < 230)] = C_PINE
    d = D("glar")
    c[(d < 2600) & (d > 500) & green & (dark < 430)] = C_PINE
    dry = (ndvi < .42) & (red > .95) & (wc != 50) & (wc != 80)
    c[(d < 1900) & dry & (XX > 9000) & (XX < 11400)] = C_PINK
    c[d < 330] = C_PINK
    c[(D("bien_ho") < 330) & (wc != 80)] = C_PINE
    nm, geo = table("land_use", "names.primary", "names.primary like '%Chè Biển Hồ%'")
    for g_ in geo:
        for p in polys(g_):
            sel, _, ins = in_poly(game_poly(p), XX, ZZ); c.ravel()[sel[ins]] = C_TEA
    d = D("nui_da"); c[(d < 330) & (noise > -.3) & (wc != 50)] = C_DAQUY; c[d < 95] = C_ROCK
    d = D("chu_dang_ya")
    c[(d < 900) & (wc != 80) & (wc != 50)] = C_CROP
    c[(d < 850) & (noise > .15)] = C_DAQUY
    c[(d < 520) & (noise < -.7)] = C_RED
    nm, cl, geo = table("land_use", "names.primary, class", "class in ('park','plaza','pitch','stadium','cemetery','grass')")
    # lỗi 1: quảng trường tô sau cùng; ô ít cây trên ảnh vệ tinh là mặt lát, còn lại là cỏ
    for k, cc, g_ in sorted(zip(nm, cl, geo), key=lambda t: t[1] == "plaza"):
        for p in polys(g_):
            sel, _, ins = in_poly(game_poly(p), XX, ZZ); i = sel[ins]
            c.ravel()[i] = np.where(ndvi.ravel()[i] < .45, C_PLAZA, C_LAWN) if cc == "plaza" else C_LAWN
    for L in lakes:
        sel, _, ins = in_poly(L["poly"], XX, ZZ); c.ravel()[sel[ins]] = C_WATER
    v, k = np.unique(c, return_counts=True)
    log("lớp phủ:", {int(a): f"{b / c.size:.1%}" for a, b in zip(v, k)})
    return c


# ---------------------------------------------------------------- nhà
SHOP = {"coffee_shop": 1, "cafe": 1, "non_alcoholic_beverage_venue": 1, "restaurant": 2, "casual_eatery": 2, "fast_food_restaurant": 2, "food_and_drink": 2,
        "food_and_beverage_store": 3, "convenience_store": 3, "shopping": 3, "warehouse_club_store": 3, "fashion_and_apparel_store": 4, "personal_or_beauty_service": 5,
        "personal_care_and_beauty_store": 5, "wellness_service": 5, "pharmacy_and_drug_store": 6, "health_care": 6, "dental_clinic": 6, "automotive_service": 7,
        "vehicle_parts_store": 7, "auto_dealer": 7, "vehicle_dealer": 7, "electronics_store": 8, "technical_service": 8, "hotel": 9, "lodging": 9, "bank_or_credit_union": 10,
        "financial_service": 10, "government_office": 11, "gym": 12, "fitness_studio": 12, "sport_or_fitness_facility": 12, "flowers_and_gifts_store": 13,
        "hardware_home_and_garden_store": 14, "building_or_construction_service": 14, "gas_station": 15}
TALL = [("Chung cư Hoàng Anh Gia Lai", 107.99717, 13.97678, 18, "OSM: 18 tầng"), ("TTC Plaza", 108.00378, 13.97847, 4, "OSM: 4 tầng"),
        ("Bệnh viện Bình An", 108.02876, 13.98346, 7, "OSM: 7 tầng"), ("Khách sạn Mường Thanh", 108.01572, 13.97057, 13, "ước lượng"),
        ("Khách sạn Tre Xanh", 107.99865, 13.97996, 9, "ước lượng"), ("Khách sạn Elisa", 108.00019, 13.98144, 9, "ước lượng"),
        ("Khách sạn Le Centre", 107.99923, 13.97994, 7, "ước lượng"), ("Nhà hàng Galaxy", 108.00071, 13.97376, 5, "OSM: 5 tầng")]
CLEAR = {"san_van_dong": 78, "cho_pleiku": 46, "phu_dong": 22, "minh_thanh": 75, "bien_ho": 150, "nui_da": 150, "doi_thong": 260, "chu_dang_ya": 500, "glar": 420, "bien_ho_che": 160}


def read_buildings():
    raw = con.sql(f"select geometry g from '{RAW}/overture_building.parquet' where {REG}").to_arrow_table().column(0).to_pylist()
    g = np.array([shapely.from_wkb(bytes(b)) if not isinstance(b, shapely.Geometry) else b for b in raw], dtype=object)
    g = np.where(shapely.get_type_id(g) == 3, g, shapely.get_geometry(g, 0))
    co, ix = shapely.get_coordinates(shapely.get_exterior_ring(g), return_index=True)
    P = shapely.polygons(shapely.linearrings(ll2g(co[:, 0], co[:, 1]), indices=ix))
    env = shapely.oriented_envelope(P)
    ok = (shapely.get_type_id(env) == 3) & (shapely.get_num_coordinates(env) == 5) & (shapely.area(P) > 14)
    P, R = P[ok], shapely.get_coordinates(env[ok]).reshape(-1, 5, 2)
    return P, R


def build_buildings(P, R, E, H, lakes):
    e1, e2 = R[:, 1] - R[:, 0], R[:, 2] - R[:, 1]
    w1, w2 = np.hypot(*e1.T), np.hypot(*e2.T)
    q = R[:, :4].mean(1); ang = np.arctan2(e1[:, 1], e1[:, 0]); area = shapely.area(P)
    ok = (q[:, 0] > X0 + 30) & (q[:, 0] < X1 - 30) & (q[:, 1] > Z0 + 30) & (q[:, 1] < Z1 - 30) & (np.minimum(w1, w2) > 2.4)
    q, w1, w2, ang, area = q[ok], w1[ok], w2[ok], ang[ok], area[ok]
    A = np.concatenate([e["p"][:-1] for e in E]); B = np.concatenate([e["p"][1:] for e in E]); m = [len(e["p"]) - 1 for e in E]
    hw, sw, ec = (np.repeat([f(e) for e in E], m) for f in (lambda e: e["w"] / 2, lambda e: e["sw"], lambda e: e["c"]))
    use = ec < 7
    A, B, hw, sw, ec = A[use], B[use], hw[use], sw[use], ec[use]
    lines = shapely.linestrings(np.stack([A, B], 1)); tree = shapely.STRtree(lines)
    i, o = tree.query_nearest(shapely.points(q), all_matches=False)
    a, d = A[o], B[o] - A[o]; L2 = np.maximum((d ** 2).sum(1), 1e-9)
    f = a + d * np.clip(((q - a) * d).sum(1) / L2, 0, 1)[:, None]
    u = d / np.sqrt(L2)[:, None]; ra = np.arctan2(u[:, 1], u[:, 0]); dist = np.hypot(*(q - f).T)
    dd = (ang - ra + np.pi / 4) % (np.pi / 2) - np.pi / 4
    near = dist < 45
    base = np.where((np.abs(dd) < np.radians(9)) & near, ang - dd, ang)         # nắn thẳng hàng với đường nếu lệch nhỏ
    # mặt tiền = cạnh có pháp tuyến hướng về phía đường gần nhất
    to = np.where(near[:, None], f - q, np.array([0., 1.])); to /= np.maximum(np.hypot(*to.T), 1e-6)[:, None]
    ks = np.stack([base + k * np.pi / 2 for k in range(4)], 1)                   # hướng dọc mặt tiền
    nor = np.stack([np.sin(ks), -np.cos(ks)], -1)                                # pháp tuyến mặt tiền = (sin, -cos)
    k = (nor * to[:, None]).sum(-1).argmax(1)
    th = ks[np.arange(len(q)), k]; along, deep = np.where(k % 2 == 0, w1, w2), np.where(k % 2 == 0, w2, w1)
    n = np.stack([np.sin(th), -np.cos(th)], -1)
    # nếu mặt tiền lấn lòng đường/vỉa hè thì cắt bớt chiều sâu
    gap = ((f - q) * n).sum(1) - deep / 2 - hw[o] - np.minimum(sw[o], 2.0) * .8
    cut = np.where((gap < 0) & near, -gap, 0); bad = cut > np.maximum(deep * .55, 2)
    cut = np.minimum(cut, deep * .55); deep = deep - cut; q = q - n * (cut / 2)[:, None]
    ca, sa = np.cos(th), np.sin(th)
    cor = np.stack([np.stack([q[:, 0] + ca * s * along / 2 - sa * t * deep / 2, q[:, 1] + sa * s * along / 2 + ca * t * deep / 2], -1) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 1)
    PB = shapely.polygons(cor)
    i, j = tree.query(PB, predicate="dwithin", distance=8.6)
    clash = np.zeros(len(q), bool); clash[i[shapely.distance(PB[i], lines[j]) < hw[j] - .35]] = True
    wet = np.zeros(len(q), bool); li, _ = shapely.STRtree([L["poly"].buffer(4) for L in lakes]).query(PB, predicate="intersects"); wet[li] = True
    clr = np.zeros(len(q), bool)
    for k_, r_ in CLEAR.items():
        clr |= np.hypot(*(q - LM[k_]).T) < r_
    nm, cl, geo = table("land_use", "names.primary, class", "class='plaza' or class='stadium'")
    clr |= shapely.distance(shapely.union_all([game_poly(p) for g in geo for p in polys(g)]), PB) < 1
    keep = ~(bad | clash | wet | clr)
    log(f"nhà: {len(q)}; bỏ vì lấn đường {int((bad | clash).sum())}, dưới nước {int(wet.sum())}, vùng địa danh {int(clr.sum())}")
    q, along, deep, th, area, o, PB, dist = (v[keep] for v in (q, along, deep, th, area, o, PB, dist))
    i, j = shapely.STRtree(PB).query(PB, predicate="intersects"); s = i < j; i, j = i[s], j[s]
    ar = shapely.area(PB); ov = shapely.area(shapely.intersection(PB[i], PB[j])) / np.minimum(ar[i], ar[j])
    dead = np.zeros(len(q), bool)
    for k in np.argsort(-ov):
        if ov[k] < .3:
            break
        a_, b_ = i[k], j[k]
        if not dead[a_] and not dead[b_]:
            dead[a_ if ar[a_] < ar[b_] else b_] = True
    q, along, deep, th, area, o, dist = (v[~dead] for v in (q, along, deep, th, area, o, dist))
    cat, geo = table("place", "basic_category", "confidence>0.35")
    pc = np.array([SHOP.get(x or "", 0) for x in cat]); pg = ll2g(*shapely.get_coordinates(geo).T); pg, pc = pg[pc > 0], pc[pc > 0]
    typ = np.zeros(len(q), int); kd = cKDTree(q); dk, ik = kd.query(pg, distance_upper_bound=26)
    for a_ in np.argsort(-dk):
        if np.isfinite(dk[a_]):
            typ[ik[a_]] = pc[a_]
    real = int((typ > 0).sum())
    cls, r = ec[o], rng.random(len(q)); core = np.hypot(q[:, 0] + 600, q[:, 1] - 500) < 2600
    fill = (typ == 0) & (cls <= 3) & (dist < 30) & (r < np.where(core, .5, .22))
    typ = np.where(fill, rng.choice([1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 13, 14], len(q)), typ)
    lam = np.where(cls <= 1, 1.9, np.where(cls == 2, 2.0, np.where(cls == 3, 1.5, .55))) * np.where(core, 1.15, .42)
    fl = np.minimum(1 + rng.poisson(lam), 6); fl = np.where(along * deep > 700, np.minimum(fl, 2), fl)
    named = {}
    for nme, lon, lat, f_, src in TALL:
        d_, i_ = kd.query(ll2g(lon, lat), k=8); i_ = i_[np.argmax(np.where(d_ < 45, along[i_] * deep[i_], -1))]
        fl[i_] = f_; named[int(i_)] = nme; typ[i_] = 9 if "Khách sạn" in nme else 11
        along[i_], deep[i_] = max(along[i_], 16), max(deep[i_], 13)
    log(f"còn {len(q)} nhà; {real} nhà có loại hình kinh doanh thật; tầng TB {fl.mean():.2f}")
    return dict(x=q[:, 0], z=q[:, 1], w=np.clip(along, 2.5, 120), d=np.clip(deep, 2.5, 120), a=th % (2 * np.pi), f=fl, t=typ, c=cls), named


def main():
    lakes = build_lakes(); log("hồ:", [(L["name"], round(L["poly"].area / 1e4, 1)) for L in lakes if L["poly"].area > 2e4], "ha")
    y = build_height(lakes); H = cubic_sampler(y)
    P, R = read_buildings(); log(f"{len(P)} dấu chân nhà gốc")
    E, npos = build_roads(shapely.STRtree(P), P)
    mark_median(E)
    cover = build_cover(lakes)
    B, named = build_buildings(P, R, E, H, lakes)
    _, geo = table("infrastructure", "class", "class='traffic_signals'")
    sig = ll2g(*shapely.get_coordinates(shapely.centroid(geo)).T); d, i = cKDTree(npos).query(sig)
    nodes = sorted({int(a) for a, b in zip(i, d) if b < 20}); log(f"đèn giao thông thật: {len(sig)} điểm -> {len(nodes)} nút")
    guess = guess_signals(E, npos, nodes)
    labels = []
    for tn, wh in (("land_use", "names.primary is not null and class in ('school','hospital','park','university','college','stadium','plaza','theme_park')"),
                   ("infrastructure", "names.primary is not null and class in ('viewpoint','airport','dam','information','bus_station')"),
                   ("land", "names.primary is not null and class='peak'"), ("water", "names.primary is not null and subtype in ('lake','reservoir')")):
        n, c, geo = table(tn, "names.primary, class", wh); q = ll2g(*shapely.get_coordinates(shapely.point_on_surface(geo)).T)
        labels += [dict(n=a, c=b, x=round(float(p[0])), z=round(float(p[1]))) for a, b, p in zip(n, c, q) if X0 < p[0] < X1 and Z0 < p[1] < Z1]
    cat, nm, geo = table("place", "basic_category, names.primary", "confidence>0.6 and basic_category in ('gas_station','christian_place_of_worship','buddhist_place_of_worship','museum','jail_or_prison')")
    q = ll2g(*shapely.get_coordinates(geo).T)
    pub = [dict(n=n, c=c, x=round(float(p[0])), z=round(float(p[1]))) for c, n, p in zip(cat, nm, q) if X0 < p[0] < X1 and Z0 < p[1] < Z1]
    air = []
    cl, geo = table("infrastructure", "class", "class in ('runway','taxiway','apron','stopway')")
    for c, g in zip(cl, geo):
        if g.geom_type == "LineString":
            air.append(dict(c=c, w=45 if c in ("runway", "stopway") else 16, line=ll2g(*np.array(g.coords).T).round(1).tolist()))
        else:
            air += [dict(c=c, p=np.array(game_poly(p).simplify(1).exterior.coords).round(1).tolist()) for p in polys(g)]
    areas = []
    nm, cl, geo = table("land_use", "names.primary, class", "class in ('park','plaza','pitch','stadium','school','hospital','cemetery','university')")
    for n, c, g in zip(nm, cl, geo):
        for p in polys(g):
            areas.append(dict(n=n or "", c=c, p=np.array(game_poly(p).simplify(1.2).exterior.coords).round(1).tolist() if game_poly(p).geom_type == "Polygon" else []))
    names = sorted({e["n"] for e in E}); nid = {n: i for i, n in enumerate(names)}
    meta = dict(x0=X0, x1=X1, z0=Z0, z1=Z1, hx0=HX0, hz0=HZ0, cellH=CH, cellC=CC, base=BASE, classes=CLS, streets=names, signals=nodes, signals_guess=guess, air=air, labels=labels, places=pub, areas=areas,
                named={str(k): v for k, v in named.items()}, lon0=LON0, lat0=LAT0,
                landmarks={k: dict(name=v[0], lon=v[1], lat=v[2], x=round(float(LM[k][0]), 1), z=round(float(LM[k][1]), 1), conf=v[3], src=v[4]) for k, v in LANDMARKS.items()},
                venues={k: dict(name=v[0], x=v[1], z=v[2], addr=v[3], src=v[4]) for k, v in VENUES.items()},
                lakes=[dict(name=L["name"], level=round(L["level"], 2), poly=np.array(L["poly"].exterior.coords).round(1).tolist()) for L in lakes])
    os.makedirs(OUT, exist_ok=True)
    json.dump(meta, open(f"{OUT}/world.json", "w"), ensure_ascii=False)
    np.savez_compressed(f"{OUT}/world.npz", height=y, cover=cover, node=npos, eA=[e["a"] for e in E], eB=[e["b"] for e in E], eC=[e["c"] for e in E], eN=[nid[e["n"]] for e in E],
                        eO=[e["ow"] for e in E], eR=[e["br"] for e in E], eW=[e["w"] for e in E], eS=[e["sw"] for e in E], eM=[e["m"] for e in E], ePtr=np.r_[0, np.cumsum([len(e["p"]) for e in E])],
                        eP=np.concatenate([e["p"] for e in E]), **{"b_" + k: v for k, v in B.items()})
    log("xong", {f: f"{os.path.getsize(f'{OUT}/{f}')/1e6:.2f} MB" for f in ("world.json", "world.npz")})


if __name__ == "__main__":
    main()
