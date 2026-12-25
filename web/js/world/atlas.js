// Quy ước chung giữa bộ dựng hình (Worker) và bộ vẽ texture (luồng chính).
// Mỗi đỉnh công trình mang mã chất liệu K; chất liệu ≥ 2 được vẽ bằng công thức trong shader, không cần ảnh.
export const K = { ATLAS: 0, SIGN: 1, TIN: 2, TILE: 3, PLASTER: 4, CEMENT: 5, WOOD: 6, METAL: 7, THATCH: 8, AWNING: 9, LAMP: 10, GLASS: 11, STONE: 12, BRICK: 13, LEAF: 14, GOLD: 15, GLAZED: 16, MARBLE: 17, RELIEF: 18, BRONZE: 19, SCREEN: 20, SIDING: 21, GRAVEL: 22, LATTICE: 23, LED: 24, CLOTH: 25, TILES: 26, FAR: 27, PAINT: 28, RAIL: 29, FENCE: 30, FOLIAGE: 31, RUBBER: 32, CHROME: 33, HEAD: 34, TAIL: 35, SIGNAL: 36, SKIN: 37, CONCRETE: 38,
  SHUTTER: 39, ALU: 40, INOX: 41, PLAIN: 42, INWALL: 43, TUBE: 44, GRANITE: 45, PVC: 46, PANE: 47, WALLTILE: 48, BASALT: 49, ROOFOLD: 50, BAMBOO: 51, FACADE: 52, FARWALL: 53, FRAIL: 54, GOODS: 55, FLOOR: 56, NEN: 57, FLAG: 58, CURTAIN: 59, PETAL: 60, MURAL: 61 };   // GOODS: hàng bày trên kệ, uv = [mét dọc kệ, 0 đáy..1 đỉnh]. FLOOR: gạch men bóng 60 × 60 trong nhà. NEN: nền xi măng láng có khe co giãn

// Bảng mặt tiền 8 × 8 ô, mỗi ô 256 px
export const CELL = {
  ROLL: 0, FOLD: 1, SHOPGLASS: 2, GROCERY: 3, CAFE: 4, EAT: 5, PHARMA: 6, GARAGE: 7,
  PHONE: 8, SALON: 9, FASHION: 10, BANK: 11, LOBBY: 12, HOUSE1: 13, HOUSE2: 14, GATE: 15,
  UP0: 16, UP1: 17, UP2: 18, UP3: 19, UP4: 20, UP5: 21, OFFICE: 22, HOTEL: 23,
  APT: 24, SIDE: 25, BACK: 26, SIDEWIN: 27, RAILIRON: 28, RAILCON: 29, RAILGLASS: 30, GYM: 31,
  NET: 32, SCHOOL: 33, SCHOOLDOOR: 34, WOODWIN: 35, LATTICEWIN: 36, TEMPLE: 37, FLOWER: 38, MATERIAL: 39,
  POSTER0: 40, POSTER1: 41, POSTER2: 42, POSTER3: 43, BANNER0: 44, BANNER1: 45, FLAG: 46, MENU: 47,
};
export const cellUV = i => [(i % 8) / 8 + .0015, 1 - ((i >> 3) + 1) / 8 + .0015, 1 / 8 - .003, 1 / 8 - .003];

