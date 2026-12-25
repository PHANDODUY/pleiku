# PLEIKU – PHỐ NÚI STORIES

Game nhập vai thế giới mở 3D lấy bối cảnh Pleiku, Gia Lai, dựng trên dữ liệu bản đồ thật. Nền tảng chơi chính là điện thoại.

Bắt đầu phiên mới thì đọc theo thứ tự:

1. `CLAUDE.md` (tệp này): yêu cầu gốc, quy tắc, những điều không được tự đổi.
2. `HANDOFF.md`: trạng thái hiện tại, lỗi còn tồn tại, bước tiếp theo.
3. `PROGRESS.md`: tiến độ từng mục.
4. `ARCHITECTURE.md`: cấu trúc mã, định dạng dữ liệu, nguồn và giấy phép.

Khi các yêu cầu mâu thuẫn nhau, tin nhắn mới hơn của người dùng (mục 5) được ưu tiên hơn bản yêu cầu gốc (mục 6).

## 1. Quy tắc bắt buộc

Từ yêu cầu gốc và các tin nhắn của người dùng:

- **Không tuyên bố tính năng hoàn thành khi chưa kiểm thử.** Chỉ ghi "Xong" trong `PROGRESS.md` khi có lệnh hoặc bài kiểm tra đã chạy thật.
- **Không giả lập việc đã tải dữ liệu bản đồ.** Dữ liệu suy đoán phải ghi rõ là suy đoán.
- **Chỉ dùng tài nguyên có quyền sử dụng phù hợp.** Ghi nguồn và giấy phép vào `ARCHITECTURE.md` ngay khi thêm.
- **Thiếu Unreal Engine hoặc tài nguyên nào thì báo rõ**, rồi làm phần làm được.
- **Ưu tiên bản chơi được.** Không dừng ở tài liệu thiết kế hoặc giao diện menu.
- **Không tự ý giảm phạm vi hoặc đơn giản hóa yêu cầu.** Không làm lại phần đã xong.
- **Làm xong phần nào thì commit và push phần đó lên GitHub** (repo này). Cập nhật `PROGRESS.md` và `HANDOFF.md` sau mỗi giai đoạn lớn.
- **Điện thoại là nền tảng chính.** Nút bấm gọn, dễ, rõ, tối ưu như game hành động.
- Địa danh chưa chắc vị trí phải được đánh dấu để xác minh. Hiện có ba nơi: Núi Đá, Đồi Thông, Đồi cỏ hồng Glar.
- Giao diện và hội thoại bằng tiếng Việt có dấu.
- Nhân vật, cốt truyện, giao diện và tài nguyên đồ họa đều nguyên bản. GTA VI chỉ là mốc tham khảo về chất lượng, không lấy tài nguyên từ đó.
- Kiến trúc và cảnh quan phải ra Pleiku, không thành thành phố kiểu Mỹ hay châu Âu.
- Không đụng tới repo `tinhoc10` của người dùng.

Claude đặt thêm: ảnh người dùng gửi chỉ để tham khảo khi dựng nhân vật. Không dán ảnh lên mô hình, không chỉnh sửa ảnh, không đưa ảnh vào repo (repo này đang công khai), vào game hay bản phát hành. Bốn nhân vật là nam giới trưởng thành, vẽ theo phong cách game.

Trả lời người dùng bằng tiếng Việt, ngắn gọn, ít thuật ngữ.

## 2. Những yêu cầu không được tự ý thay đổi

| Hạng mục | Nội dung cố định | Mục trong bản gốc |
|---|---|---|
| Tên game | PLEIKU – PHỐ NÚI STORIES | đầu bản gốc |
| Thể loại, góc nhìn | Open World, RPG, Adventure, Life Simulation; góc nhìn thứ ba, chuyển được sang thứ nhất | 1 |
| Bản đồ | Dữ liệu thật (OpenStreetMap, DEM), giữ đúng vị trí và hướng giữa các địa điểm | 2 |
| Địa điểm bắt buộc | Quảng trường Đại Đoàn Kết, Biển Hồ T'Nưng, Núi Đá, Đồi Thông, Biển Hồ Chè, Chùa Minh Thành, trung tâm thành phố, vùng ngoại ô mở rộng | 2 |
| Bốn nhân vật | Bảng bên dưới | 3 |
| Chuyển nhân vật | Menu tròn; camera bay lên rồi hạ xuống nhân vật mới; ba người còn lại sinh hoạt độc lập và gọi điện rủ được | 4 |
| Thời gian, thời tiết | 8 mốc giờ, 9 kiểu thời tiết; ảnh hưởng độ bám đường, tầm nhìn, trang phục, NPC | 6 |
| Xe, giao thông | 9 loại xe; giao thông Việt Nam: đa số xe máy, mũ bảo hiểm, đi bên phải | 7 |
| Chỉ số | Máu, thể lực, đói, khát, năng lượng, tiền VNĐ, lái xe, giao tiếp, thân thiết, danh tiếng | 8 |
| Cốt truyện | THANH XUÂN PHỐ NÚI: gặp lại ở Quảng trường, máy ảnh cũ ở Núi Đá, nhiều lựa chọn, nhiều kết thúc | 9 |
| Sáu nhiệm vụ đầu | Anh Em Hội Ngộ, Cà Phê Sáng, Chiều Biển Hồ, Bí Mật Núi Đá, Một Đêm Đồi Thông, Đồng Tiền Đầu Tiên | 10 |
| Điện thoại trong game | 12 ứng dụng, nhóm chat "Anh Em Phố Núi" | 11 |
| Main Menu | Chơi mới, Tiếp tục, Chọn nhân vật, Khám phá tự do, Cài đặt, Thoát game; nền là camera bay qua Biển Hồ, Đồi Thông, trung tâm và bốn bạn cạnh xe máy ngắm hoàng hôn | 12 |
| Phím trên PC | Đúng bộ phím ở mục 13 | 13 |
| Giai đoạn | Prototype → Playable Demo → Open World → Polish | 14 |

