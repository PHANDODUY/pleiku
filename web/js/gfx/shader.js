// Nền chung của mọi vật liệu PBR trong game.
// Vật liệu vẫn là MeshStandardMaterial / MeshPhysicalMaterial của three.js. Tệp này thay phần chiếu sáng:
// nắng có bóng nhiều tầng, trời hắt bằng điều hoà cầu có che khuất, phản chiếu từ bản đồ môi trường,
// đèn đường ban đêm, và phối cảnh khí quyển.
import * as T from '../../lib/three.module.min.js';
export { T };

export const NEAR = .2, FAR = 42000;
const u = v => ({ value: v }), black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

// Uniform dùng chung: mỗi giá trị chỉ cập nhật ở một chỗ
export const G = {
  uTime: u(0), uWind: u(.7), uWet: u(0), uRain: u(0), uNight: u(0), uHour: u(16.75), uSeason: u(0), uFrame: u(0), uRes: u(new T.Vector2(1, 1)),
  uSunDir: u(new T.Vector3(.5, .5, .5)), uKeyDir: u(new T.Vector3(.5, .5, .5)), uKeyV: u(new T.Vector3()), uKeyE: u(new T.Vector3(3, 3, 3)),
  uSH: u(Array.from({ length: 9 }, () => new T.Vector3())), uBounce: u(new T.Vector3()),
  uSkyLut: u(black), uE0: u(4), uNightZ: u(new T.Vector3()), uNightH: u(new T.Vector3()), uGrey: u(new T.Vector4()),
  uBeta: u(new T.Vector3(1e-5, 2e-5, 4e-5)), uMist: u(new T.Vector4(0, .02, 60, .6)), uMistC: u(new T.Vector3()),
  uCsm: u(Array.from({ length: 4 }, () => new T.Matrix4())), uCsmR: u(Array.from({ length: 4 }, () => new T.Vector4(0, 0, 1, 1))), uCsmB: u(Array.from({ length: 4 }, () => new T.Vector4(.01, 10, 100, 0))), uShadow: u(null),
  uCloudW: u(black), uCloudP: u(new T.Vector4(0, 0, .3, 0)),
  uLampG: u(black), uLampD: u(black), uLampO: u(new T.Vector4(0, 0, .25, 0)), uLampOn: u(0), uHlP: u(new T.Vector4(0, 0, 0, 0)), uHlD: u(new T.Vector4(0, 0, 1, .42)),   // uHl*: đèn pha của xe đang lái, vị trí + cường độ, hướng + độ xoè
  uPrb: u(null), uPrbO: u(new T.Vector4(0, 0, 0, 0)), uHt: u(black), uHg: u(new T.Vector4(0, 0, 1, 0)), uHs: u(new T.Vector2(1, 1)),
};

// Mức chất lượng quyết định các #define khi biên dịch shader (xem quality.js)
export const Q = { csm: 3, hw: 1, taps: 9, noise: 0, lamps: 4, probes: 0, cloudShadow: 1, detail: 1, dbg: 0 };   // dbg: 1 bóng nắng, 2 che khuất, 3 pháp tuyến, 4 độ thoáng, 5 màu gốc, 6 độ nhám, 7 kim loại
const defs = () => `#define CSM ${Q.csm}\n#define SHADOW_HW ${Q.hw}\n#define SHADOW_TAPS ${Q.taps}\n#define SHADOW_NOISE ${Q.noise}\n#define LAMPS ${Q.lamps}\n#define PROBES ${Q.probes}\n#define CLOUD_SHADOW ${Q.cloudShadow}\n#define DETAIL ${Q.detail}\n#define DBG ${Q.dbg}\n`;

