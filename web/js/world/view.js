// Gộp các phần của thế giới lại: tạo renderer, vật liệu, địa hình, trời, bộ nạp ô.
import { T, G, NEAR, FAR } from './shade.js';
import { fetchWorld, parseWorld } from './data.js';
import { buildTrims, buildDrive } from './roadnet.js';
import { buildTextures } from './textures.js';
import { wallMaterials, roadMaterial, L } from './materials.js';
import { Terrain } from './terrain.js';
import { farMap } from './farmap.js';
import { Env } from './env.js';
import { Props } from './props.js';
import { Trees } from './trees.js';
import { lakes } from './water.js';
import { Stream } from './stream.js';

export class View {
  constructor(cv, q) {
    this.q = q; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: q.aa !== false, powerPreference: 'high-performance', stencil: false }); r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = q.shadow !== false; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = true; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, NEAR, FAR); this.cam.rotation.order = 'YXZ'; this.dpr = 1; this.resize();
  }
  async load(url, prog) {
    const raw = await fetchWorld(url, n => prog(n, 'map')); prog(0, 'parse'); const W = this.W = await parseWorld(raw); buildTrims(W); buildDrive(W); prog(.2, 'build');
    const tx = this.tx = await buildTextures(this.q.tex !== 'low', k => prog(.2 + k * .5, 'build')); this.terrain = new Terrain(W, tx, farMap(W, this.q.tex !== 'low')); this.scene.add(this.terrain.mesh); prog(.78, 'build');
    this.env = new Env(this.scene, this.r, tx); this.mats = wallMaterials(tx); this.road = roadMaterial(tx, this.terrain.nrm); this.props = new Props(this.scene, this.mats, W); this.trees = new Trees(this.scene, this.r, tx); this.scene.add(this.lakes = lakes(W, tx, this.terrain)); prog(.92, 'build');
    this.stream = new Stream(this.scene, W, raw, this.mats, this.road, this.props, this.trees, this.q); return W;
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  frame(dt) { const c = this.cam; c.updateMatrixWorld(); G.uTime.value = (G.uTime.value + dt) % 3600; L.uSig.value = (G.uTime.value / 48) % 1; this.env.fogY = this.W.H(c.position.x, c.position.z) + 1; this.env.tick(dt, this.focus || c.position); this.terrain.update(c); this.stream.update(c.position); this.r.render(this.scene, c); }
}
export { T, G, L };
