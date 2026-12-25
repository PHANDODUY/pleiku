# Lộ trình phương tiện

Danh mục hiện có 165 mục: 59 xe máy và mô tô, 94 ô tô, 12 xe chuyên dụng. Yêu cầu gốc: `docs/YEU_CAU_PHUONG_TIEN.md`. Tệp này do `tools/vehicle_registry.py` viết ra từ `web/data/vehicles/*.json`; sửa dữ liệu ở JSON rồi chạy lại công cụ.

## Trạng thái

| Trạng thái | Nghĩa | Số xe |
|---|---|---|
| PLANNED | Dự kiến | 163 |
| MODEL_FOUND | Đã tìm được mẫu | 0 |
| LICENSE_VERIFIED | Đã xác minh giấy phép | 0 |
| MODEL_READY | Mẫu xong | 0 |
| INTEGRATED | Đã vào game | 0 |
| DRIVABLE | Lái được | 2 |
| TESTED | Đã kiểm thử | 0 |

## Cách làm

1. Hoàn thiện một chiếc xe ga cỡ Air Blade 160 và một chiếc SUV cỡ CR-V, lái được, có vật liệu, chuyển động và vật lý riêng.
2. Dựng nốt 10 xe còn lại trong nhóm ưu tiên.
3. Nhân rộng theo hãng. Mỗi xe có hình dáng, kích thước, nội thất, thông số riêng; không đổi màu một mẫu để thay cho xe khác.

Về bản quyền: tên xe thật ở cột "Xe tham chiếu" chỉ dùng để chọn phân khúc, tỷ lệ và tìm thông số công khai. Mẫu 3D trong game chỉ mang nhãn hiệu, logo khi có giấy phép phù hợp; chưa có thì dùng thiết kế nguyên bản cùng phân khúc.

Thông số kỹ thuật để trống cho tới khi có nguồn công khai ghi ở `spec_source`.

## Xe đã lái được

| Xe trong game | Cỡ theo xe tham chiếu | Tệp | Quyền sử dụng |
|---|---|---|---|
| Xe ga thể thao 160 | Honda Air Blade 160 | `web/assets/vehicles/motorcycles/xe_ga_160.glb` | Thiết kế nguyên bản của dự án, không dùng logo hay đường nét riêng của hãng |
| SUV cỡ C | Honda CR-V | `web/assets/vehicles/cars/suv_c.glb` | Thiết kế nguyên bản của dự án, không dùng logo hay đường nét riêng của hãng |

Chưa ghi TESTED vì mới kiểm tra tự động và trên trình duyệt giả lập, chưa thử trên điện thoại thật.

## 12 xe ưu tiên

| Thứ tự | Xe tham chiếu | Trạng thái |
|---|---|---|
| 1 | Honda Air Blade 160 | DRIVABLE |
| 2 | Honda Winner X | PLANNED |
| 3 | Honda SH 160i | PLANNED |
| 4 | Honda Vision | PLANNED |
| 5 | Honda Wave Alpha | PLANNED |
| 6 | Yamaha Exciter 155 VVA | PLANNED |
| 7 | Honda CR-V | DRIVABLE |
| 8 | Kia K5 | PLANNED |
| 9 | Kia Carnival | PLANNED |
| 10 | Mazda CX-5 | PLANNED |
| 11 | Ford Ranger | PLANNED |
| 12 | Toyota Vios | PLANNED |

## Ô tô chạy phố và xe đậu

Tám dáng xe nguyên bản cho giao thông: sedan hạng B, sedan hạng D, xe nhỏ 5 cửa, MPV 7 chỗ, SUV đô thị, bán tải ca-bin kép, xe khách 16 chỗ, xe tải nhẹ (`tools/traffic/specs.mjs`). Mỗi mẫu có thân riêng, không đổi màu một mẫu thay cho mẫu khác. Chỉ nhìn từ ngoài: chưa có nội thất, chưa mở cửa được, chưa lái được, nên **không** tính vào danh mục bên dưới.

## Xe máy và mô tô

