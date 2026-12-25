# Bàn giao

Cập nhật sau lượt 1 của cảnh U-ories 2. Đọc sau `CLAUDE.md`.

## Cà phê ai bao?

- Từ m01, tới cổng Trần Hưng Đạo và đi bộ vào gặp nhóm. Sau khi chọn người bao, lấy xe, chạm **Nổ máy**, **Mời bạn** và chờ bạn ngồi xong. Ô tô dùng số D. Chạy tới chỗ đỗ trên GPS, nhả ga, phanh và chạm **Gạt chống, đỗ xe** hoặc **Đỗ xe · P**.
- Đi vào cửa quán. Nếu bạn bị kẹt, chạm **Gọi cả nhóm**. Ngồi vào bàn, chọn món, có thể xem ảnh cũ, uống, tính tiền, đứng dậy. m03 bắt đầu sau thẻ hoàn thành. Chơi tự do vẫn có thể dùng nút Ngồi ở bàn ngoài hiên.
- Mốc `uong` cũ vẫn đọc `m02.bao`. Khi nạp lại sau lúc phục vụ, dựng nhanh nhóm ở bàn và khôi phục số ngụm. Nếu đã có biên lai, chỉ còn đoạn đứng dậy. Xem `docs/so_sanh/m02` để đối chiếu.
- Chạy `node tests/cafeRide.cjs` để thử từ mốc Gặp cả nhóm qua tuyến đường thật. `node tests/cafe.cjs` thử các lựa chọn, hủy, ảnh và mốc thanh toán. `node tests/bill.mjs` thử số tiền và lưu ví. Chưa đo FPS trên Safari iPhone 15 thật.

## 1. Đang ở đâu

- Repo `PHANDODUY/pleiku` (công khai), nhánh `claude/pho-nui-stories`. Engine: three.js r170, WebGL2; người dùng đã chốt giữ engine này.
- `web/index.html` là game: menu, khám phá tự do, cốt truyện chương 1 đến 3 (nhiệm vụ 01 đến 09), lưu và chơi tiếp. Yêu cầu đang làm: `docs/YEU_CAU_GAMEPLAY_V4.md` và `docs/YEU_CAU_COT_TRUYEN.md`; bảng từng mục ở mục 5b bên dưới.
- Người dùng có một trang chơi riêng trên claude.ai tên "Pleiku – Phố Núi Stories" (tìm bằng `list_artifacts`). Cập nhật: `node tools/release.mjs` rồi đăng các tệp đổi trong `tools/cache/release`; mã băm lần đăng trước ở `tools/cache/published.json`. Trang này chỉ chủ nhân mở được đầy đủ: khách mở bằng liên kết công khai không tải được tệp nhị phân.
- Chơi trên GitHub Pages: `index.html` và `.nojekyll` ở gốc repo đã sẵn sàng, chuyển thẳng vào `web/index.html`. Chủ repo phải tự bật ở Settings → Pages, nhánh `claude/pho-nui-stories`, thư mục gốc; địa chỉ `https://phandoduy.github.io/pleiku/`. Đã bật ngày 25/12; mỗi lần đẩy lên nhánh này trang tự dựng lại sau một đến hai phút.
- `web/index.html?dev` là trang thử cho các bài kiểm tra hình ảnh, không có giao diện.
- Lượt 2 đồ họa đã xong: người dùng gửi ảnh mẫu và yêu cầu "ít nhất phải được như này". Mốc đo của ảnh mẫu ghi ở `CLAUDE.md` mục 5, tin 17. Mỗi lần sửa ánh sáng phải đo lại theo mốc đó.
- Lượt 1 của GRAPHICS OVERHAUL V2 đã xong; bảng từng phase ở `GRAPHICS_ROADMAP.md`.
- Địa danh đã dựng: Quảng trường, tháp Phù Đổng, hai trường, chợ Pleiku, công viên Diên Hồng, sân vận động, chùa Minh Thành, nhà vọng cảnh và bến câu Biển Hồ, trại Đồi Thông, đỉnh Núi Đá, hàng thông Biển Hồ Chè. Chưa dựng: chợ đêm, Chư Đang Ya, Glar, V7 Coffee, La La Land.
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
| Tự chơi cả cốt truyện, vào lại từ mọi mốc lưu | `node tests/story.cjs --moc=1` (thêm `--ids=m07` để chạy một nhiệm vụ, `--root=tools/cache/release` để thử gói phát hành) |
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

## 5b. Gameplay V4 và cốt truyện

| Phần | Trạng thái | Mã |
|---|---|---|
| Nút theo trạng thái, sắp xếp nút, đồng hồ xe | Xong | `ui/hud.js`, `ui/layout.js`, `game/control.js` |
| Vòng hành động, động tác có đạo cụ, guitar | Xong; câu cá mới có động tác, chưa có trò câu | `actors/emotes.js`, `actors/perform.js`, `game/actions.js` |
| Cận chiến, bảy vũ khí hư cấu, vòng vũ khí | Xong lượt 1 | `game/fight.js`, `game/gun.js`, `game/weapons.js` |
| Kỹ năng riêng bốn người | Xong | `game/skills.js` |
| Leo trèo, đồ giấu, chỗ bí mật | Xong | `game/walker.js` (`grab`, `climb`), `game/secret.js` |
| Đội tuần tra 0 đến 5 sao | Xong lượt 1, đã thử 2 và 4 sao | `game/law.js` |
| Túi đồ, cửa hàng, cắm trại, chụp ảnh, điện thoại | Có; điện thoại còn thiếu mua xe, mua nhà, đặt đồ ăn, việc làm | `ui/bag.js`, `ui/shop.js`, `game/camp.js`, `ui/photo.js`, `ui/phone.js` |
| Mission Manager, nhiệm vụ 01 đến 09 | Xong, máy tự chơi đạt cả khi vào lại từ mốc lưu | `game/missions.js`, `game/story/` |
| Nhiệm vụ 10 đến 15, bốn kết thúc | Chưa làm | |
| Trường bắn, đấu trường sơn, đường đua, bãi tập xe | Chưa dựng; đất trống dự kiến dọc đường Đinh Công Tráng, quanh (−572…−348, −2170) | |

Chưa có chỗ mua vũ khí trong game vì trường bắn chưa dựng. Ở chế độ khám phá tự do, túi đồ có sẵn gậy, súng ngắn, súng sơn (`KIT` trong `game/state.js`).

## 6. Bước tiếp theo

1. Nghe phản hồi sau khi người dùng chơi thử: số khung hình (Cài đặt → Hiện thông số máy), cảm giác nút, âm thanh, chỗ kẹt.
2. Khu vui chơi hư cấu (trường bắn, sơn màu bốn người, đường đua, bãi tập), rồi trò câu cá.
3. Công việc theo từng nhân vật, chương 4 và 5, bốn kết thúc.
4. Mười xe ưu tiên còn lại, showroom, gara độ xe. Hiện chỉ có hai xe lái được.
5. Phản chiếu mặt đường ướt và nước (phase 8, 9).

## 7. Những thứ người dùng chưa xác nhận

Xem `CLAUDE.md` mục 3: tỷ lệ 1:1, vị trí minimap trên điện thoại, bản Windows, mức texture.
