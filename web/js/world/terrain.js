// Địa hình nhiều mức chi tiết (CDLOD): cây tứ phân chọn ô trên CPU, độ cao nội suy B-spline trong vertex shader, khớp với World.H
import { T, G, lambert, HEAD_FN } from './shade.js';
import { COVER } from './data.js';

// màu sRGB: [chính, phụ, lớp chi tiết]
export const PAL = []; const P = (c, a, b, d) => PAL[c] = [a, b, d];
P(COVER.GRASS, '#8a9356', '#aa9f64', 0); P(COVER.URBAN, '#b3a797', '#a48a74', 1); P(COVER.COFFEE, '#6f4a30', '#5c6a35', 3); P(COVER.TEA, '#5f7f36', '#7a5236', 0); P(COVER.PINE, '#8d6040', '#6d6a3c', 2); P(COVER.TREE, '#5e6b36', '#77613c', 3); P(COVER.RED, '#a0502f', '#8b4329', 1); P(COVER.WATER, '#5a5a48', '#6a5a42', 1);
P(COVER.CROP, '#8b8a48', '#94573a', 1); P(COVER.PINK, '#c08a86', '#a8906a', 0); P(COVER.ROCK, '#85807a', '#7a5a48', 4); P(COVER.PADDY, '#8fa048', '#b0a25a', 0); P(COVER.DAQUY, '#8a9040', '#b59a2c', 0); P(COVER.PLAZA, '#b3aca2', '#a59d94', 7); P(COVER.LAWN, '#7f9454', '#96a05c', 0);