export const SKY_FN = /* glsl */`
uniform sampler2D uSkyLut; uniform vec3 uSunDir,uNightZ,uNightH; uniform float uE0; uniform vec4 uGrey;
float phaseM(float c,float g){ float g2=g*g; return .1193662*((1.-g2)*(1.+c*c))/((2.+g2)*pow(max(1.+g2-2.*g*c,1e-4),1.5)); }
vec3 skyLut(vec3 d){
  float ca=dot(normalize(d.xz+vec2(1e-5,0.)),normalize(uSunDir.xz+vec2(1e-5,0.))), y=clamp(d.y,0.,1.);
  vec2 q=vec2((sqrt(clamp(.5-.5*ca,0.,1.))*47.+.5)/48.,(sqrt(asin(y)*.6366198)*55.+.5)/112.);
  vec3 c=texture2D(uSkyLut,q).rgb+texture2D(uSkyLut,q+vec2(0.,.5)).rgb*phaseM(dot(d,uSunDir),.78);
  c=c*uE0+mix(uNightH,uNightZ,sqrt(y)); return mix(c,uGrey.rgb*(.8+.5*y),uGrey.a);
}
`;

export const FOG_FN = /* glsl */`
uniform vec3 uBeta,uMistC; uniform vec4 uMist;
void airTI(vec3 wp,vec3 cp,vec3 keyE,vec3 keyDir,out vec3 tr,out vec3 ins){
  vec3 v=wp-cp; float d=length(v); vec3 r=v/max(d,1e-3); tr=exp(-uBeta*d);
  ins=skyLut(normalize(vec3(r.x,max(r.y*.35,.018),r.z)))*(1.-tr);
  if(uMist.x>1e-6){ float h0=cp.y-uMist.z, k=uMist.y, dy=r.y*d, a=exp(-k*clamp(h0,-30.,900.)), s=abs(dy*k)>1e-3?(1.-exp(-clamp(k*dy,-20.,40.)))/(k*dy):1.;
    float od=uMist.x*a*min(s,60.)*d, m=exp(-od); vec3 mc=uMistC+keyE*phaseM(dot(r,keyDir),uMist.w)*.55; tr*=m; ins=ins*m+mc*(1.-m); }
}
`;

