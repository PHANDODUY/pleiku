# Yêu cầu Gameplay Expansion V4 (nguyên văn, 25/12/2026)

Tiếp tục phát triển dự án PLEIKU – PHỐ NÚI STORIES.

Đây là bản cập nhật lớn:

GAMEPLAY EXPANSION V4
THANH XUÂN PHỐ NÚI

Giữ nguyên bản đồ, nhân vật, địa danh, đồ họa, hệ thống GPS và các chức năng hiện có.

Engine: Three.js r170 + WebGL2.
Thiết bị mục tiêu: iPhone 15 trở lên.
Ngôn ngữ: Tiếng Việt.

Mục tiêu lần này là biến game thành một thế giới mở nhập vai thực sự, nơi người chơi có thể tự do làm nhiều hoạt động, tương tác và trải nghiệm cốt truyện.

Tất cả 4 nhân vật chính đều là người trưởng thành.

## 1. THIẾT KẾ LẠI HỆ THỐNG BUTTON MOBILE

Giao diện hiện tại có quá ít nút tương tác.

Thiết kế lại HUD theo phong cách game hành động thế giới mở chuyên nghiệp trên điện thoại.

Sử dụng icon SVG sắc nét, đồng bộ.
Nút hình tròn, nền đen bán trong suốt.
Có hiệu ứng khi nhấn, giữ và hồi chiêu.
Hỗ trợ cảm ứng đa điểm.
Kích thước vùng chạm tối thiểu 44x44 CSS pixel.
Không che khuất nhân vật.
Tôn trọng Safe Area của iPhone.

Không hiển thị mọi nút cùng lúc.
Thay đổi nút theo trạng thái nhân vật.

GÓC TRÊN BÊN TRÁI:
- Mini map.
- Thanh máu.
- Thanh thể lực.
- Thanh giáp.
- Tên khu vực.
- Thời gian.
- Thời tiết.
- GPS.
- Chỉ dẫn nhiệm vụ.

GÓC TRÊN BÊN PHẢI:
- Tiền VNĐ.
- Điện thoại.
- Túi đồ.
- Đổi camera.
- Menu tạm dừng.
- Vũ khí hiện tại.
- Số đạn.
- Mức truy nã trong game.

GÓC DƯỚI BÊN TRÁI:
- Joystick di chuyển.
- Chạy nhanh.
- Tự động chạy.
- Ngồi xổm.
- Chế độ đi bộ.
- Nút chuyển nhân vật.

GÓC DƯỚI BÊN PHẢI:
- Nhảy.
- Đấm.
- Đá.
- Phòng thủ.
- Ngắm.
- Bắn.
- Thay đạn.
- Tương tác.
- Lên xuống xe.
- Sử dụng kỹ năng.
- Menu hành động.
- Menu biểu cảm.

Cho phép tùy chỉnh:
- Vị trí từng button.
- Kích thước.
- Độ trong suốt.
- Độ nhạy camera.
- Độ nhạy ngắm.
- Khôi phục bố cục mặc định.

## 2. NÂNG CẤP ĐIỀU KHIỂN XE

Khi nhân vật lên xe, tự động chuyển HUD sang giao diện lái xe.

Bổ sung các nút:

- GA.
- PHANH.
- LÙI XE.
- PHANH TAY.
- CÒI.
- ĐÈN XE.
- XI NHAN TRÁI.
- XI NHAN PHẢI.
- ĐỔI CAMERA.
- NHÌN PHÍA SAU.
- XUỐNG XE.
- TẮT/MỞ ĐỘNG CƠ.
- MỞ CỐP.
- KHÓA XE.
- MỞ CỬA.
- MỜI BẠN LÊN XE.
- RESET XE KHI BỊ KẸT.

Ô TÔ:

Tạo hộp số tự động P, R, N, D.

- P: đỗ xe.
- R: lùi xe.
- N: số mo.
- D: tiến.

Có nút lùi xe riêng biệt.
Khi giữ nút lùi, xe giảm tốc về 0 trước, sau đó mới bắt đầu lùi.

Không bắt người chơi giữ nút phanh quá lâu để kích hoạt lùi xe.

Khi lùi xe:
- Đèn lùi sáng.
- Hiển thị camera phía sau nếu bật tùy chọn.
- Có thể đánh lái khi lùi.
- Tốc độ lùi được giới hạn hợp lý.

XE MÁY:

