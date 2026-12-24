// Đường ống hậu kỳ HDR: cảnh -> AO và bóng tiếp xúc -> tia nắng trong sương -> TAA -> bloom -> phơi sáng, chỉnh màu,
// tone mapping (đúng một lần) -> khử răng cưa, làm nét -> màn hình.
import { T, G, SKY_FN } from './shader.js';
import { quad } from './quad.js';

const HALF = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
const LDR = { type: T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
const VIEW = `uniform sampler2D uD; uniform vec4 uPj,uPk; float vz(vec2 q){ return -uPj.z/(textureLod(uD,q,0.).r*2.-1.+uPj.w); } vec3 vp(vec2 q){ float z=vz(q); return vec3((q*2.-1.+uPk.xy)*uPj.xy*-z,z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };

export class Post {
  constructor(r) {
    this.r = r; r.toneMapping = T.NoToneMapping; r.autoClear = true; this.frame = 0; this.exp = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { ...HALF, minFilter: T.NearestFilter, magFilter: T.NearestFilter })); this.ei = 0; this.first = 6;
    this.pv = new T.Matrix4(); this.ppv = new T.Matrix4(); this.inv = new T.Matrix4(); this.u = { uD: { value: null }, uPj: { value: new T.Vector4() }, uPk: { value: new T.Vector4() } }; this.adapt = 1; this.stats = {};
  }
  dispose() { for (const k of ['hdr', 'aoA', 'aoB', 'vol', 'volB', 'comp', 'hisA', 'hisB', 'ldr']) if (this[k]) { this[k].depthTexture && this[k].depthTexture.dispose(); this[k].dispose(); this[k] = null; } for (const b of this.bl || []) b.dispose(); this.bl = []; for (const p of this.ps || []) p.dispose(); this.ps = []; }

  // q: thiết lập đồ họa, w h: kích thước dựng hình, ow oh: kích thước màn hình
  config(q, w, h, ow, oh) {
    const key = [w, h, ow, oh, q.aa, q.ao, q.vol, q.bloom, q.grading, q.sharpen, q.dof, q.motionBlur].join(); if (key === this.key) return; this.key = key; this.dispose(); Object.assign(this, { q, w, h, ow, oh, first: 6 });
    const smp = q.aa === 'msaa4' ? 4 : q.aa === 'msaa2' ? 2 : 0, d = new T.DepthTexture(w, h, T.UnsignedIntType); d.minFilter = d.magFilter = T.NearestFilter; this.taa = q.aa === 'taa';
    const R = (a, b, o) => new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), o); this.hdr = R(w, h, { ...HALF, depthBuffer: true, depthTexture: d, samples: smp }); this.u.uD.value = d; const hw = w >> 1, hh = h >> 1, P = this.ps = [], mk = (...a) => { const p = quad(...a); P.push(p); return p; };

    if (q.ao) {
      this.aoA = R(hw, hh, LDR); this.aoB = R(hw, hh, LDR); const S = [0, 1, 2, 3][q.ao], N = [0, 4, 5, 7][q.ao];
      this.pAO = mk(`varying vec2 vUv; ${VIEW} uniform vec2 uTx; uniform float uN,uRad,uPS; uniform vec3 uKV;
vec3 nrm(vec2 q,vec3 P){ vec3 l=vp(q-vec2(uTx.x,0.)),r=vp(q+vec2(uTx.x,0.)),b=vp(q-vec2(0.,uTx.y)),t=vp(q+vec2(0.,uTx.y)); vec3 dx=abs(l.z-P.z)<abs(r.z-P.z)?P-l:r-P, dy=abs(b.z-P.z)<abs(t.z-P.z)?P-b:t-P; return normalize(cross(dx,dy)); }
void main(){ vec3 P=vp(vUv); float D=-P.z; if(D>240.){ gl_FragColor=vec4(1.); return; } vec3 N=nrm(vUv,P),V=normalize(-P); float nv=max(dot(N,V),.05); P+=N*D*(.0012+.0022*(1.-nv)); float n1=ign(gl_FragCoord.xy+5.588*uN), n2=fract(ign(gl_FragCoord.yx+17.3)+uN*.6180339);
 float R=mix(uRad,uRad*3.2,smoothstep(8.,90.,D)), px=min(R*uPS/D,.22), vis=0.; 
 for(int s=0;s<${S};s++){ float ph=(float(s)+n1)*3.14159265/${S}.; vec2 om=vec2(cos(ph),sin(ph)); vec3 dv=vec3(om,0.), od=dv-dot(dv,V)*V, ax=normalize(cross(dv,V)), pN=N-ax*dot(N,ax); float pl=length(pN), cn=clamp(dot(pN,V)/max(pl,1e-4),-1.,1.), n=sign(dot(od,pN))*acos(cn), sn=sin(n);
  for(int k=0;k<2;k++){ float sg=k==0?-1.:1., hc=cos(n+sg*1.5707963); for(int i=0;i<${N};i++){ float t=(float(i)+n2)/${N}.; t=t*t*.96+.04; vec2 q=vUv+om*sg*px*t*vec2(1.,uTx.y/uTx.x); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) break; vec3 S=vp(q)-P; float l=length(S), w=clamp(2.-2.*l/R,0.,1.); hc=max(hc,mix(cos(n+sg*1.5707963),dot(S/l,V)-.045*(1.-nv)*(1.-nv),w)); }
   float hh=sg*acos(clamp(hc,-1.,1.)); hh=n+clamp(hh-n,-1.5707963,1.5707963); vis+=pl*(cn+2.*hh*sn-cos(2.*hh-n))*.25; } }
 vis=clamp(vis/${S}.,0.,1.); 
 // bóng tiếp xúc: dò ngắn về phía mặt trời
 float cs=1.; if(D<55.&&dot(N,uKV)>0.){ float L=.07+D*.011, st=L/9.; vec3 p=P+N*D*.0016; for(int i=1;i<=9;i++){ vec3 s=p+uKV*st*(float(i)-.7*n2); vec2 q=(s.xy/(uPj.xy*-s.z)-uPk.xy)*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) break; float g=vz(q)-s.z; if(g>.004+D*.00042/nv&&g<.06+D*.018){ cs=float(i-1)/9.*.55; break; } } cs=mix(cs,1.,smoothstep(28.,55.,D)); }
 gl_FragColor=vec4(mix(vis,1.,smoothstep(150.,240.,D)),cs,0.,1.); }`, { ...this.u, uTx: { value: new T.Vector2(1 / w, 1 / h) }, uN: { value: 0 }, uRad: { value: 1.15 }, uPS: { value: 1 }, uKV: G.uKeyV });
      this.pBl = mk(`varying vec2 vUv; ${VIEW} uniform sampler2D uA; uniform vec2 uDr; void main(){ float z=vz(vUv), ws=1., zl=z-vz(vUv-uDr), zr=vz(vUv+uDr)-z, sl=abs(zl)<abs(zr)?zl:zr; vec4 s=textureLod(uA,vUv,0.); for(int i=-${q.ao > 2 ? 3 : 4};i<=${q.ao > 2 ? 3 : 4};i++){ if(i==0) continue; vec2 q=vUv+uDr*float(i); float w=exp(-float(i*i)*.075-abs(vz(q)-z-sl*float(i))/(.05-z*.012)*3.); /* so với mặt phẳng kéo dài chứ không so độ sâu thô, để mặt đường nhìn xiên vẫn được làm mịn */ s+=textureLod(uA,q,0.)*w; ws+=w; } gl_FragColor=s/ws; }`, { ...this.u, uA: { value: null }, uDr: { value: new T.Vector2() } });
    }
    if (q.vol) {
      this.vol = R(hw, hh, HALF); this.volB = R(hw, hh, HALF); const N = q.vol > 1 ? 26 : 14;
      this.pVol = mk(`varying vec2 vUv; precision highp sampler2DShadow; ${VIEW} ${SKY_FN} uniform mat4 uVi,uCsm[4]; uniform vec4 uCsmR[4],uMist; uniform vec3 uKeyE,uKeyDir,uCam; uniform float uN; uniform int uCn; uniform bool uHw; uniform highp sampler2DShadow uShadow;