const SHADOW_FN = /* glsl */`
#if CSM > 0
uniform mat4 uCsm[4]; uniform vec4 uCsmR[4],uCsmB[4];
#if SHADOW_HW == 1
uniform highp sampler2DShadow uShadow;
#else
uniform highp sampler2D uShadow;
#endif
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec2 vogel(int i,float n,float a){ float r=sqrt((float(i)+.5)/n), t=float(i)*2.3999632+a; return vec2(cos(t),sin(t))*r; }
float csmPcf(int c,vec3 p,float a){
  vec4 b=uCsmB[c]; vec2 tx=1./vec2(textureSize(uShadow,0));
#if SHADOW_HW == 1
  float s=0.;
  #if SHADOW_NOISE == 1
  float rad=max(b.w,1.35*tx.x); for(int i=0;i<SHADOW_TAPS;i++) s+=textureLod(uShadow,vec3(p.xy+vogel(i,float(SHADOW_TAPS),a)*rad,p.z),0.); return s/float(SHADOW_TAPS);
  #elif SHADOW_TAPS >= 9
  vec2 o=tx*1.35; s=textureLod(uShadow,p,0.)*4.; s+=(textureLod(uShadow,vec3(p.xy+vec2(o.x,0.),p.z),0.)+textureLod(uShadow,vec3(p.xy-vec2(o.x,0.),p.z),0.)+textureLod(uShadow,vec3(p.xy+vec2(0.,o.y),p.z),0.)+textureLod(uShadow,vec3(p.xy-vec2(0.,o.y),p.z),0.))*2.;
  s+=textureLod(uShadow,vec3(p.xy+o,p.z),0.)+textureLod(uShadow,vec3(p.xy-o,p.z),0.)+textureLod(uShadow,vec3(p.xy+vec2(o.x,-o.y),p.z),0.)+textureLod(uShadow,vec3(p.xy+vec2(-o.x,o.y),p.z),0.); return s/16.;
  #else
  vec2 o=tx*.8; return .25*(textureLod(uShadow,vec3(p.xy+o,p.z),0.)+textureLod(uShadow,vec3(p.xy-o,p.z),0.)+textureLod(uShadow,vec3(p.xy+vec2(o.x,-o.y),p.z),0.)+textureLod(uShadow,vec3(p.xy+vec2(-o.x,o.y),p.z),0.));
  #endif
#else
  // PCSS: tìm vật che trước, bóng càng xa vật che càng mềm
  float zb=0.,nb=0.,sr=min(1.1/b.y,24.*tx.x); for(int i=0;i<10;i++){ float z=textureLod(uShadow,p.xy+vogel(i,10.,a)*sr,0.).r; if(z<p.z){ zb+=z; nb+=1.; } }
  if(nb<.5) return 1.; float gap=(p.z-zb/nb)*b.z, rad=clamp(gap*.0125/b.y,1.1*tx.x,sr), s=0.;
  for(int i=0;i<SHADOW_TAPS;i++) s+=step(p.z,textureLod(uShadow,p.xy+vogel(i,float(SHADOW_TAPS),a+1.)*rad,0.).r); return s/float(SHADOW_TAPS);
#endif
}
float sunShadow(vec3 wp,vec3 n,float ndl,vec2 frag){
  float a=0.; 
#if SHADOW_NOISE == 1
  a=ign(frag+5.588238*float(int(uFrame)%64))*6.2831853;
#endif
  float nb=1.1+1.9*sqrt(1.-ndl*ndl); int c=-1; vec3 p=vec3(0.); float ed=0.;
  for(int i=0;i<CSM;i++){ p=(uCsm[i]*vec4(wp+n*uCsmB[i].x*nb,1.)).xyz; vec4 r=uCsmR[i]; vec2 e=abs((p.xy-r.xy)/(r.zw-r.xy)-.5); float m=max(e.x,e.y); if(m<.485&&p.z<1.){ c=i; ed=smoothstep(.40,.48,m); break; } }
  if(c<0) return 1.; float s=csmPcf(c,p,a);
  if(ed>0.){ float s2=1.; int d=c+1; if(d<CSM){ vec3 q=(uCsm[d]*vec4(wp+n*uCsmB[d].x*nb,1.)).xyz; s2=csmPcf(d,q,a); } s=mix(s,s2,ed); }
  return s;
}
#else
float sunShadow(vec3 wp,vec3 n,float ndl,vec2 frag){ return 1.; }
#endif
#if CLOUD_SHADOW == 1
uniform sampler2D uCloudW; uniform vec4 uCloudP;
float cloudCov(vec2 p){ float a=texture2D(uCloudW,p/21000.).r, b=texture2D(uCloudW,p/6700.+.37).g; return a*.68+b*.32; }
float cloudShade(vec3 wp){ vec2 p=wp.xz+uKeyDir.xz/max(uKeyDir.y,.12)*2100.+uCloudP.xy; float c=cloudCov(p), k=1.-uCloudP.z; return mix(1.,.24,smoothstep(k-.03,k+.12,c)*uCloudP.w); }
#else
float cloudShade(vec3 wp){ return 1.; }
#endif
`;