| Mã | Xe tham chiếu | Trạng thái |
|---|---|---|
| `honda_air_blade_125` | Honda Air Blade 125 | PLANNED |
| `honda_air_blade_160` | Honda Air Blade 160 | DRIVABLE |
| `honda_winner_x` | Honda Winner X | PLANNED |
| `honda_winner_150` | Honda Winner 150 | PLANNED |
| `honda_sh_125i` | Honda SH 125i | PLANNED |
| `honda_sh_160i` | Honda SH 160i | PLANNED |
| `honda_sh_350i` | Honda SH 350i | PLANNED |
| `honda_sh_mode` | Honda SH Mode | PLANNED |
| `honda_vision` | Honda Vision | PLANNED |
| `honda_vario_125` | Honda Vario 125 | PLANNED |
| `honda_vario_160` | Honda Vario 160 | PLANNED |
| `honda_wave_alpha` | Honda Wave Alpha | PLANNED |
| `honda_wave_rsx` | Honda Wave RSX | PLANNED |
| `honda_future_125` | Honda Future 125 | PLANNED |
| `honda_dream` | Honda Dream | PLANNED |
| `honda_super_cub` | Honda Super Cub | PLANNED |
| `honda_lead` | Honda Lead | PLANNED |
| `honda_pcx` | Honda PCX | PLANNED |
| `honda_cb150r` | Honda CB150R | PLANNED |
| `honda_cbr150r` | Honda CBR150R | PLANNED |
| `honda_cbr650r` | Honda CBR650R | PLANNED |
| `yamaha_exciter_135` | Yamaha Exciter 135 | PLANNED |
| `yamaha_exciter_150` | Yamaha Exciter 150 | PLANNED |
| `yamaha_exciter_155_vva` | Yamaha Exciter 155 VVA | PLANNED |
| `yamaha_sirius` | Yamaha Sirius | PLANNED |
| `yamaha_jupiter` | Yamaha Jupiter | PLANNED |
| `yamaha_grande` | Yamaha Grande | PLANNED |
| `yamaha_janus` | Yamaha Janus | PLANNED |
| `yamaha_nvx_155` | Yamaha NVX 155 | PLANNED |
| `yamaha_latte` | Yamaha Latte | PLANNED |
| `yamaha_yzf_r15` | Yamaha YZF-R15 | PLANNED |
| `yamaha_yzf_r3` | Yamaha YZF-R3 | PLANNED |
| `yamaha_mt_15` | Yamaha MT-15 | PLANNED |
| `yamaha_mt_03` | Yamaha MT-03 | PLANNED |
| `yamaha_r1` | Yamaha R1 | PLANNED |
| `suzuki_raider_150` | Suzuki Raider 150 | PLANNED |
| `suzuki_satria_f150` | Suzuki Satria F150 | PLANNED |
| `suzuki_gsx_r150` | Suzuki GSX-R150 | PLANNED |
| `suzuki_hayabusa` | Suzuki Hayabusa | PLANNED |
| `vespa_sprint` | Vespa Sprint | PLANNED |
| `vespa_primavera` | Vespa Primavera | PLANNED |
| `vespa_gts` | Vespa GTS | PLANNED |
| `vespa_946` | Vespa 946 | PLANNED |
| `piaggio_liberty` | Piaggio Liberty | PLANNED |
| `kawasaki_ninja_400` | Kawasaki Ninja 400 | PLANNED |
| `kawasaki_ninja_zx_4r` | Kawasaki Ninja ZX-4R | PLANNED |
| `kawasaki_ninja_zx_6r` | Kawasaki Ninja ZX-6R | PLANNED |
| `kawasaki_ninja_zx_10r` | Kawasaki Ninja ZX-10R | PLANNED |
| `kawasaki_z1000` | Kawasaki Z1000 | PLANNED |
| `kawasaki_ninja_h2` | Kawasaki Ninja H2 | PLANNED |
| `ducati_panigale_v4` | Ducati Panigale V4 | PLANNED |
| `ducati_monster` | Ducati Monster | PLANNED |
| `ducati_streetfighter_v4` | Ducati Streetfighter V4 | PLANNED |
| `bmw_s1000rr` | BMW S1000RR | PLANNED |
| `bmw_r1250_gs` | BMW R1250 GS | PLANNED |
| `vinfast_evo200` | VinFast Evo200 | PLANNED |
| `vinfast_feliz` | VinFast Feliz | PLANNED |
| `vinfast_klara` | VinFast Klara | PLANNED |
| `vinfast_theon` | VinFast Theon | PLANNED |

## Ô tô