| Nhân vật | Vai trò | Trang phục | Kỹ năng | Màu | Trường cũ | Ảnh tham chiếu |
|---|---|---|---|---|---|---|
| Tienno | The Leader | Áo thun đen, quần cargo, sneaker | Phản xạ nhanh khi lái xe | Đỏ | THPT Chuyên Hùng Vương | Lần gửi 1, người bên phải |
| Duyno | The Speedster | Áo khoác racing, quần jeans | Xe máy và drift | Xanh dương | THPT Chuyên Hùng Vương | Lần gửi 1, người bên trái |
| Duccong | The Strategist | Áo sơ mi hoặc hoodie tối màu | Thương lượng, sửa chữa, kinh doanh | Xanh lá | THPT Pleiku | Lần gửi 2, người bên trái |
| Rom (Ròm) | The Explorer | Áo khoác rộng, balo, giày trekking | Leo núi, chạy bền, tìm địa điểm bí mật | Vàng | THPT Chuyên Hùng Vương | Lần gửi 2, người bên phải |

## 3. Chỗ đang khác yêu cầu gốc

Các dòng ghi "chưa hỏi" chưa phải là chốt. Báo cho người dùng khi làm tới phần đó, họ đổi ý thì theo họ.

| Yêu cầu gốc | Đang làm hoặc dự kiến | Lý do | Người dùng đã đồng ý? |
|---|---|---|---|
| Nền tảng chính: PC | Điện thoại | Người dùng yêu cầu (mục 5, tin 1) | Có |
| Engine ưu tiên: Unreal Engine 5, C++ kết hợp Blueprint | Bản chơi được làm bằng web (three.js r170, WebGL2). Bản Unreal là mã nguồn và dữ liệu, chưa biên dịch | Container không có Unreal, không có GPU; mã nguồn Unreal trên GitHub trả lỗi 403 | Có: mục 5, tin 13 (giữ three.js) |
| Có thể thu nhỏ khoảng cách | Giữ tỷ lệ 1:1 | Hiểu theo tin "làm bản đồ giống trên maps nè"; link đi kèm chưa mở được | Chưa hỏi |
| Mini map góc dưới bên trái | Trên cảm ứng: góc trên bên trái. Trên PC: góc dưới bên trái như yêu cầu | Góc dưới trái trên điện thoại là chỗ của cần xoay di chuyển | Chưa hỏi |
| Photorealistic, Nanite, Lumen, texture 2K–4K, ray tracing | Vật liệu và cây quét thật (texture 512 và 1K), lõi HDR tự viết. Không có ray tracing phần cứng | Trình duyệt không có các công nghệ này | Có một phần: người dùng chọn three.js; mức texture chưa hỏi |
| Phím E: tương tác | E và F cùng là lên xuống xe; xi nhan ở Z, X; Q bỏ trống | Chưa có hệ tương tác riêng; sẽ trả E về đúng nghĩa khi có | Chưa hỏi |
| Đóng gói bản Windows | Chưa có phương án | Cần máy Windows có Unreal | Chưa hỏi |

## 4. Công nghệ sử dụng

| Phần | Công nghệ |
|---|---|
| Dữ liệu bản đồ | Python 3.13, numpy, scipy, shapely, pyproj, rasterio, duckdb, pyarrow |
| Bản chơi trên điện thoại | JavaScript (ES module, không đóng gói), three.js trên WebGL2, WebAudio |
| Kiểm thử | Playwright và Chromium có sẵn trong container |
| Bản Unreal | Unreal Engine 5, C++ kết hợp Blueprint; lõi C++ thuần kiểm tra bằng g++ |

Phần nào đã có mã, phần nào chưa: xem `PROGRESS.md`.

Quy ước toạ độ: x là hướng đông, z là hướng nam, y là cao độ trừ 700 m, gốc là Quảng trường Đại Đoàn Kết, 1 đơn vị là 1 m.

## 5. Yêu cầu bổ sung sau bản gốc

Giờ Việt Nam, ngày 24/12/2026. Phần trong ngoặc kép là nguyên văn.