const LIGHT_FN = /* glsl */`
uniform vec3 uSH[9],uBounce,uKeyDir,uKeyV,uKeyE; uniform float uLampOn;
varying vec3 vW; varying float vGH;
float gAO,gSpecO; vec3 gTrans;
#ifdef PLK_BAKE
uniform int uBake; vec4 gBk;
#endif
vec3 shE(vec3 n){ return max(uSH[0]*.886227+(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)*1.023328+(uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[7]*(n.x*n.z))*.858086+uSH[6]*(.743125*n.z*n.z-.247708)+uSH[8]*.429043*(n.x*n.x-n.y*n.y),vec3(0.)); }
#if PROBES == 1
uniform highp sampler3D uPrb; uniform vec4 uPrbO; // tâm x, z; w: đã sẵn sàng
float skyVis(vec3 wp,vec3 n){ vec3 q=wp+n*1.5; vec2 u=(q.xz-uPrbO.xy)/256.+.5; float h=max(vGH+n.y*1.5,0.); vec4 t=textureLod(uPrb,vec3(u,((h-.9)/2.5+.5)/12.),0.); float sd=clamp(t.g+2.*dot(t.rb-.5,n.xz),0.,1.), v=n.y>0.?mix(sd,t.a,n.y*n.y):sd; vec2 e=abs(u-.5); return mix(1.,max(v,.02),smoothstep(.5,.43,max(e.x,e.y))*uPrbO.w); }
#endif
#if LAMPS > 0
uniform sampler2D uLampG; uniform highp sampler2D uLampD; uniform vec4 uLampO,uHlP,uHlD;
#endif
`;

// Thay cho lights_fragment_begin / maps / end của three.js
const LIGHT_MAIN = /* glsl */`
vec3 geometryPosition=-vViewPosition, geometryNormal=normal, geometryViewDir=normalize(vViewPosition), geometryClearcoatNormal=vec3(0.);
#ifdef USE_CLEARCOAT
geometryClearcoatNormal=clearcoatNormal;
#endif
vec3 gNw=inverseTransformDirection(normal,viewMatrix), gGn=inverseTransformDirection(nonPerturbedNormal,viewMatrix), gVw=normalize(cameraPosition-vW);
#ifdef PLK_GEO_N
gGn=PLK_GEO_N;
#endif
float gNL=clamp(dot(gGn,uKeyDir),0.,1.), gSun=1.;
#ifdef PLK_FOLIAGE
gSun=sunShadow(vW,uKeyDir,.6,gl_FragCoord.xy)*cloudShade(vW);
#else
if(dot(gGn,uKeyDir)>-.05) gSun=sunShadow(vW,gGn,gNL,gl_FragCoord.xy)*cloudShade(vW);
#endif
IncidentLight gL; gL.direction=uKeyV; gL.visible=true; gL.color=uKeyE*gSun;
RE_Direct(gL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#ifdef PLK_FOLIAGE
{ float bk=clamp(dot(-gNw,uKeyDir),0.,1.), fw=pow(clamp(dot(-gVw,uKeyDir),0.,1.),4.); reflectedLight.directDiffuse+=gTrans*uKeyE*gSun*(bk*.75+fw*.55*(.4+.6*bk)+.06)*RECIPROCAL_PI; }
#endif
#ifdef PLK_SKIN
if(vK==0){ float nl=dot(gNw,uKeyDir), wr=clamp((nl+.32)/1.32,0.,1.); reflectedLight.directDiffuse+=diffuseColor.rgb*uKeyE*gSun*max(wr*wr-max(nl,0.),0.)*vec3(1.05,.34,.18)*RECIPROCAL_PI; }   // da: ánh sáng thấm qua viền tối, ngả đỏ
#endif
#if LAMPS > 0
if(uLampOn>.004){ vec2 lc=(vW.xz-uLampO.xy)*uLampO.z; if(lc.x>=0.&&lc.y>=0.&&lc.x<uLampO.w&&lc.y<uLampO.w){ ivec4 id=ivec4(texelFetch(uLampG,ivec2(lc),0)*255.+.5);
  for(int i=0;i<LAMPS;i++){ int k=id[i]; if(k==0) break; vec4 a=texelFetch(uLampD,ivec2(k-1,0),0), b=texelFetch(uLampD,ivec2(k-1,1),0), c=texelFetch(uLampD,ivec2(k-1,2),0); vec3 L=a.xyz-vW; float d2=dot(L,L), r2=a.w*a.w; if(d2<r2){ vec3 l=L/sqrt(d2); float w=1.-d2/r2, at=w*w/(1.+d2)*smoothstep(c.w,c.w+.35,dot(-l,c.xyz));
    gL.direction=normalize((viewMatrix*vec4(l,0.)).xyz); gL.color=b.rgb*(at*uLampOn);
    RE_Direct(gL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#ifdef PLK_FOLIAGE
    reflectedLight.directDiffuse+=gTrans*gL.color*.3*RECIPROCAL_PI;
#endif
  } } } }
if(uHlP.w>0.){ vec3 L=uHlP.xyz-vW; float d2=dot(L,L); if(d2<6400.){ vec3 l=L/sqrt(d2); float fz=dot(-l,uHlD.xyz); if(fz>.05){ float ax=dot(-l,normalize(vec3(uHlD.z,0.,-uHlD.x)))/fz, ay=(-l.y-uHlD.y)/fz, w=1.-d2/6400.; // chùm cốt: bè ngang, có đường cắt phía trên
    float at=uHlP.w*w*w/(1.2+d2)*exp(-ax*ax/(uHlD.w*uHlD.w))*(smoothstep(.030,-.010,ay)*exp(ay*3.4)+.035); gL.direction=normalize((viewMatrix*vec4(l,0.)).xyz); gL.color=vec3(1.,.96,.88)*at; RE_Direct(gL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } } }
#endif
vec3 gE=shE(gNw); float gV=1.;
#if PROBES == 1
gV=skyVis(vW,gNw);
#ifdef PLK_FOLIAGE
gV=mix(gV,1.,.6);
#endif
#endif
gE=gE*gV+uBounce*(1.-gV);
#ifdef PLK_FOLIAGE
gE+=gTrans*shE(-gNw)*gV*.55/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.05)*.5;
#endif
gE*=gAO; float gRo=material.roughness, gSo=clamp(pow(clamp(dot(geometryNormal,geometryViewDir),0.,1.)+gAO*gV,exp2(-16.*gRo-1.))-1.+gAO*gV,0.,1.)*gSpecO;
vec3 gR=reflect(-gVw,gNw); gSo*=clamp(1.+dot(gR,gGn)*1.4,0.,1.);
vec3 radiance=vec3(0.), clearcoatRadiance=vec3(0.);
#ifdef USE_ENVMAP
radiance=getIBLRadiance(geometryViewDir,geometryNormal,gRo)*gSo;
#endif
#ifdef PLK_REFL
PLK_REFL
#endif
#if defined(USE_CLEARCOAT) && defined(USE_ENVMAP)
clearcoatRadiance=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness)*clamp(gV+.15,0.,1.);
#endif
RE_IndirectSpecular(radiance,gE,clearcoatRadiance,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
`;

