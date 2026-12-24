// Cây dựng từ bản quét 3D. Ba mức lưới khi ở gần, ảnh chụp 8 hướng có pháp tuyến khi ở xa, chuyển mức bằng tan dần nên không giật.
import { T, G, standard, caster, castShadow, CAST } from '../gfx/shader.js';
import { loadTex } from '../gfx/mats.js';
import { gmMat, GML } from '../gfx/groundmap.js';
import { hash } from '../core/util.js';

// loại cây trong dữ liệu ô bản đồ -> các mẫu cây có thể dùng [mẫu, tỷ lệ, phần]
const KIND = [
  [['pine_a', 1, .42], ['pine_c', 1.05, .8], ['pine_s', 1.25, 1]],            // 0 thông ba lá
  [['ficus1', 1.55, .5], ['broad', .72, 1]],                                  // 1 cây tán tròn
  [['tall', 1, .8], ['broad', .95, 1]],                                       // 2 dầu, sao đen
  [['small', 1.7, .4], ['ficus2', 1.7, .7], ['broad', .66, 1]],               // 3 cây tạp
  [['palm', 1, 1]],                                                           // 4 cau
  [['small', 1.45, 1]],                                                       // 5 bằng lăng
  [['broad', .62, 1]],                                                        // 6 phượng (tháng 12 không có hoa)
  [['banana', 1, 1]], [['bamboo', 1, 1]],                                     // 7 chuối, 8 tre
  [['bush_a', 1, .5], ['bush_b', 1.2, 1]], [['coffee', 1, 1]], [['daquy', 1, 1]], [['ficus3', 1, 1]], [['ficus1', 1, 1]], [['ficus2', 1, 1]], // 9 bụi, 10 cà phê, 11 dã quỳ, 12-14 cây thế trong chậu
];
export const TREE_R = [.3, .35, .35, .3, .14, .2, .35, .3, .9, 0, .2, 0, .3, .35, .35];   // bán kính va chạm thân

const V_INST = `attribute vec4 iP,iR,aX; flat varying int vL; varying vec2 vU; varying vec4 vC; flat varying vec2 vF;`;
const V_POS = `float sc_=iP.w, h_=position.y*sc_; vec3 lp_=position*sc_; vL=int(aX.x*255.+.5); vU=uv; vF=iR.wz; vC=vec4(aX.yzw,h_);
{ float t_=uTime, ph=iP.x*.071+iP.z*.093, k=uWind, a=h_*h_*.00011*k; vec2 sw=vec2(sin(t_*.83+ph)+.45*sin(t_*2.1+ph*3.),cos(t_*.71+ph*1.3)*.6); lp_.xz+=(sw+vec2(.8,.3))*a*(h_>12.?12./h_:1.);
  if(vC.z>.5){ float p2=vC.y*39.+ph*7.; vec3 fl=vec3(sin(t_*2.3+p2)+.4*sin(t_*5.7+p2*1.7),.7*sin(t_*2.9+p2*1.3),cos(t_*2.6+p2)); lp_+=fl*(.018+.030*vC.x)*k; lp_+=normal*.010*sin(t_*9.+p2+position.x*40.)*k; } }
mat2 rt_=mat2(iR.x,-iR.y,iR.y,iR.x); lp_.xz=rt_*lp_.xz; transformed=iP.xyz+lp_;`;
const V_NRM = `objectNormal.xz=mat2(iR.x,-iR.y,iR.y,iR.x)*objectNormal.xz;`;

export class Plants {
  constructor(scene, r) { this.scene = scene; this.r = r; this.pool = {}; this.near = []; this.q = 1; this.org = new T.Vector3(1e9, 0, 0); this.fr = new T.Frustum(); this.m4 = new T.Matrix4(); this.sph = new T.Sphere(); this.u = { uLA: { value: null }, uLN: { value: null }, uBA: { value: null }, uBN: { value: null }, uIA: { value: null }, uIN: { value: null }, uImpR: { value: new T.Vector4(120, 1200, 0, 0) } }; }

