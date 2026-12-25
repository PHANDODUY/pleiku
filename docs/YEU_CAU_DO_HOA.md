# Yêu cầu nâng cấp đồ họa (nguyên văn)

Người dùng gửi ngày 24/12/2026. Có hiệu lực cao hơn phần đồ họa trong `CLAUDE.md` mục 6.

```text
URGENT VISUAL GRAPHICS OVERHAUL – PLEIKU PHỐ NÚI STORIES

Tiếp tục dự án hiện tại. Tôi không hài lòng với chất lượng
đồ họa hiện tại.

Game hiện tại trông quá low-poly, thiếu chi tiết, thiếu chiều sâu,
màu sắc giả tạo và giống một mô hình thành phố thu nhỏ.

Tôi muốn thực hiện một cuộc nâng cấp toàn diện về chất lượng
hình ảnh, lấy GTA V phiên bản PC ở thiết lập Very High làm
mốc tham khảo về độ chân thực, ánh sáng, vật liệu và môi trường.

Giữ nguyên bản đồ, gameplay, nhân vật và các chức năng hiện có.

Tạm dừng phát triển gameplay mới.
Ưu tiên 100% vào chất lượng đồ họa trong giai đoạn này.

Trước tiên hãy kiểm tra engine, renderer, shader, asset,
texture và rendering pipeline hiện tại.

Áp dụng các kỹ thuật phù hợp với engine thực tế.
Không chỉ liệt kê giải pháp. Hãy trực tiếp sửa source code,
thay thế asset và kiểm tra hình ảnh sau khi triển khai.

==================================================
01. PHYSICALLY BASED RENDERING – PBR
==================================================

Chuyển toàn bộ môi trường sang hệ thống vật liệu PBR.

Các vật liệu quan trọng phải có:

- Base Color / Albedo Map.
- Normal Map.
- Roughness Map.
- Ambient Occlusion Map.
- Metallic Map khi phù hợp.
- Height Map hoặc Displacement Map khi cần.
- Detail Normal Map cho khoảng cách gần.

Texture Quality:

- Hero Assets: 4K khi thực sự cần thiết.
- Buildings: 2K–4K.
- Roads: 2K–4K.
- Terrain: 2K–4K tiled materials.
- Vegetation: 1K–2K.
- Small Props: 512–1024px.

Sử dụng texture có giấy phép phù hợp từ:

- Poly Haven.
- ambientCG.
- Quixel Megascans nếu giấy phép cho phép.
- Các thư viện PBR và mô hình 3D hợp lệ khác.

Không sử dụng màu đơn sắc để thay thế vật liệu môi trường.

Đảm bảo đúng color space:
- Albedo sử dụng sRGB.
- Normal, roughness, metallic, AO sử dụng linear data.
- Linear lighting workflow.
- Correct gamma correction.
- Anisotropic filtering 8x–16x.
- Mipmapping.
- Texture compression phù hợp.

==================================================
02. REALISTIC TERRAIN – ĐẠI TU ĐỊA HÌNH
==================================================

Loại bỏ cảm giác mặt đất là một tấm thảm xanh khổng lồ.

Tạo hệ thống terrain material blending gồm:

- Cỏ xanh tự nhiên.
- Cỏ khô.
- Đất đỏ bazan đặc trưng Gia Lai.
- Đất ẩm.
- Bùn.
- Sỏi đá.
- Đá tự nhiên.
- Lá cây khô.
- Rêu.

Sử dụng:

- Terrain Splat Mapping.
- Height-based Material Blending.
- Slope-based Material Blending.
- Triplanar Mapping cho vách đá.
- Macro Texture Variation.
- Micro Surface Details.
- Stochastic Texture Tiling.
- Noise Masking.
- Detail Normal Mapping.

Không để texture lặp lại rõ ràng.

Bổ sung địa hình gồ ghề tự nhiên, dốc nhẹ,
rãnh thoát nước, lề đường, bờ đất và các lớp đất đá.

Giữ đúng cao độ địa lý thực tế khi có dữ liệu DEM.

Ground surface must look realistic from both
street-level and aerial camera perspectives.

==================================================
03. REALISTIC GRASS AND VEGETATION
==================================================

Thay thế hệ thống cây cối low-poly hiện tại.

Không sử dụng cây hình nón, hình cầu hoặc những mô hình
cây đơn giản cho khu vực gần người chơi.

Tạo vegetation system với:

- Realistic 3D trees.
- Detailed tree trunks.
- Bark PBR textures.
- Individual branches.
- Alpha-tested foliage.
- Double-sided leaf materials.
- Leaf translucency.
- Subsurface scattering approximation.
- Wind animation.
- Natural leaf color variation.
- Randomized height and rotation.

Các loại thực vật:

- Thông Tây Nguyên.
- Cây cà phê.
- Cây cao su.
- Cây phượng.
- Cây bằng lăng.
- Bụi cây ven đường.
- Cỏ dại.
- Hoa dã quỳ.
- Cây cảnh trong thành phố.

Tạo cỏ 3D bằng GPU instancing.

Khoảng cách tham khảo:
- 0–20m: cỏ 3D chi tiết cao.
- 20–60m: cỏ đơn giản hơn.
- 60–150m: grass clusters hoặc impostors.
- Xa hơn: terrain texture blending.

Cỏ có chuyển động theo gió.
Mật độ cỏ thay đổi tự nhiên.
Không rải cây đồng đều như lưới.

Sử dụng LOD và transition mượt để tránh popping.

==================================================
04. REALISTIC LIGHTING – GLOBAL ILLUMINATION
==================================================

Thiết kế lại toàn bộ hệ thống ánh sáng.

Ánh sáng phải có chiều sâu, tương phản tự nhiên,
màu sắc chân thực và cảm giác điện ảnh.

Sử dụng kỹ thuật tốt nhất mà engine hỗ trợ:

- Physically Based Lighting.
- Global Illumination.
- HDR Environment Lighting.
- Image Based Lighting.
- Dynamic Directional Sunlight.
- Indirect Light Bounces.
- Skylight.
- Light Probes.
- Baked Lighting khi phù hợp.
- Screen Space Global Illumination nếu hỗ trợ.

Nếu sử dụng Unreal Engine 5:
- Lumen Global Illumination.
- Lumen Reflections.
- Virtual Shadow Maps.
- Sky Atmosphere.
- Volumetric Clouds.
- Exponential Height Fog.

Nếu sử dụng Three.js:
- HDRI Environment Map.
- PMREMGenerator.
- MeshStandardMaterial hoặc MeshPhysicalMaterial.
- DirectionalLight.
- Cascaded Shadow Maps.
- Environment lighting.
- Baked AO hoặc lightmaps cho công trình tĩnh.
- GTAO hoặc SSAO post-processing.
- Quản lý exposure và tone mapping chính xác.

Không lạm dụng Ambient Light khiến mọi thứ phẳng lì.

Ánh sáng mặt trời cần có sắc ấm.
Vùng bóng râm nhận ánh sáng xanh nhẹ từ bầu trời.
Ánh sáng gián tiếp không được làm mất độ tương phản.

==================================================
05. RAY TRACING AND REFLECTIONS
==================================================

Kiểm tra khả năng hỗ trợ Ray Tracing của engine,
rendering backend và GPU.

Nếu hỗ trợ và hiệu năng cho phép:

- Ray Traced Reflections.
- Ray Traced Shadows.
- Ray Traced Ambient Occlusion.
- Ray Traced Global Illumination.
- Temporal Denoising.

Nếu không hỗ trợ hardware ray tracing,
sử dụng giải pháp thay thế phù hợp:

- Screen Space Reflections – SSR.
- Reflection Probes.
- Planar Reflections cho mặt hồ.
- Environment Cubemaps.
- Screen Space Ambient Occlusion.
- Baked Global Illumination.

Ưu tiên phản chiếu trên:

- Mặt nước Biển Hồ.
- Kính cửa hàng.
- Kính ô tô.
- Sơn xe.
- Mặt đường ướt.
- Vũng nước sau mưa.

Không làm tất cả vật liệu bóng như nhựa.
Điều chỉnh roughness theo từng loại bề mặt.

Không tuyên bố đã bật hardware ray tracing nếu renderer
không thực sự hỗ trợ tính năng này.

==================================================
06. ADVANCED SHADOW SYSTEM
==================================================

Nâng cấp bóng đổ:

- Cascaded Shadow Maps.
- PCF Soft Shadows.
- PCSS nếu hỗ trợ.
- Contact Shadows.
- Ambient Occlusion.
- Distance-based shadow quality.

Shadow map resolution:
- Medium: 2048.
- High: 4096 tùy ngân sách GPU.
- Ultra: tăng chất lượng theo khả năng thiết bị.

Tối ưu shadow bias và normal bias.

Loại bỏ:
- Shadow acne.
- Floating shadows.
- Pixelated shadows.
- Shadow flickering.
- Light leaking.

Tạo bóng tiếp xúc rõ ràng dưới chân nhân vật,
bánh xe, gốc cây, ghế đá và chân công trình.

Vật thể phải có cảm giác thực sự tiếp xúc với mặt đất.

==================================================
07. REALISTIC ROAD AND SIDEWALK
==================================================

Làm lại toàn bộ chất liệu đường phố.

Mặt đường nhựa cần có:
- Asphalt PBR texture.
- Normal map chi tiết.
- Roughness variation.
- Vết bánh xe.
- Vết nứt.
- Vết vá đường.
- Sỏi đá nhỏ.
- Vết dầu.
- Bụi đất đỏ.
- Miệng cống.
- Vạch kẻ đường bị mài mòn.
- Lề đường không hoàn toàn đồng đều.

Sử dụng decal system để thêm chi tiết.

Vỉa hè:
- Gạch lát có độ nhám.
- Mép bó vỉa có chiều cao thực.
- Gạch bị nứt.
- Rêu bám.
- Cỏ mọc xen giữa các khe.
- Nắp cống.
- Rãnh thoát nước.

Khi trời mưa:
- Roughness thay đổi theo độ ướt.
- Hình thành vũng nước.
- Phản chiếu đèn xe và công trình.
- Có hiệu ứng giọt mưa tác động lên bề mặt.

==================================================
08. REALISTIC BUILDING AND ARCHITECTURE
==================================================

Các công trình hiện tại nhìn giống mô hình thu nhỏ.
Hãy nâng cấp geometry và vật liệu.

Bổ sung:
- Cửa sổ có chiều sâu.
- Khung cửa.
- Kính phản chiếu.
- Ban công.
- Lan can.
- Mái tôn.
- Máng xối.
- Máy lạnh.
- Bồn nước.
- Dây điện.
- Đồng hồ điện.
- Biển hiệu tiếng Việt.
- Cửa cuốn.
- Tường sơn cũ.
- Tường bị ẩm và bong tróc.
- Nội thất giả lập phía sau cửa kính.
- Ánh sáng bên trong vào ban đêm.

Sử dụng modular building assets.

Tạo các biến thể kiến trúc để tránh lặp lại.

Các góc cạnh công trình cần có bevel phù hợp
để bắt sáng tự nhiên.

Không để các công trình trông như những khối hộp
được dán texture đơn giản.

==================================================
09. ATMOSPHERIC SCATTERING AND SKY
==================================================

Thiết kế bầu trời chân thực.

- Physical Sky.
- Rayleigh Scattering.
- Mie Scattering.
- Atmospheric Perspective.
- Height Fog.
- Volumetric Fog nếu hỗ trợ.
- Dynamic Clouds.
- Sun Disk.
- Light Shafts.
- Subtle God Rays.

Các dãy núi ở xa cần có màu xanh xám nhạt dần
theo khoảng cách.

Giữa tiền cảnh, trung cảnh và hậu cảnh phải có
sự phân tách rõ ràng.

Không sử dụng một lớp sương trắng đồng đều
để che đi đồ họa kém chất lượng.

Tạo các preset thời gian:

06:00 – Misty Morning.
09:00 – Fresh Morning.
12:00 – Clear Midday.
15:30 – Warm Afternoon.
17:15 – Golden Hour.
18:00 – Blue Hour.
20:00 – City Night.
23:00 – Deep Night.

Đặt mặc định khi vào game là 16:45 để có ánh sáng
chiều đẹp, bóng đổ dài và bầu trời Tây Nguyên.

==================================================
10. CINEMATIC POST PROCESSING AND FILTERS
==================================================

Thiết kế lại post-processing pipeline theo hướng
chân thực, sắc nét và điện ảnh.

Sử dụng:

- HDR Rendering.
- ACES Filmic Tone Mapping hoặc AgX nếu phù hợp.
- Color Grading.
- Color Correction.
- GTAO hoặc SSAO.
- Subtle Bloom.
- Temporal Anti-Aliasing nếu hỗ trợ.
- SMAA nếu TAA không phù hợp.
- Contrast Adaptive Sharpening.
- Subtle Vignette.
- Motion Blur có thể tắt.
- Depth of Field cho cinematic và Photo Mode.
- Auto Exposure có giới hạn.
- White Balance.
- Optional LUT Color Grading.

Thông số khởi điểm để tinh chỉnh bằng hình ảnh thực tế:

Exposure: 0.95–1.15 nếu renderer dùng hệ số tuyến tính.
Contrast: +5% đến +12%.
Saturation: 90%–98%.
Bloom Intensity: thấp.
Bloom Threshold: ưu tiên vùng HDR sáng.
Vignette: 0.05–0.12 nếu thang đo từ 0 đến 1.
Sharpening: 0.15–0.35 nếu thang đo từ 0 đến 1.
Chromatic Aberration: OFF.
Film Grain: OFF hoặc cực nhẹ.
Gameplay Depth of Field: OFF.
Motion Blur: OFF mặc định hoặc rất nhẹ.

Không áp dụng máy móc các thông số này nếu engine
sử dụng thang đo khác.

Mục tiêu màu sắc:

- Natural greens.
- Warm sunlight.
- Slightly cool shadows.
- Neutral asphalt.
- Rich red basalt soil.
- Realistic skin tones.
- Soft highlight roll-off.
- Deep shadows with preserved detail.

Loại bỏ màu xanh lá quá rực.
Không tạo cảm giác hoạt hình.
Không sử dụng filter cam xanh quá mức.
Không làm toàn bộ màn hình bị mờ.

==================================================
11. REALISTIC WATER – BIỂN HỒ
==================================================

Phát triển water shader riêng cho Biển Hồ.

- Fresnel reflections.
- Depth-based water color.
- Normal mapped waves.
- Multiple wave layers.
- Water refraction khi phù hợp.
- Shoreline blending.
- Screen Space Reflections.
- Planar Reflections tùy hiệu năng.
- Sun specular highlights.
- Wind-driven water ripples.
- Subtle shoreline foam.
- Underwater depth fade.

Mặt nước phải phản chiếu bầu trời, cây xanh,
ánh nắng và địa hình xung quanh.

Màu nước xanh lục lam tự nhiên.
Không sử dụng mặt phẳng xanh dương đơn sắc.

==================================================
12. ENVIRONMENTAL DETAIL AND WORLD DENSITY
==================================================

Hiện tại thế giới game quá trống trải.

Bổ sung chi tiết theo từng khu vực:

- Xe máy dựng ven đường.
- Thùng rác.
- Ghế đá.
- Quán nước.
- Bàn ghế nhựa.
- Ô che nắng.
- Chậu cây.
- Biển báo giao thông.
- Hộp điện.
- Cột đèn.
- Dây điện.
- Lá cây rụng.
- Đá nhỏ.
- Hàng rào.
- Tường bao.
- Bụi cây.
- Cửa hàng.
- Xe ô tô đỗ bên đường.

Phân bố theo chức năng thực tế của từng địa điểm.

Không rải vật thể ngẫu nhiên thiếu logic.
Không đặt vật thể chắn đường hoặc xuyên vào nhau.

==================================================
13. CAMERA AND SENSE OF SCALE
==================================================

Loại bỏ cảm giác thành phố đồ chơi.

- Sử dụng đơn vị thế giới theo mét.
- Kiểm tra tỷ lệ giữa người, xe, cây và công trình.
- Camera mặc định đặt gần tầm mắt nhân vật.
- Camera Third Person cao khoảng 1.5–1.8m,
  lùi phía sau khoảng 3–5m và điều chỉnh theo gameplay.
- Vertical FOV khoảng 55–70 độ, tùy tỷ lệ màn hình.
- Smooth camera follow.
- Camera collision detection.
- Subtle camera inertia.
- Dynamic FOV khi lái xe.
- Không sử dụng camera trên cao làm góc nhìn chính.

Kiểm tra chất lượng hình ảnh từ góc nhìn người đi bộ,
người lái xe và góc nhìn toàn cảnh.

==================================================
14. GRAPHICS SETTINGS MENU
==================================================

Tạo menu Graphics Settings thực sự hoạt động:

Graphics Preset:
- Low.
- Medium.
- High.
- Very High.
- Ultra.

Các tùy chỉnh:
- Resolution.
- Render Scale.
- Texture Quality.
- Anisotropic Filtering.
- Shadow Quality.
- Reflection Quality.
- Global Illumination.
- Ambient Occlusion.
- Vegetation Density.
- Grass Quality.
- View Distance.
- Water Quality.
- Anti-Aliasing.
- Bloom.
- Motion Blur.
- Depth of Field.
- Color Grading.
- Ray Tracing nếu hỗ trợ.
- VSync.
- FPS Limit.

Tạo nút Restore Defaults.
Lưu thiết lập đồ họa qua các lần chơi.

==================================================
15. PERFORMANCE OPTIMIZATION
==================================================

Không đánh đổi toàn bộ hiệu năng để có hình ảnh đẹp.

Sử dụng:
- GPU Instancing.
- Frustum Culling.
- Occlusion Culling khi phù hợp.
- LOD.
- HLOD.
- Texture Streaming.
- Mesh Optimization.
- Geometry Batching.
- KTX2/Basis Texture Compression nếu dùng web.
- Async Asset Loading.
- Spatial Partitioning.
- Adaptive Resolution.

Mục tiêu:
- 1080p.
- 60 FPS trên cấu hình mục tiêu nếu khả thi.
- Không giật lag khi di chuyển.
- Không tải toàn bộ thành phố ở độ chi tiết cao cùng lúc.

Hiển thị bảng debug bằng phím F3:
- FPS.
- Frame time.
- Draw calls.
- Triangle count.
- Active objects.
- Texture memory nếu đo được.
- Renderer information.
- Current graphics preset.

==================================================
16. VISUAL QUALITY VALIDATION
==================================================

ĐÂY LÀ YÊU CẦU BẮT BUỘC.

Trước khi thay đổi, hãy chụp ảnh hiện trạng nếu môi trường
hỗ trợ chạy và chụp màn hình game.

Sau khi nâng cấp, chụp lại đúng các vị trí camera đó.

So sánh BEFORE và AFTER tại:

1. Quảng trường Đại Đoàn Kết.
2. Một con đường trong thành phố.
3. Khu vực bãi cỏ và cây xanh.
4. Biển Hồ.
5. Đồi Thông.
6. Góc nhìn nhân vật trên mặt đường.
7. Thành phố vào ban đêm.
8. Thành phố sau mưa.

Kiểm tra hình ảnh thực tế để phát hiện:

- Texture stretching.
- Texture repetition.
- Low-poly assets.
- Floating objects.
- Z-fighting.
- Shadow artifacts.
- Oversaturation.
- Incorrect scale.
- Missing textures.
- Excessive bloom.
- Poor lighting.
- Empty environments.

Nếu hình ảnh vẫn giống prototype low-poly,
hãy tiếp tục cải thiện trước khi báo hoàn thành.

Không chỉ thay đổi CSS, brightness hoặc saturation.
Không chỉ thêm một lớp filter lên hình ảnh hiện tại.

Hãy thay đổi thực sự geometry, materials, textures,
lighting, shaders và rendering pipeline.

==================================================
17. THỨ TỰ TRIỂN KHAI
==================================================

PHASE 1 – Nâng cấp ngay:
- PBR terrain.
- Realistic grass.
- Realistic tree assets.
- Asphalt textures.
- Lighting.
- Soft shadows.
- Ambient Occlusion.
- Tone mapping.
- Atmospheric perspective.
- Anti-aliasing.

PHASE 2:
- Detailed buildings.
- Street props.
- Water shader.
- Reflections.
- Weather materials.
- Environmental density.

PHASE 3:
- Advanced GI.
- Ray tracing nếu hỗ trợ.
- Cinematic effects.
- Graphics settings.
- Performance optimization.

Hãy hoàn thành Phase 1 trước và cho tôi xem kết quả
thực tế trong game.

Ưu tiên nâng cấp một khu vực mẫu có diện tích khoảng
300m x 300m xung quanh Quảng trường Đại Đoàn Kết
đến chất lượng cao nhất trước khi áp dụng toàn bản đồ.

Bắt đầu kiểm tra source code và triển khai ngay.
```


