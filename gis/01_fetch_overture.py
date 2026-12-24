"""Tải dữ liệu bản đồ thật của Pleiku từ Overture Maps (nguồn chính: OpenStreetMap, ODbL).

Dùng Parquet trên AWS Open Data và chỉ đọc các row-group giao với khung Pleiku.
Chạy:  python gis/01_fetch_overture.py            (tất cả lớp)
       python gis/01_fetch_overture.py segment    (một lớp)
"""
import os, sys, time
import pyarrow as pa, pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq

RELEASE = "2026-12-16.0"
BBOX = (107.88, 13.86, 108.24, 14.22)          # lon_min, lat_min, lon_max, lat_max
LAYERS = {
    "segment": "transportation", "building": "buildings", "water": "base",
    "land_use": "base", "land": "base", "infrastructure": "base", "place": "places",
}
OUT = os.path.join(os.path.dirname(__file__), "raw")

def main():
    os.makedirs(OUT, exist_ok=True)
    pa.set_io_thread_count(24)
    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2",
                         proxy_options=os.environ.get("HTTPS_PROXY") or None,
                         tls_ca_file_path=os.environ.get("SSL_CERT_FILE") or None)
    want = sys.argv[1:] or list(LAYERS)
    x0, y0, x1, y1 = BBOX
    flt = ((pc.field("bbox", "xmin") < x1) & (pc.field("bbox", "xmax") > x0) &
           (pc.field("bbox", "ymin") < y1) & (pc.field("bbox", "ymax") > y0))
    for t in want:
        t0 = time.time()
        root = f"overturemaps-us-west-2/release/{RELEASE}/theme={LAYERS[t]}/type={t}/"
        d = ds.dataset(root, filesystem=s3, format="parquet")
        tb = d.to_table(filter=flt)
        out = os.path.join(OUT, f"overture_{t}.parquet")
        pq.write_table(tb, out, compression="zstd")
        print(f"{t:15s} {tb.num_rows:7d} đối tượng  {os.path.getsize(out)/1e6:6.1f} MB  {time.time()-t0:5.0f}s", flush=True)

if __name__ == "__main__":
    main()
