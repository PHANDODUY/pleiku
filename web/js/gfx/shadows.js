// Bóng nắng nhiều tầng (cascaded shadow maps) vẽ chung vào một tấm lưới độ sâu.
// Tầng gần nét, tầng xa thưa; mỗi tầng bám theo lưới điểm ảnh nên bóng không rung khi camera di chuyển.
import { T, G, CAST } from './shader.js';

const SPLIT = { 1: [70], 2: [16, 110], 3: [10, 42, 210], 4: [7, 27, 100, 420] };
const v = new T.Vector3(), c = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), m = new T.Matrix4(), bias = new T.Matrix4();

export class Shadows {
  constructor(renderer) { this.r = renderer; this.n = 0; this.cams = Array.from({ length: 4 }, () => { const k = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); k.layers.set(CAST); k.matrixAutoUpdate = false; return k; }); this.ready = 0; this.calls = 0; this.tris = 0; }

  config({ n = 3, size = 2048, hw = 1, far = 1 }) {
    if (this.n === n && this.size === size && this.hw === hw && this.farK === far) return;
    this.dispose(); Object.assign(this, { n, size, hw, farK: far }); if (!n) { G.uShadow.value = null; return; }
    this.cols = n > 1 ? 2 : 1; this.rows = n > 2 ? 2 : 1; this.split = SPLIT[n].map((d, i) => i ? d * far : d);
    const w = size * this.cols, h = size * this.rows, d = new T.DepthTexture(w, h, T.UnsignedIntType); d.minFilter = d.magFilter = hw ? T.LinearFilter : T.NearestFilter; if (hw) d.compareFunction = T.LessEqualCompare;
    this.rt = new T.WebGLRenderTarget(w, h, { depthTexture: d, format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.rt.scissorTest = true; G.uShadow.value = d; this.ready = 0;
  }
  dispose() { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.rt = null; } }

  // Khối cầu bao quanh đoạn khung nhìn từ a tới b
  fit(cam, a, b) {
    const t = Math.tan(cam.fov * Math.PI / 360), k2 = t * t * (1 + cam.aspect * cam.aspect);
    if (k2 >= (b - a) / (b + a)) return [b, b * Math.sqrt(k2)];
    return [.5 * (a + b) * (1 + k2), .5 * Math.sqrt((b - a) ** 2 + 2 * (a * a + b * b) * k2 + (a + b) ** 2 * k2 * k2)];
  }

  update(scene, cam, dir, frame, force) {
    if (!this.n) return; const r = this.r; if (force) this.ready = 0;
    const list = []; scene.traverseVisible(o => { if (o.userData.cast && (o.layers.mask & (1 << CAST))) { list.push(o, o.material); o.material = o.userData.cast; } });
    const env = scene.environment, auto = scene.matrixWorldAutoUpdate; scene.environment = null; if (auto) scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false;
    this.calls = this.tris = 0; const fw = cam.getWorldDirection(v).clone();
    X.set(0, 1, 0).cross(dir); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(dir, X);
    for (let i = 0; i < this.n; i++) {
      if (this.ready > i && i > 1 && (frame + i) % (i === 2 ? 3 : 7)) continue;          // tầng xa không cần vẽ mỗi khung
      const a = i ? this.split[i - 1] * .86 : cam.near, b = this.split[i], [d, rad0] = this.fit(cam, a, b), rad = Math.ceil(rad0 * 1.03 * 16) / 16, tx = 2 * rad / this.size, S = this.cams[i], back = Math.min(420, 60 + rad * 1.6);
      c.copy(cam.position).addScaledVector(fw, d); const x = Math.floor(c.dot(X) / tx) * tx, y = Math.floor(c.dot(Y) / tx) * tx, z = c.dot(dir) + back;
      m.makeBasis(X, Y, dir); S.matrix.copy(m).setPosition(X.x * x + Y.x * y + dir.x * z, X.y * x + Y.y * y + dir.y * z, X.z * x + Y.z * y + dir.z * z); S.matrixWorld.copy(S.matrix); S.matrixWorldInverse.copy(S.matrix).invert();
      S.left = S.bottom = -rad; S.right = S.top = rad; S.near = 0; S.far = back + rad * 1.15 + 20; S.updateProjectionMatrix();
      const col = i % 2, row = i >> 1, s = this.size; this.rt.viewport.set(col * s, row * s, s, s); this.rt.scissor.copy(this.rt.viewport); r.setRenderTarget(this.rt); r.clear(false, true, false); const ac = r.autoClear; r.autoClear = false; r.render(scene, S); r.autoClear = ac; this.calls += r.info.render.calls; this.tris += r.info.render.triangles;
      const u0 = col / this.cols, v0 = row / this.rows, su = 1 / this.cols, sv = 1 / this.rows; bias.set(.5 * su, 0, 0, .5 * su + u0, 0, .5 * sv, 0, .5 * sv + v0, 0, 0, .5, .5, 0, 0, 0, 1);
      G.uCsm.value[i].multiplyMatrices(bias, S.projectionMatrix).multiply(S.matrixWorldInverse); G.uCsmR.value[i].set(u0, v0, u0 + su, v0 + sv); G.uCsmB.value[i].set(tx, 2 * rad * this.cols, S.far, Math.max(.011, tx * 1.5) / (2 * rad * this.cols)); this.ready = Math.max(this.ready, i + 1);
    }
    for (let i = 0; i < list.length; i += 2) list[i].material = list[i + 1]; scene.environment = env; scene.matrixWorldAutoUpdate = auto; r.setRenderTarget(null);
  }
}