export class Terrain {
  constructor(W, tx, far) {
    this.W = W; const ht = new T.DataTexture(W.height, W.hw, W.hh, T.RedFormat, T.FloatType); ht.minFilter = ht.magFilter = T.NearestFilter; ht.needsUpdate = true;
    const n = W.hw * W.hh, nd = new Uint8Array(n * 4), h = W.height, w = W.hw, enc = s => Math.max(0, Math.min(255, (s / 1.28 * .5 + .5) * 255 + .5)), sm = (i, d) => (h[i - d] + 4 * h[i] + h[i + d]) / 6;
    for (let j = 1; j < W.hh - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i, sx = (sm(k + 1, w) - sm(k - 1, w)) / (2 * W.cellH), sz = (sm(k + w, 1) - sm(k - w, 1)) / (2 * W.cellH); nd[k * 4] = enc(sx); nd[k * 4 + 1] = enc(sz); nd[k * 4 + 3] = 255; }
    const nt = new T.DataTexture(nd, w, W.hh); nt.minFilter = T.LinearFilter; nt.magFilter = T.LinearFilter; nt.needsUpdate = true;
    const ct = new T.DataTexture(W.cover, W.cw, W.ch, T.RedFormat, T.UnsignedByteType); ct.minFilter = ct.magFilter = T.NearestFilter; ct.unpackAlignment = 1; ct.needsUpdate = true;
    this.nrm = { uNrm: { value: nt }, uHg: { value: new T.Vector4(W.hx0, W.hz0, W.cellH, 0) }, uHs: { value: new T.Vector2(W.hw, W.hh) } };
    const lin = c => { const k = new T.Color(c); return new T.Vector3(k.r, k.g, k.b); };
    this.u = { uHt: { value: ht }, uCov: { value: ct }, uCg: { value: new T.Vector4(W.x0, W.z0, W.cellC, 0) }, uCs: { value: new T.Vector2(W.cw, W.ch) }, uOrg: { value: new T.Vector2() }, uCamR: { value: new T.Vector3() }, uDet: { value: tx.det }, uNoise: { value: tx.noise }, uFar: { value: far }, uFr: { value: new T.Vector4(W.x0, W.z0, W.x1 - W.x0, W.z1 - W.z0) }, uPa: { value: PAL.map(p => lin(p[0])) }, uPb: { value: PAL.map(p => lin(p[1])) }, uPl: { value: PAL.map(p => p[2]) }, ...this.nrm };
    const N = 8, pos = [], idx = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(i, 0, j); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    const g = this.geo = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); this.inst = new T.InstancedBufferAttribute(new Float32Array(1400 * 4), 4); this.inst.setUsage(T.DynamicDrawUsage); g.setAttribute('aT', this.inst); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    const mat = lambert({}, {
      key: 'terrain', uniforms: this.u,
      vPars: `attribute vec4 aT; uniform highp sampler2D uHt; uniform vec4 uHg; uniform vec2 uHs,uOrg; uniform vec3 uCamR; varying float vLv;
float hT(ivec2 p){ return texelFetch(uHt,clamp(p,ivec2(0),ivec2(uHs)-1),0).r; }
vec4 bs(float f){ float a=1.-f; vec4 w; w.x=a*a*a/6.; w.y=(3.*f*f*f-6.*f*f+4.)/6.; w.w=f*f*f/6.; w.z=1.-w.x-w.y-w.w; return w; }
float HH(vec2 p){ vec2 q=(p-uHg.xy)/uHg.z,b=floor(q); ivec2 i=ivec2(b)-1; vec4 wx=bs(q.x-b.x),wy=bs(q.y-b.y); float s=0.; for(int j=0;j<4;j++) s+=wy[j]*dot(wx,vec4(hT(i+ivec2(0,j)),hT(i+ivec2(1,j)),hT(i+ivec2(2,j)),hT(i+ivec2(3,j)))); return s; }`,
      vBegin: `vec2 g_=position.xz, w_=aT.xy+g_*aT.z; float d_=length(vec3(w_.x-uCamR.x,uCamR.y,w_.y-uCamR.z)), m_=clamp((d_/aT.w-.8)/.18,0.,1.); g_-=fract(g_*.5)*2.*m_; w_=aT.xy+g_*aT.z; transformed=vec3(w_.x,HH(w_+uOrg),w_.y); vLv=aT.z;`,
      vNormal: `objectNormal=vec3(0.,1.,0.);`,
      fPars: `uniform sampler2D uCov,uNrm,uNoise,uFar; uniform highp sampler2DArray uDet; uniform vec4 uCg,uHg,uFr; uniform vec2 uCs,uHs; uniform vec3 uPa[15],uPb[15]; uniform float uPl[15]; varying float vLv; vec3 gN,gEm; ${HEAD_FN}
int cv(ivec2 p){ return int(texelFetch(uCov,clamp(p,ivec2(0),ivec2(uCs)-1),0).r*255.+.5); }`,
      fColor: `
vec2 P=vFogW.xz; float dst=length(vFogW-cameraPosition); vec4 nL=texture2D(uNoise,P*.0047),nM=texture2D(uNoise,P*.043); vec2 ns=(texture2D(uNrm,((P-uHg.xy)/uHg.z+.5)/uHs).rg-.5)*2.56; gN=normalize(vec3(-ns.x,1.,-ns.y));
vec2 q=(P-uCg.xy)/uCg.z+(nM.rg-.5)*.8+(nL.gr-.5)*.5, b=floor(q), f=smoothstep(.18,.82,q-b); ivec2 i=ivec2(b); int c0=cv(i),c1=cv(i+ivec2(1,0)),c2=cv(i+ivec2(0,1)),c3=cv(i+ivec2(1,1)); vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
float t=clamp(nL.r*.75+nM.g*.55-.18,0.,1.); vec3 c=w.x*mix(uPa[c0],uPb[c0],t)+w.y*mix(uPa[c1],uPb[c1],t)+w.z*mix(uPa[c2],uPb[c2],t)+w.w*mix(uPa[c3],uPb[c3],t);
int cm=c0; float wm=w.x; if(w.y>wm){ wm=w.y; cm=c1; } if(w.z>wm){ wm=w.z; cm=c2; } if(w.w>wm) cm=c3; bool inF=P.x>uFr.x&&P.y>uFr.y&&P.x<uFr.x+uFr.z&&P.y<uFr.y+uFr.w; if(!inF){ c=mix(uPa[0],uPa[5],smoothstep(.35,.65,nL.r)); cm=5; }
float ly=uPl[cm]; vec3 d1=texture(uDet,vec3(P*(ly>6.5?.25:.36),ly)).rgb*2., d2=texture(uDet,vec3(P*.047+.3,ly)).rgb*2.; float kn=1.-smoothstep(40.,190.,dst); c*=mix(vec3(1.),d1,kn)*mix(vec3(1.),d2,cm==1?.22:.4);
if(cm==3||cm==8||cm==2){ float r=sin((P.x*.55+P.y*.84+nM.r*1.5)*(cm==2?2.1:cm==3?4.2:3.2)); c=mix(c,cm==8?vec3(.22,.09,.045):cm==3?vec3(.1,.17,.04):c*.8,smoothstep(.2,.9,r)*.35*(1.-smoothstep(120.,500.,dst))); }
float sl=length(ns); c=mix(c,vec3(.25,.095,.05),smoothstep(.42,.8,sl+nM.r*.2)*.7);
if(inF){ vec2 fu=(P-uFr.xy)/uFr.zw; vec3 fc=texture2D(uFar,vec2(fu.x,1.-fu.y)).rgb; c=mix(c,fc*(.9+.2*nM.g),smoothstep(350.,1100.,dst)); }
c*=1.-uWet*.36; diffuseColor.rgb=c; gEm=c*headLight(vFogW,gN);`,
      fNormal: `normal=normalize((viewMatrix*vec4(gN,0.)).xyz);`, fEmissive: 'totalEmissiveRadiance+=gEm;',
    });
    this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.fr = new T.Frustum(); this.m4 = new T.Matrix4(); this.box = new T.Box3(); this.lod = 1;
    // cao nhất, thấp nhất theo ô 1024 m để loại ô ngoài khung nhìn
    const B = 1024; this.bx = Math.ceil(W.hw * W.cellH / B); this.bz = Math.ceil(W.hh * W.cellH / B); this.mn = new Float32Array(this.bx * this.bz).fill(1e9); this.mx = new Float32Array(this.bx * this.bz).fill(-1e9); for (let j = 0; j < W.hh; j++) for (let i = 0; i < w; i++) { const k = (j * W.cellH / B | 0) * this.bx + (i * W.cellH / B | 0), v = h[j * w + i]; if (v < this.mn[k]) this.mn[k] = v; if (v > this.mx[k]) this.mx[k] = v; }
  }
  update(cam) {
    const W = this.W, p = cam.position, ox = Math.round(p.x / 32) * 32, oz = Math.round(p.z / 32) * 32, gy = W.H(p.x, p.z), ch = Math.max(0, p.y - gy); this.mesh.position.set(ox, 0, oz); this.mesh.updateMatrixWorld(); this.u.uOrg.value.set(ox, oz); this.u.uCamR.value.set(p.x - ox, ch, p.z - oz);
    this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const a = this.inst.array, R = l => 160 * this.lod * 2 ** l, B = 1024, bb = this.box; let n = 0;
    const range = (x, z, s) => { let lo = 1e9, hi = -1e9; const i0 = Math.max(0, (x - W.hx0) / B | 0), i1 = Math.min(this.bx - 1, (x + s - W.hx0) / B | 0), j0 = Math.max(0, (z - W.hz0) / B | 0), j1 = Math.min(this.bz - 1, (z + s - W.hz0) / B | 0); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { lo = Math.min(lo, this.mn[j * this.bx + i]); hi = Math.max(hi, this.mx[j * this.bx + i]); } bb.min.set(x, lo - 2, z); bb.max.set(x + s, hi + 2, z + s); };
    const go = (x, z, L) => {
      const s = 32 * 2 ** L; if (x > W.hx0 + W.hw * W.cellH || z > W.hz0 + W.hh * W.cellH) return; range(x, z, s); if (!this.fr.intersectsBox(bb)) return;
      if (L) { const dx = Math.max(x - p.x, 0, p.x - x - s), dz = Math.max(z - p.z, 0, p.z - z - s); if (dx * dx + dz * dz + ch * ch < R(L - 1) ** 2) { const h = s / 2; go(x, z, L - 1); go(x + h, z, L - 1); go(x, z + h, L - 1); go(x + h, z + h, L - 1); return; } }
      if (n < 1400) { a[n * 4] = x - ox; a[n * 4 + 1] = z - oz; a[n * 4 + 2] = s / 8; a[n * 4 + 3] = R(L); n++; }
    };
    const S = 8192, x0 = Math.floor(W.hx0 / S) * S, z0 = Math.floor(W.hz0 / S) * S; for (let z = z0; z < W.hz0 + W.hh * W.cellH; z += S) for (let x = x0; x < W.hx0 + W.hw * W.cellH; x += S) go(x, z, 8);
    this.geo.instanceCount = this.tiles = n; this.inst.clearUpdateRanges(); this.inst.addUpdateRange(0, n * 4); this.inst.needsUpdate = true;
  }
}