float sh(vec3 w){ for(int i=0;i<uCn;i++){ vec3 p=(uCsm[i]*vec4(w,1.)).xyz; vec4 r=uCsmR[i]; vec2 e=abs((p.xy-r.xy)/(r.zw-r.xy)-.5); if(max(e.x,e.y)<.49&&p.z<1.) return textureLod(uShadow,vec3(p.xy,p.z-.0004),0.); } return 1.; }
void main(){ vec3 P=vp(vUv); float D=min(length(P),130.); vec3 d=normalize((uVi*vec4(normalize(P),0.)).xyz); float n=fract(ign(gl_FragCoord.xy)+uN*.6180339), s=0., T=1., tp=0.; for(int i=0;i<${N};i++){ float a=(float(i)+n)/${N}., t=D*a*a*.35+D*a*.65, dt=t-tp; tp=t; vec3 w=uCam+d*t; float q=(max(uMist.x,.00022)+0.)*exp(-uMist.y*clamp(w.y-uMist.z,-20.,400.)); s+=(sh(w)-.55)*q*dt*T; T*=exp(-q*dt); } gl_FragColor=vec4(uKeyE*phaseM(dot(d,uKeyDir),uMist.w)*s,1.); }`, { ...this.u, uVi: { value: new T.Matrix4() }, uCsm: G.uCsm, uCsmR: G.uCsmR, uMist: G.uMist, uKeyE: G.uKeyE, uKeyDir: G.uKeyDir, uCam: { value: new T.Vector3() }, uN: { value: 0 }, uCn: { value: 3 }, uShadow: G.uShadow, uSkyLut: G.uSkyLut, uSunDir: G.uSunDir, uNightZ: G.uNightZ, uNightH: G.uNightH, uE0: G.uE0, uGrey: G.uGrey });
      this.pVb = mk(`varying vec2 vUv; ${VIEW} uniform sampler2D uA; uniform vec2 uDr; void main(){ float z=vz(vUv), ws=1.; vec4 s=textureLod(uA,vUv,0.); for(int i=-4;i<=4;i++){ if(i==0) continue; vec2 q=vUv+uDr*float(i); float w=exp(-float(i*i)*.09-abs(vz(q)-z)/(.3-z*.05)); s+=textureLod(uA,q,0.)*w; ws+=w; } gl_FragColor=s/ws; }`, { ...this.u, uA: { value: null }, uDr: { value: new T.Vector2() } });
    }
    // gộp AO, bóng tiếp xúc, tia nắng. Kênh alpha của cảnh cho biết phần ánh sáng gián tiếp.
    const mix = `${q.ao ? 'uniform sampler2D uAo;' : ''}${q.vol ? 'uniform sampler2D uVl;' : ''} vec3 lit(vec2 q,vec4 c){ ${q.ao ? `vec2 a=textureLod(uAo,q,0.).rg; vec3 al=clamp(c.rgb*1.4,0.,.8); vec3 ao=max(vec3(a.r),((a.r*(2.0404*al-.3324)+(-4.7951*al+.6417))*a.r+(2.7552*al+.6903))*a.r); c.rgb*=c.a<.8?mix(vec3(a.g),ao,c.a*1.25):mix(ao,vec3(mix(1.,a.r,.3)),min(1.,(c.a-.8)*5.));` : ''} ${q.vol ? 'c.rgb=max(c.rgb+textureLod(uVl,q,0.).rgb,0.);' : ''} return c.rgb; }`, mu = { ...(q.ao ? { uAo: { value: this.aoA.texture } } : {}), ...(q.vol ? { uVl: { value: this.vol.texture } } : {}) };
    if (this.taa) {
      this.comp = R(w, h, HALF); this.hisA = R(w, h, HALF); this.hisB = R(w, h, HALF); this.pComp = mk(`varying vec2 vUv; uniform sampler2D uC; ${mix} void main(){ gl_FragColor=vec4(lit(vUv,textureLod(uC,vUv,0.)),1.); }`, { uC: { value: this.hdr.texture }, ...mu });
      this.pTaa = mk(`varying vec2 vUv; uniform sampler2D uC,uH,uD; uniform mat4 uRe; uniform vec2 uS; uniform float uA,uEx;
