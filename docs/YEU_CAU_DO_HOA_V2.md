# Yêu cầu nâng cấp đồ họa V2 (nguyên văn)

Người dùng gửi ngày 24/12/2026, sau báo cáo công nghệ. Đây là yêu cầu mới nhất về đồ họa, được ưu tiên hơn `YEU_CAU_DO_HOA.md` khi hai bên khác nhau. Tiến độ từng phase ghi ở `GRAPHICS_ROADMAP.md`.

````text
Tôi quyết định GIỮ THREE.JS R170 + WEBGL2.

Không chuyển Unreal Engine.
Không khởi tạo lại dự án.
Tiếp tục phát triển trên nhánh claude/pho-nui-stories.

Dựa trên báo cáo kỹ thuật vừa rồi, tôi muốn thực hiện
GRAPHICS OVERHAUL V2 – REALISTIC PLEIKU.

Mục tiêu là đạt chất lượng hình ảnh gần GTA V PC nhất
có thể trong giới hạn Three.js và WebGL2.

Tôi muốn thế giới nhìn chân thực ở khoảng cách gần,
đặc biệt khi camera đặt ngang tầm mắt người đi bộ
và người điều khiển xe máy.

==================================================
PHASE 0 – KHÔI PHỤC BẢN GAME ĐANG LỖI
==================================================

Commit hiện tại: fc41c47.
Commit chạy được gần nhất: 396f61d.

Hãy kiểm tra và hoàn thiện hệ thống cây Poly Haven
đang làm dở.

- Dựng xong dữ liệu cây còn thiếu.
- Đưa đầy đủ asset cần thiết vào dự án hoặc hệ thống
  lưu trữ asset phù hợp.
- Không phụ thuộc vào thư mục tạm bên ngoài repository.
- Kiểm tra đường dẫn tải tài nguyên.
- Tạo fallback nếu model tải thất bại.
- Đảm bảo game khởi động được ngay cả khi một asset lỗi.
- Kiểm tra console, shader compilation và network errors.

Không xóa những cải tiến đã thực hiện ở commit fc41c47.

Sau khi khôi phục thành công, chạy game và chụp ảnh
làm baseline trước khi nâng cấp đồ họa.

==================================================
PHASE 1 – REAL 3D ASSET PIPELINE
==================================================

Hiện tại repository chưa có model 3D thực tế.
Đây là một trong những nguyên nhân chính khiến game
trông giống mô hình thành phố.

Hãy xây dựng hệ thống quản lý asset chuyên nghiệp.

Sử dụng:

- GLTFLoader.
- GLB format.
- KTX2Loader hiện có.
- Meshopt compression hoặc Draco.
- InstancedMesh.
- BatchedMesh khi phù hợp.
- Asset caching.
- Async streaming.
- Distance-based LOD.
- Asset manifest.
- Reference counting và dispose tài nguyên.

Tạo cấu trúc asset hợp lý, ví dụ:

web/assets/
    models/
        vegetation/
        buildings/
        vehicles/
        street_props/
        landmarks/
        rocks/
    textures/
        terrain/
        asphalt/
        buildings/
        vegetation/
        decals/
    hdri/
    materials/
    manifests/

Tìm và tải những model thực tế có giấy phép cho phép
sử dụng và phân phối trong game.

Ưu tiên:
- Poly Haven.
- ambientCG.
- Khronos sample assets phù hợp.
- Sketchfab CC0 hoặc CC-BY có ghi nguồn.
- Các thư viện tài nguyên hợp pháp khác.

Tạo ASSET_CREDITS.md ghi rõ tên, URL, tác giả và license.

Không tải hàng loạt tài nguyên quá nặng.
Tối ưu model trước khi đưa vào runtime.

==================================================
PHASE 2 – NÂNG CẤP THỰC VẬT
==================================================

Hoàn thiện 3 model cây Poly Haven đang dựng.

Sau đó mở rộng thành thư viện thực vật gồm:

- 3–5 biến thể cây thông.
- 3–5 biến thể cây lá rộng.
- Cây bụi.
- Cỏ dại.
- Cụm cỏ khô.
- Cây cảnh.
- Cây cà phê nếu tìm được model phù hợp.
- Hoa dã quỳ.
- Đá tự nhiên.
- Cành cây và lá rụng.

Không sử dụng cùng một cây với cùng kích thước
trên toàn bộ thành phố.

Mỗi cây cần có sự khác biệt:

- Chiều cao.
- Tỷ lệ.
- Góc xoay.
- Màu sắc.
- Mức độ phát triển.
- Mật độ tán lá.