- Cho phép dắt lùi bằng chân khi xe đứng yên.
- Animation nhân vật chống chân và đẩy xe.
- Dựng chân chống.
- Nẹt ga khi đứng yên.
- Đội hoặc tháo mũ bảo hiểm.
- Mở cốp.
- Chở thêm một người.
- Tùy chọn chế độ biểu diễn xe trong khu vực riêng.

ĐỒNG HỒ XE:

- Tốc độ km/h.
- Vòng tua RPM.
- Nhiên liệu.
- Số hiện tại.
- Nhiệt độ động cơ.
- Tổng số kilomet.
- Tình trạng hư hỏng.
- Đèn báo xi nhan.
- Đèn pha.

## 3. ACTION WHEEL – VÒNG TRÒN HÀNH ĐỘNG

Tạo một nút ACTION riêng bên phải màn hình.

Nhấn giữ sẽ mở menu hình tròn gồm 8 nhóm hành động.
Vuốt ngón tay tới hành động cần chọn.
Thả tay để thực hiện.

Nhóm 1: Biểu cảm.
Nhóm 2: Ăn uống.
Nhóm 3: Nhạc cụ.
Nhóm 4: Hoạt động cá nhân.
Nhóm 5: Giao tiếp.
Nhóm 6: Tư thế.
Nhóm 7: Đồ vật.
Nhóm 8: Kỹ năng đặc biệt.

Cho phép ghim 4 hành động yêu thích để sử dụng nhanh.

Mỗi hành động phải có animation thực sự, đạo cụ 3D tương ứng và trạng thái bắt đầu, đang thực hiện, kết thúc.

Không chỉ hiển thị thông báo bằng chữ.

## 4. HỆ THỐNG EMOTE VÀ HÀNH ĐỘNG ĐỜI THƯỜNG

Bổ sung các hành động:

- Vẫy tay.
- Bắt tay.
- Khoác vai bạn bè.
- Đập tay.
- Ôm nhau.
- Cười lớn.
- Ngồi bệt.
- Ngồi xổm.
- Ngồi ghế.
- Ngồi vắt chân.
- Nằm nghỉ.
- Dựa tường.
- Dựa xe máy.
- Ngồi trên nắp capo.
- Chống nạnh.
- Khoanh tay.
- Đút tay túi quần.
- Xem đồng hồ.
- Bấm điện thoại.
- Gọi điện.
- Chụp ảnh selfie.
- Tạo dáng chụp ảnh.
- Nhảy vui.
- Chống đẩy.
- Hít đất.
- Tập thể dục.
- Uống cà phê.
- Uống nước.
- Ăn bánh mì.
- Ăn mì ly.
- Ăn phở khô.
- Cầm ô khi trời mưa.
- Mặc áo mưa.
- Rửa xe.
- Câu cá.
- Đánh đàn guitar.
- Huýt sáo.
- Ngắm cảnh.

HOẠT ĐỘNG DÀNH CHO NHÂN VẬT TRƯỞNG THÀNH:

- Hút thuốc lá.
- Hút thuốc lào.
- Ngồi uống bia cùng bạn bè.

Các hành động này có đạo cụ, animation tay, biểu cảm và hiệu ứng môi trường phù hợp.
Có thể hủy bất cứ lúc nào.

Không cộng máu, thể lực hoặc sức mạnh cho việc hút thuốc.
Không cho phép điều khiển xe khi nhân vật đang say.
Cho phép tắt nội dung người trưởng thành trong cài đặt.

## 5. GUITAR SYSTEM – HỆ THỐNG ĐÁNH ĐÀN

Nhân vật có thể mua guitar tại cửa hàng nhạc cụ.

Khi sử dụng:
- Lấy đàn từ túi đồ.
- Cầm đàn.
- Có thể ngồi hoặc đứng.
- Tay trái di chuyển trên cần đàn.
- Tay phải thực hiện animation gảy đàn.
- Các ngón tay có chuyển động.
- Camera chuyển sang góc nhìn điện ảnh nếu muốn.
- Bạn bè có thể ngồi xung quanh.
- NPC có thể dừng lại xem.

Có các chế độ:

- Đánh đàn tự do.
- Biểu diễn đường phố.
- Đánh đàn tại quán cà phê.
- Đánh đàn khi cắm trại.
- Biểu diễn cùng nhóm bạn.

Có thanh kỹ năng guitar từ cấp 1 đến 100.

Trước mắt hoàn thiện model, animation và tương tác.
Phần âm nhạc chỉ phát từ tài nguyên âm thanh có sẵn được người dùng cung cấp và có quyền sử dụng.
Không tự tải nhạc thương mại.