vec3 enc(vec3 c){ c*=uEx; c/=1.+max(c.r,max(c.g,c.b)); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 dec(vec3 y){ vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z); c=max(c,0.); c/=max(1.-max(c.r,max(c.g,c.b)),1e-3); return c/uEx; }
vec3 cr(sampler2D t,vec2 uv){ vec2 p=uv*uS, c=floor(p-.5)+.5, f=p-c, f2=f*f, f3=f2*f, w0=-.5*f3+f2-.5*f, w1=1.5*f3-2.5*f2+1., w2=-1.5*f3+2.*f2+.5*f, w3=.5*f3-.5*f2, w12=w1+w2, t0=(c-1.)/uS, t3=(c+2.)/uS, t12=(c+w2/w12)/uS; vec4 r=vec4(textureLod(t,vec2(t12.x,t0.y),0.).rgb,1.)*(w12.x*w0.y)+vec4(textureLod(t,vec2(t0.x,t12.y),0.).rgb,1.)*(w0.x*w12.y)+vec4(textureLod(t,t12,0.).rgb,1.)*(w12.x*w12.y)+vec4(textureLod(t,vec2(t3.x,t12.y),0.).rgb,1.)*(w3.x*w12.y)+vec4(textureLod(t,vec2(t12.x,t3.y),0.).rgb,1.)*(w12.x*w3.y); return max(r.rgb/r.a,0.); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), mx=ivec2(uS)-1; float dm=1.; vec2 of=vec2(0.); vec3 m=vec3(0.),m2=vec3(0.),c=vec3(0.); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec2 q=clamp(p+ivec2(i,j),ivec2(0),mx); float d=texelFetch(uD,q,0).r; if(d<dm){ dm=d; of=vec2(i,j); } vec3 k=enc(texelFetch(uC,q,0).rgb); if(i==0&&j==0) c=k; m+=k; m2+=k*k; }
 m/=9.; vec3 sg=sqrt(max(m2/9.-m*m,0.)); vec2 uv=vUv+of/uS; vec4 r=uRe*vec4(uv*2.-1.,dm*2.-1.,1.); vec2 hu=vUv-(uv-(r.xy/r.w*.5+.5)); if(uA>.99||hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.){ gl_FragColor=vec4(dec(c),1.); return; }
 vec3 h=enc(cr(uH,hu)), e=sg*1.15+.0008, dl=h-m, a=abs(dl/e); float k=max(a.x,max(a.y,a.z)); if(k>1.) h=m+dl/k; float sp=length((vUv-hu)*uS); gl_FragColor=vec4(dec(mix(h,c,clamp(uA+sp*.004,uA,.35))),1.); }`, { uC: { value: this.comp.texture }, uH: { value: null }, uD: this.u.uD, uRe: { value: new T.Matrix4() }, uS: { value: new T.Vector2(w, h) }, uA: { value: 1 }, uEx: { value: 1 } });
    }
    this.bl = []; let bw = w, bh = h; for (let i = 0; i < 6; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); this.bl.push(R(bw, bh, HALF)); }
    this.pDn = mk(`varying vec2 vUv; uniform sampler2D uC; uniform vec2 uT; uniform float uF; float kw(vec3 c){ return uF>.5?1./(1.+max(c.r,max(c.g,c.b))*uF):1.; }
