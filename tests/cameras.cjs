// Camera cố định để so sánh trước và sau. Không đổi vị trí, góc, giờ khi chụp lại.
// x, z: mét (đông, nam); h: cao so với mặt đất; yaw, pitch: radian; fov: độ.
const E = -1.7114, P = (s, u) => [-244.9 + .99 * s - .1404 * u, 662.2 + .1404 * s + .99 * u]; // toạ độ trên đường Hùng Vương: s dọc đường, u sang phải
const at = (n, s, u, h, yaw, pitch, fov = 60) => ({ n, x: P(s, u)[0], z: P(s, u)[1], h, yaw, pitch, fov });
const V2 = [
  at('1_tren_cao', -62, -4, 46, E, -.34, 58),            // nhìn từ trên cao xuống phố
  at('2_ngang_mat_1m7', 16, 7.6, 1.7, E + .42, .07),     // người đứng trên vỉa hè, mắt cao 1,7 m
  { n: '3_cach_cay_3m', tree: [70, 95], d: 3, h: 1.7, pitch: .16, fov: 60 }, // cách thân cây thông 3 m
  at('4_sat_mat_duong', 30, -1.7, .35, E, .015),         // sát mặt đường
  at('5_doc_tuyen_pho', 5, 2.7, 1.55, E, .02),           // người chạy xe máy nhìn dọc phố
  { n: '6_bai_co', x: 60, z: 120, h: 1.6, yaw: -.983, pitch: .02, fov: 60 }, // bãi cỏ cạnh Quảng trường
];
const HOURS = [[16.75, '16h45'], [12, '12h00']];
exports.V2 = V2.flatMap(c => HOURS.map(([hour, t]) => ({ ...c, n: `${c.n}_${t}`, hour, w: 'nang_nhe' })));
