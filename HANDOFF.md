# Bàn giao

Cập nhật 24/12/2026, buổi tối, giờ Việt Nam. Đọc sau `CLAUDE.md`.

## 1. Đang ở đâu

- Repo `PHANDODUY/pleiku` (công khai), nhánh `claude/pho-nui-stories`. Engine: three.js r170, WebGL2; người dùng đã chốt giữ engine này.
- `web/index.html` là game: menu, khám phá tự do bằng xe ga hoặc SUV, nút cảm ứng, bản đồ nhỏ, cài đặt. Có bốn nhân vật, đi bộ, lên xuống xe, đổi nhân vật. **Chưa có** người đi đường, giao thông, nhiệm vụ; các mục chưa làm trong menu ghi "Đang làm".
- Người dùng có một trang chơi riêng trên claude.ai tên "Pleiku – Phố Núi Stories" (tìm bằng `list_artifacts`). Cập nhật: `node tools/release.mjs` rồi đăng các tệp đổi trong `tools/cache/release`; mã băm lần đăng trước ở `tools/cache/published.json`. Trang này chỉ chủ nhân mở được đầy đủ: khách mở bằng liên kết công khai không tải được tệp nhị phân.
- `web/index.html?dev` là trang thử cho các bài kiểm tra hình ảnh, không có giao diện.
- Lượt 1 của GRAPHICS OVERHAUL V2 đã xong; bảng từng phase ở `GRAPHICS_ROADMAP.md`.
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
| Soi dáng đi, dáng chạy | `node tests/gait.cjs --v=1.5 --out=a.jpg` |

Container không có GPU, mỗi ảnh mất 8 đến 35 giây. **Không có con số FPS nào** cho tới khi đo trên máy thật.

## 3. Lỗi và chỗ còn yếu

| # | Vấn đề | Ghi chú |
|---|---|---|
| 1 | Dải màu nằm ngang ở mặt đất sát chân trời khi nhìn từ trên cao | `terrain.js`, phần nhìn xa |
| 2 | Mức Ultra chưa có thêm tia nắng so với High | `quality.js` |
| 3 | Bốn thiết lập `refl`, `water`, `motionBlur`, `dof` và giới hạn FPS chưa có tác dụng | Phase 8, 9, 10; không đưa vào menu trước khi làm xong |
| 4 | Mặt hồ còn tạm; địa danh chưa dựng | Phase 9, 11 |
| 5 | Bụi cây, cây ở cự ly dưới 1 m còn thấy thẻ lá | Chấp nhận ở lượt 1 |
| 6 | Số tầng nhà, một phần loại cửa hàng, đèn giao thông, cây cà phê ngoại ô là ước đoán | Nguồn không có; phải ghi rõ khi nói về dữ liệu |

Ba nơi cần người dùng xác minh vị trí: **Núi Đá**, **Đồi Thông** (đang chọn Diên Phú), **Đồi cỏ hồng Glar**.

## 4. Quyết định kỹ thuật cần giữ

- Mỗi tệp game nạp phải nằm trong `web/assets/manifests/assets.json`; chạy `python3 tools/generate_manifest.py` sau mọi thay đổi trong `web/assets`.
- Tài nguyên hỏng thì bỏ phần đó, game vẫn khởi động (`View.guard`, `Assets.fail`).
- `WebGL3DRenderTarget` của r170 bỏ qua thiết lập lọc truyền vào; phải đặt trên `.texture`.
- Alpha của ảnh HDR là tỷ lệ ánh sáng gián tiếp, không dùng việc khác.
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

1. Nghe người dùng thử trên điện thoại: số khung hình (Cài đặt → Hiện thông số máy), cảm giác nút, âm thanh; chỉnh theo đó trước khi thêm nội dung nặng.
2. Đường phố có người: người đi bộ và giao thông xe máy là chính (bộ xương đã sẵn cho vẽ hàng loạt); ba người bạn sinh hoạt độc lập.
3. Quảng trường Đại Đoàn Kết (phase 11), rồi phản chiếu và nước cho Biển Hồ (phase 8, 9).
4. 10 xe ưu tiên còn lại; GPS chỉ đường; nhiệm vụ 1.

## 7. Những thứ người dùng chưa xác nhận

Xem `CLAUDE.md` mục 3: tỷ lệ 1:1, vị trí minimap trên điện thoại, bản Windows, mức texture.