## 6. COMBAT SYSTEM – CHIẾN ĐẤU TRONG GAME

Xây dựng hệ thống chiến đấu góc nhìn thứ ba.

CẬN CHIẾN:

- Đấm trái.
- Đấm phải.
- Đá.
- Đỡ đòn.
- Né tránh.
- Combo.
- Khóa mục tiêu.
- Phản ứng khi trúng đòn.
- Ngã và đứng dậy.

HỆ THỐNG VŨ KHÍ HƯ CẤU:

- Tay không.
- Gậy thể thao.
- Súng lục.
- Súng ngắn.
- Súng trường.
- Súng bắn tỉa.
- Súng đồ chơi.
- Súng sơn.

Mỗi loại có:
- Model 3D nguyên bản.
- Animation cầm.
- Animation ngắm.
- Animation bắn.
- Animation thay đạn.
- Số đạn.
- Độ giật mô phỏng.
- Tầm hoạt động.
- Sát thương cân bằng theo gameplay.

BUTTON KHI CẦM SÚNG:

- AIM: ngắm.
- FIRE: bắn.
- RELOAD: thay đạn.
- COVER: nấp.
- CROUCH: ngồi.
- SWITCH: đổi vũ khí.
- HOLSTER: cất vũ khí.

Sử dụng Three.js Raycaster hoặc hệ thống raycast tối ưu để kiểm tra va chạm trong thế giới ảo.

Có crosshair, hit marker, muzzle flash, hiệu ứng va chạm và camera recoil nhẹ.

Không hiển thị bạo lực quá mức.

Tạo khu vực trường bắn và đấu trường hư cấu riêng.
Có chế độ đấu súng sơn giữa 4 người bạn.

## 7. WEAPON WHEEL – MENU VŨ KHÍ

Nhấn giữ icon vũ khí để hiển thị vòng tròn lựa chọn.

Các ô gồm:

- Tay không.
- Cận chiến.
- Súng lục.
- Súng trường.
- Vũ khí tầm xa.
- Vật phẩm hỗ trợ.
- Máy ảnh.
- Nhạc cụ.

Hiển thị:
- Tên vật phẩm.
- Icon.
- Số lượng.
- Độ bền.
- Thông tin kỹ năng.
- Số đạn nếu có.

Trong chơi đơn có thể làm chậm thời gian khi mở menu.
Multiplayer không được thay đổi thời gian toàn server.

## 8. CHARACTER SPECIAL SKILLS

Mỗi nhân vật có một kỹ năng chủ động riêng và các kỹ năng bị động.

TIENNO – PHẢN XẠ PHỐ NÚI

Kỹ năng chủ động: FOCUS

- Tăng khả năng kiểm soát phương tiện.
- Tăng độ chính xác khi ngắm trong game.
- Hiệu ứng tập trung điện ảnh.
- Làm chậm thời gian trong chế độ chơi đơn.
- Thời gian: 8 giây.
- Hồi chiêu: 45 giây.
- Màu hiệu ứng: Đỏ.

Kỹ năng phụ:
- Lãnh đạo nhóm.
- Giao tiếp.
- Guitar.
- Cận chiến.

DUYNO – TAY LÁI ĐƯỜNG ĐÈO

Kỹ năng chủ động: ROAD MASTER

- Tăng khả năng kiểm soát xe.
- Giảm trượt bánh trong game.
- Tăng khả năng giữ thăng bằng.
- Điều khiển drift tốt hơn.
- Thời gian: 12 giây.
- Hồi chiêu: 50 giây.
- Màu hiệu ứng: Xanh dương.

Kỹ năng phụ:
- Sửa xe.
- Độ xe.
- Lái mô tô.
- Đua xe trong đường đua riêng.

DUCCONG – ÔNG TRÙM KINH DOANH

Kỹ năng chủ động: BUSINESS VISION

- Hiển thị cơ hội kinh doanh gần đó.
- Phát hiện vật phẩm có giá trị.
- Nhận ưu đãi khi giao dịch trong game.
- Tăng hiệu quả công việc.
- Thời gian: 20 giây.
- Hồi chiêu: 60 giây.
- Màu hiệu ứng: Xanh lá.

Kỹ năng phụ:
- Kiếm tiền.
- Thương lượng.
- Công nghệ.
- Quản lý tài sản.

ROM – THỔ ĐỊA PLEIKU