Nâng cấp foliage shader:

- Alpha testing.
- Alpha-to-coverage khi có MSAA phù hợp.
- Two-sided foliage lighting.
- Leaf transmission approximation.
- Subsurface scattering approximation.
- Vertex wind animation.
- Branch bending.
- Leaf flutter.
- Distance-based wind complexity.
- Contact shadow tại gốc cây.

Xây dựng hệ thống LOD:

0–30m:
Model chi tiết cao.

30–100m:
Model giảm polygon.

100–300m:
Model tối giản hoặc impostor.

Trên 300m:
Billboard theo góc nhìn hoặc vegetation clusters.

Điều chỉnh khoảng cách dựa trên kết quả đo hiệu năng.

==================================================
PHASE 3 – GRASS RENDERER
==================================================

Hiện tùy chọn Grass Quality chưa hoạt động.
Hãy triển khai hệ thống cỏ thực sự.

Sử dụng GPU instanced grass bằng geometry đơn giản
và custom vertex shader.

Cỏ cần có:

- Randomized blade height.
- Blade curvature.
- Wind deformation.
- Color variation.
- Root darkening.
- Sunlight transmission.
- Ambient occlusion approximation.
- Density masks.
- Terrain normal alignment.
- Distance fade.

Tạo các cụm cỏ tự nhiên thay vì phủ đều.

Khu vực có:
- Cỏ xanh.
- Cỏ khô.
- Đất trống.
- Bụi cây.
- Sỏi đá.
- Hoa nhỏ.

Không mọc cỏ xuyên đường, vỉa hè, nhà hoặc mặt nước.

Tạo các mức:
OFF / LOW / MEDIUM / HIGH / ULTRA.

Mỗi mức phải thay đổi mật độ và khoảng cách render thực tế.

==================================================
PHASE 4 – TERRAIN MATERIAL V2
==================================================

Hiện có 42 vật liệu quét thật nhưng mới sử dụng 21.

Kiểm tra toàn bộ texture hiện có.
Tạo danh sách vật liệu và mục đích sử dụng.

Nâng cấp terrain shader hiện tại bằng:

- Multi-layer PBR blending.
- Height-based blending.
- Slope-based blending.
- World-space UV mapping.
- Stochastic sampling chống lặp.
- Macro variation khoảng 10–100m.
- Micro surface detail khoảng 0.1–2m.
- Detail normal maps.
- Texture distance blending.
- Triplanar mapping cho địa hình dốc khi phù hợp.

Các lớp vật liệu cần có:

- Đất đỏ bazan.
- Cỏ tự nhiên.
- Cỏ khô.
- Sỏi.
- Đá.
- Bùn.
- Rêu.
- Lá cây.
- Đất pha cỏ.
- Đất ven đường.

Tạo vùng chuyển tiếp giữa đường nhựa và đất tự nhiên.

Giữ nguyên dữ liệu cao độ Copernicus.
Không biến địa hình thật thành địa hình ngẫu nhiên.

==================================================
PHASE 5 – 142.182 BUILDINGS VISUAL UPGRADE
==================================================

Không thay toàn bộ 142.182 căn nhà bằng model nặng.

Xây dựng hệ thống kiến trúc procedural kết hợp
modular 3D assets và texture thực tế.

Tạo thư viện mặt tiền nhà Việt Nam:

- Nhà phố 1 tầng.
- Nhà phố 2–3 tầng.
- Nhà ống.
- Nhà mái tôn.
- Nhà mái ngói.
- Biệt thự.
- Quán cà phê.
- Tiệm sửa xe.
- Nhà thuốc.
- Cửa hàng tiện lợi.
- Quán ăn.
- Khách sạn.
- Nhà dân ngoại ô.

Thay thế texture mặt tiền tự vẽ bằng:

- PBR concrete.
- Painted plaster.
- Corrugated metal.
- Ceramic tiles.
- Brick walls.
- Glass materials.
- Weathered paint.
- Metal shutters.

Bổ sung modular geometry:

- Ban công.
- Lan can inox.
- Mái hiên.
- Khung cửa.
- Cửa cuốn.
- Bảng hiệu.
- Điều hòa.
- Bồn nước.
- Máng xối.
- Cột nhà.
- Bậc thềm.
- Cổng sắt.
- Sân trước.

LOD BUILDINGS:

0–50m:
Có chi tiết hình học thực tế, cửa sổ có chiều sâu,
biển hiệu, ban công, vật liệu PBR.

50–150m:
Mặt tiền sử dụng texture atlas với geometry đơn giản hơn.