#define S(x,y) textureLod(uC,vUv+vec2(x,y)*uT,0.).rgb
void main(){ vec3 a=S(-2,2),b=S(0,2),c=S(2,2),d=S(-2,0),e=S(0,0),f=S(2,0),g=S(-2,-2),h=S(0,-2),i=S(2,-2),j=S(-1,1),k=S(1,1),l=S(-1,-1),m=S(1,-1); vec3 g0=(a+b+d+e)*.25,g1=(b+c+e+f)*.25,g2=(d+e+g+h)*.25,g3=(e+f+h+i)*.25,g4=(j+k+l+m)*.25; float w0=kw(g0)*.125,w1=kw(g1)*.125,w2=kw(g2)*.125,w3=kw(g3)*.125,w4=kw(g4)*.5; gl_FragColor=vec4(min((g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4),vec3(300.)),1.); }`, { uC: { value: null }, uT: { value: new T.Vector2() }, uF: { value: 0 } });
    this.pUp = mk(`varying vec2 vUv; uniform sampler2D uC; uniform vec2 uT; uniform float uW;
#define S(x,y) textureLod(uC,vUv+vec2(x,y)*uT,0.).rgb
void main(){ vec3 c=S(0,0)*4.+(S(-1,0)+S(1,0)+S(0,-1)+S(0,1))*2.+S(-1,-1)+S(1,-1)+S(-1,1)+S(1,1); gl_FragColor=vec4(c/16.*uW,1.); }`, { uC: { value: null }, uT: { value: new T.Vector2() }, uW: { value: 1 } }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });
    // phơi sáng tự động có giới hạn: đo trung bình log, trọng số dồn về giữa khung
    this.pEx = mk(`uniform sampler2D uC,uP; uniform float uK,uBase; void main(){ float s=0.,w=0.; for(int j=0;j<9;j++) for(int i=0;i<16;i++){ vec2 q=(vec2(i,j)+.5)/vec2(16.,9.); vec2 e=(q-vec2(.5,.46))*vec2(1.25,1.7); float g=exp(-dot(e,e)*2.2); vec3 c=textureLod(uC,q,0.).rgb; float l=clamp(dot(c,vec3(.2126,.7152,.0722))*uBase,.004,3.2); s+=log2(l)*g; w+=g; } float av=exp2(s/w), t=clamp(pow(.17/av,.5),.72,1.45), p=texelFetch(uP,ivec2(0),0).r; gl_FragColor=vec4(mix(p,t,uK)); }`, { uC: { value: this.bl[3].texture }, uP: { value: null }, uK: { value: 1 }, uBase: { value: 1 } });
    const two = this.two = q.aa === 'fxaa' || q.sharpen > 0; if (two) this.ldr = R(w, h, LDR); const src = this.taa ? 'lit0(vUv)' : 'lit(vUv,textureLod(uC,vUv,0.))';
    this.pFin = mk(`varying vec2 vUv; uniform sampler2D uC,uB,uE; uniform float uEx,uBk,uSat,uCon,uVg,uN,uBr; uniform vec3 uWb; ${this.taa ? 'vec3 lit0(vec2 q){ return textureLod(uC,q,0.).rgb; }' : mix}