// Đầu ra: rgb là ánh sáng tuyến tính HDR; a dưới 0,8 là tỷ lệ ánh sáng gián tiếp nhân 0,8, để hậu kỳ chỉ làm tối phần đó khi tính AO; từ 0,8 đến 1 là lá cây, cỏ (đã có che khuất riêng nên AO chỉ áp nhẹ)
const OUT_MAIN = kind => /* glsl */`
vec3 gTr,gIn; airTI(vW,cameraPosition,uKeyE,uKeyDir,gTr,gIn); vec3 gCol=outgoingLight*gTr+gIn;
${kind === 'glass' ? 'vec3 gSp=reflectedLight.directSpecular+reflectedLight.indirectSpecular; float gA=clamp(diffuseColor.a+max(gSp.r,max(gSp.g,gSp.b))*.0,0.,1.); gl_FragColor=vec4((gSp+totalEmissiveRadiance+(outgoingLight-gSp-totalEmissiveRadiance)*gA)*gTr+gIn*gA,gA);' : kind === 'blend' ? 'gl_FragColor=vec4(gCol,diffuseColor.a);' : kind === 'a2c' ? 'gl_FragColor=vec4(gCol,diffuseColor.a);' : '\n#ifdef PLK_A2C\ngl_FragColor=vec4(gCol,diffuseColor.a);\n#else\nfloat gInd=dot((reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular)*gTr,vec3(.3,.6,.1))/max(dot(gCol,vec3(.3,.6,.1)),1e-5); \n#ifdef PLK_FOLIAGE\ngInd*=.35;\n#endif\ngl_FragColor=vec4(gCol,clamp(gInd,0.,1.)*.8);\n#endif\n'}
gl_FragColor.rgb=clamp(gl_FragColor.rgb,vec3(0.),vec3(600.));
#if DBG == 1
gl_FragColor=vec4(vec3(gSun*.3),1.);
#elif DBG == 2
gl_FragColor=vec4(vec3(gAO*.3),1.);
#elif DBG == 3
gl_FragColor=vec4((gNw*.5+.5)*.3,1.);
#elif DBG == 4
gl_FragColor=vec4(vec3(gV*.3),1.);
#elif DBG == 5
gl_FragColor=vec4(diffuseColor.rgb,1.);
#elif DBG == 6
gl_FragColor=vec4(vec3(roughnessFactor*.3),1.);
#elif DBG == 7
gl_FragColor=vec4(vec3(metalnessFactor*.3),1.);
#endif
#ifdef PLK_BAKE
gl_FragColor=gBk;
#endif
`;

