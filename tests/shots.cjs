#!/usr/bin/env node
// Chụp ảnh ở các camera cố định. node tests/shots.cjs --out=<thư mục> [--only=<mẫu>] [--q=high] [--w=1280] [--h=720] [--part=1/3] [--root=web]
const { open, arg } = require('./lib.cjs'), cams = require('./cameras.cjs'), fs = require('fs');
(async () => {
  const out = arg('out', 'tests/out'), only = new RegExp(arg('only', '.')), [pi, pn] = String(arg('part', '1/1')).split('/').map(Number), w = +arg('w', 1280), h = +arg('h', 720), L = cams[arg('set', 'V2')].filter(c => only.test(c.n)).filter((c, i) => i % pn === pi - 1); fs.mkdirSync(out, { recursive: true });
  const g = await open({ root: arg('root'), url: `/index.html?dev&q=${arg('q', 'high')}${arg('x', '')}`, w, h }); if (!g.ready) { console.log('không khởi động được', JSON.stringify(g.log).slice(0, 1500)); process.exit(1); }
  for (const c of L) {
    const t = Date.now(), r = await g.p.evaluate(async c => {
      const e = V.env; e.auto = false; e.rate = 0; e.hour = c.hour; e.setWeather(c.w, true); e.w.wet = c.wet || 0; let { x, z, yaw } = c, info = '';
      if (c.tree) { look(c.tree[0], c.tree[1], 2, 0, 0); await settle();  let b = 1e9, q; for (const ch of V.stream.map.values()) for (let i = 0; ch.trees && i < ch.trees.length; i += 6) if (ch.trees[i + 5] === 0) { const d = Math.hypot(ch.trees[i] - c.tree[0], ch.trees[i + 2] - c.tree[1]); if (d < b) { b = d; q = i; info = [ch.trees[i], ch.trees[i + 2]]; } } const a = 2.2; x = info[0] + Math.cos(a) * c.d; z = info[1] + Math.sin(a) * c.d; yaw = Math.atan2(x - info[0], z - info[1]) - .10; }
      look(x, z, c.h, yaw, c.pitch, c.fov); await settle(); await step(1); for (let i = 0; i < 100 && V.assets.stats().load; i++) await new Promise(r => setTimeout(r, 40)); V.cut = true; V.post.reset(); await step(V.q.aa === 'taa' ? 12 : 2); return { info, calls: V.post.stats.calls, tris: V.post.stats.tris, trees: V.trees.stat, ex: +V.env.exposure.toFixed(2) };
    }, c); await g.p.screenshot({ path: `${out}/${c.n}.jpg`, type: 'jpeg', quality: 90 }); console.log(c.n, ((Date.now() - t) / 1000).toFixed(1) + ' giây', JSON.stringify(r));
  }
  for (const k in g.log) if (g.log[k].length) console.log(k, [...new Set(g.log[k])].slice(0, 5).join('\n').slice(0, 1500)); await g.close();
})();