// Biển hiệu. Tên quán trong danh sách thường là hư cấu; riêng các quán người dùng nêu dùng tên thật, chữ tự vẽ.
const S = (t, bg, fg, ...names) => names.map(s => ({ t, bg, fg, s }));
export const SIGNS = [
  ...S(1, '#3b2417', '#f4e3c1', 'CÀ PHÊ PHỐ NÚI', 'CAFE GIÓ NGÀN', 'TIỆM CÀ PHÊ MÂY', 'CÀ PHÊ ĐẤT ĐỎ', 'MỘC MIÊN CAFE', 'CÀ PHÊ VỢT CÔ BA'), ...S(1, '#1f3b2d', '#f3f0e2', 'CAFE THÔNG REO', 'SƯƠNG SỚM COFFEE', 'CÀ PHÊ BAZAN', 'NẮNG CAO NGUYÊN', 'CAFE LÁ', 'CÀ PHÊ SÂN VƯỜN'), ...S(1, '#f3ead7', '#5a2c16', 'TRÀ SỮA MÂY TRẮNG', 'CÀ PHÊ MUỐI', 'TRÀ CHANH VỈA HÈ', 'CÀ PHÊ HẠT MỘC'),
  ...S(2, '#b01e1e', '#ffe27a', 'PHỞ KHÔ HAI TÔ', 'PHỞ KHÔ GIA LAI', 'BÚN CUA BÀ TÁM', 'CƠM LAM GÀ NƯỚNG', 'BÚN THỊT NƯỚNG', 'BÁNH CUỐN NÓNG', 'BÒ MỘT NẮNG', 'LẨU LÁ RỪNG'), ...S(2, '#f2c019', '#a3120f', 'CƠM TẤM ĐÊM', 'BÁNH MÌ XÍU MẠI', 'BÁNH CANH CÁ LÓC', 'BÚN BÒ HUẾ', 'NEM NƯỚNG', 'CHÁO VỊT', 'ỐC ĐÊM', 'CƠM GÀ PHỐ NÚI'), ...S(2, '#0f5c3a', '#ffffff', 'QUÁN CHAY AN', 'GỎI LÁ RỪNG', 'HỦ TIẾU KHÔ', 'BÁNH XÈO TÔM'),
  ...S(3, '#1c4fa0', '#ffffff', 'TẠP HÓA CÔ HẠNH', 'TẠP HÓA ÚT LAN', 'BÁCH HÓA PHỐ NÚI', 'SIÊU THỊ MINI TÂM AN', 'ĐẠI LÝ GẠO THU'), ...S(3, '#d9382b', '#ffffff', 'TẠP HÓA BẢY', 'NƯỚC MÍA - NƯỚC DỪA', 'SỮA & BỈM MẸ BÉ', 'TRÁI CÂY SẠCH', 'ĐẶC SẢN TÂY NGUYÊN'),
  ...S(4, '#171717', '#f5f5f5', 'THỜI TRANG MỘC', 'SHOP ÁO KHOÁC PHỐ NÚI', 'GIÀY DÉP HẢI', 'ÁO DÀI THANH', 'STREETWEAR 81'), ...S(4, '#e9b7c5', '#5b1a33', 'SHOP QUẦN ÁO MÂY', 'VÁY ĐẦM LINH'),
  ...S(5, '#2b1d3a', '#f7d9ff', 'TÓC NAM 81', 'SALON TÓC HƯƠNG', 'BARBER PHỐ NÚI', 'NAIL & SPA NGỌC'), ...S(6, '#0a7d4b', '#ffffff', 'NHÀ THUỐC TÂM ĐỨC', 'NHÀ THUỐC AN KHANG', 'NHA KHOA NỤ CƯỜI', 'QUẦY THUỐC SỐ 8'),
  ...S(7, '#c4361d', '#ffffff', 'SỬA XE MÁY ANH TƯ', 'RỬA XE - VÁ VỎ', 'GARAGE Ô TÔ THÀNH', 'ĐỒ CHƠI XE MÁY 81'), ...S(7, '#1d2f6f', '#ffd54a', 'VỎ XE - NHỚT', 'SỬA XE LƯU ĐỘNG'), ...S(8, '#0f6fb8', '#ffffff', 'ĐIỆN THOẠI MINH', 'SỬA LAPTOP NHANH', 'ĐIỆN MÁY PHỐ NÚI', 'CAMERA AN NINH'),
  ...S(9, '#7a1f2b', '#ffe9b0', 'KHÁCH SẠN PHỐ NÚI', 'NHÀ NGHỈ HOA QUỲ', 'KHÁCH SẠN THÔNG XANH', 'HOTEL CAO NGUYÊN'), ...S(10, '#0b4a8f', '#ffffff', 'NGÂN HÀNG CAO NGUYÊN', 'QUỸ TÍN DỤNG', 'TIỆM VÀNG KIM PHÚC'), ...S(11, '#b3161b', '#ffe05a', 'ỦY BAN NHÂN DÂN PHƯỜNG', 'NHÀ VĂN HÓA', 'TRẠM Y TẾ PHƯỜNG', 'BƯU ĐIỆN'),
  ...S(12, '#111827', '#ff5a36', 'GYM PHỐ NÚI', 'YOGA AN', 'FITNESS 81'), ...S(13, '#fce6ef', '#b0215c', 'SHOP HOA TƯƠI', 'HOA & QUÀ TẶNG', 'TIỆM BÁNH KEM'), ...S(14, '#274b7a', '#ffd86b', 'VẬT LIỆU XÂY DỰNG', 'SẮT THÉP - TÔN', 'SƠN NƯỚC ĐẠI PHÁT', 'CỬA NHÔM KÍNH'), ...S(15, '#1b7f3b', '#ffffff', 'CỬA HÀNG XĂNG DẦU', 'XĂNG DẦU PHỐ NÚI'),
];
// Biển lớn (512 × 128), dành cho địa danh và quán có thật
export const BIG = ['V7 COFFEE', 'U-ories', 'U-ories 2', 'La La Land', 'BẢO AN GAMING', 'NET BẢO AN', 'CYBERCORE', 'CHỢ PLEIKU', 'CHỢ ĐÊM PLEIKU', 'SVĐ PLEIKU', 'THPT CHUYÊN HÙNG VƯƠNG', 'THPT PLEIKU', 'CHÙA MINH THÀNH', "BIỂN HỒ T'NƯNG", 'CHƯ ĐANG YA', 'CẢNG HÀNG KHÔNG PLEIKU', 'CÔNG VIÊN DIÊN HỒNG', 'ĐỒI THÔNG DIÊN PHÚ', 'NÚI ĐÁ', 'BIỂN HỒ CHÈ', 'ĐỒI CỎ HỒNG', 'TTC PLAZA', 'KHÁCH SẠN TRE XANH', 'CHUNG CƯ HOÀNG ANH GIA LAI', 'GARA DUYNO', 'TIỆM ĐIỆN TỬ DUCCONG', 'PHỐ NÚI CÀ PHÊ', 'BẢO TÀNG PLEIKU', 'NHÀ LAO PLEIKU', 'BỆNH VIỆN', 'BẾN XE', 'NHÀ RÔNG',
  // từ đây là biển của các địa điểm hư cấu trong cốt truyện và khu vui chơi
  'XĂNG DẦU PHỐ NÚI', 'SIÊU THỊ PHỐ NÚI', 'SHOWROOM 81', 'BIDA PHỐ NÚI', 'NHẠC CỤ PHỐ NÚI', 'ĐỒ PHƯỢT CAO NGUYÊN', 'TIỆM SỬA MÁY ẢNH', 'TRƯỜNG BẮN PHỐ NÚI', 'ĐẤU TRƯỜNG SƠN MÀU', 'ĐƯỜNG ĐUA PHỐ NÚI', 'NHÀ VỌNG CẢNH', 'BẾN CÂU BIỂN HỒ', 'CHO THUÊ MẶT BẰNG', 'TRẠI ĐỒI THÔNG', 'SÂN ĐỊA HÌNH', 'TRẠM Y TẾ', 'NGÂN HÀNG CAO NGUYÊN', 'CHỢ PLEIKU ẨM THỰC', 'SỞ THÚ BÔNG', 'RẠP PHIM PHỐ NÚI', 'TRẠM TUẦN TRA PHỐ NÚI', 'THỜI TRANG MỘC', 'TÓC NAM 81', 'TIỆN LỢI 24H', 'TẠP HÓA ÚT LAN', 'PHỞ KHÔ HAI TÔ', 'BÁNH MÌ CÔ BẢY', 'NHÀ ĐẤT PHỐ NÚI', 'BÃI TẬP LÁI XE', 'ĐUA XE ĐỊA HÌNH'];
export const SGN = { W: 8, H: 24, BW: 4, BH: 8 }; // 8 cột × 24 hàng biển nhỏ (256×64) rồi 4 cột × 8... hàng biển lớn (512×64)
export const signUV = i => [(i % 8) / 8 + .001, 1 - ((i >> 3) + 1) / 32 + .001, 1 / 8 - .002, 1 / 32 - .002];
export const bigRow = i => i < 32 ? 24 + (i >> 2) : 12 + ((i - 32) >> 2);   // 32 biển đầu ở tám hàng cuối, phần thêm dùng các hàng trống phía trên
export const bigUV = i => [(i % 4) / 4 + .001, 1 - (bigRow(i) + 1) / 32 + .001, 1 / 4 - .002, 1 / 32 - .002];
export const signBig = s => bigUV(Math.max(0, BIG.indexOf(s)));
export const signsOf = (() => { const m = []; SIGNS.forEach((s, i) => (m[s.t] ||= []).push(i)); return m; })();
export const FRONT = [[0, 13, 14, 1], [4, 4, 2], [5, 5, 1], [3, 3, 0], [10, 10, 2], [9, 9], [6, 6], [7, 7], [8, 8], [12], [11], [34, 13], [31], [38], [39], [2]];
