// Trang thử khung hình: chỉ dùng khi phát triển (index.html?dev)
import { View, T, G } from './world/view.js';
import { setQ } from './gfx/shader.js';
import { make } from './gfx/quality.js';
export async function dev(cv) {
  const ps = new URLSearchParams(location.search), q = make(ps.get('q') || 'high'); for (const [k, x] of ps) if (k in q) q[k] = isNaN(+x) ? x : +x; const v = new View(cv, q); if (ps.get('dbg')) setQ({ dbg: +ps.get('dbg') }); window.V = v; window.T = T; window.G = G; await v.load('data/world.bin', () => {});
  window.look = (x, z, h, yaw, pitch, fov = 60) => { const c = v.cam; c.fov = fov; c.updateProjectionMatrix(); c.position.set(x, v.W.H(x, z) + h, z); c.rotation.set(pitch, yaw, 0); v.focus = c.position; };
  window.step = async n => { for (let i = 0; i < n; i++) { v.frame(1 / 30); await new Promise(r => setTimeout(r, 0)); } }; window.settle = async (max = 400) => { let k = 0; v.stream.snap = true; for (let i = 0; i < max && k < 3; i++) { v.cam.updateMatrixWorld(); v.stream.update(v.cam.position); await new Promise(r => setTimeout(r, 4)); k = v.stream.ready && !v.stream.busy ? k + 1 : 0; } }; window.READY = 1;
}
