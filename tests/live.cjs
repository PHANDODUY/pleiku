#!/usr/bin/env node
// Giữ một trang thử mở sẵn để chỉnh hình nhanh. Bật: node tests/live.cjs --port=7001 [--q=high] [--w=960] [--h=536] &
// Gửi mã:  curl -s localhost:7001/js --data 'return V.env.exposure'      Chụp: curl -s "localhost:7001/shot?f=/duong/dan.jpg"      Tải lại: curl -s localhost:7001/reload      Tắt: /quit
const { open, arg } = require('./lib.cjs'), http = require('http');
(async () => {
  const url = String(arg('url', `/index.html?dev&q=${arg('q', 'high')}${arg('x', '&aa=fxaa')}`)), o = { root: arg('root'), url, w: +arg('w', 960), h: +arg('h', 536), wait: String(arg('wait', 'window.READY')), scale: +arg('scale', 1), mobile: !!arg('mobile') }; let g = await open(o); let last = Date.now();
  const F = () => { const d = document; return 0; }; void F; const t0 = Date.now();
  http.createServer((q, s) => { let b = ''; q.on('data', c => b += c); q.on('end', async () => { last = Date.now(); const u = new URL(q.url, 'http://x'); let r = 'ok'; try {
    if (u.pathname === '/js') r = JSON.stringify(await g.p.evaluate(c => (0, eval)(`(async()=>{${c}\n})()`), b)) || 'undefined';
    else if (u.pathname === '/shot') { await g.p.screenshot({ path: u.searchParams.get('f'), type: 'jpeg', quality: 92 }); }
    else if (u.pathname === '/size') { await g.p.setViewportSize({ width: +u.searchParams.get('w'), height: +u.searchParams.get('h') }); }
    else if (u.pathname === '/reload') { const t = Date.now(); g.log.error.length = g.log.page.length = g.log.warn.length = g.log.net.length = 0; await g.p.reload(); await g.p.waitForFunction(o.wait, null, { timeout: 60000 }); r = `tải lại ${((Date.now() - t) / 1000).toFixed(1)} giây`; }
    else if (u.pathname === '/log') r = JSON.stringify(g.log).slice(0, 4000); else if (u.pathname === '/quit') { s.end('tắt'); await g.close(); process.exit(0); }
  } catch (e) { r = 'LỖI ' + String(e.message || e).slice(0, 1800) + '\n' + JSON.stringify(g.log).slice(0, 1500); } s.end(r + '\n'); }); }).listen(+arg('port', 7001), () => console.log('sẵn sàng', ((Date.now() - t0 + g.ms) / 1000).toFixed(1) + ' giây', g.ready, JSON.stringify(g.log).slice(0, 600)));
  setInterval(async () => { if (Date.now() - last > 45 * 60000) { await g.close(); process.exit(0); } }, 60000);
})();