| Mã | Xe tham chiếu | Trạng thái |
|---|---|---|
| `honda_cr_v` | Honda CR-V | DRIVABLE |
| `honda_civic` | Honda Civic | PLANNED |
| `honda_civic_type_r` | Honda Civic Type R | PLANNED |
| `honda_city` | Honda City | PLANNED |
| `honda_hr_v` | Honda HR-V | PLANNED |
| `honda_accord` | Honda Accord | PLANNED |
| `honda_br_v` | Honda BR-V | PLANNED |
| `bmw_320i` | BMW 320i | PLANNED |
| `bmw_330i` | BMW 330i | PLANNED |
| `bmw_m3` | BMW M3 | PLANNED |
| `bmw_m4` | BMW M4 | PLANNED |
| `bmw_m5` | BMW M5 | PLANNED |
| `bmw_x5` | BMW X5 | PLANNED |
| `bmw_x6` | BMW X6 | PLANNED |
| `bmw_x7` | BMW X7 | PLANNED |
| `bmw_i8` | BMW i8 | PLANNED |
| `vinfast_vf_3` | VinFast VF 3 | PLANNED |
| `vinfast_vf_5` | VinFast VF 5 | PLANNED |
| `vinfast_vf_6` | VinFast VF 6 | PLANNED |
| `vinfast_vf_7` | VinFast VF 7 | PLANNED |
| `vinfast_vf_8` | VinFast VF 8 | PLANNED |
| `vinfast_vf_9` | VinFast VF 9 | PLANNED |
| `vinfast_lux_a2_0` | VinFast Lux A2.0 | PLANNED |
| `vinfast_lux_sa2_0` | VinFast Lux SA2.0 | PLANNED |
| `kia_morning` | Kia Morning | PLANNED |
| `kia_k3` | Kia K3 | PLANNED |
| `kia_k5` | Kia K5 | PLANNED |
| `kia_seltos` | Kia Seltos | PLANNED |
| `kia_sonet` | Kia Sonet | PLANNED |
| `kia_sportage` | Kia Sportage | PLANNED |
| `kia_sorento` | Kia Sorento | PLANNED |
| `kia_carnival` | Kia Carnival | PLANNED |
| `kia_cerato` | Kia Cerato | PLANNED |
| `toyota_vios` | Toyota Vios | PLANNED |
| `toyota_camry` | Toyota Camry | PLANNED |
| `toyota_corolla_altis` | Toyota Corolla Altis | PLANNED |
| `toyota_corolla_cross` | Toyota Corolla Cross | PLANNED |
| `toyota_fortuner` | Toyota Fortuner | PLANNED |
| `toyota_innova` | Toyota Innova | PLANNED |
| `toyota_hilux` | Toyota Hilux | PLANNED |
| `toyota_land_cruiser` | Toyota Land Cruiser | PLANNED |
| `toyota_land_cruiser_prado` | Toyota Land Cruiser Prado | PLANNED |
| `toyota_yaris_cross` | Toyota Yaris Cross | PLANNED |
| `toyota_supra` | Toyota Supra | PLANNED |
| `hyundai_grand_i10` | Hyundai Grand i10 | PLANNED |
| `hyundai_accent` | Hyundai Accent | PLANNED |
| `hyundai_elantra` | Hyundai Elantra | PLANNED |
| `hyundai_creta` | Hyundai Creta | PLANNED |
| `hyundai_tucson` | Hyundai Tucson | PLANNED |
| `hyundai_santa_fe` | Hyundai Santa Fe | PLANNED |
| `hyundai_palisade` | Hyundai Palisade | PLANNED |
| `mazda_2` | Mazda 2 | PLANNED |
| `mazda_3` | Mazda 3 | PLANNED |
| `mazda_6` | Mazda 6 | PLANNED |
| `mazda_cx_3` | Mazda CX-3 | PLANNED |
| `mazda_cx_5` | Mazda CX-5 | PLANNED |
| `mazda_cx_8` | Mazda CX-8 | PLANNED |
| `mazda_bt_50` | Mazda BT-50 | PLANNED |
| `ford_ranger` | Ford Ranger | PLANNED |
| `ford_ranger_raptor` | Ford Ranger Raptor | PLANNED |
| `ford_everest` | Ford Everest | PLANNED |
| `ford_territory` | Ford Territory | PLANNED |
| `ford_transit` | Ford Transit | PLANNED |
| `ford_mustang` | Ford Mustang | PLANNED |
| `mitsubishi_xpander` | Mitsubishi Xpander | PLANNED |
| `mitsubishi_xforce` | Mitsubishi Xforce | PLANNED |
| `mitsubishi_triton` | Mitsubishi Triton | PLANNED |
| `mitsubishi_pajero_sport` | Mitsubishi Pajero Sport | PLANNED |
| `mitsubishi_attrage` | Mitsubishi Attrage | PLANNED |
| `mercedes_benz_c200` | Mercedes-Benz C200 | PLANNED |
| `mercedes_benz_c300_amg` | Mercedes-Benz C300 AMG | PLANNED |
| `mercedes_benz_e300` | Mercedes-Benz E300 | PLANNED |
| `mercedes_benz_s450` | Mercedes-Benz S450 | PLANNED |
| `mercedes_benz_glc_300` | Mercedes-Benz GLC 300 | PLANNED |
| `mercedes_benz_gle_450` | Mercedes-Benz GLE 450 | PLANNED |
| `mercedes_benz_gls_450` | Mercedes-Benz GLS 450 | PLANNED |
| `mercedes_benz_g63_amg` | Mercedes-Benz G63 AMG | PLANNED |
| `mercedes_benz_amg_gt` | Mercedes-Benz AMG GT | PLANNED |
| `lexus_rx_350` | Lexus RX 350 | PLANNED |
| `lexus_lx_570` | Lexus LX 570 | PLANNED |
| `lexus_lx_600` | Lexus LX 600 | PLANNED |
| `lexus_es_250` | Lexus ES 250 | PLANNED |
| `porsche_911` | Porsche 911 | PLANNED |
| `porsche_cayenne` | Porsche Cayenne | PLANNED |
| `porsche_panamera` | Porsche Panamera | PLANNED |
| `lamborghini_huracan` | Lamborghini Huracán | PLANNED |
| `lamborghini_aventador` | Lamborghini Aventador | PLANNED |
| `lamborghini_urus` | Lamborghini Urus | PLANNED |
| `ferrari_488` | Ferrari 488 | PLANNED |
| `ferrari_sf90` | Ferrari SF90 | PLANNED |
| `mclaren_720s` | McLaren 720S | PLANNED |
| `nissan_gt_r_r35` | Nissan GT-R R35 | PLANNED |
| `audi_r8` | Audi R8 | PLANNED |
| `rolls_royce_cullinan` | Rolls-Royce Cullinan | PLANNED |

