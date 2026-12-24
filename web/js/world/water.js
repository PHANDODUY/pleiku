// Mặt hồ: nước xanh ngọc sẫm, sóng lăn tăn theo gió, phản chiếu trời và dải bờ đối diện, lấp lánh nắng, mép nước theo độ sâu.
import { T, G, standard } from '../gfx/shader.js';

export function lakes(W, tx, terr) {
  const grp = new T.Group(); for (const l of W.meta.lakes) {
    let cx = 0, cz = 0; for (const p of l.poly) { cx += p[0]; cz += p[1]; } cx = Math.round(cx / l.poly.length); cz = Math.round(cz / l.poly.length);
    // nới đa giác ra để mép nước do địa hình cắt, không thấy cạnh thẳng
    const s = new T.Shape(l.poly.map((p, i, a) => { const q = a[(i + a.length - 1) % a.length], r = a[(i + 1) % a.length], dx = r[0] - q[0], dz = r[1] - q[1], L = Math.hypot(dx, dz) || 1, sg = area(a) > 0 ? 1 : -1; return new T.Vector2(p[0] - cx + dz / L * 26 * sg, -(p[1] - cz - dx / L * 26 * sg)); })), g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, mat(tx, terr)); m.position.set(cx, l.level, cz); m.receiveShadow = false; m.renderOrder = 10; m.name = l.name; grp.add(m);
  } return grp;
}
const area = a => { let s = 0; for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length]; s += p[0] * q[1] - q[0] * p[1]; } return s; };
let M; function mat(tx, terr) {
  if (M) return M; void terr; return M = standard({ transparent: true, roughness: .06 }, {
    key: 'water', uniforms: { uNoise: { value: tx.noise } }, fPars: `uniform sampler2D uNoise; float gFar; uniform highp sampler2D uHt; uniform vec4 uHg; uniform vec2 uHs; float ht(ivec2 p){ return texelFetch(uHt,clamp(p,ivec2(0),ivec2(uHs)-1),0).r; }
float htS(vec2 P){ vec2 q=(P-uHg.xy)/uHg.z,b=floor(q),f=q-b; ivec2 i=ivec2(b); f=f*f*(3.-2.*f); return mix(mix(ht(i),ht(i+ivec2(1,0)),f.x),mix(ht(i+ivec2(0,1)),ht(i+ivec2(1,1)),f.x),f.y); }
#define PLK_REFL { /* bờ và cây phía xa in bóng xuống nước: dò địa hình theo tia phản chiếu */ vec3 hc=vec3(0.); float hk=0.; for(int s=1;s<=5;s++){ float t=float(s*s)*34.; vec3 q=vW+gR*t; float h=htS(q.xz)+9.; hk=max(hk,smoothstep(-6.,5.,h-q.y)*(1.-float(s)*.07)); } hc=(shE(vec3(0.,1.,0.))*.30+uKeyE*.05)*vec3(.050,.072,.036); radiance=mix(radiance,hc,hk*gFar); }`,
    fSurf: `vec2 P=vW.xz; float dst=length(vW-cameraPosition), dep=max(vW.y-htS(P),0.), wd=.55+.45*uWind;
vec2 t=vec2(uTime*.013,uTime*.008); vec4 a=texture2D(uNoise,P*.0131+t),c1=texture2D(uNoise,mat2(.8,.6,-.6,.8)*P*.061-t*2.3),c2=texture2D(uNoise,mat2(.6,-.8,.8,.6)*P*.23+t.yx*5.),c3=texture2D(uNoise,P*.91-t*9.);
float k1=exp(-dst*.0045), k2=exp(-dst*.022), k3=exp(-dst*.09); vec2 nn=((a.rg-.5)*.020+(c1.gr-.5)*.034*mix(.45,1.,k1)+(c2.ga-.5)*.050*k2+(c3.rg-.5)*.045*k3)*wd*(1.+1.4*uRain); normal=normalize((viewMatrix*vec4(normalize(vec3(nn.x,1.,nn.y)),0.)).xyz); gFar=smoothstep(2.,30.,dst);
vec3 deep=mix(vec3(.0045,.026,.026),vec3(.008,.036,.031),a.r), sh=vec3(.075,.085,.042); diffuseColor=vec4(mix(sh,deep,1.-exp(-dep*.55)),smoothstep(.0,.35,dep)*.62+smoothstep(.25,2.6,dep)*.38); roughnessFactor=.035+.11*smoothstep(40.,700.,dst)+.05*uRain;`,
  });
}
void G;