const V_PARS = /* glsl */`
uniform float uTime,uWind; varying vec3 vW; varying float vGH;
uniform highp sampler2D uHt; uniform vec4 uHg; uniform vec2 uHs;
float groundH(vec2 p){ vec2 q=(p-uHg.xy)/uHg.z, b=floor(q), f=q-b; ivec2 i=clamp(ivec2(b),ivec2(0),ivec2(uHs)-2); return mix(mix(texelFetch(uHt,i,0).r,texelFetch(uHt,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uHt,i+ivec2(0,1),0).r,texelFetch(uHt,i+ivec2(1,1),0).r,f.x),f.y); }
`;
const V_WORLD = /* glsl */`
{ vec4 wp4_=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp4_=instanceMatrix*wp4_;
#endif
#ifdef USE_BATCHING
wp4_=batchingMatrix*wp4_;
#endif
vW=(modelMatrix*wp4_).xyz;
#if PROBES == 1
#ifdef PLK_GH
vGH=PLK_GH;
#else
vGH=max(vW.y-groundH(vW.xz),0.);
#endif
#else
vGH=0.;
#endif
}`;

let nid = 0; const all = new Set();
// Chèn mã GLSL vào vật liệu PBR của three.js.
// vPars, vBegin, vNormal, vEnd: vertex. fPars: khai báo. fSurf: tính bề mặt, được phép đổi
// diffuseColor, roughnessFactor, metalnessFactor, normal, totalEmissiveRadiance, gAO, gSpecO, gTrans.
export function patch(mat, o = {}) {
  const id = o.key || 'm' + nid++, kind = o.kind || (mat.alphaToCoverage ? 'a2c' : mat.transparent ? 'blend' : 'opaque');
  mat.fog = false;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, o.uniforms || {});
    let v = s.vertexShader, f = s.fragmentShader; const D = defs() + (o.defines || ''), rep = (t, a, b) => { if (!t.includes(a)) throw new Error('Thiếu chunk ' + a); return t.replace(a, () => b); };
    v = rep(v, '#include <common>', '#include <common>\n' + D + V_PARS + (o.vPars || ''));
    if (o.vNormal) v = rep(v, '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNormal);
    if (o.vBegin) v = rep(v, '#include <begin_vertex>', '#include <begin_vertex>\n' + o.vBegin);
    v = rep(v, '#include <project_vertex>', (o.vProject || '') + '#include <project_vertex>\n' + V_WORLD);
    if (o.vEnd) v = v.replace(/}\s*$/, () => o.vEnd + '\n}');
    f = rep(f, '#include <common>', '#include <common>\n' + D + 'uniform float uTime,uWet,uRain,uNight,uHour,uSeason,uFrame,uWind; uniform vec2 uRes;\n');
    f = rep(f, '#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LIGHT_FN + SKY_FN + FOG_FN + SHADOW_FN + (o.fPars || ''));
    f = rep(f, 'vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive; gAO=1.; gSpecO=1.; gTrans=vec3(0.);');
    if (o.fEarly) f = rep(f, '#include <map_fragment>', '#include <map_fragment>\n' + o.fEarly);
    f = rep(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{' + (o.fSurf || '') + '\n}');
    f = rep(f, '#include <lights_fragment_begin>', LIGHT_MAIN); f = f.replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '');
    f = rep(f, '#include <opaque_fragment>', OUT_MAIN(kind));
    for (const c of ['tonemapping_fragment', 'colorspace_fragment', 'fog_fragment', 'dithering_fragment']) f = f.replace(`#include <${c}>`, '');
    s.vertexShader = v; s.fragmentShader = f; if (o.after) o.after(s);
  };
  mat.customProgramCacheKey = () => id + '|' + Object.values(Q).join();
  if (kind === 'blend') { mat.blending = T.CustomBlending; mat.blendSrc = T.SrcAlphaFactor; mat.blendDst = T.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = T.ZeroFactor; mat.blendDstAlpha = T.OneFactor; }
  // kính: phần phản chiếu giữ nguyên độ sáng, chỉ phần màu của kính mới mờ theo alpha
  if (kind === 'glass') { mat.blending = T.CustomBlending; mat.blendSrc = T.OneFactor; mat.blendDst = T.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = T.ZeroFactor; mat.blendDstAlpha = T.OneFactor; }
  mat.userData.plk = o; all.add(mat); return mat;
}
export const standard = (p, o) => patch(new T.MeshStandardMaterial(p), o);
export const physical = (p, o) => patch(new T.MeshPhysicalMaterial(p), o);
// Biên dịch lại toàn bộ khi đổi mức đồ họa
export function setQ(q) { let ch = false; for (const k in q) if (k in Q && Q[k] !== q[k]) { Q[k] = q[k]; ch = true; } if (ch) for (const m of all) m.needsUpdate = true; return ch; }