## Xe chuyên dụng

| Mã | Xe tham chiếu | Trạng thái |
|---|---|---|
| `xe_buyt` | Xe buýt | PLANNED |
| `xe_khach_giuong_nam` | Xe khách giường nằm | PLANNED |
| `xe_tai_nho` | Xe tải nhỏ | PLANNED |
| `xe_tai_cho_hang` | Xe tải chở hàng | PLANNED |
| `xe_ban_tai_cho_nong_san` | Xe bán tải chở nông sản | PLANNED |
| `xe_cuu_thuong` | Xe cứu thương | PLANNED |
| `xe_cuu_hoa` | Xe cứu hỏa | PLANNED |
| `xe_cong_vu` | Xe công vụ | PLANNED |
| `taxi` | Taxi | PLANNED |
| `xe_cong_nghe` | Xe công nghệ | PLANNED |
| `xe_may_keo_nong_nghiep` | Xe máy kéo nông nghiệp | PLANNED |
| `xe_cho_ca_phe` | Xe chở cà phê | PLANNED |

## Hệ thống đi kèm

| Phần | Nội dung | Trạng thái |
|---|---|---|
| Mẫu và vật liệu | Chi tiết xe máy (mục 4), ô tô có nội thất (mục 5), sơn phủ bóng, kính, cao su, kim loại, bảng màu sơn (mục 6) | Xong cho hai xe mẫu: 12 màu sơn, kính, bụi đất đỏ, nội thất, ba mức chi tiết |
| Chuyển động | Bánh, tay lái, phuộc, cửa, cốp, gạt mưa, chân chống, lên xuống xe (mục 4, 5) | Có cho hai xe mẫu; lên xuống xe và mũ bảo hiểm chờ nhân vật |
| Vật lý | CVT, số, côn tay, điện; ảnh hưởng mặt đường, dốc, mưa (mục 7) | Có hộp số vô cấp và hộp số cấp, bám đường theo mặt đường và mưa, phanh, trượt, va chạm; côn tay và xe điện chưa làm. Kiểm tra: `node tests/physics.mjs` |
| Âm thanh | 10 nhóm động cơ theo vòng tua và tải (mục 8) | Có 2 trong 10 nhóm (xe ga, ô tô 4 máy), gió, lốp, còi, xi nhan; đều tự tổng hợp |
| Biển số 81 | Tạo, đăng ký, chọn biển hư cấu (mục 9) | Mới có biển mẫu 81-B1 và 81A; chưa có đăng ký, chọn biển |
| Showroom, chợ xe cũ | Xem, lái thử, mua, bán, trả góp (mục 10) | PLANNED |
| Gara độ xe | Thay chi tiết, xem trước và sau, lưu theo từng xe (mục 11) | Mới đổi được màu sơn ở menu |
| Xe riêng của bốn nhân vật | Chìa khóa, gara, nhiên liệu, odometer, mượn xe, chở nhau (mục 12) | PLANNED |
| Giao thông | Tỷ lệ xe theo khu vực và giờ (mục 13) | PLANNED |
| Tối ưu | iPhone 15 trở lên, tải theo nhu cầu, ba mức chi tiết (mục 14) | Có ba mức chi tiết và tự giảm độ phân giải; chưa đo trên máy thật |

## Xe mặc định của bốn nhân vật (theo yêu cầu, tạm thời)

| Nhân vật | Xe máy | Ô tô |
|---|---|---|
| Tienno | Honda Air Blade 160 đen nhám | Honda CR-V đen |
| Duyno | Honda Winner X đỏ đen | Ford Ranger Raptor |
| Duccong | Honda SH 160i trắng | Kia K5 trắng |
| Rom | Yamaha Exciter 155 xanh | Mazda CX-5 xám |
