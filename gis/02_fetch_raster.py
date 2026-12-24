"""Tải raster thật cho Pleiku.

- Copernicus DEM GLO-30  -> raw/dem.tif          (độ cao, 30 m)
- ESA WorldCover 2021    -> raw/worldcover.tif   (lớp phủ mặt đất, 10 m)
- Sentinel-2 L2A         -> raw/s2_rgbn.tif      (màu mặt đất thật + cận hồng ngoại, 10 m)

Chạy:  python gis/02_fetch_raster.py dem | worldcover | s2
"""
import os, sys, json, re, urllib.request
import numpy as np, rasterio
from rasterio.merge import merge
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "raw")
BBOX = (107.88, 13.86, 108.24, 14.22)
ENV = dict(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
           GDAL_HTTP_MULTIRANGE="YES", GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES",
           CURL_CA_BUNDLE=os.environ.get("SSL_CERT_FILE", "/etc/ssl/certs/ca-certificates.crt"))


def save(name, arr, transform, crs):
    arr = arr[None] if arr.ndim == 2 else arr
    with rasterio.open(os.path.join(OUT, name), "w", driver="GTiff", height=arr.shape[1], width=arr.shape[2],
                       count=arr.shape[0], dtype=arr.dtype, crs=crs, transform=transform, compress="deflate") as d:
        d.write(arr)


def dem():
    parts = [rasterio.open("/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{0}/{0}.tif".format(
        f"Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM")) for lat in (13, 14) for lon in (107, 108)]
    a, t = merge(parts, bounds=BBOX)
    save("dem.tif", a[0].astype("float32"), t, "EPSG:4326")
    print("DEM", a.shape, "độ cao", float(a.min()), "→", float(a.max()), "m")


def worldcover():
    base = "/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}_Map.tif"
    a, t = merge([rasterio.open(base.format(k)) for k in ("N12E105", "N12E108")], bounds=BBOX)
    save("worldcover.tif", a[0], t, "EPSG:4326")
    v, c = np.unique(a, return_counts=True)
    print("WorldCover", a.shape, {int(k): f"{n / c.sum():.1%}" for k, n in zip(v, c)})


def s2():
    """Chọn cảnh ít mây nhất trong mùa khô (tháng 12-2) rồi cắt đúng khung. Đọc metadata song song."""
    from concurrent.futures import ThreadPoolExecutor
    root = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
    get = lambda u: urllib.request.urlopen(u, timeout=20).read().decode()
    combos = [(t, ym) for t in ("49/P/AS", "48/P/ZB", "49/P/AR", "48/P/ZA") for ym in ("2026/1", "2026/2", "2025/12", "2025/1")]

    def listing(c):
        x = get(f"{root}?list-type=2&prefix=sentinel-s2-l2a-cogs/{c[0]}/{c[1]}/&delimiter=/")
        return re.findall(r"<Prefix>(sentinel-s2-l2a-cogs/[^<]+_L2A/)</Prefix>", x)

    def meta(p):
        try:
            j = json.loads(get(f"{root}{p}{p.rstrip('/').split('/')[-1]}.json"))
        except Exception:
            return None
        b, pr = j["bbox"], j["properties"]
        full = b[0] <= BBOX[0] and b[1] <= BBOX[1] and b[2] >= BBOX[2] and b[3] >= BBOX[3]
        cc, nod = pr.get("eo:cloud_cover", 100), pr.get("s2:nodata_pixel_percentage", 0)
        return ((not full, cc + nod * 0.2), p, cc, nod, b)

    with ThreadPoolExecutor(12) as ex:
        scenes = [p for l in ex.map(listing, combos) for p in l]
        best = min((m for m in ex.map(meta, scenes) if m), key=lambda m: m[0])
        print(f"Xét {len(scenes)} cảnh. Chọn:", best[1], f"mây {best[2]:.1f}%  thiếu {best[3]:.1f}%  bbox {best[4]}", flush=True)

        def band(bn):
            with rasterio.Env(**ENV), rasterio.open(f"/vsicurl/{root}{best[1]}{bn}.tif") as s:
                w = from_bounds(*transform_bounds("EPSG:4326", s.crs, *BBOX), transform=s.transform).round_offsets().round_lengths()
                return s.read(1, window=w, boundless=True, fill_value=0), s.window_transform(w), s.crs
        r = list(ex.map(band, ("B04", "B03", "B02", "B08")))
    a = np.stack([x[0] for x in r])
    save("s2_rgbn.tif", a, r[0][1], r[0][2])
    print("S2", a.shape, r[0][2], "percentile", np.percentile(a[:3], [2, 50, 98]))


if __name__ == "__main__":
    with rasterio.Env(**ENV):
        for f in sys.argv[1:]:
            globals()[f]()