  async load(url, size, aniso) {
    const s = size >= 1024 ? '' : '_s', [buf, ...t] = await Promise.all([fetch(url).then(x => x.arrayBuffer()), ...['leaf_a', 'leaf_n', 'bark_a', 'bark_n', 'imp_a', 'imp_n'].map((n, i) => loadTex(this.r, n + s + '.ktx2', { aniso: i < 4 ? Math.min(aniso, 8) : 2, wrap: i < 2 || i > 3 ? T.ClampToEdgeWrapping : T.RepeatWrapping }))]); ['uLA', 'uLN', 'uBA', 'uBN', 'uIA', 'uIN'].forEach((k, i) => this.u[k].value = t[i]);
    const dv = new DataView(buf), hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), base = 8 + hl; this.meta = H; this.sp = {}; H.sp.forEach((s, i) => { s.i = i; this.sp[s.id] = s; });
    this.build(buf, base, H);
  }
  build(buf, base, H) {
    const um = this.u, leafFn = `uniform highp sampler2DArray uLA,uBA; uniform mediump sampler2DArray uLN,uBN; flat varying int vL; varying vec2 vU; varying vec4 vC; flat varying vec2 vF; float ign2(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
bool faded(){ float h=ign2(gl_FragCoord.xy+17.); return vF.x>=0.?h>=vF.x:h<-vF.x; }`;
    const M = this.M = { key: 'plant', uniforms: um, defines: '#define PLK_FOLIAGE\n#define PLK_GH max(vC.w,0.)\n', vPars: V_INST, vNormal: V_NRM, vBegin: V_POS, fPars: leafFn, fSurf: `
if(abs(vF.x)<.999&&faded()) discard; float hv=vF.y; vec3 c,N0=normalize(vNormal);
if(vL>=128){ vec3 q=vec3(vU,float(vL-128)); vec4 t=texture(uLA,q); float ml=max(0.,.5*log2(max(dot(dFdx(vU),dFdx(vU)),dot(dFdy(vU),dFdy(vU)))*262144.)), a=t.a*(1.+ml*.26);
#ifdef PLK_A2C
 a=clamp((a-.45)/max(fwidth(a),.001)+.5,0.,1.); if(a<.03) discard; diffuseColor.a=a;
#else
 if(a<.45) discard;
#endif
 c=t.rgb; vec2 n=texture(uLN,q).ra*2.-1.; vec3 p1=dFdx(vViewPosition),p2=dFdy(vViewPosition); vec2 d1=dFdx(vU),d2=dFdy(vU); vec3 a1=cross(p2,N0),b1=cross(N0,p1),X=a1*d1.x+b1*d2.x,Y=a1*d1.y+b1*d2.y; float m=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20)); normal=normalize(N0-(X*n.x+Y*n.y)*m*.62);
 vec3 tn=mix(vec3(1.10,1.02,.80),vec3(.86,1.,.98),hv); c*=tn*(.88+.24*fract(hv*7.3+vC.y*3.1)); float ao=.18+.82*vC.x; gAO=ao; c*=mix(.72,1.,vC.x); roughnessFactor=.56; gSpecO=ao*.8; gTrans=c*vec3(1.15,1.30,.45)*.85*mix(.35,1.,vC.x); }
else { vec3 q=vec3(vU,float(vL)); c=texture(uBA,q).rgb; vec2 n=texture(uBN,q).ra*2.-1.; vec3 p1=dFdx(vViewPosition),p2=dFdy(vViewPosition); vec2 d1=dFdx(vU),d2=dFdy(vU); vec3 a1=cross(p2,N0),b1=cross(N0,p1),X=a1*d1.x+b1*d2.x,Y=a1*d1.y+b1*d2.y; float m=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20)); normal=normalize(N0-(X*n.x+Y*n.y)*m*.9); gAO=.30+.70*vC.x; gAO*=mix(.45,1.,smoothstep(0.,.5,vC.w)); c*=mix(vec3(.78,.62,.52),vec3(1.),smoothstep(.1,.9,vC.w)); roughnessFactor=mix(.88,.5,uWet*.7); c*=mix(1.,.62,uWet); }
diffuseColor.rgb=c;` };
    const cast = caster({ ...M, castPars: `uniform highp sampler2DArray uLA; flat varying int vL; varying vec2 vU; varying vec4 vC;`, castDiscard: `if(vL>=128&&texture(uLA,vec3(vU,float(vL-128))).a<.42) discard;` });
    this.mat = standard({ side: T.DoubleSide }, M); this.cast = cast;
    const attr = (o, k, n, Ty, norm) => new T.BufferAttribute(new Ty(buf, base + o[k], o.nv * n), n, norm), CAP = [70, 260, 900], SCAP = [0, 160, 420];
    for (const s of H.sp) {
      const P = this.pool[s.id] = { lod: [], sh: [] }; s.lods.forEach((o, l) => {
        const mk = (cap, mat, shadow) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', attr(o, 'p', 4, Int16Array, true)); g.setAttribute('normal', attr(o, 'n', 4, Int8Array, true)); g.setAttribute('uv', attr(o, 'u', 2, Float32Array)); g.setAttribute('aX', attr(o, 'a', 4, Uint8Array, true)); g.setIndex(new T.BufferAttribute(new (o.w === 2 ? Uint16Array : Uint32Array)(buf, base + o.i, o.ni), 1)); const a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4), b = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', a); g.setAttribute('iR', b); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.visible = false; if (shadow) { m.layers.set(CAST); m.userData.cast = cast; } this.scene.add(m); return { m, a, b, cap, n: 0, S: o.S }; };
        P.lod.push(mk(CAP[l], this.mat)); P.sh.push(l ? mk(SCAP[l], cast, 1) : null);
      });
    }
    // cây ở xa: mặt phẳng quay về camera, ảnh theo hướng nhìn
    this.icap = 30000; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ia = new T.InstancedBufferAttribute(new Float32Array(this.icap * 4), 4); this.ib = new T.InstancedBufferAttribute(new Float32Array(this.icap * 4), 4); for (const a of [this.ia, this.ib]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', this.ia); g.setAttribute('iR', this.ib); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    um.uSz = { value: H.sp.map(s => new T.Vector4(s.R, s.H, s.imp, 0)) };
    this.imp = new T.Mesh(g, standard({ side: T.DoubleSide }, { key: 'plantimp', uniforms: um, defines: '#define PLK_FOLIAGE\n#define PLK_GH 4.\n#define NSP ' + H.sp.length + '\n', vPars: `attribute vec4 iP,iR; uniform vec4 uSz[NSP],uImpR; varying vec2 vU; flat varying vec4 vI; varying vec3 vR3; varying vec3 vD3; flat varying float vHv,vFd;`,
      vBegin: `vec3 cc_=cameraPosition-modelMatrix[3].xyz, dv_=cc_-iP.xyz; float dd_=length(dv_.xz); vec2 d_=dv_.xz/max(dd_,.01); vec4 sz_=uSz[int(iR.z+.5)]; float near_=uImpR.x*clamp(sz_.y*iP.w/14.,.30,1.35); vFd=clamp((dd_-near_)/(near_*.16),0.,1.); vec2 lc_=vec2(d_.x*iR.x-d_.y*iR.y,d_.x*iR.y+d_.y*iR.x); float az_=atan(-lc_.y,lc_.x)/6.2831853*8.; az_=az_<0.?az_+8.:az_; float f0_=floor(az_); vI=vec4(sz_.z+mod(f0_,8.),sz_.z+mod(f0_+1.,8.),az_-f0_,0.); vR3=vec3(d_.y,0.,-d_.x); vD3=vec3(d_.x,0.,d_.y); vU=vec2(position.x*.5+.5,position.y); vHv=iR.w; float s_=iP.w*step(.001,vFd); float sw_=sin(uTime*.83+iP.x*.071+iP.z*.093)*uWind*.012*position.y*position.y*sz_.y*.1; transformed=iP.xyz+(vR3*(position.x*sz_.x+sw_)+vec3(0.,position.y*sz_.y,0.))*s_;`,
      fPars: `uniform highp sampler2DArray uIA; uniform mediump sampler2DArray uIN; varying vec2 vU; flat varying vec4 vI; varying vec3 vR3,vD3; flat varying float vHv,vFd; float ign2(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`,
      fSurf: `if(vFd<.999&&ign2(gl_FragCoord.xy+17.)<1.-vFd) discard; vec4 a=texture(uIA,vec3(vU,vI.x)),b=texture(uIA,vec3(vU,vI.y)); float k=smoothstep(.2,.8,vI.z); vec4 t=mix(a,b,k); float ml=max(0.,.5*log2(max(dot(dFdx(vU),dFdx(vU)),dot(dFdy(vU),dFdy(vU)))*65536.)), al=t.a*(1.+ml*.35);
#ifdef PLK_A2C
al=clamp((al-.40)/max(fwidth(al),.001)+.5,0.,1.); if(al<.03) discard; diffuseColor.a=al;
#else
if(al<.40) discard;
#endif
vec2 n=mix(texture(uIN,vec3(vU,vI.x)).ra,texture(uIN,vec3(vU,vI.y)).ra,k)*2.-1.; vec3 Nw=normalize(vR3*n.x*1.05+vec3(0.,n.y*.85+.28,0.)+vD3*(sqrt(max(0.,1.-dot(n,n)))*.55+.10)); normal=normalize((viewMatrix*vec4(Nw,0.)).xyz); vec3 c=t.rgb*mix(vec3(1.10,1.02,.80),vec3(.86,1.,.98),vHv)*(.92+.16*fract(vHv*7.3)); float ao=.55+.45*smoothstep(.0,.55,vU.y); gAO=ao; gSpecO=.35; roughnessFactor=.7; gTrans=c*vec3(1.15,1.30,.45)*.55; diffuseColor.rgb=c;` })); this.imp.frustumCulled = false; this.scene.add(this.imp);
    // bóng tán cây trong ảnh nhìn từ trên
    const cg = new T.InstancedBufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); cg.setIndex([0, 2, 1, 0, 3, 2]); this.ca = new T.InstancedBufferAttribute(new Float32Array(4000 * 4), 4); cg.setAttribute('iP', this.ca); cg.instanceCount = 0; cg.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.can = new T.Mesh(cg, null); this.can.frustumCulled = false; this.can.layers.set(GML); this.can.userData.gm = gmMat({ blending: T.CustomBlending, eq: T.MaxEquation, vPars: 'attribute vec4 iP; varying vec2 vQ;', vBegin: 'vQ=position.xz; transformed=iP.xyz+vec3(position.x,4.,position.z)*vec3(iP.w,1.,iP.w);', fPars: 'varying vec2 vQ;', body: 'o=vec4(0.,0.,smoothstep(1.,.35,length(vQ))*.9,-1000.);' }); this.can.material = this.can.userData.gm; this.scene.add(this.can);
  }
  a2c(on) { for (const m of [this.mat, this.imp.material]) { m.alphaToCoverage = on; m.defines = m.defines || {}; if (on) m.defines.PLK_A2C = 1; else delete m.defines.PLK_A2C; m.needsUpdate = true; } }
  pick(kind, seed) { const L = KIND[kind] || KIND[1]; let h = hash(seed, 77), q = L[L.length - 1]; for (const c of L) if (h < c[2]) { q = c; break; } return this.sp[q[0]] ? q : ['broad', .7, 1]; }

  // gom cây từ các ô đang nạp
  refill(chunks, cam) {
    const ox = Math.round(cam.x / 64) * 64, oz = Math.round(cam.z / 64) * 64; this.org.set(ox, 0, oz); const N = this.near = [], a = this.ia.array, b = this.ib.array, ca = this.ca.array; let n = 0, k = 0; const R = 240 * this.q;
    for (const c of chunks) { const t = c.trees; if (!t) continue; const nr = Math.abs(c.cx - cam.x) < 128 + R && Math.abs(c.cz - cam.z) < 128 + R; for (let i = 0; i < t.length; i += 6) {
      const x = t[i], z = t[i + 2], sd = (x * 7.3 | 0) * 31 + (z * 5.1 | 0), q = this.pick(t[i + 5], sd), s = this.sp[q[0]], sc = t[i + 3] * q[1], ro = t[i + 4], hv = hash(sd, 5); if (n < this.icap) { const o = n * 4; a[o] = x - ox; a[o + 1] = t[i + 1]; a[o + 2] = z - oz; a[o + 3] = sc; b[o] = Math.cos(ro); b[o + 1] = Math.sin(ro); b[o + 2] = s.i; b[o + 3] = hv; n++; }
      if (nr) { N.push({ x, y: t[i + 1], z, sc, c: Math.cos(ro), s: Math.sin(ro), hv, sp: s, R: Math.max(s.H * .5, s.R) * sc }); if (k < 4000 && s.H * sc > 3) { const o = k++ * 4; ca[o] = x - ox; ca[o + 1] = t[i + 1]; ca[o + 2] = z - oz; ca[o + 3] = s.R * sc * .86; } }
    } }
    this.imp.position.set(ox, 0, oz); this.can.position.copy(this.imp.position); this.imp.geometry.instanceCount = this.nFar = n; this.can.geometry.instanceCount = k; for (const q of [this.ia, this.ib, this.ca]) { q.clearUpdateRanges(); q.addUpdateRange(0, (q === this.ca ? k : n) * 4); q.needsUpdate = true; }
    for (const id in this.pool) for (const L of [...this.pool[id].lod, ...this.pool[id].sh]) if (L) L.m.position.set(ox, 0, oz);
  }
  // mỗi khung hình: chọn mức chi tiết và loại cây ngoài tầm nhìn
  update(cam) {
    if (!this.meta) return; const p = cam.position, F = this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), P = this.pool, S = this.sph, ox = this.org.x, oz = this.org.z, D = [26, 62, 128].map(v => v * this.q); this.u.uImpR.value.set(D[2], 0, 0, 0);
    for (const id in P) for (const L of [...P[id].lod, ...P[id].sh]) if (L) L.n = 0;
    const put = (L, t, f) => { if (L.n >= L.cap) return; const o = L.n++ * 4, a = L.a.array, b = L.b.array; a[o] = t.x - ox; a[o + 1] = t.y; a[o + 2] = t.z - oz; a[o + 3] = t.sc * L.S; b[o] = t.c; b[o + 1] = t.s; b[o + 2] = t.hv; b[o + 3] = f; };
    for (const t of this.near) {
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), h = t.sp.H * t.sc, k = Math.min(1.35, Math.max(.3, h / 14)), d0 = D[0] * k, d1 = D[1] * k, d2 = D[2] * k, Q = P[t.sp.id]; if (d > d2 * 1.2) continue;
      if (d < 46 * this.q + 6) put(Q.sh[1], t, 1); else if (d < 130) put(Q.sh[2], t, 1);
      S.center.set(t.x, t.y + h * .5, t.z); S.radius = t.R; if (!F.intersectsSphere(S)) continue; const w = .16, e0 = d0 * (1 + w), e1 = d1 * (1 + w), e2 = d2 * (1 + w);
      if (d < d0) put(Q.lod[0], t, 1); else if (d < e0) { const f = (d - d0) / (e0 - d0); put(Q.lod[0], t, 1 - f); put(Q.lod[1], t, -(1 - f) || -.0001); } else if (d < d1) put(Q.lod[1], t, 1); else if (d < e1) { const f = (d - d1) / (e1 - d1); put(Q.lod[1], t, 1 - f); put(Q.lod[2], t, -(1 - f) || -.0001); } else if (d < d2) put(Q.lod[2], t, 1); else if (d < e2) put(Q.lod[2], t, 1 - (d - d2) / (e2 - d2));
    }
    this.stat = [0, 0, 0]; for (const id in P) { P[id].lod.forEach((L, i) => this.stat[i] += L.n); for (const L of [...P[id].lod, ...P[id].sh]) if (L) { L.m.geometry.instanceCount = L.n; L.m.visible = L.n > 0; if (L.n) for (const q of [L.a, L.b]) { q.clearUpdateRanges(); q.addUpdateRange(0, L.n * 4); q.needsUpdate = true; } } }
  }
}
