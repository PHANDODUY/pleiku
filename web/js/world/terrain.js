// Địa hình nhiều mức chi tiết (CDLOD): cây tứ phân chọn ô trên CPU, độ cao nội suy B-spline trong vertex shader, khớp với World.H
import { LAWN_GLSL } from './square-layout.js';
import { T, G, standard } from '../gfx/shader.js';
import { CLS } from './ground.js';
import { MU, MAT_FN } from '../gfx/mats.js';
import { GM } from '../gfx/groundmap.js';

export class Terrain {
  constructor(W, tx, far) {
    this.W = W; const ht = new T.DataTexture(W.height, W.hw, W.hh, T.RedFormat, T.FloatType); ht.minFilter = ht.magFilter = T.NearestFilter; ht.needsUpdate = true;
    const n = W.hw * W.hh, nd = new Uint8Array(n * 4), h = W.height, w = W.hw, enc = s => Math.max(0, Math.min(255, (s / 1.28 * .5 + .5) * 255 + .5)), sm = (i, d) => (h[i - d] + 4 * h[i] + h[i + d]) / 6;
    for (let j = 1; j < W.hh - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i, sx = (sm(k + 1, w) - sm(k - 1, w)) / (2 * W.cellH), sz = (sm(k + w, 1) - sm(k - w, 1)) / (2 * W.cellH); nd[k * 4] = enc(sx); nd[k * 4 + 1] = enc(sz); nd[k * 4 + 3] = 255; }
    const nt = new T.DataTexture(nd, w, W.hh); nt.minFilter = T.LinearFilter; nt.magFilter = T.LinearFilter; nt.needsUpdate = true;
    const ct = new T.DataTexture(W.cover, W.cw, W.ch, T.RedFormat, T.UnsignedByteType); ct.minFilter = ct.magFilter = T.NearestFilter; ct.unpackAlignment = 1; ct.needsUpdate = true;
    G.uHt.value = ht; G.uHg.value.set(W.hx0, W.hz0, W.cellH, 0); G.uHs.value.set(W.hw, W.hh); this.nrm = { uNrm: { value: nt } };
    const v4 = f => CLS.map(c => new T.Vector4(...f(c)));
    this.u = { uCov: { value: ct }, uCg: { value: new T.Vector4(W.x0, W.z0, W.cellC, 0) }, uCs: { value: new T.Vector2(W.cw, W.ch) }, uOrg: { value: new T.Vector2() }, uGm: GM.uGm, uGmO: GM.uGmO, uCamR: { value: new T.Vector3() }, uNoise: { value: tx.noise }, uFar: { value: far }, uFr: { value: new T.Vector4(W.x0, W.z0, W.x1 - W.x0, W.z1 - W.z0) }, uCa: { value: v4(c => [...c.ta, c.a]) }, uCb: { value: v4(c => [...c.tb, c.b]) }, uCk: { value: CLS.map(c => c.k) }, uCc: { value: v4(c => [...c.tc, c.c]) }, uCq: { value: CLS.map(c => c.kc) }, ...MU, ...this.nrm };
    const N = 8, pos = [], idx = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(i, 0, j); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    const g = this.geo = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); this.inst = new T.InstancedBufferAttribute(new Float32Array(1400 * 4), 4); this.inst.setUsage(T.DynamicDrawUsage); g.setAttribute('aT', this.inst); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    const mat = standard({ roughness: 1 }, {
      key: 'terrain', uniforms: this.u,
      defines: '#define PLK_GEO_N gN\n#define PLK_GH 0.\n', vPars: `attribute vec4 aT; uniform vec2 uOrg; uniform vec3 uCamR; varying float vLv;
float hT(ivec2 p){ return texelFetch(uHt,clamp(p,ivec2(0),ivec2(uHs)-1),0).r; }
vec4 bs(float f){ float a=1.-f; vec4 w; w.x=a*a*a/6.; w.y=(3.*f*f*f-6.*f*f+4.)/6.; w.w=f*f*f/6.; w.z=1.-w.x-w.y-w.w; return w; }
float HH(vec2 p){ vec2 q=(p-uHg.xy)/uHg.z,b=floor(q); ivec2 i=ivec2(b)-1; vec4 wx=bs(q.x-b.x),wy=bs(q.y-b.y); float s=0.; for(int j=0;j<4;j++) s+=wy[j]*dot(wx,vec4(hT(i+ivec2(0,j)),hT(i+ivec2(1,j)),hT(i+ivec2(2,j)),hT(i+ivec2(3,j)))); return s; }`,
      vBegin: `vec2 g_=position.xz, w_=aT.xy+g_*aT.z; float d_=length(vec3(w_.x-uCamR.x,uCamR.y,w_.y-uCamR.z)), m_=clamp((d_/aT.w-.8)/.18,0.,1.); g_-=fract(g_*.5)*2.*m_; w_=aT.xy+g_*aT.z; transformed=vec3(w_.x,HH(w_+uOrg),w_.y); vLv=aT.z;`,
      vNormal: `objectNormal=vec3(0.,1.,0.);`,
      fPars: `${LAWN_GLSL}
uniform sampler2D uCov,uNrm,uNoise,uFar,uGm; uniform vec4 uCg,uHg,uFr,uGmO; uniform vec2 uCs,uHs; uniform vec4 uCa[15],uCb[15],uCc[15]; uniform float uCk[15],uCq[15]; varying float vLv; vec3 gN; ${MAT_FN}
int cv(ivec2 p){ return int(texelFetch(uCov,clamp(p,ivec2(0),ivec2(uCs)-1),0).r*255.+.5); }
// ba vật liệu cho mỗi lớp phủ, pha theo độ cao bề mặt: t quyết định a hay b, u quyết định mảng vật liệu thứ ba
Mt cls(int c,vec2 P,vec2 gx,vec2 gy,float t,float z,float u){ float k=1.-uCk[c], m=smoothstep(k-.16,k+.16,t); vec4 A=uCa[c],B=uCb[c]; Mt a,b; if(m<.97){ a=mtn(int(A.w+.5),P,gx,gy,z); a.c*=A.rgb; } if(m>.03){ b=mtn(int(B.w+.5),P,gx,gy,fract(z+.37)); b.c*=B.rgb; if(m>=.97) a=b; else a=mBlend(a,b,m); }
#if DETAIL > 0
  float q=1.-uCq[c], e=smoothstep(q-.02,q+.22,u); if(e>.03){ vec4 C=uCc[c]; b=mtx(int(C.w+.5),P,gx,gy); b.c*=C.rgb; a=mBlend(a,b,e*.92); }
#endif
  return a; }
// chiếu ba mặt cho sườn dốc: vật liệu không bị kéo giãn
Mt tri(int l,vec3 p,vec3 n,vec3 gx,vec3 gy){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; Mt o=Mt(vec3(0.),0.,vec2(0.),0.); if(w.x>.04){ Mt a=mtx(l,p.zy,gx.zy,gy.zy); o.c+=a.c*w.x; o.h+=a.h*w.x; o.n+=a.n*w.x; o.r+=a.r*w.x; } if(w.y>.04){ Mt a=mtx(l,p.xz,gx.xz,gy.xz); o.c+=a.c*w.y; o.h+=a.h*w.y; o.n+=a.n*w.y; o.r+=a.r*w.y; } if(w.z>.04){ Mt a=mtx(l,p.xy,gx.xy,gy.xy); o.c+=a.c*w.z; o.h+=a.h*w.z; o.n+=a.n*w.z; o.r+=a.r*w.z; } return o; }`,
      fSurf: `
vec2 P=vW.xz, gx=dFdx(P), gy=dFdy(P); float dst=length(vW-cameraPosition); vec4 nL=texture2D(uNoise,P*.0047),nM=texture2D(uNoise,P*.043),nS=texture2D(uNoise,P*.23); vec2 ns=(texture2D(uNrm,((P-uHg.xy)/uHg.z+.5)/uHs).rg-.5)*2.56; gN=normalize(vec3(-ns.x,1.,-ns.y));
vec2 q=(P-uCg.xy)/uCg.z+(nM.rg-.5)*1.1+(nL.gr-.5)*.6+(nS.rg-.5)*.16, b=floor(q), f=smoothstep(.1,.9,q-b); ivec2 i=ivec2(b); int c0=cv(i),c1=cv(i+ivec2(1,0)),c2=cv(i+ivec2(0,1)),c3=cv(i+ivec2(1,1)); vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
vec4 W=vec4(w.x+(c1==c0?w.y:0.)+(c2==c0?w.z:0.)+(c3==c0?w.w:0.), w.y+(c0==c1?w.x:0.)+(c2==c1?w.z:0.)+(c3==c1?w.w:0.), w.z+(c0==c2?w.x:0.)+(c1==c2?w.y:0.)+(c3==c2?w.w:0.), w.w+(c0==c3?w.x:0.)+(c1==c3?w.y:0.)+(c2==c3?w.z:0.));
int ca=c0; float wa=W.x; if(W.y>wa){ wa=W.y; ca=c1; } if(W.z>wa){ wa=W.z; ca=c2; } if(W.w>wa){ wa=W.w; ca=c3; } int cb=ca; float wb=0.; if(c0!=ca&&W.x>wb){ wb=W.x; cb=c0; } if(c1!=ca&&W.y>wb){ wb=W.y; cb=c1; } if(c2!=ca&&W.z>wb){ wb=W.z; cb=c2; } if(c3!=ca&&W.w>wb){ wb=W.w; cb=c3; }
bool inF=P.x>uFr.x&&P.y>uFr.y&&P.x<uFr.x+uFr.z&&P.y<uFr.y+uFr.w; if(!inF){ ca=nL.r>.5?5:0; wb=0.; }
float t=clamp(nM.g*.62+nL.r*.42+nS.r*.22-.13,0.,1.), z=fract(nL.g*1.7+nM.r*.6); float u=clamp(nM.a*.58+nS.g*.34+nL.b*.22-.06,0.,1.); Mt m=cls(ca,P,gx,gy,t,z,u); if(wb>.04) m=mBlend(m,cls(cb,P,gx,gy,t,z,u),clamp(wb/(wa+wb),0.,.5));
vec4 gm=vec4(0.); vec2 gu=(P-uGmO.xy)*uGmO.z+.5; float gk=smoothstep(.5,.46,max(abs(gu.x-.5),abs(gu.y-.5)))*uGmO.w; if(gk>0.){ vec4 g1=textureLod(uGm,gu,3.),g2=textureLod(uGm,gu,4.5); float rd=max(g1.r,g2.r*1.3)*gk, bd=max(g1.g,g2.g)*gk; float e=smoothstep(.10,.75,rd+bd*.8+(nS.g-.5)*.7); if(e>.02){ bool rr=nM.r>.52; Mt d=mtx(rr?M_RED:M_DIRT,P,gx,gy); d.c*=rr?vec3(1.3,1.2,1.1):vec3(.95,.82,.76); m=mBlend(m,d,e*.72); float s2=smoothstep(.42,.95,rd+(nS.r-.5)*.55); if(s2>.03){ Mt s=mtx(nS.b>.5?M_ROADSIDE:M_REDGRAVEL,P+.3,gx,gy); s.c*=vec3(1.10,.88,.78); m=mBlend(m,s,s2*.8); } } float li=g2.b*gk; if(li>.05){ Mt d=mtx(M_LITTER,P+.7,gx,gy); d.c*=vec3(1.7,1.4,1.1); m=mBlend(m,d,clamp(li*.75*nS.r*1.5,0.,.62)); } }
float sl=length(ns); if(sl>.28){ Mt d=mtn(M_REDMUD,P,gx,gy,z); m=mBlend(m,d,smoothstep(.34,.66,sl+(nM.g-.5)*.3)*.85); float rk=smoothstep(.52,.86,sl+(nS.g-.5)*.32+(nL.g-.5)*.3+(ca==10?.30:0.)); if(rk>.02){ Mt k=tri(M_ROCK,vW,gN,dFdx(vW),dFdy(vW)); m=mBlend(m,k,rk); } }
#if DETAIL > 0
if(dst<14.){ float dk=1.-smoothstep(5.,14.,dst); vec2 p2=P*4.7+nS.rg*.3; vec4 a2=textureGrad(uMA,vec3(p2*uMT[M_RED].xy,float(M_RED)),gx*4.7,gy*4.7); vec2 n2=textureGrad(uMN,vec3(p2*uMT[M_RED].xy,float(M_RED)),gx*4.7,gy*4.7).ra*2.-1.; m.n+=n2*.55*dk; m.c*=mix(1.,.72+.56*a2.a,dk*.8); } // hạt mịn sát mắt
#endif
vec3 c=m.c; c*=.80+.42*nL.g; c*=mix(vec3(1.),mix(vec3(1.10,1.02,.86),vec3(.90,1.0,.94),nL.b),.7); c*=.86+.28*nM.g;
if(ca==3||ca==8){ float r=sin((P.x*.55+P.y*.84+nM.r*1.5)*(ca==3?4.2:3.2)); c=mix(c,ca==8?c*.5:vec3(.05,.085,.022),smoothstep(.2,.9,r)*(ca==3?.55:.5)*(1.-smoothstep(160.,600.,dst))); }
// Lát lối đi theo địa hình, lọc mép theo kích thước điểm ảnh khi nhìn xiên.
vec2 lawn=sqLocal(P), ls=vec2(length(gx),length(gy));
if(sqInside(lawn)){
  float edge=sqGrass(lawn), bw=clamp(.42*max(ls.x,ls.y),.016,.82);
  float k=smoothstep(-bw,bw,edge+(nS.a-.5)*.058);
  vec2 slab=vec2(.56,.56), joints=(.5-abs(fract(lawn/slab)-.5))*slab;
  float seam=1.-smoothstep(.003,.003+bw,min(joints.x,joints.y));
  float line=1.-smoothstep(.045,.065+bw,abs(edge+.085));
  float variety=textureLod(uNoise,(floor(lawn/slab)+.5)*.031,0.).g;
  vec3 stone=mix(vec3(.39,.275,.192),vec3(.172,.083,.054),line);
  stone*=(.83+.21*nM.r+.15*nS.g)*mix(1.,.80+.36*variety-.28*seam,1.-smoothstep(9.,60.,dst));
  vec3 turf=c*vec3(.72,1.12,.82);
  turf=mix(turf,vec3(.075,.162,.045)*(.64+.61*nM.g),.28);
  turf*=.87+.13*smoothstep(.0,.26,edge);
  c=mix(stone,turf,k);
  m.n*=mix(.15,1.,k);
  m.r=mix(.51,m.r,k);
}
if(inF&&dst>250.){ vec2 fu=(P-uFr.xy)/uFr.zw; vec3 fc=texture2D(uFar,vec2(fu.x,1.-fu.y)).rgb; c=mix(c,fc*(.80+.40*nM.g),smoothstep(260.,760.,dst)); }
float nk=1.-smoothstep(25.,140.,dst), pud=uWet*smoothstep(.62,.40,m.h*.35+nM.g*.8); c*=mix(1.,.46,uWet*.85); gAO=mix(1.,.5+.5*m.h,nk*.8); diffuseColor.rgb=c; roughnessFactor=mix(mix(m.r,.42,uWet*.7),.07,pud*step(sl,.12)); vec2 tn=m.n*(1.-pud*.9)*mix(.45,1.,nk); vec3 Nw=normalize(vec3(gN.x+tn.x,gN.y,gN.z+tn.y)); normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);`,
    });
    this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false;  this.fr = new T.Frustum(); this.m4 = new T.Matrix4(); this.box = new T.Box3(); this.lod = 1;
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