Kỹ năng chủ động: EXPLORER

- Tăng thể lực.
- Chạy nhanh hơn.
- Leo trèo tốt hơn.
- Phát hiện địa điểm bí mật.
- Hiển thị vật phẩm ẩn gần nhân vật.
- Thời gian: 15 giây.
- Hồi chiêu: 45 giây.
- Màu hiệu ứng: Vàng.

Kỹ năng phụ:
- Sinh tồn.
- Câu cá.
- Cắm trại.
- Khám phá.
- Nhiếp ảnh.

Tạo button SKILL riêng với icon đặc trưng từng nhân vật.
Hiển thị vòng tròn hồi chiêu và thời gian còn lại.

## 9. INVENTORY – TÚI ĐỒ

Tạo giao diện túi đồ chuyên nghiệp.

Các nhóm vật phẩm:

- Trang phục.
- Phương tiện.
- Chìa khóa.
- Vũ khí.
- Thức ăn.
- Nước uống.
- Nhạc cụ.
- Dụng cụ.
- Vật phẩm cá nhân.
- Vật phẩm nhiệm vụ.
- Đồ sưu tầm.

Các thao tác:

- Sử dụng.
- Trang bị.
- Cất.
- Thả.
- Tặng bạn bè.
- Bán.
- Xem model 3D.
- Ghim vào thanh sử dụng nhanh.

Có giới hạn sức chứa.
Có balo nâng cấp.
Có thể cất đồ vào cốp xe và tủ trong nhà.

## 10. INTERACTION SYSTEM

Thiết kế nút tương tác theo ngữ cảnh.

Khi đến gần:

Xe máy:
- Lên xe.
- Dắt xe.
- Mở cốp.
- Khóa xe.
- Dựa xe.

Ô tô:
- Lái xe.
- Ngồi ghế phụ.
- Ngồi ghế sau.
- Mở cửa.
- Mở cốp.

Ghế:
- Ngồi.
- Nghỉ ngơi.
- Đánh đàn.

NPC:
- Nói chuyện.
- Chào hỏi.
- Hỏi đường.
- Mua bán.
- Nhận nhiệm vụ.

Bạn bè:
- Rủ đi chơi.
- Đi theo.
- Lên xe.
- Chụp ảnh chung.
- Tặng vật phẩm.
- Bắt tay.

Quán cà phê:
- Gọi món.
- Chọn bàn.
- Ngồi uống.
- Thanh toán.
- Biểu diễn guitar.

Cửa hàng:
- Mua vật phẩm.
- Bán vật phẩm.
- Thử trang phục.

Biển Hồ:
- Ngắm cảnh.
- Chụp ảnh.
- Câu cá tại khu vực cho phép trong game.

Đồi Thông:
- Dựng lều.
- Cắm trại.
- Ngồi trò chuyện.
- Đánh đàn.
- Ngủ qua đêm.

## 11. POLICE AND WANTED SYSTEM

Xây dựng hệ thống pháp luật hư cấu trong game.

Mức truy nã từ 0 đến 5 sao.

NPC phản ứng với hành vi gây rối.
Có lực lượng tuần tra hư cấu.
Có hệ thống phạt tiền.
Có hệ thống bồi thường thiệt hại.
Có thể bị bắt và đưa về điểm hồi sinh.
Có thể mất tiền hoặc vật phẩm tùy tình huống.

Tạo AI phản ứng hợp lý với hành vi người chơi.

Cho phép bật hoặc tắt hệ thống này trong chế độ khám phá tự do.

## 12. PHONE AND SOCIAL SYSTEM

Hoàn thiện điện thoại với các ứng dụng:

- Tin nhắn.
- Danh bạ.
- Gọi điện.
- Bản đồ.
- Camera.
- Album.
- Ngân hàng.
- My Garage.
- Mua bán xe.
- Mua nhà.
- Đặt đồ ăn.
- Mạng xã hội.
- Danh sách công việc.
- Danh sách nhiệm vụ.
- Thời tiết.

Nhóm chat:

4 THẰNG PHỐ NÚI

Các nhân vật có thể:
- Chủ động gửi tin nhắn.
- Gửi ảnh.
- Chia sẻ vị trí.
- Rủ đi chơi.
- Nhờ giúp đỡ.
- Gọi người chơi.
- Trêu chọc nhau.
- Phản ứng với sự kiện trong game.

Hội thoại tự nhiên, hài hước, mang phong cách bạn bè thân thiết tại Việt Nam.
