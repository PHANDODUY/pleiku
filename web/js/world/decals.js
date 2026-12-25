// Lớp dán: miếng vá nhựa, ổ gà, vệt dầu, vệt phanh, lá rụng, đất đỏ tràn, chữ sơn và giấy dán trên tường. Tất cả vẽ trong một lệnh.
// Vị trí do gen.js và houses.js đặt vào props của ô bản đồ với khoá 'dc_<tên>': [x, y, z, góc, tỷ lệ, ngẫu nhiên].
import { T, G, NEAR, standard } from '../gfx/shader.js';
import { DECALS } from './decallist.js';
import { flat } from '../assets/assets.js';

const ID = Object.fromEntries(DECALS.map((d, i) => ['dc_' + d.id, i])), CAP = 420;

export class Decals {
  constructor(scene, assets, terrain) {
    this.as = assets; this.k = 1; const g = this.geo = new T.InstancedBufferGeometry(), pos = [], uv = [], ix = [], X = 2, Y = 6; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { pos.push(i / X - .5, 0, j / Y - .5); uv.push(i / X, j / Y); } for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i; ix.push(a, a + X + 1, a + 1, a + 1, a + X + 1, a + X + 2); }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.a = new T.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); for (const [n, v] of [['iP', this.a], ['iR', this.b]]) { v.setUsage(T.DynamicDrawUsage); g.setAttribute(n, v); } g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.u = { uDA: { value: flat([128, 128, 128, 0], DECALS.length, true) }, uDN: { value: flat([128, 128, 128, 128], DECALS.length) }, uDs: { value: DECALS.map(d => new T.Vector4(d.w, d.h, d.ro, d.wall)) }, ...terrain.nrm };
    this.mesh = new T.Mesh(g, standard({ transparent: true, depthWrite: false, side: T.DoubleSide }, { key: 'decal', uniforms: this.u, defines: '#define PLK_GH 0.05\n#define PLK_GEO_N normalize(vNg)\n', vPars: `attribute vec4 iP,iR; uniform vec4 uDs[${DECALS.length}]; uniform sampler2D uNrm; varying vec2 vU; varying vec3 vNg,vTg; flat varying vec4 vD;
float hT(ivec2 p){ return texelFetch(uHt,clamp(p,ivec2(0),ivec2(uHs)-1),0).r; } vec4 bs(float f){ float a=1.-f; vec4 w; w.x=a*a*a/6.; w.y=(3.*f*f*f-6.*f*f+4.)/6.; w.w=f*f*f/6.; w.z=1.-w.x-w.y-w.w; return w; }
float HH(vec2 p){ vec2 q=(p-uHg.xy)/uHg.z,b=floor(q); ivec2 i=ivec2(b)-1; vec4 wx=bs(q.x-b.x),wy=bs(q.y-b.y); float s=0.; for(int j=0;j<4;j++) s+=wy[j]*dot(wx,vec4(hT(i+ivec2(0,j)),hT(i+ivec2(1,j)),hT(i+ivec2(2,j)),hT(i+ivec2(3,j)))); return s; }`,
      vBegin: `int k_=int(iR.z+.5); vec4 s_=uDs[k_]; float c_=iR.x,n_=iR.y; vec2 sz_=s_.xy*iP.w; vD=vec4(float(k_),s_.z,iR.w,s_.w); vU=uv; vec3 t_=vec3(c_,0.,-n_);
if(s_.w>.5){ vNg=vec3(n_,0.,c_); transformed=iP.xyz+t_*position.x*sz_.x+vec3(0.,position.z*sz_.y,0.)+vNg*.012; vTg=t_; }
else { transformed=iP.xyz+t_*position.x*sz_.x-vec3(n_,0.,c_)*position.z*sz_.y; vec2 w_=transformed.xz+modelMatrix[3].xz; transformed.y=HH(w_)+iP.y; vec2 ns_=(texture2D(uNrm,((w_-uHg.xy)/uHg.z+.5)/uHs).rg-.5)*2.56; vNg=normalize(vec3(-ns_.x,1.,-ns_.y)); vTg=t_; }`,
      vEnd: `gl_Position.z-=2.*${NEAR.toFixed(2)}*(.05/gl_Position.w+.007);`,
      fPars: `uniform highp sampler2DArray uDA; uniform mediump sampler2DArray uDN; varying vec2 vU; varying vec3 vNg,vTg; flat varying vec4 vD;`,
      fSurf: `vec4 t=texture(uDA,vec3(vU,vD.x)); float a=t.a*vD.z*(1.-smoothstep(48.,70.,length(vW-cameraPosition))); if(a<.01) discard; vec2 n=texture(uDN,vec3(vU,vD.x)).ra*2.-1.; vec3 N=normalize(vNg), X=normalize(vTg-N*dot(vTg,N)), Y=cross(N,X); vec3 Nw=normalize(N*sqrt(max(1.-dot(n,n),.05))+X*n.x+Y*n.y); normal=normalize((viewMatrix*vec4(Nw,0.)).xyz); vec3 dc=t.rgb; if(N.y>.7){ float dl=dot(dc,vec3(.3,.5,.2)); dc=mix(vec3(dl),dc,.66); if(vD.x<3.5) dc*=1.55; } /* lớp dán trên đất: bớt gắt màu; miếng vá nhựa sáng theo mặt đường */ diffuseColor=vec4(dc*mix(1.,.55,uWet*step(vD.w,.5)),a); roughnessFactor=mix(vD.y,vD.y*.35,uWet); gSpecO=.7;` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; scene.add(this.mesh); this.mesh.visible = false;
  }
  async load(size, aniso) { const s = size >= 1024 ? 512 : 256, old = this.size; if (old === s) return; this.size = s; const id = (c, z) => `textures/building/decal_${c}_${z}`, o = { aniso: Math.min(aniso, 8), wrap: T.ClampToEdgeWrapping, pri: 5 }, [a, n] = await Promise.all([this.as.texture(id('a', s), { ...o, fb: () => flat([128, 128, 128, 0], DECALS.length, true) }), this.as.texture(id('n', s), { ...o, fb: () => flat([128, 128, 128, 128], DECALS.length) })]); this.u.uDA.value = a; this.u.uDN.value = n; if (old) for (const c of 'an') this.as.release(id(c, old)); }
  refill(chunks, cam) {
    const L = [], R2 = 72 * 72, ox = Math.round(cam.x / 64) * 64, oz = Math.round(cam.z / 64) * 64, a = this.a.array, b = this.b.array; for (const c of chunks) for (const k in c.props || {}) { const id = ID[k]; if (id === undefined) continue; const p = c.props[k]; for (let i = 0; i < p.length; i += 6) { const d = (p[i] - cam.x) ** 2 + (p[i + 2] - cam.z) ** 2; if (d < R2) L.push([d, id, p, i]); } } if (L.length > CAP) L.sort((x, y) => x[0] - y[0]).length = CAP;
    L.forEach(([, id, p, i], n) => { const o = n * 4; a[o] = p[i] - ox; a[o + 1] = p[i + 1]; a[o + 2] = p[i + 2] - oz; a[o + 3] = p[i + 4]; b[o] = Math.cos(p[i + 3]); b[o + 1] = Math.sin(p[i + 3]); b[o + 2] = id; b[o + 3] = .62 + .38 * p[i + 5]; }); this.mesh.position.set(ox, 0, oz); this.geo.instanceCount = this.n = L.length; this.mesh.visible = L.length > 0; for (const q of [this.a, this.b]) { q.clearUpdateRanges(); q.addUpdateRange(0, L.length * 4); q.needsUpdate = true; }
  }
}
