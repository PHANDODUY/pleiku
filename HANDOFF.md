# Bàn giao

Cập nhật 24/12/2026, buổi tối, giờ Việt Nam. Đọc sau `CLAUDE.md`.

## 1. Đang ở đâu

- Repo `PHANDODUY/pleiku` (công khai), nhánh `claude/pho-nui-stories`. Engine: three.js r170, WebGL2; người dùng đã chốt giữ engine này.
- `web/index.html` là game: menu, khám phá tự do bằng xe ga hoặc SUV, nút cảm ứng, bản đồ nhỏ, cài đặt. Có bốn nhân vật, đi bộ, lên xuống xe, đổi nhân vật; phố có người đi bộ, giao thông, xe đậu. **Chưa có** nhiệm vụ; các mục chưa làm trong menu ghi "Đang làm".
- Người dùng có một trang chơi riêng trên claude.ai tên "Pleiku – Phố Núi Stories" (tìm bằng `list_artifacts`). Cập nhật: `node tools/release.mjs` rồi đăng các tệp đổi trong `tools/cache/release`; mã băm lần đăng trước ở `tools/cache/published.json`. Trang này chỉ chủ nhân mở được đầy đủ: khách mở bằng liên kết công khai không tải được tệp nhị phân.
- `web/index.html?dev` là trang thử cho các bài kiểm tra hình ảnh, không có giao diện.
- Lượt 2 đồ họa đã xong: người dùng gửi ảnh mẫu và yêu cầu "ít nhất phải được như này". Mốc đo của ảnh mẫu ghi ở `CLAUDE.md` mục 5, tin 17. Mỗi lần sửa ánh sáng phải đo lại theo mốc đó.
- Lượt 1 của GRAPHICS OVERHAUL V2 đã xong; bảng từng phase ở `GRAPHICS_ROADMAP.md`.
- Địa danh đợt 1 đã xong: Quảng trường Đại Đoàn Kết và tháp vòng xoay Phù Đổng (mục 4, dòng địa danh). Các nơi khác chưa dựng.
- Đang làm: phương tiện bước 1, hai xe mẫu lái được (`VEHICLE_ROADMAP.md`, mục 5 bên dưới).

## 2. Chạy và kiểm tra

Mở trang trên máy có trình duyệt:

```bash
cd web && python3 -m http.server 8080
```

Rồi vào `http://localhost:8080/` (thế giới) hoặc `http://localhost:8080/asset-viewer.html` (xem từng tài nguyên).

| Việc | Lệnh |
|---|---|
| Kiểm tra cú pháp module (`node --check` bỏ sót lỗi ESM) | `tests/syntax.sh` |
| Game khởi động và vẽ được | `node tests/smoke.cjs --q=medium` |
| Vẫn khởi động khi thiếu một nhóm tệp | `node tests/smoke.cjs --q=medium --block=textures/terrain` |
| Chụp bộ ảnh so sánh | `node tests/shots.cjs --out=docs/so_sanh/v2_sau --q=high` |
| Chụp góc tự chọn | `node tests/view.cjs --out=a.jpg --at="x,z,cao,yaw,pitch,fov,giờ,thời tiết"` |
| Chụp một tài nguyên | `node tests/viewer.cjs --out=a --ids="xe:suv_c@0"` |
| Kiểm tra dựng hình mọi tài nguyên | `node tests/thumbs.cjs --part=1/3` (chạy đủ ba phần), rồi `node tests/thumbs.cjs --join` |
| Tấm vỏ xe bị lật mặt | `node tools/vehicles/check.mjs suv_c` |
| Vật lý xe | `node tests/physics.mjs` |
| Chơi thử bằng chạm, chụp ảnh | `node tests/play.cjs --veh=suv_c --steps=menu,lai,nhat,dem,mua,bo` |
| Giao thông: vượt đèn đỏ, chồng xe, kẹt | `node tests/traffic.cjs --sec=60` |
| Giữ một trang thử mở sẵn để chỉnh hình nhanh (2 giây mỗi lần tải lại) | `node tests/live.cjs --port=7001 &`, cách dùng ghi đầu tệp |
| Quảng trường và tháp Phù Đổng: đi bộ, va chạm, xe, cổng chặn | `node tests/landmark.cjs [--anh]` |
| Soi dáng đi, dáng chạy | `node tests/gait.cjs --v=1.5 --out=a.jpg` |

Container không có GPU, mỗi ảnh mất 8 đến 35 giây. **Không có con số FPS nào** cho tới khi đo trên máy thật.

## 3. Lỗi và chỗ còn yếu

| # | Vấn đề | Ghi chú |
|---|---|---|
| 1 | Dải màu nằm ngang ở mặt đất sát chân trời khi nhìn từ trên cao | `terrain.js`, phần nhìn xa |
| 2 | Mức Ultra chưa có thêm tia nắng so với High | `quality.js` |
| 3 | Bốn thiết lập `refl`, `water`, `motionBlur`, `dof` và giới hạn FPS chưa có tác dụng | Phase 8, 9, 10; không đưa vào menu trước khi làm xong |
| 4 | Mặt hồ chưa phản chiếu cây và nhà; 14 địa danh còn lại chưa dựng | Phase 8, 9, 11 |
| 5 | Bụi cây, cây ở cự ly dưới 1 m còn thấy thẻ lá | Chấp nhận ở lượt 1 |
| 6 | Số tầng nhà, một phần loại cửa hàng, đèn giao thông, cây cà phê ngoại ô là ước đoán | Nguồn không có; phải ghi rõ khi nói về dữ liệu |

