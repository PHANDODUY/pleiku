#!/usr/bin/env node
// Kiểm tra game khởi động và vẽ được hình: console, shader, mạng, khung hình không rỗng.
//   node tests/smoke.cjs [--q=medium] [--root=<thư mục web>] [--block=<biểu thức chính quy>]
// Cần trang ?dev nên chỉ chạy trên web/. Bản phát hành (tools/cache/release) không có trang này: kiểm tra bằng play.cjs và landmark.cjs.
// --block chặn các tệp khớp mẫu để kiểm tra khả năng chịu lỗi: game vẫn phải khởi động và vẽ được.
const { open, arg } = require('./lib.cjs');
(async () => {
  const block = arg('block'), q = arg('q', 'medium'), g = await open({ root: arg('root'), url: `/index.html?dev&q=${q}${arg('x', '')}`, block, w: 480, h: 270 }), bad = []; if (!g.ready) bad.push('không khởi động được sau 60 giây');
  let r = null; if (g.ready) try {
    r = await g.p.evaluate(async () => {
      V.env.auto = false; V.env.rate = 0; const out = []; for (const [x, z, h, yaw, hour, w] of [[14, 78, 1.7, .1, 16.75, 'nang_nhe'], [-600, 540, 1.7, 1, 20, 'nang_nhe'], [-1040, 5518, 1.8, .5, 12, 'mua_lon']]) {
        V.env.hour = hour; V.env.setWeather(w, true); look(x, z, h, yaw, .02); await settle(); await step(3); for (let i = 0; i < 60 && V.assets.stats().load; i++) await new Promise(r => setTimeout(r, 50)); await step(2);
        const rt = V.post.hdr, W = 24, H = 14, b = new Uint16Array(W * H * 4); let sum = 0, nan = 0, mn = 1e9, mx = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { V.r.readRenderTargetPixels(rt, (rt.width / 4 * i) | 0, (rt.height / 4 * j) | 0, W, H, b); for (let k = 0; k < b.length; k += 4) { const v = T.DataUtils.fromHalfFloat(b[k + 1]); if (!isFinite(v)) nan++; else { sum += v; mn = Math.min(mn, v); mx = Math.max(mx, v); } } }
        out.push({ hour, w, mean: +(sum / 5376).toFixed(4), min: +mn.toFixed(4), max: +mx.toFixed(3), nan, calls: V.post.stats.calls, tris: V.post.stats.tris, trees: V.trees && V.trees.stat, gl: V.r.getContext().getError() }); }
      return { out, errors: V.errors, stats: V.assets.stats(), programs: V.r.info.programs.length };
    });
  } catch (e) { bad.push('lỗi khi chạy: ' + e.message.slice(0, 400)); }
  if (r) { for (const o of r.out) { console.log(JSON.stringify(o)); if (o.nan) bad.push('điểm ảnh NaN'); if (!(o.mean > 0) || o.max - o.min < 1e-4) bad.push('khung hình rỗng lúc ' + o.hour); if (o.gl) bad.push('lỗi WebGL ' + o.gl); if (o.calls < 5) bad.push('quá ít lệnh vẽ'); } console.log('tài nguyên', JSON.stringify(r.stats), 'chương trình shader', r.programs); if (r.errors.length) console.log('dùng bản thay thế:', r.errors.map(e => e.id).join(', ')); if (!block && r.errors.length) bad.push('có tài nguyên lỗi'); if (block && !r.errors.length) bad.push('không thấy tài nguyên nào bị chặn'); }
  if (g.log.error.length && !(block && g.log.error.every(t => /Failed to load resource/.test(t)))) bad.push('console: ' + g.log.error.slice(0, 3).join('\n')); if (g.log.page.length) bad.push('ngoại lệ: ' + g.log.page.slice(0, 3).join('\n')); if (!block && g.log.net.length) bad.push('mạng: ' + g.log.net.slice(0, 5).join('; ')); if (!block && g.log.warn.length) bad.push('cảnh báo: ' + [...new Set(g.log.warn)].slice(0, 4).join('\n'));
  console.log(bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT', `(q=${q}${block ? ', chặn ' + block : ''}, nạp ${g.ms} ms)`); if (bad.length) console.log(bad.join('\n')); await g.close(); process.exit(bad.length ? 1 : 0);
})();
