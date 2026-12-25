#!/usr/bin/env node
// Kiểm tra giao thông bằng cách cho chạy nhanh nhiều phút mà không dựng hình: xe chồng nhau, kẹt, ra khỏi đường, vượt đèn đỏ.
// node tests/traffic.cjs [--sec=90] [--q=high] [--at="x,z;x,z"]
const { open, arg } = require('./lib.cjs');
(async () => {
  const g = await open({ root: arg('root'), url: `/index.html?dev&q=${arg('q', 'high')}&aa=fxaa`, w: 320, h: 180 }); if (!g.ready) { console.log(JSON.stringify(g.log).slice(0, 1500)); process.exit(1); } let bad = 0;
  for (const at of String(arg('at', '-160,675;900,1230;95,-376')).split(';')) {
    const [x, z] = at.split(',').map(Number), r = await g.p.evaluate(async ([x, z, sec]) => {
      const { Traffic } = await import('./js/game/traffic.js'), { L } = await import('./js/world/materials.js'), W = V.W; look(x, z, 2, 1.4, 0); await settle(); const t = new Traffic(V); V.focus = V.cam.position; t.draw = () => { t.stat = { xe: 0, nguoi: 0 }; }; t.seen = () => false; const S = { n: 0, overlap: 0, off: 0, red: 0, cross: 0, v: 0, stuck: 0, dead: 0 }, st = new Map(), t0 = performance.now(); let ms = 0;
      for (let k = 0; k < sec * 20; k++) { const old = new Map(t.A.map(a => [a.id, { e: a.h >> 1, s: a.s, turn: !!a.turn, h: a.h }])); L.uSig.value = (k / 20 / 48) % 1; const q = performance.now(); t.update(1 / 20, V.cam, { x, z, yaw: 1.4, v: 0, hl: 2.3, hw: .9, car: 1 }); ms += performance.now() - q; for (const a of t.A) { const o = old.get(a.id); if (o && !o.turn && a.turn) { const e = o.e, v = o.h & 1 ? W.ea[e] : W.eb[e]; if (W.isSignal[v] && W.ec[e] <= 4 && W.elen[e] > 18) { S.cross++; const ph = (L.uSig.value + (Math.abs(a.dx) > .707 ? .5 : 0)) % 1; if (ph > .49) S.red++; /* 0,42 tới 0,48 là đèn vàng */ } } }
        if (k % 10 === 0 && k > 100) { const A = t.A; for (let i = 0; i < A.length; i++) { const a = A[i]; S.n++; S.v += a.v; if (a.wait > 7) S.stuck++; if (!a.turn) { const q = {}; t.pos(a.h, a.s, 0, q); if (Math.hypot(q.x - a.x, q.z - a.z) > W.ew[a.h >> 1] / 2 + .3) S.off++; } for (let j = i + 1; j < A.length; j++) { const b = A[j], rx = b.x - a.x, rz = b.z - a.z, f = Math.abs(rx * a.dx + rz * a.dz), l = Math.abs(-rx * a.dz + rz * a.dx); if (f < (a.hl + b.hl) * .8 && l < (a.hw + b.hw) * .8) S.overlap++; } } } }
      return { xe: t.A.length, nguoi: t.P.length, dau: t.D.length, ngoi: t.S.length, 'chồng %': +(S.overlap / S.n * 100).toFixed(2), 'kẹt %': +(S.stuck / S.n * 100).toFixed(2), 'ngoài đường %': +(S.off / S.n * 100).toFixed(2), 'qua đèn': S.cross, 'vượt đỏ': S.red, 'km/h': +(S.v / S.n * 3.6).toFixed(1), 'ms mỗi khung': +(ms / (sec * 20)).toFixed(2) };
    }, [x, z, +arg('sec', 90)]); const ok = r['chồng %'] < 2.5 && r['kẹt %'] < 4 && r['ngoài đường %'] < 1 && r['vượt đỏ'] <= Math.max(1, r['qua đèn'] * .05) && r['km/h'] > 8; if (!ok) bad = 1; console.log(ok ? 'đạt ' : 'HỎNG', at, JSON.stringify(r));
  }
  for (const k in g.log) if (g.log[k].length) { bad = 1; console.log(k, g.log[k].slice(0, 2).join('\n').slice(0, 900)); } await g.close(); console.log(bad ? 'HỎNG' : 'ĐẠT'); process.exit(bad);
})();