Ba nơi cần người dùng xác minh vị trí: **Núi Đá**, **Đồi Thông** (đang chọn Diên Phú), **Đồi cỏ hồng Glar**.

## 4. Quyết định kỹ thuật cần giữ

- Mỗi tệp game nạp phải nằm trong `web/assets/manifests/assets.json`; chạy `python3 tools/generate_manifest.py` sau mọi thay đổi trong `web/assets`.
- Tài nguyên hỏng thì bỏ phần đó, game vẫn khởi động (`View.guard`, `Assets.fail`).
- `WebGL3DRenderTarget` của r170 bỏ qua thiết lập lọc truyền vào; phải đặt trên `.texture`.
- Thêm địa danh: số liệu nền (san đất, lớp phủ, mặt đứng được, vật cản, chỗ người đứng) vào `web/js/world/patch.js`; cây, đèn, đạo cụ vào `landmarks.js`; khối điêu khắc dựng trong `tools/landmarks/` rồi khai báo ở `SITES` của `monument.js`. `patch.js` chạy cả trong Worker nên không dùng DOM hay three.js.
- Alpha của ảnh HDR: dưới 0,8 là tỷ lệ ánh sáng gián tiếp nhân 0,8; từ 0,8 trở lên là lá cây, cỏ (AO chỉ áp nhẹ). Đổi quy ước này phải sửa cả `shader.js` và `post.js`.
- Mảng ảnh lá có 126 lớp, tối đa 128 vì mã lớp nằm trong một byte (`_AUX`). Thêm loài cây có lá riêng nữa phải bỏ bớt lớp.
- Nén `surface` cỡ 1K tốn khoảng 9 GB bộ nhớ khi chạy song song; đừng mở trình duyệt cùng lúc.
- Mức chi tiết của lưới luôn sinh từ mức trước để khi chuyển mức không giật hình.
- `tools/cache/` là vùng tạm. Mất thì chạy `bash tools/setup.sh`, rồi `python tools/download_assets.py` theo `tools/lock.json`.
- Tệp nào quá 45 MB thì công cụ báo; GitHub chặn từ 100 MB.

## 5. Phương tiện, bước 1

Yêu cầu: hoàn thiện một xe ga cỡ Air Blade và một SUV cỡ CR-V, lái được, đẹp, đúng tỷ lệ, có chuyển động, vật lý, vật liệu. Xong hai xe này mới nhân rộng.

- Không tìm được mẫu có giấy phép phù hợp, nên hai xe là **thiết kế nguyên bản** cùng phân khúc, không mang logo hãng. Kích thước lấy theo thông số công khai, nguồn ghi ở `web/data/vehicles/honda.json`.
- Mã dựng: `tools/vehicles/scooter160.mjs`, `tools/vehicles/suv_c.mjs`. Đóng gói: `node tools/vehicles/build.mjs`.
- Bộ phận chuyển động đã tách sẵn: bánh, tay lái, phuộc, gắp, giảm xóc, chân chống, yên (xe ga); bốn cửa, cửa cốp, vô lăng, hai cần gạt mưa, bốn bánh (SUV).
- Trong mã dựng, x là bên phải xe; khi đóng gói `build.mjs` lấy đối xứng vì GLB dùng hệ trục tay phải (bên phải là −x). Vô lăng phải nằm bên trái.
- Lúc chạy: `web/js/vehicles/physics.js` (không dùng three.js), `specs.js` (thông số, ghi rõ số nào có nguồn, số nào ước lượng), `vehicle.js` (ghép mẫu, vật lý, vật cản), `audio.js` (tiếng máy tự tổng hợp), `web/js/game/camera.js`, `web/js/ui/`.

## 6. Bước tiếp theo

1. Nghe người dùng thử trên điện thoại: số khung hình (Cài đặt → Hiện thông số máy), cảm giác nút, âm thanh.
2. Phản chiếu mặt đường ướt và nước (phase 8, 9), rồi địa danh tiếp theo: Biển Hồ, chùa Minh Thành, chợ, sân vận động. Hỏi người dùng muốn nơi nào trước.
3. Ba người bạn sinh hoạt độc lập; GPS chỉ đường; nhiệm vụ 1.
4. 10 xe ưu tiên còn lại ở mức lái được. Tám ô tô chạy phố chỉ nhìn từ ngoài, chưa có nội thất, không tính là xe hoàn thiện.

## 7. Những thứ người dùng chưa xác nhận

Xem `CLAUDE.md` mục 3: tỷ lệ 1:1, vị trí minimap trên điện thoại, bản Windows, mức texture.