150–500m:
Building shell với baked texture.

Xa hơn:
Simplified city blocks hoặc HLOD.

Giữ nguyên vị trí và footprint OSM/Overture.

Không render toàn bộ chi tiết của 142.182 căn nhà cùng lúc.

==================================================
PHASE 6 – STREET DETAIL AND DECAL SYSTEM
==================================================

Hiện chỉ có 8 mẫu đạo cụ tự dựng.
Hãy mở rộng thư viện đạo cụ đô thị.

Bổ sung:

- Xe máy đậu.
- Ô tô đậu.
- Cột điện bê tông.
- Dây điện nhiều lớp.
- Máy biến áp.
- Đèn đường.
- Biển báo.
- Tủ điện.
- Nắp cống.
- Rãnh nước.
- Ghế đá.
- Thùng rác.
- Chậu cây.
- Bàn ghế nhựa.
- Xe đẩy bán hàng.
- Ô che nắng.
- Bảng quảng cáo.
- Hàng rào.
- Bậc tam cấp.

Tạo decal system:

- Asphalt cracks.
- Tire marks.
- Oil stains.
- Road patches.
- Dirt accumulation.
- Moss.
- Water stains.
- Worn road markings.
- Red dust.
- Fallen leaves.

Sử dụng texture atlas và instancing để giảm draw calls.

Các vật thể phải được đặt theo logic không gian,
không rải ngẫu nhiên giữa đường.

==================================================
PHASE 7 – KIỂM TRA CUSTOM PBR LIGHTING
==================================================

Dự án đang dùng MeshStandardMaterial nhưng đã thay
phần chiếu sáng bằng mã tự viết.

Hãy audit kỹ custom lighting shader.

Kiểm tra:

- GGX specular BRDF.
- Fresnel Schlick.
- Geometry visibility function.
- Energy conservation.
- Correct normal transformation.
- Roughness response.
- Metallic response.
- Environment BRDF.
- Image-based lighting.
- Diffuse irradiance.
- Specular occlusion.
- Linear color workflow.

Tạo chế độ so sánh A/B giữa:

A. Custom lighting hiện tại.
B. MeshStandardMaterial nguyên bản của Three.js.

Render cùng một cảnh và so sánh.

Không mặc định shader tự viết tốt hơn shader gốc.

Kiểm tra hệ thống lấy mẫu độ thoáng từ trên xuống
có làm mặt đất hoặc công trình bị tối sai hay không.

Không để ambient occlusion bị nhân nhiều lần.

Giữ lại HDR 16-bit và AgX hiện tại nếu chúng hoạt động đúng.
Không thay bằng ACES chỉ vì tên công nghệ.

==================================================
PHASE 8 – REFLECTION SYSTEM
==================================================

Hiện tùy chọn Reflection chưa hoạt động.

Triển khai:

- Environment reflection probes.
- Roughness-aware reflections.
- Screen Space Reflections khi khả thi.
- Planar Reflection cho Biển Hồ.
- Reflection fallback bằng environment map.

SSR cần:

- Depth và normal information.
- Ray marching.
- Hit refinement.
- Thickness control.
- Roughness cutoff.
- Screen edge fading.
- Half-resolution rendering khi cần.
- Temporal stabilization nếu phù hợp.

Không áp dụng SSR lên toàn bộ bề mặt.

Ưu tiên:
- Nước.
- Kính.
- Sơn xe.
- Mặt đường ướt.
- Vũng nước.

WebGL2 không có hardware ray tracing tiêu chuẩn.
Không giả lập một nút Ray Tracing không có tác dụng.

==================================================
PHASE 9 – WATER RENDERER
==================================================

Hoàn thiện tùy chọn Water Quality.

Tạo shader riêng cho Biển Hồ:

- Fresnel.
- Dual scrolling normal maps.
- Depth-based absorption.
- Water refraction.
- Planar reflection.
- Sun glints.
- Shoreline blending.
- Wind direction.
- Water ripples.
- Underwater color attenuation.
- Terrain intersection fading.

Tạo mặt nước có chiều sâu và màu sắc tự nhiên.

Không dùng nước biển nhiệt đới cho hồ nước Tây Nguyên.

==================================================
PHASE 10 – POST PROCESSING AUDIT
==================================================

Dự án đã có:
- AO.
- Contact Shadows.
- Sun Shafts.
- TAA.
- MSAA.
- FXAA.
- Bloom.
- Auto Exposure.
- AgX.
- Sharpening.

Không thêm các pass trùng lặp.

Hãy kiểm tra:

