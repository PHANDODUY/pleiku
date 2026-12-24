// Vật liệu công trình và mặt đường. Hoa văn tính bằng công thức theo mét nên không bị nhòe khi lại gần.
import { T, G, NEAR, lambert, HEAD_FN } from './shade.js';

export const L = { uLit: { value: new T.Vector4(0, 0, 0, 0) }, uSig: { value: 0 } }; // x: tỷ lệ nhà sáng đèn, y: quán mở cửa, z: độ sáng biển hiệu
const WALL_V = { vPars: `attribute vec2 aUv; attribute vec4 aC,aK; flat varying vec4 vK; varying float vGh; varying vec4 vCo; varying vec2 vU; varying vec3 vWN;`,
  vBegin: `vK=aK; vGh=aK.w*.125; vCo=aC; vU=aUv; vec3 wn_=normal;
#ifdef USE_INSTANCING
wn_=mat3(instanceMatrix)*wn_;
#endif
vWN=normalize(mat3(modelMatrix)*wn_);` };
const WALL_F = `flat varying vec4 vK; varying float vGh; varying vec4 vCo; varying vec2 vU; varying vec3 vWN; uniform sampler2D uFac,uSign,uNoise; uniform vec4 uLit; uniform float uSig; ${HEAD_FN}
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } vec3 gEm; float gRef;`;
const wallColor = cut => `
int k=int(vK.x+.5); vec3 c=vCo.rgb; c*=c; vec2 uv=vU; float sd=vK.y; gEm=vec3(0.); gRef=0.; vec4 nz=texture2D(uNoise,uv*.11+sd*.137); float dst=length(vFogW-cameraPosition), nearK=1.-smoothstep(30.,110.,dst); vec3 VD=(vFogW-cameraPosition)/max(dst,.01);
#ifdef USE_INSTANCING_COLOR
vec3 ic=vColor;
#else
vec3 ic=c;
#endif
${cut ? `if(k==29){ vec4 t=texture2D(uFac,uv); if(t.a<.5) discard; c*=t.rgb*1.1; }
else if(k==23){ vec2 g=abs(fract(vec2(uv.x+uv.y,uv.x-uv.y)*3.2)-.5); if(max(g.x,g.y)<.38) discard; }
else if(k==30){ float a=abs(fract(uv.x*6.)-.5); if(a<.24&&abs(uv.y-.25)>.06&&abs(uv.y-.8)>.06) discard; }
else { float a=texture2D(uNoise,uv*.9+sd*.1).g*.6+texture2D(uNoise,uv*2.3).a*.4; if(a<.46) discard; c*=.55+a*.95; }` : `
if(k==0){ vec4 t=texture2D(uFac,uv); float ti=clamp(1.-abs(t.a-.5)*2.4,0.,1.); c=mix(t.rgb,t.rgb*c*1.12,ti); float w=smoothstep(.72,.97,t.a); float on=step(h1(sd+floor(vK.w*.04)*7.3),vK.w<36.?max(uLit.x,uLit.y*step(40.,vK.z)):uLit.x); gEm=t.rgb*mix(vec3(1.,.78,.5),vec3(.92,.97,1.),step(.62,h1(sd*3.1+vK.w)))*w*on*uNight*1.5; gRef=w*.35; }
else if(k==1){ vec4 t=texture2D(uSign,uv); c=t.rgb; gEm=c*uLit.z*(.55+.5*h1(sd)); }
else if(k==2){ float r=abs(fract(uv.x*4.5)-.5)*2.; c*=mix(.9,.66+.42*smoothstep(.12,.55,r),nearK); c=mix(c,vec3(.24,.1,.05),smoothstep(.6,.86,nz.r)*.55); c*=.86+.3*nz.g; }
else if(k==3||k==16){ vec2 g=vec2(uv.x*4.6,uv.y*3.3); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g); float e=smoothstep(0.,.22,f.y)*(.72+.28*sin(f.x*3.1416)); c*=mix(.84,.5+.62*e,nearK)*(.8+.4*nz.g); if(k==16){ gRef=.3; } else c=mix(c,vec3(.09,.1,.05),smoothstep(.62,.9,nz.r)*.5); }
else if(k==4){ float g=texture2D(uNoise,vec2(uv.x*.55+sd*.21,uv.y*.045)).g; c*=.9+.16*nz.g; c*=1.-.12*smoothstep(.6,.95,g); c=mix(c,vec3(.3,.13,.075),.35*smoothstep(1.,.05,vGh)*step(.02,vK.w)); }
else if(k==5||k==38){ c*=.8+.36*nz.g; c*=1.-.14*smoothstep(.55,.95,texture2D(uNoise,vec2(uv.x*.4+sd*.3,uv.y*.05)).r); }
else if(k==6||k==21){ float n=k==6?uv.x*5.5:uv.y*6.5, f=fract(n); c*=mix(.9,.7+.36*smoothstep(0.,.12,f),nearK)*(.84+.3*h1(floor(n)+sd)*nz.g); }
else if(k==7){ c*=.88+.2*nz.g; gRef=.22; }
else if(k==8){ float n=texture2D(uNoise,vec2(uv.x*1.7,uv.y*.12)).g; c*=.5+.9*n; c*=.86+.14*step(.12,fract(uv.y*1.4)); }
else if(k==9){ c=mix(c,vec3(.78),step(.5,fract(uv.x*1.35))*.85); c*=.9+.16*nz.g; }
else if(k==10){ gEm=c*uLampOn*3.2; }
else if(k==11){ vec2 g=abs(fract(uv*vec2(.55,.42))-.5); float f=step(.47,max(g.x,g.y)); c=mix(c,vec3(.6),f*.6); gRef=.6*(1.-f); gEm=c*step(h1(sd+floor(uv.x*.55)+floor(uv.y*.42)*9.),uLit.x)*uNight*.9*(1.-f); }
else if(k==12){ vec2 g=uv*vec2(1.7,2.4); g.x+=.5*mod(floor(g.y),2.)+nz.r*.5; g.y+=nz.g*.35; vec2 f=fract(g); float e=min(min(f.x,1.-f.x)*1.4,min(f.y,1.-f.y)); c*=mix(.8,.5+.5*smoothstep(.02,.12,e),nearK)*(.68+.5*h1(floor(g.x)*3.+floor(g.y)*17.)+.1*nz.a); }
else if(k==13){ vec2 g=vec2(uv.x*4.4,uv.y*12.5); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g); float e=step(.05,f.x)*step(.13,f.y); c=mix(vec3(.42,.4,.36),c*(.8+.4*h1(floor(g.x)*5.+floor(g.y)*31.)),mix(.85,e,nearK)); }
else if(k==14){ float n=texture2D(uNoise,uv*.7+sd*.1).g; c*=.45+1.05*n; }
else if(k==15){ gRef=.45; c*=.85+.3*nz.g; }
else if(k==17){ c*=.93+.12*nz.r; gRef=.1; }
else if(k==18){ float a=texture2D(uNoise,uv*.23).g,b=texture2D(uNoise,uv*.23+vec2(.006,.009)).g; c*=.9+clamp((a-b)*7.,-.4,.3); }
else if(k==19){ c*=.75+.45*nz.g; gRef=.2; }
else if(k==20){ gEm=c*(.7+.3*sin(uTime*7.+sd))*1.3; }
else if(k==22){ c*=.6+.8*texture2D(uNoise,uv*1.1).a; }
else if(k==24){ gEm=c*(.35+uNight*2.4); }
else if(k==26){ vec2 f=fract(uv*2.); c*=mix(.94,.78+.22*step(.04,min(f.x,f.y)),nearK)*(.92+.12*h1(floor(uv.x*2.)+floor(uv.y*2.)*13.)); }
else if(k==27){ vec2 g=vec2(uv.x/2.35+sd*.13,(uv.y-.6)/3.35), f=fract(g); float w=step(.24,f.x)*step(f.x,.78)*step(.28,f.y)*step(f.y,.78)*step(0.,g.y); c=mix(c*(.9+.16*nz.g),vec3(.045,.06,.075),w*.8); gEm=vec3(1.,.74,.42)*w*step(h1(floor(g.x)*3.7+floor(g.y)*11.3+sd),uLit.x*.8)*uNight*.85; }
else if(k==28){ c=ic; gRef=.42; }
else if(k==32){ c*=.8+.3*nz.a; }
else if(k==33){ gRef=.7; }
else if(k==34){ gEm=vec3(1.,.95,.82)*(.05+uLampOn*2.6); }
else if(k==35){ gEm=vec3(.9,.05,.02)*(.06+uLampOn*1.1); }
else if(k==36){ float ph=fract(uSig+sd*.5/127.); int st=ph<.42?2:ph<.48?1:0; float on=(st==int(vCo.a*255.+.5)/64)?1.:.06; gEm=c*on*2.6; c*=.2; }`}
float ao=k==36?1.:vCo.a; c*=mix(1.,.74,uWet*step(-.2,vWN.y)); diffuseColor.rgb=c*ao;
float fr=pow(1.-max(dot(-VD,normalize(vWN)),0.),3.); vec3 rd=reflect(VD,normalize(vWN)); if(gRef>0.){ vec3 sk=skyBase(vec3(rd.x,abs(rd.y),rd.z)); gEm+=sk*gRef*(.16+.84*fr)*.75; gEm+=uSunCol*pow(max(dot(rd,uSunDir),0.),70.)*gRef*1.2; }
gEm+=diffuseColor.rgb*(vec3(1.,.7,.4)*uLampOn*vK.z*.0048*exp(-vGh*.2)+headLight(vFogW,normalize(vWN)));`;

