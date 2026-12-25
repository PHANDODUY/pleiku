import { parseWorld } from './data.js';
import { Gen, transferables } from './gen.js';
import { buildLandmark } from './landmarks.js';
let G;
onmessage = async ({ data: m }) => {
  try {
    if (m.init) { G = new Gen(await parseWorld(new Uint8Array(m.init))); postMessage({ ready: 1 }); return; }
    const r = m.lm ? { lm: m.lm, ...buildLandmark(G.W, m.lm) } : m.sub ? G.detail(m.c, m.i, m.j) : G.chunk(m.c, m.near); r.id = m.id; postMessage(r, transferables(r));
  } catch (e) { postMessage({ err: String(e && e.stack || e), id: m.id }); }
};