- Double gamma correction.
- Double tone mapping.
- Excessive sharpening.
- Crushed blacks.
- Overexposure.
- Oversaturation.
- TAA ghosting.
- Temporal instability.
- Incorrect depth reconstruction.
- AO halos.
- Shadow shimmering.

Khắc phục lỗi mức Ultra không có sun shafts.

Tạo Color Grading LUT theo phong cách:

REALISTIC VIETNAMESE HIGHLANDS

- Natural vegetation.
- Warm sunlight.
- Slightly cool shadows.
- Deep but readable blacks.
- Neutral asphalt.
- Rich red soil.
- Soft cinematic highlights.
- Natural contrast.
- Atmospheric depth.

Tạo các preset hình ảnh:

1. Realistic.
2. Cinematic.
3. Golden Hour.
4. Rainy Pleiku.
5. Natural Daylight.

Mỗi preset phải thay đổi thông số render thực tế.

Không dùng CSS filter để giả lập chất lượng đồ họa.

==================================================
PHASE 11 – ĐỊA DANH ĐẶC TRƯNG PLEIKU
==================================================

Thế giới hiện tại có dữ liệu địa lý thật nhưng chưa có
các công trình mang tính nhận diện.

Hãy ưu tiên dựng một khu vực mẫu chất lượng cao tại
Quảng trường Đại Đoàn Kết.

Bao gồm:

- Kiến trúc quảng trường.
- Tượng đài.
- Bậc thềm.
- Các mảng phù điêu.
- Đá lát sân.
- Đèn trang trí.
- Cây xanh.
- Vườn hoa.
- Ghế đá.
- Đường phố xung quanh.

Sử dụng ảnh tham chiếu được phép sử dụng và bản đồ
để dựng đúng tỷ lệ.

Nếu chưa có model phù hợp, tạo asset bằng Blender
hoặc geometry chi tiết theo ảnh tham chiếu.

Không dùng một khối hộp làm địa danh hoàn thiện.

==================================================
PHASE 12 – OPTIMIZATION AND BENCHMARK
==================================================

Duy trì khả năng chơi trên PC và điện thoại.

Áp dụng:
- Spatial streaming.
- Chunk-based world loading.
- GPU instancing.
- Geometry batching.
- Texture atlas.
- KTX2 compression.
- Frustum culling.
- Distance culling.
- Floating origin nếu cần.
- Adaptive resolution.
- GPU memory management.
- Shader variant management.

Kiểm tra chi phí của:

- Top-down sky visibility pass.
- Cascaded shadow maps.
- Cloud rendering.
- Environment reflection updates.
- AO.
- TAA.
- Bloom.

Không cập nhật những pass tốn tài nguyên mỗi frame
nếu có thể cache mà không làm sai hình ảnh.

Tạo debug overlay hiển thị:

FPS.
Frame time.
Draw calls.
Triangles.
Geometry count.
Texture count.
Loaded chunks.
Active vegetation.
Estimated GPU memory.
Render resolution.

Mục tiêu tham khảo:

Mobile:
30 FPS, cấu hình Low hoặc Medium.

Desktop:
60 FPS, 1080p High trên phần cứng phù hợp.

Không tuyên bố đạt FPS nếu chưa thực sự benchmark.

==================================================
QUY TẮC HOÀN THÀNH
==================================================

Trong lượt triển khai đầu tiên:

1. Hoàn thành PHASE 0.
2. Hoàn thành hệ thống asset.
3. Hoàn thành cây Poly Haven.
4. Triển khai cỏ 3D.
5. Nâng cấp terrain.
6. Nâng cấp một khu vực đường phố mẫu.
7. Chụp ảnh BEFORE và AFTER.

Ghi các phase còn lại vào GRAPHICS_ROADMAP.md.

Chụp screenshot cùng vị trí, cùng góc camera,
cùng thời gian trong game và cùng độ phân giải.

Bắt buộc có các góc:

- Camera trên cao như hình hiện tại.
- Camera ngang tầm mắt cao 1.7m.
- Camera cách cây 3m.
- Camera sát mặt đường.
- Camera nhìn dọc tuyến phố.
- Camera lúc 16:45.
- Camera lúc 12:00 để kiểm tra chất lượng không phụ thuộc
  vào ánh sáng hoàng hôn.

Tự xem screenshot và đánh giá chất lượng.

Không báo hoàn thành chỉ vì code không có lỗi.

Chỉ commit phiên bản đã kiểm tra chạy được.
Đảm bảo tất cả dữ liệu cần thiết có thể tải được
từ một bản checkout sạch.

Bắt đầu thực hiện ngay.
````