${T.ShaderChunk.tonemapping_pars_fragment}
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec3 c=${src}; vec3 b=textureLod(uB,vUv,0.).rgb/5.2; float ex=uEx*texelFetch(uE,ivec2(0),0).r; c=mix(c,b,uBk)*ex*uBr; vec2 v=vUv-.5; c*=1.-dot(v,v)*uVg; ${q.grading ? 'c*=uWb;' : ''}
 c=AgXToneMapping(c); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,c));
 ${q.grading ? 'float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat); vec3 s=c*c*(3.-2.*c); c=mix(c,s,uCon); c=mix(c*vec3(.985,.995,1.02),c*vec3(1.012,1.,.985),smoothstep(.15,.75,l));' : ''} c+=(ign(gl_FragCoord.xy)-.5)/255.; gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114))); }`, { uC: { value: this.hdr.texture }, uB: { value: this.bl[0].texture }, uE: { value: null }, uEx: { value: 1 }, uBk: { value: q.bloom ? .035 : 0 }, uSat: { value: 1.0 }, uCon: { value: .10 }, uVg: { value: .10 }, uN: { value: 0 }, uBr: { value: q.bright || 1 }, uWb: { value: new T.Vector3(1.015, 1, .985) }, toneMappingExposure: { value: 1 }, ...(this.taa ? {} : mu) });
    if (two) this.pOut = mk(`varying vec2 vUv; uniform sampler2D uC; uniform vec2 uT; uniform float uSh;