```text
THREE.JS ADVANCED GRAPHICS IMPLEMENTATION

Nếu dự án hiện tại sử dụng Three.js hoặc React Three Fiber,
hãy kiểm tra phiên bản thư viện và triển khai các yêu cầu sau:

RENDERER
- WebGLRenderer hoặc WebGPU nếu dự án hỗ trợ ổn định.
- High performance GPU preference.
- SRGBColorSpace output.
- Linear working color space.
- ACESFilmicToneMapping hoặc AgX.
- Physically correct light units.
- ShadowMap enabled.
- PCFSoftShadowMap hoặc giải pháp tương thích phiên bản.
- Pixel ratio tối đa khoảng 1.5–2 tùy hiệu năng.

POST PROCESSING PIPELINE
- HDR Render Target.
- RenderPass.
- GTAOPass hoặc SSAOPass.
- SSRPass cho vật liệu phù hợp.
- UnrealBloomPass với cường độ thấp.
- Color grading pass.
- Anti-aliasing pass.
- OutputPass với tone mapping và chuyển đổi màu đúng một lần.

Không áp dụng tone mapping hoặc gamma correction hai lần.

MATERIALS
- MeshStandardMaterial cho phần lớn môi trường.
- MeshPhysicalMaterial cho kính, sơn xe và vật liệu đặc biệt.
- PBR texture maps thực tế.
- Normal map.
- Roughness map.
- AO map.
- Detail textures.
- Correct UV mapping.

ASSETS
- GLTFLoader.
- DRACOLoader hoặc MeshoptDecoder.
- KTX2Loader.
- HDR environment loader.
- PMREMGenerator.
- InstancedMesh cho cây, cỏ và vật thể lặp lại.

TERRAIN
- Custom GLSL shader hoặc TSL tùy renderer.
- Multi-layer texture blending.
- World-space texture mapping.
- Procedural noise variation.
- Slope-based material assignment.
- Macro and micro terrain details.

VEGETATION
- High-quality GLB trees.
- Instanced grass.
- Vertex shader wind animation.
- Alpha tested foliage.
- Distance-based LOD.
- Billboard impostors cho cây ở xa.

Không sử dụng MeshBasicMaterial cho địa hình, nhà cửa
hoặc vật thể cần phản ứng với ánh sáng.

Không sử dụng CubeGeometry, ConeGeometry hoặc SphereGeometry
làm mô hình hoàn thiện cho cây cối và nhà cửa.

Ưu tiên tải và sử dụng asset 3D thực tế có giấy phép hợp lệ.

Nếu không thể tải asset, hãy báo rõ nguyên nhân và danh sách
asset còn thiếu thay vì coi các placeholder là sản phẩm cuối.
```