1. 14:27: "từ từ, tôi muốn chơi chính ở trên điện thoại nha, các nút bấm gọn gàng easy, optimize, clearly như các game hành động nha"
2. 14:31, kèm hai ảnh: "Trái là duyno phải là tieno nha"
3. 14:33, kèm hai ảnh: "Trái là duccong phải là ròm"
4. 14:43: "https://share.google/ocMcYepH4wWarF209 làm bản đồ giống trên maps nè,"
5. 14:48: tạo checkpoint gồm `CLAUDE.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `HANDOFF.md`, kiểm tra trạng thái thật trước khi ghi.
6. 15:00: "Tiếp tục triển khai dự án Pleiku – Phố Núi Stories từ đúng vị trí đã dừng. Không làm lại những phần đã hoàn thành. Không tự ý giảm phạm vi hoặc đơn giản hóa yêu cầu. Giữ nguyên toàn bộ mục tiêu và kế hoạch ban đầu. Tiếp tục xử lý các lỗi còn tồn tại và hoàn thành các công việc còn lại theo kế hoạch. Cập nhật PROGRESS.md và HANDOFF.md sau mỗi giai đoạn lớn để phục vụ những lần compact tiếp theo."
7. Sau đó: "tiếp tục dự án đi, làm xong cái nào lưu vào github cái đó để sau này dễ sửa". Repo dùng cho việc này là `PHANDODUY/pleiku`.
8. 15:15: "duyno, ròm, tienno là học THPT Chuyên Hùng Vương nha, Duccong học THPT Pleiku". Bốn nhân vật vẫn là người trưởng thành như yêu cầu gốc, nên trong truyện họ là cựu học sinh của hai trường này.
9. 15:20: "nhớ reasearch các địa điểm đó và làm y hệt details nhé. Thêm V7 coffee, Uories Coffee, Lalaland,... Net bảo an hồi xưa, cyber game,....". Dùng tên thật cho các quán người dùng nêu; chữ biển hiệu tự vẽ, không chép logo.

10. Sau 15:30: "ê đồ họa như này chưa ổn, đẹp và thật hơn nữa đi nha".
11. Ngay sau đó, bản yêu cầu nâng cấp toàn diện đồ họa, nguyên văn ở `docs/YEU_CAU_DO_HOA.md`. **Đọc tệp này trước khi làm bất cứ việc gì về hình ảnh.** Điểm chính:
    - Tạm dừng gameplay mới, dồn 100% vào đồ họa. Giữ nguyên bản đồ, gameplay, nhân vật và chức năng đang có.
    - Mốc tham khảo: GTA V bản PC ở mức Very High.
    - Phase 1 trước, trên khu mẫu 300 × 300 m quanh Quảng trường, rồi mới áp ra toàn bản đồ.
    - Dùng vật liệu và mô hình thật có giấy phép (Poly Haven, ambientCG). Thiếu gì phải báo, không coi hình tạm là sản phẩm cuối.
    - Bắt buộc chụp ảnh trước và sau ở 8 vị trí cố định (`docs/so_sanh/`).
    - Mặc định vào game lúc 16:45. Có menu cài đặt đồ họa và bảng F3 chạy thật.
12. Hỏi game dùng engine gì, thư viện gì, pipeline nào, model và texture lấy từ đâu; đã báo cáo.
13. Trả lời "Làm tiếp three.js" khi được hỏi giữ three.js hay chuyển sang Unreal.
14. Ngay sau đó, bản yêu cầu **GRAPHICS OVERHAUL V2 – REALISTIC PLEIKU**, nguyên văn ở `docs/YEU_CAU_DO_HOA_V2.md`. **Đọc tệp này trước khi làm bất cứ việc gì về hình ảnh.** Điểm chính:
    - Giữ three.js r170 và WebGL2, làm tiếp trên nhánh `claude/pho-nui-stories`, không khởi tạo lại dự án.
    - 13 phase (0–12), tiến độ ghi ở `GRAPHICS_ROADMAP.md`. Lượt đầu: phase 0, hệ thống asset, cây Poly Haven, cỏ 3D, terrain, một khu phố mẫu, ảnh trước và sau.
    - **Chỉ commit bản đã kiểm tra chạy được.** Bản checkout sạch phải có đủ dữ liệu, không phụ thuộc thư mục tạm.
    - Một asset lỗi thì game vẫn phải khởi động được.
    - Không giả lập nút Ray Tracing. Không tuyên bố FPS khi chưa đo.
15. Tiếp theo, yêu cầu **tìm và tích hợp tài nguyên**, nguyên văn ở `docs/YEU_CAU_TAI_NGUYEN.md`, làm gộp với lượt đầu của V2. Điểm chính:
    - Tự tìm, kiểm tra giấy phép, tải, tối ưu, tích hợp. Không cần chờ xác nhận từng tài nguyên miễn phí có giấy phép rõ ràng.
    - Không mua, không vượt đăng nhập; thứ gì cần tài khoản thì ghi vào danh sách bổ sung sau.
    - Phải có: `ASSET_LICENSES.md`, `RESOURCE_REPORT.md` (phân biệt FOUND, DOWNLOADED, VALIDATED, OPTIMIZED, INTEGRATED, RENDER VERIFIED), `tools/`, `web/asset-viewer.html`.
    - Không commit tệp vượt giới hạn GitHub.
16. 17:55: bổ sung **hệ thống phương tiện** (xe máy, ô tô, vật lý, âm thanh, biển số 81, showroom, gara độ xe, xe riêng của bốn nhân vật, giao thông), nguyên văn ở `docs/YEU_CAU_PHUONG_TIEN.md`. **Đọc tệp này trước khi làm bất cứ việc gì về xe.** Điểm chính:
    - Không làm gián đoạn việc đang triển khai, không xóa chức năng hiện có.
    - Trước tiên hoàn thiện một chiếc Air Blade và một chiếc CR-V lái được, đẹp, đúng tỷ lệ, có animation, vật lý, vật liệu; xong hai xe mẫu mới nhân rộng (12 xe ưu tiên ở mục 16 của yêu cầu).
    - Không dùng một mẫu đổi màu để đại diện nhiều dòng xe. Không dùng mẫu hình hộp sơ sài.
    - Thương hiệu, logo, thiết kế thực tế chỉ dùng khi có quyền; không có thì dựng xe nguyên bản cùng phân khúc. Không bịa thông số.
    - Danh sách và trạng thái: `VEHICLE_ROADMAP.md`, dữ liệu ở `web/data/vehicles/`, công cụ `tools/vehicle_registry.py`.
    - Thiết bị tối thiểu: iPhone 15 (A16 Bionic).

17. 20:57, kèm một ảnh chụp màn hình video của một game lái xe ở Quảng trường Quách Thị Trang (ảnh chỉ để tham khảo, không đưa vào repo): "đồ hoạ vẫn chưa ổn, ít nhất phải được như này chứ". Mốc đo từ ảnh, dùng để so mỗi lần sửa hình:
    - Độ sáng trung bình cả khung 124/255 (phân vị 5: 39, 95: 208), bão hòa 0,14. Bản lúc đó của game: 75, bão hòa 0,30.
    - Mặt đường 83 đến 102, bão hòa 0,09. Cây 101, bão hòa 0,18; tán xòe hình ô, thấy cành. Nhà trắng, kem, vàng nhạt, nhiều cửa sổ và ban công. Trời 169.
    - Có xe máy, người đi bộ, xe đậu. Bóng dưới gầm xe đậm và mềm. Đồng hồ tốc độ tròn, tên khu và tên đường ở góc trên trái.

18. (24/12/2026, khoảng 24 giờ, giờ Việt Nam) "làm tiếp đi": tiếp tục yêu cầu ở tin 17. Đã làm: hàng rào cây thật, hồ, cỏ, thông, mây; dựng Quảng trường Đại Đoàn Kết và tháp vòng xoay Phù Đổng.

19. (25/12/2026, giờ Việt Nam) **GAMEPLAY EXPANSION V4**, nguyên văn ở `docs/YEU_CAU_GAMEPLAY_V4.md`. **Đọc tệp này trước khi làm nút bấm, xe, hành động, vũ khí, túi đồ, điện thoại, truy nã.** Điểm chính:
    - Giữ nguyên bản đồ, nhân vật, địa danh, đồ họa, GPS và chức năng đang có. three.js r170, WebGL2, iPhone 15 trở lên, tiếng Việt.
    - HUD kiểu game hành động: icon SVG, nút tròn nền đen bán trong suốt, vùng chạm từ 44 px, đổi nút theo trạng thái, tùy chỉnh vị trí, cỡ, độ mờ.
    - Mỗi hành động phải có animation thật, đạo cụ 3D, đủ ba đoạn bắt đầu, đang làm, kết thúc. Hút thuốc không cộng chỉ số; say thì không lái được xe; có công tắc tắt nội dung người lớn.
    - Nhạc chỉ phát từ tệp do người dùng cung cấp. Vũ khí, đội tuần tra, trường bắn đều hư cấu; không bạo lực quá mức.
20. Ngay sau đó, **cốt truyện chính thức "PLEIKU – NHỮNG NGÀY KHÔNG QUÊN"**, nguyên văn ở `docs/YEU_CAU_COT_TRUYEN.md`: 5 chương, 15 nhiệm vụ, 4 kết thúc, Mission Manager riêng (checkpoint, bỏ qua cutscene, chơi lại). Bản này thay cho sáu nhiệm vụ đầu ở mục 10 của bản gốc; nhóm chat tên "4 THẰNG PHỐ NÚI".

## 6. Nguyên văn yêu cầu gốc

Người dùng gửi lúc 14:22 ngày 24/12/2026.

````text
Hãy đóng vai một đội ngũ phát triển game AAA chuyên nghiệp, bao gồm
Game Director, Unreal Engine Developer, Environment Artist,
3D Character Artist, Game Designer và chuyên gia GIS.

Hãy xây dựng một tựa game nhập vai thế giới mở 3D mang tên:

PLEIKU – PHỐ NÚI STORIES

Một trò chơi mô phỏng cuộc sống, khám phá, phiêu lưu và tình bạn
tại thành phố Pleiku, tỉnh Gia Lai, Việt Nam.

==================================================
1. TỔNG QUAN GAME
==================================================

- Thể loại: Open World, RPG, Adventure, Life Simulation.
- Góc nhìn thứ ba (Third Person).
- Cho phép chuyển sang góc nhìn thứ nhất.
- Nền tảng chính: PC.
- Engine ưu tiên: Unreal Engine 5.
- Ngôn ngữ giao diện và hội thoại: Tiếng Việt.
- Phong cách đồ họa: Photorealistic, Cinematic, AAA.
- Lấy cảm hứng từ chất lượng hình ảnh, ánh sáng, độ chi tiết
  và sự sống động của thế giới mở trong GTA VI.
- Xây dựng toàn bộ bản sắc, nhân vật, cốt truyện, giao diện
  và tài nguyên đồ họa nguyên bản.
- Người chơi được tự do khám phá và lựa chọn cách sống.
- Có 4 nhân vật chính có thể chuyển đổi trong quá trình chơi.

==================================================
2. BẢN ĐỒ PLEIKU DỰA TRÊN ĐỊA LÝ THỰC TẾ
==================================================

Sử dụng dữ liệu bản đồ và địa hình thực tế để tái hiện Pleiku.

- OpenStreetMap để lấy mạng lưới đường phố, công trình,
  vòng xoay, hồ nước và khu dân cư.
- Dữ liệu DEM để tái tạo cao độ, đồi núi và độ dốc.
- Sử dụng ảnh tham khảo và dữ liệu GIS có giấy phép phù hợp.
- Đối chiếu vị trí các địa danh với bản đồ thực tế.
- Giữ đúng tương quan vị trí và hướng di chuyển giữa các địa điểm.
- Những địa danh chưa xác định chính xác cần được đánh dấu
  để xác minh trước khi dựng mô hình chi tiết.
- Sử dụng World Partition để tải bản đồ theo khu vực.
- Có thể thu nhỏ khoảng cách hợp lý để gameplay hấp dẫn hơn.

Các địa điểm bắt buộc:

01. QUẢNG TRƯỜNG ĐẠI ĐOÀN KẾT
- Tượng đài Bác Hồ.
- Quảng trường rộng lớn.
- Cây xanh, ghế đá, đèn đường.
- Người dân đi bộ, tập thể dục.
- Các nhóm bạn trẻ tụ tập vào buổi tối.
- Xe máy, hàng quán và hoạt động đường phố.

02. BIỂN HỒ T'NƯNG
- Mặt hồ xanh rộng lớn.
- Sóng nước và phản chiếu ánh sáng chân thực.
- Con đường dẫn vào Biển Hồ.
- Hàng cây, lan can, điểm ngắm cảnh.
- Sương mù buổi sáng.
- Hoàng hôn màu cam tím phản chiếu trên mặt nước.

03. NÚI ĐÁ
- Địa hình đá tự nhiên chi tiết.
- Những con đường đất đỏ.
- Các vị trí leo núi và ngắm cảnh.
- Điểm tụ tập của nhóm bạn.
- Có thể ngắm toàn cảnh thành phố về đêm nếu địa hình cho phép.

04. ĐỒI THÔNG
- Rừng thông cao, dày đặc.
- Ánh nắng xuyên qua tán cây.
- Lá thông phủ mặt đất.
- Đường mòn quanh co.
- Sương mù nhẹ và gió thổi.
- Khu vực cắm trại, chụp ảnh, khám phá.

05. BIỂN HỒ CHÈ
- Đồi chè xanh trải dài.
- Hàng thông trăm tuổi.
- Đường đi giữa các đồi chè.
- Người dân làm việc vào sáng sớm.
- Khung cảnh bình minh điện ảnh.

06. CHÙA MINH THÀNH
- Kiến trúc đặc trưng.
- Tháp, hồ nước, sân chùa và cây xanh.
- Không gian yên tĩnh, trang nghiêm.

07. TRUNG TÂM THÀNH PHỐ PLEIKU
- Đường Hùng Vương.
- Đường Trần Phú.
- Đường Phan Đình Phùng.
- Đường Nguyễn Tất Thành.
- Đường Lê Lợi.
- Các vòng xoay và giao lộ thực tế.
- Chợ Pleiku.
- Chợ đêm.
- Sân vận động Pleiku.
- Các quán cà phê, quán ăn và cửa hàng.

08. KHU VỰC NGOẠI Ô VÀ ĐỊA ĐIỂM MỞ RỘNG
- Núi lửa Chư Đăng Ya.
- Đồi cỏ hồng Glar.
- Đồi cà phê.
- Vườn tiêu.
- Những con đường đất đỏ bazan.
- Làng quê và cảnh quan đặc trưng Tây Nguyên.

==================================================
3. BỐN NHÂN VẬT CHÍNH
==================================================

Xây dựng 4 nhân vật nam trưởng thành, là một nhóm bạn thân
sống tại Pleiku. Mỗi người có ngoại hình, tính cách, phương tiện,
nhà riêng, kỹ năng và câu chuyện cá nhân khác nhau.

TIENNO – THE LEADER
- Nhân vật trung tâm của nhóm.
- Tính cách điềm tĩnh, quyết đoán, có tố chất lãnh đạo.
- Phong cách streetwear hiện đại.
- Áo thun đen, quần cargo, sneaker.
- Kỹ năng đặc biệt: phản xạ nhanh khi lái xe.
- Màu đại diện: Đỏ.
- Sở thích: xe cộ, khám phá, tụ tập bạn bè.

DUYNO – THE SPEEDSTER
- Vui tính, năng động, thích tốc độ.
- Phong cách thể thao cá tính.
- Áo khoác racing, quần jeans.
- Kỹ năng đặc biệt: điều khiển xe máy và drift.
- Màu đại diện: Xanh dương.
- Thường xuất hiện tại các quán cà phê và gara.

DUCCONG – THE STRATEGIST
- Thông minh, thực tế, giỏi công nghệ và kinh doanh.
- Phong cách đơn giản, lịch sự.
- Áo sơ mi hoặc hoodie tối màu.
- Kỹ năng đặc biệt: thương lượng, sửa chữa và kinh doanh.
- Màu đại diện: Xanh lá.
- Có khả năng mở khóa các nhiệm vụ kinh tế đặc biệt.

ROM – THE EXPLORER
- Hài hước, tự do, thích phiêu lưu.
- Phong cách bụi bặm, outdoor.
- Áo khoác rộng, balo, giày trekking.
- Kỹ năng đặc biệt: leo núi, chạy bền, tìm địa điểm bí mật.
- Màu đại diện: Vàng.
- Thích khám phá Núi Đá, Đồi Thông và các khu vực ngoại ô.

Yêu cầu nhân vật:
- Mô hình người có tỷ lệ cơ thể chân thực.
- Biểu cảm khuôn mặt tự nhiên.
- Tóc và quần áo có chuyển động vật lý.
- Có animation đi, chạy, nhảy, ngồi, leo trèo, lái xe.
- Có thể thay đổi trang phục và kiểu tóc.
- Có thể sử dụng ảnh tham chiếu do người dùng cung cấp sau này
  để cá nhân hóa ngoại hình.

==================================================
4. HỆ THỐNG CHUYỂN ĐỔI NHÂN VẬT
==================================================

- Nhấn giữ phím TAB để mở menu lựa chọn 4 nhân vật.
- Thiết kế menu hình tròn mang phong cách riêng của game.
- Khi lựa chọn nhân vật, camera bay lên khỏi thành phố,
  di chuyển đến vị trí mới rồi hạ xuống nhân vật được chọn.
- Mỗi nhân vật vẫn sinh hoạt độc lập khi không được điều khiển.

Ví dụ:
- Tienno đang uống cà phê tại trung tâm.
- Duyno đang sửa xe tại gara.
- Duccong đang làm việc tại cửa hàng.
- Rom đang ngắm cảnh tại Đồi Thông.

Có thể gọi điện cho ba nhân vật còn lại để cùng đi chơi,
khám phá bản đồ hoặc thực hiện nhiệm vụ nhóm.

==================================================
5. ĐỒ HỌA AAA VÀ MÔI TRƯỜNG
==================================================

Mục tiêu tạo cảm giác như đang thực sự sống tại Pleiku.

Sử dụng các công nghệ phù hợp của Unreal Engine 5:
- Nanite.
- Lumen Global Illumination.
- Virtual Shadow Maps.
- Volumetric Fog.
- Volumetric Clouds.
- Niagara.
- PBR Materials.
- Procedural Content Generation.
- High-resolution textures 2K–4K.
- Ray Tracing tùy cấu hình.

Chi tiết môi trường:
- Mặt đường nhựa có vết nứt và ổ gà.
- Vỉa hè, cột điện, dây điện đặc trưng Việt Nam.
- Nhà phố, mái tôn, ban công, biển hiệu tiếng Việt.
- Đất đỏ bazan bám vào bánh xe.
- Cây xanh lay động theo gió.
- Quần áo phơi trước nhà.
- Quán cà phê có bàn ghế và khách ngồi.
- Ánh đèn xe phản chiếu trên mặt đường sau mưa.
- Khói từ các quán ăn ven đường.
- Bóng đổ mềm và ánh sáng tự nhiên.
- Bầu trời Tây Nguyên rộng lớn.

Không tạo thành phố mang kiến trúc Mỹ hoặc châu Âu.
Phải giữ được bản sắc đô thị và thiên nhiên của Pleiku.

==================================================
6. HỆ THỐNG THỜI GIAN VÀ THỜI TIẾT
==================================================

Có chu kỳ ngày đêm và thời tiết động.

05:00 – Bình minh, sương mù, đường phố vắng.
07:00 – Người dân đi học, đi làm, ăn sáng.
12:00 – Nắng mạnh, đường phố sáng rõ.
16:00 – Nắng chiều, mây chuyển động.
17:30 – Hoàng hôn cam tím.
19:00 – Đèn đường và cửa hàng sáng lên.
22:00 – Các nhóm bạn tụ tập, quán ăn đêm.
02:00 – Thành phố yên tĩnh.

Các kiểu thời tiết:
- Nắng nhẹ.
- Nắng gắt.
- Trời nhiều mây.
- Sương mù.
- Mưa phùn.
- Mưa lớn Tây Nguyên.
- Giông sét.
- Cầu vồng sau mưa.
- Mùa hoa dã quỳ.

Thời tiết ảnh hưởng đến độ bám đường, tầm nhìn,
trang phục và hành vi của NPC.

==================================================
7. PHƯƠNG TIỆN VÀ GIAO THÔNG
==================================================

Cho phép người chơi sử dụng:
- Xe máy số.
- Xe tay ga.
- Xe côn tay.
- Xe mô tô phân khối lớn.
- Xe đạp.
- Ô tô sedan.
- SUV.
- Xe bán tải.
- Xe thể thao.

Các phương tiện có:
- Hệ thống vật lý lái xe chân thực.
- Đồng hồ tốc độ.
- Đèn pha, xi nhan và đèn phanh.
- Mức nhiên liệu.
- Hư hỏng và sửa chữa.
- Tùy chỉnh màu sơn, mâm xe và phụ kiện.
- Vết bùn đất sau khi đi đường đất.
- Camera góc nhìn thứ nhất và thứ ba.

Giao thông mô phỏng Việt Nam:
- Xe máy chiếm đa số.
- Người dân đội mũ bảo hiểm.
- Di chuyển bên phải đường.
- Có đèn giao thông và vòng xoay.
- Xe cộ thay đổi mật độ theo thời gian.
- NPC biết tránh vật cản và phản ứng với người chơi.

==================================================
8. GAMEPLAY NHẬP VAI
==================================================

Người chơi có thể:
- Đi bộ khám phá thành phố.
- Lái xe đi phượt cùng bạn bè.
- Uống cà phê.
- Ăn phở khô Gia Lai.
- Ăn bún cua thối.
- Ăn cơm lam, gà nướng.
- Cắm trại tại Đồi Thông.
- Ngắm hoàng hôn tại Biển Hồ.
- Leo Núi Đá.
- Chụp ảnh và quay video trong game.
- Đá bóng.
- Tập gym.
- Mua quần áo.
- Cắt tóc.
- Mua xe, mua nhà.
- Làm việc kiếm tiền.
- Mở quán cà phê.
- Kinh doanh gara.
- Giao hàng.
- Kết bạn với NPC.
- Thực hiện các nhiệm vụ bí mật.

Chỉ số nhân vật:
- Máu.
- Thể lực.
- Đói.
- Khát.
- Năng lượng.
- Tiền VNĐ.
- Kỹ năng lái xe.
- Kỹ năng giao tiếp.
- Mức độ thân thiết giữa các nhân vật.
- Danh tiếng tại thành phố.

==================================================
9. CỐT TRUYỆN CHÍNH
==================================================

Tên cốt truyện: THANH XUÂN PHỐ NÚI

Tienno, Duyno, Duccong và Rom là bốn người bạn thân
cùng lớn lên tại Pleiku.

Sau một khoảng thời gian mỗi người theo đuổi một cuộc sống
riêng, cả bốn gặp lại nhau tại Quảng trường Đại Đoàn Kết.

Họ quyết định cùng nhau khám phá lại thành phố,
tìm kiếm những địa điểm gắn với tuổi trẻ và xây dựng
sự nghiệp riêng trên chính quê hương mình.

Trong một chuyến đi đến Núi Đá, cả nhóm phát hiện
một chiếc máy ảnh cũ chứa những bức ảnh bí ẩn về Pleiku.

Từ đó mở ra hành trình khám phá những địa điểm bị lãng quên,
những bí mật của thành phố và câu chuyện về tình bạn.

Có nhiều lựa chọn hội thoại và nhiều kết thúc khác nhau.

==================================================
10. CÁC NHIỆM VỤ ĐẦU TIÊN
==================================================

Mission 01 – Anh Em Hội Ngộ
- Điều khiển Tienno thức dậy tại nhà.
- Nhận tin nhắn trong nhóm chat.
- Lấy xe máy.
- Di chuyển đến Quảng trường Đại Đoàn Kết.
- Gặp Duyno, Duccong và Rom.

Mission 02 – Cà Phê Sáng
- Cùng nhóm bạn đến quán cà phê.
- Làm quen hệ thống hội thoại.
- Mở khóa điện thoại và bản đồ.

Mission 03 – Chiều Biển Hồ
- Cả nhóm chạy xe đến Biển Hồ.
- Khám phá cảnh quan.
- Chụp ảnh hoàng hôn.
- Mở khóa chế độ Photo Mode.

Mission 04 – Bí Mật Núi Đá
- Leo lên Núi Đá.
- Tìm chiếc máy ảnh cũ.
- Mở khóa cốt truyện bí ẩn.

Mission 05 – Một Đêm Đồi Thông
- Chuẩn bị đồ cắm trại.
- Dựng lều.
- Trò chuyện cùng nhóm bạn.
- Khám phá một con đường bí mật.

Mission 06 – Đồng Tiền Đầu Tiên
- Tìm việc làm.
- Kiếm tiền mua phương tiện.
- Mở khóa hệ thống kinh doanh.

==================================================
11. ĐIỆN THOẠI TRONG GAME
==================================================

Nhấn phím P để mở smartphone ảo.

Các ứng dụng:
- Bản đồ GPS.
- Danh bạ.
- Tin nhắn.
- Nhóm chat "Anh Em Phố Núi".
- Camera.
- Thư viện ảnh.
- Ngân hàng.
- Thời tiết.
- Mua bán xe.
- Bất động sản.
- Mạng xã hội hư cấu.
- Danh sách nhiệm vụ.

NPC và các nhân vật chính có thể chủ động nhắn tin,
gọi điện và mời người chơi tham gia hoạt động.

Hội thoại tự nhiên, vui vẻ, mang phong cách giới trẻ Việt Nam.

==================================================
12. GIAO DIỆN GAME
==================================================

Thiết kế UI/UX hiện đại, tối giản, điện ảnh.

- Mini map ở góc dưới bên trái.
- Thanh máu và thể lực.
- Tiền hiển thị bằng VNĐ.
- Tên địa điểm xuất hiện khi đến khu vực mới.
- Đồng hồ tốc độ khi lái xe.
- GPS hướng dẫn đường đi.
- Menu bản đồ toàn màn hình.
- Hệ thống đánh dấu địa điểm.
- Menu lựa chọn nhân vật.
- Giao diện sử dụng tiếng Việt có dấu.

Main Menu:
- Chơi mới.
- Tiếp tục.
- Chọn nhân vật.
- Khám phá tự do.
- Cài đặt.
- Thoát game.

Background Main Menu là cảnh camera điện ảnh bay qua
Biển Hồ, Đồi Thông, trung tâm Pleiku và cảnh bốn người bạn
đứng cạnh xe máy ngắm hoàng hôn.

==================================================
13. ĐIỀU KHIỂN
==================================================

WASD: Di chuyển.
Mouse: Xoay camera.
Shift: Chạy nhanh.
Space: Nhảy / Phanh tay khi lái xe.
E: Tương tác.
F: Lên xuống xe.
M: Bản đồ.
P: Điện thoại.
TAB: Chuyển nhân vật.
C: Đổi góc nhìn.
H: Còi xe.
L: Bật đèn xe.
V: Chế độ chụp ảnh.
ESC: Tạm dừng.

==================================================
14. YÊU CẦU TRIỂN KHAI
==================================================

Hãy trực tiếp xây dựng game có thể chơi được.

Chia dự án thành các giai đoạn:

Giai đoạn 1 – Prototype
- Tạo project Unreal Engine 5.
- Tạo địa hình và đường phố từ dữ liệu bản đồ.
- Tạo khu vực Quảng trường Đại Đoàn Kết.
- Tạo nhân vật Tienno.
- Camera góc nhìn thứ ba.
- Di chuyển, chạy, nhảy và lái xe máy.
- Ánh sáng, cây xanh và chu kỳ ngày đêm.

Giai đoạn 2 – Playable Demo
- Thêm Duyno, Duccong và Rom.
- Chuyển đổi nhân vật.
- Thêm Biển Hồ, Núi Đá và Đồi Thông.
- Giao thông và NPC.
- Mini map và GPS.
- Nhiệm vụ đầu tiên.

Giai đoạn 3 – Open World
- Mở rộng bản đồ Pleiku.
- Hệ thống kinh tế.
- Điện thoại.
- Cửa hàng.
- Nhiệm vụ chính và phụ.
- Tùy chỉnh nhân vật.
- Lưu và tải game.

Giai đoạn 4 – Polish
- Nâng cấp đồ họa.
- Tối ưu FPS.
- Cải thiện animation và vật lý.
- Hoàn thiện cinematic.
- Kiểm thử và đóng gói bản Windows.

Ưu tiên tạo phiên bản có thể chơi thực tế ngay từ giai đoạn đầu.
Không dừng ở tài liệu thiết kế hoặc giao diện menu.

Kiểm tra môi trường phát triển trước khi bắt đầu.
Nếu thiếu Unreal Engine hoặc tài nguyên cần thiết, hãy thông báo
rõ và triển khai những thành phần có thể thực hiện được.

Tổ chức source code rõ ràng, có khả năng mở rộng.
Sử dụng C++ kết hợp Blueprint.
Chỉ sử dụng tài nguyên có quyền sử dụng phù hợp.
Không giả lập việc đã tải dữ liệu bản đồ khi chưa thực hiện.
Không tuyên bố tính năng hoàn thành khi chưa kiểm thử.

Mục tiêu cuối cùng là khiến người sinh sống tại Pleiku
có thể nhận ra thành phố của mình ngay khi bước vào game.
````