${q.aa === 'fxaa' ? `vec3 px(vec2 u){ vec4 m=textureLod(uC,u,0.); float nw=textureLod(uC,u+vec2(-1.,-1.)*uT*.75,0.).a,ne=textureLod(uC,u+vec2(1.,-1.)*uT*.75,0.).a,sw=textureLod(uC,u+vec2(-1.,1.)*uT*.75,0.).a,se=textureLod(uC,u+vec2(1.,1.)*uT*.75,0.).a; float mn=min(m.a,min(min(nw,ne),min(sw,se))),mx=max(m.a,max(max(nw,ne),max(sw,se))); if(mx-mn<max(.03,mx*.10)) return m.rgb; vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se)); float r=max((nw+ne+sw+se)*.03125,.0078); d=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.,8.)*uT; vec3 a=.5*(textureLod(uC,u+d*(1./3.-.5),0.).rgb+textureLod(uC,u+d*(2./3.-.5),0.).rgb); vec4 b=vec4(a*.5+.25*(textureLod(uC,u-d*.5,0.).rgb+textureLod(uC,u+d*.5,0.).rgb),0.); float l=dot(b.rgb,vec3(.299,.587,.114)); return l<mn||l>mx?a:b.rgb; }` : 'vec3 px(vec2 u){ return textureLod(uC,u,0.).rgb; }'}
void main(){ vec3 e=px(vUv); if(uSh>0.){ vec3 b=textureLod(uC,vUv-vec2(0.,uT.y),0.).rgb,d=textureLod(uC,vUv-vec2(uT.x,0.),0.).rgb,f=textureLod(uC,vUv+vec2(uT.x,0.),0.).rgb,h=textureLod(uC,vUv+vec2(0.,uT.y),0.).rgb; vec3 mn=min(min(b,d),min(f,h)),mx=max(max(b,d),max(f,h)), a=mn/max(4.*mx,1e-3), g=(1.-mx)/min(4.*mn-4.,-1e-3), l3=max(-a,g); float l=max(-.1875,min(max(l3.r,max(l3.g,l3.b)),0.))*uSh; e=(l*(b+d+f+h)+e)/(4.*l+1.); } gl_FragColor=vec4(clamp(e,0.,1.),1.); }`, { uC: { value: this.ldr.texture }, uT: { value: new T.Vector2(1 / w, 1 / h) }, uSh: { value: q.sharpen * 2.2 } });
  }

  render(scene, cam, env, dt) {
    const r = this.r, { w, h, q, u } = this, P = cam.projectionMatrix.elements; this.frame++; G.uFrame.value = this.frame; G.uRes.value.set(w, h); r.info.autoReset = false; r.info.reset();
    this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const p8 = P[8], p9 = P[9]; if (this.taa) { const i = this.frame % 16 + 1; P[8] += (halton(i, 2) - .5) * 2 / w; P[9] += (halton(i, 3) - .5) * 2 / h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    u.uPj.value.set(1 / P[0], 1 / P[5], P[14], P[10]); u.uPk.value.set(P[8], P[9], 0, 0); G.uKeyV.value.copy(G.uKeyDir.value).transformDirection(cam.matrixWorldInverse);
    r.setRenderTarget(this.hdr); r.setClearColor(0, 0); r.clear(); r.render(scene, cam); this.stats.calls = r.info.render.calls; this.stats.tris = r.info.render.triangles; const nf = this.taa ? this.frame % 32 : 0;
    if (q.ao) { const a = this.pAO.u, b = this.pBl; a.uN.value = nf; a.uPS.value = .5 * P[0]; this.pAO.draw(r, this.aoA); b.u.uA.value = this.aoA.texture; b.u.uDr.value.set(2 / w, 0); b.draw(r, this.aoB); b.u.uA.value = this.aoB.texture; b.u.uDr.value.set(0, 2 / h); b.draw(r, this.aoA); }
    if (q.vol) { const a = this.pVol.u, b = this.pVb; a.uN.value = nf; a.uVi.value.copy(cam.matrixWorld); a.uCam.value.copy(cam.position); a.uCn.value = G.uShadow.value && G.uShadow.value.compareFunction ? env.csmN || 0 : 0; if (a.uCn.value) { this.pVol.draw(r, this.vol); b.u.uA.value = this.vol.texture; b.u.uDr.value.set(2 / w, 0); b.draw(r, this.volB); b.u.uA.value = this.volB.texture; b.u.uDr.value.set(0, 2 / h); b.draw(r, this.vol); } }
    let src = this.hdr.texture; const ex = env.exposure;
    if (this.taa) { this.pComp.draw(r, this.comp); const t = this.pTaa.u; t.uH.value = this.hisA.texture; t.uRe.value.multiplyMatrices(this.ppv, this.inv.copy(this.pv).invert()); t.uA.value = this.first > 0 ? 1 / (7 - this.first) : .07; t.uEx.value = ex; this.pTaa.draw(r, this.hisB); [this.hisA, this.hisB] = [this.hisB, this.hisA]; src = this.hisA.texture; P[8] = p8; P[9] = p9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } this.ppv.copy(this.pv);
    { const d = this.pDn, n = q.bloom ? 6 : 4; let s = src, sw = w, sh = h; for (let i = 0; i < n; i++) { d.u.uC.value = s; d.u.uT.value.set(1 / sw, 1 / sh); d.u.uF.value = i ? 0 : ex; d.draw(r, this.bl[i]); s = this.bl[i].texture; sw = this.bl[i].width; sh = this.bl[i].height; } }
    const e = this.pEx.u; e.uP.value = this.exp[this.ei].texture; e.uBase.value = ex; e.uK.value = this.first > 0 ? 1 : 1 - Math.exp(-dt * 1.1); this.ei ^= 1; this.pEx.draw(r, this.exp[this.ei]); if (this.first > 0) this.first--;
    if (q.bloom) { const p = this.pUp; for (let i = 5; i > 0; i--) { p.u.uC.value = this.bl[i].texture; p.u.uT.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); p.u.uW.value = 1; p.draw(r, this.bl[i - 1]); } }
    const f = this.pFin.u; f.uC.value = src; f.uE.value = this.exp[this.ei].texture; f.uEx.value = ex; if (env.wb && f.uWb) f.uWb.value.set(...env.wb); f.uN.value = nf; this.pFin.draw(r, this.two ? this.ldr : null); if (this.two) this.pOut.draw(r, null); r.info.autoReset = true;
  }
  reset() { this.first = 6; }
}