// Vật liệu ghi độ sâu cho bản đồ bóng, dùng lại phần biến dạng đỉnh của vật liệu gốc
export function caster(o = {}, side = T.DoubleSide) {
  const m = new T.ShaderMaterial({ side, colorWrite: false, uniforms: { ...G, ...(o.uniforms || {}) }, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3,
    vertexShader: `#include <common>\n#define PROBES 0\n#define SHADOW_PASS\n${o.defines || ''}${V_PARS}${o.vPars || ''}\n#include <batching_pars_vertex>\n#include <skinning_pars_vertex>\nvarying vec2 vCastUv;\nvoid main(){\n#include <batching_vertex>\n vec3 objectNormal=normal;\n vCastUv=uv;\n${o.vNormal || ''}\n#include <skinbase_vertex>\n#include <begin_vertex>\n${o.vBegin || ''}\n#include <skinning_vertex>\n#include <project_vertex>\n vW=vec3(0.); vGH=0.;\n${o.vCast || ''}\n}`,
    fragmentShader: `uniform float uTime; varying vec2 vCastUv; varying vec3 vW; varying float vGH;\n${o.castPars || ''}\nvoid main(){\n${o.castDiscard || ''}\ngl_FragColor=vec4(1.); }` });
  return m;
}
export const CAST = 1;   // lớp (layer) của vật đổ bóng
export function castShadow(mesh, mat) { mesh.layers.enable(CAST); mesh.userData.cast = mat || castShadow.def || (castShadow.def = caster({}, T.FrontSide)); return mesh; }
