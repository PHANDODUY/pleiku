"""Hằng số chung: phép chiếu tỷ lệ 1:1 và danh sách địa danh.

Toạ độ game: x = mét về phía đông, z = mét về phía nam, gốc = Quảng trường Đại Đoàn Kết.
Không co giãn khoảng cách: 1 đơn vị trong game = 1 mét ngoài đời.
"""
import os
import numpy as np
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
RAW, OUT = os.path.join(HERE, "raw"), os.path.join(HERE, "out")
LON0, LAT0 = 108.00595, 13.9826
CRS = f"+proj=tmerc +lat_0={LAT0} +lon_0={LON0} +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +units=m"
_f = Transformer.from_crs("EPSG:4326", CRS, always_xy=True)
_b = Transformer.from_crs(CRS, "EPSG:4326", always_xy=True)


def ll2g(lon, lat):
    x, y = _f.transform(np.asarray(lon, float), np.asarray(lat, float))
    return np.stack([x, -np.asarray(y)], -1)


def g2ll(x, z):
    a, b = _b.transform(np.asarray(x, float), -np.asarray(z, float))
    return np.stack([a, b], -1)


# id: (tên, lon, lat, độ tin cậy vị trí, nguồn)
LANDMARKS = {
    "quang_truong": ("Quảng trường Đại Đoàn Kết", 108.00595, 13.98260, "chắc chắn", "OSM: plaza"),
    "san_van_dong": ("Sân vận động Pleiku", 108.00490, 13.97916, "chắc chắn", "OSM: stadium"),
    "cho_pleiku": ("Chợ Pleiku", 107.99777, 13.97819, "chắc chắn", "Overture place: Trung tâm thương mại Pleiku"),
    "cho_dem": ("Chợ đêm Pleiku", 107.99729, 13.97921, "chắc chắn", "OSM: information"),
    "hoa_lu": ("Bùng binh Hoa Lư", 108.00683, 13.98600, "chắc chắn", "OSM: park"),
    "phu_dong": ("Bùng binh Phù Đổng", 108.01444, 13.97131, "chắc chắn", "OSM: park"),
    "minh_thanh": ("Chùa Minh Thành", 108.00657, 13.96627, "chắc chắn", "Overture place"),
    "dien_hong": ("Công viên Diên Hồng", 107.99794, 13.96873, "chắc chắn", "OSM: park"),
    "bien_ho": ("Biển Hồ T'Nưng", 107.99950, 14.03955, "chắc chắn", "OSM: viewpoint + lake"),
    "bien_ho_che": ("Biển Hồ Chè", 108.00990, 14.06250, "chắc chắn", "OSM: vườn Chè Biển Hồ; Overture: Hàng Thông Trăm Tuổi"),
    "chuyen_hung_vuong": ("THPT Chuyên Hùng Vương", 107.99953, 13.97599, "chắc chắn", "OSM: school"),
    "thpt_pleiku": ("THPT Pleiku", 108.01598, 13.99041, "chắc chắn", "Overture place: Trường THPT Pleiku"),
    "nui_da": ("Núi Đá", 107.97710, 13.97020, "cần xác minh", "Suy ra từ mô tả báo chí + đỉnh đồi hình nón 859 m trên DEM cạnh đường Nguyễn Văn Cừ"),
    "doi_thong": ("Đồi Thông Diên Phú", 107.99632, 13.93272, "khá chắc", "Đo theo ảnh chụp Google Maps trong bài của MIA.vn, nắn bằng 3 điểm mốc"),
    "chu_dang_ya": ("Núi lửa Chư Đang Ya", 108.05441, 14.12954, "chắc chắn", "OSM: peak"),
    "glar": ("Đồi cỏ hồng Glar", 108.10300, 13.96200, "cần xác minh", "Mảng đồi cỏ khô lớn cạnh rừng thông trên ảnh Sentinel-2, giữa Đak Đoa và Glar"),
}
# Quán người dùng nêu tên. (tên, x, z, địa chỉ, nguồn vị trí)
VENUES = {
    "v7": ("V7 Coffee", -2095, 1451, "3/73 Nguyễn Thiếp", "Overture 0.99"),
    "uories1": ("U-ories 1", -1207, 26, "70 Cao Bá Quát", "Overture 0.90"),
    "uories2": ("U-ories 2", 278, 1, "86 Phan Đình Giót", "Overture 0.87"),
    "lalaland": ("Tiệm cà phê La La Land", 1099, -1140, "147 Bùi Đình Túy", "Overture 0.93"),
    "baoan": ("Bảo An Gaming", -423, -184, "76 Phan Đình Phùng", "Overture 0.92"),
    "baoan_xua": ("Net Bảo An", -342, -234, "32A Lý Tự Trọng", "Overture 0.98"),
    "cybercore": ("Cybercore Gia Lai", -1640, -650, "310 Lý Thái Tổ", "Nội suy theo số nhà"),
}
LM = {k: ll2g(v[1], v[2]) for k, v in LANDMARKS.items()}