export function wallMaterials(tx) {
  const uniforms = { uFac: { value: tx.fac }, uSign: { value: tx.sign }, uNoise: { value: tx.noise }, ...L }, mk = (cut, key) => lambert({ side: cut ? T.DoubleSide : T.FrontSide }, { key, uniforms, ...WALL_V, fPars: WALL_F, fColor: wallColor(cut), fEmissive: 'totalEmissiveRadiance+=gEm;' });
  return [mk(false, 'wall'), mk(true, 'wallcut')];
}

export function roadMaterial(tx, nrm) {
  return lambert({}, {
    key: 'road', uniforms: { uNoise: { value: tx.noise }, uDet: { value: tx.det }, ...L, ...nrm },
    vPars: `attribute vec4 aR,aE; varying vec4 vR,vE; uniform sampler2D uNrm; uniform vec4 uHg; uniform vec2 uHs; varying vec3 vWN;`,
    vNormal: `vec2 wq=(modelMatrix*vec4(position,1.)).xz; vec2 ns=(texture2D(uNrm,((wq-uHg.xy)/uHg.z+.5)/uHs).rg-.5)*2.56; objectNormal=normalize(vec3(-ns.x,1.,-ns.y)); vWN=objectNormal; vR=aR; vE=aE;`,
    vEnd: `gl_Position.z-=2.*${NEAR.toFixed(2)}*(.03/gl_Position.w+.004);`,
    fPars: `varying vec4 vR,vE; varying vec3 vWN; uniform sampler2D uNoise; uniform highp sampler2DArray uDet; uniform vec4 uLit; ${HEAD_FN}
vec3 gEm; float band(float x,float w){ float f=fwidth(x); return 1.-smoothstep(w-f*.5,w+f*.9,abs(x)); }`,
    fColor: `
float u=vR.x,v=vR.y,hw=vR.z,sd=vE.w; int fl=int(vR.w+.5),cl=fl&15,kd=int(vE.z+.5); bool ow=(fl&16)!=0; vec2 P=vFogW.xz; vec3 c; gEm=vec3(0.); float dst=length(vFogW-cameraPosition);
vec4 n1=texture2D(uNoise,P*.017),n2=texture2D(uNoise,P*.13); float puddle=0., pool=0., dA=v-vE.x, dB=vE.y-v;
if(kd<=2){ float ad=texture(uDet,vec3(P*.55,5.)).r; bool conc=kd==1&&sd<.34; c=conc?vec3(.33,.315,.29):mix(vec3(.125,.124,.126),vec3(.205,.196,.182),n1.r*.7+(kd==1?.35:0.));
  c*=.62+.76*ad; c*=.82+.36*n2.r;
  if(kd!=2){ float w=abs(abs(u)-hw*.5); c*=1.-.13*smoothstep(1.1,.2,w)*(conc?0.:1.); if(conc){ c*=1.-.45*band(fract(v/4.+.5)-.5,.004); c*=1.-.3*band(u,.012); } }
  float crack=smoothstep(.16,.0,texture2D(uNoise,P*.47+n2.rg*.05).b)*smoothstep(.6,.82,n1.g+.1*float(kd==1)); c*=1.-.42*crack*(1.-smoothstep(12.,45.,dst));
  float patchN=smoothstep(.735,.745,texture2D(uNoise,P*.045+.3).r); c=mix(c,c*.55,patchN*(conc?.3:.7)); float hole=smoothstep(.86,.9,n2.r)*smoothstep(.55,.7,n1.g)*(kd==1?1.:.25); c=mix(c,vec3(.17,.075,.045),hole*.85);
  float dust=(kd==2?.12:smoothstep(.62,1.02,abs(u)/hw))*(.35+.9*n2.g)*(kd==1?.75:.42); c=mix(c,vec3(.36,.17,.1),clamp(dust,0.,.8)); puddle=clamp(smoothstep(.5,.75,n2.r)+hole,0.,1.);
  if(kd==0){ float wear=smoothstep(.28,.62,n2.g+.18*n1.r), m=0.; float yl=0.;
    if(hw>3.1&&dA>1.&&dB>1.){ if(!ow){ float dash=step(fract(v/9.),.36); float dbl=cl<=1?1.:0.; m=max(band(u,.075)*max(dash,0.),dbl*(band(u-.16,.06)+band(u+.16,.06))); yl=1.; if(hw>6.){ float d2=step(fract(v/8.),.34); float wl=band(abs(u)-hw*.5,.07)*d2; if(wl>m){ m=wl; yl=0.; } } }
      else { float ln=max(2.,floor(hw*2./3.4+.5)), lw=hw*2./ln, x=u+hw, q=abs(fract(x/lw+.5)-.5)*lw; if(x>lw*.5&&x<hw*2.-lw*.5) m=band(q,.07)*step(fract(v/8.),.34); }
      float el=band(abs(u)-hw+.32,.07); if(cl<=2&&el>m){ m=el; yl=0.; } }
    bool sA=(fl&32)!=0,sB=(fl&64)!=0; if((cl<=2&&hw>4.)||sA||sB){ float z=0.; if((sA||cl<=2)&&dA>.8&&dA<4.) z=1.; if((sB||cl<=2)&&dB>.8&&dB<4.) z=1.; if(z>0.&&vE.y-vE.x>24.){ m=max(m,step(.5,fract(u*1.05))*step(abs(u),hw-.5)); yl=0.; } if(sB&&dB>5.&&dB<5.45&&(ow||u>0.)) { m=1.; yl=0.; } if(sA&&dA>5.&&dA<5.45&&!ow&&u<0.){ m=1.; yl=0.; } }
    c=mix(c,mix(vec3(.72,.71,.68),vec3(.75,.5,.1),yl),clamp(m,0.,1.)*(.35+.6*wear)*(1.-smoothstep(160.,420.,dst))); } }
else if(kd==3){ vec3 t=texture(uDet,vec3(P*.4,6.)).rgb; c=(sd<.5?vec3(.36,.3,.27):vec3(.37,.35,.33))*t*2.; c=mix(c,vec3(.3,.15,.09),.45*n2.r*n1.g); }
else if(kd==4){ c=vec3(.4,.39,.37)*(.7+.5*n2.g); if(cl<=2&&fract(v*.5)<.5&&u>.5) c=mix(c,vec3(.6,.1,.07),.0); }
else if(kd==5){ vec3 t=texture(uDet,vec3(P*.5,0.)).rgb; c=mix(vec3(.13,.2,.06),vec3(.25,.12,.07),smoothstep(.55,.8,n2.r))*t*2.; }
else if(kd==6){ vec3 t=texture(uDet,vec3(P*.42,1.)).rgb; float rut=smoothstep(.55,.15,abs(abs(u)-.78)); c=mix(vec3(.4,.155,.075),vec3(.47,.22,.12),n1.r)*t*2.; c*=1.-.24*rut; c=mix(c,vec3(.15,.17,.05),smoothstep(.3,.1,abs(u))*.4*n2.g*step(1.6,hw)+.5*smoothstep(.7,1.,abs(u)/hw)*n2.r); puddle=rut*smoothstep(.5,.7,n2.r); }
else if(kd==7){ vec3 t=texture(uDet,vec3(P*.45,6.)).rgb; c=vec3(.36,.33,.29)*t*2.; }
else { c=vec3(.34,.33,.31); }
if(cl<=4||kd==2){ float st=cl<=3?30.:38., x=(fract((v-vE.x-8.)/st+.5)-.5)*st, side=(sd<.5?1.:-1.); float du=cl<=3?min(abs(u-hw),abs(u+hw)):abs(u+side*hw); if(kd==2){ pool=.55; } else pool=1.25*exp(-(x*x+du*du*1.6)*.011)+.1; if(cl==4) pool*=.55; }
c*=1.-uWet*.52; diffuseColor.rgb=c;
vec3 VD=(vFogW-cameraPosition)/max(dst,.01), N=normalize(vWN); float wt=uWet*(.35+.65*puddle)*(kd==6?.5:1.); if(wt>.01&&kd!=5){ float jx=(texture2D(uNoise,P*.6+uTime*.05*uRainK).a-.5)*.06*(1.+uRainK*3.); vec3 n=normalize(N+vec3(jx,0.,jx)), rd=reflect(VD,n); float fr=.03+.97*pow(1.-max(dot(-VD,n),0.),4.5); gEm+=skyBase(vec3(rd.x,abs(rd.y),rd.z))*fr*wt*.8; gEm+=uSunCol*pow(max(dot(rd,uSunDir),0.),90.)*wt; float str=exp(-abs(fract((v-vE.x-8.)/30.+.5)-.5)*6.)*uLampOn; gEm+=vec3(1.,.68,.34)*str*fr*wt*1.6; }
gEm+=c*(vec3(1.,.7,.38)*pool*uLampOn*1.55+headLight(vFogW,N));`,
    fEmissive: 'totalEmissiveRadiance+=gEm;',
  });
}
