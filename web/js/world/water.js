// Mặt hồ: sóng nhỏ, phản chiếu trời, lấp lánh nắng, mép nước theo độ sâu.
import { T, G, lambert } from './shade.js';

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
  if (M) return M; return M = lambert({ transparent: true }, {
    key: 'water', uniforms: { uNoise: { value: tx.noise }, uHt: terr.u.uHt, ...terr.nrm }, fPars: `uniform sampler2D uNoise; uniform highp sampler2D uHt; uniform vec4 uHg; vec3 gEm; float ht(ivec2 p){ return texelFetch(uHt,p,0).r; }`,
    fColor: `vec2 P=vFogW.xz; float dst=length(vFogW-cameraPosition); vec3 V=(vFogW-cameraPosition)/dst; vec2 q=(P-uHg.xy)/uHg.z,b=floor(q),f=q-b; ivec2 i=ivec2(b); f=f*f*(3.-2.*f); float gh=mix(mix(ht(i),ht(i+ivec2(1,0)),f.x),mix(ht(i+ivec2(0,1)),ht(i+ivec2(1,1)),f.x),f.y), dep=max(vFogW.y-gh,0.);
vec2 t=vec2(uTime*.017,uTime*.011); vec4 a=texture2D(uNoise,P*.021+t),c1=texture2D(uNoise,P*.083-t*2.1),c2=texture2D(uNoise,P*.27+t.yx*4.); float am=(.045+.02*uRainK)/(1.+dst*.0016); vec2 nn=((a.rg-.5)*1.1+(c1.gr-.5)*.9+(c2.ga-.5)*.7*exp(-dst*.02))*am*2.; vec3 n=normalize(vec3(nn.x,1.,nn.y)); vec3 r=reflect(V,n); r.y=abs(r.y); float fr=.025+.975*pow(1.-max(dot(-V,n),0.),4.6);
vec3 deep=mix(vec3(.012,.085,.095),vec3(.03,.13,.11),a.r), sh=vec3(.16,.2,.1); vec3 body=mix(sh,deep,1.-exp(-dep*.42)); float lum=dot(uHor,vec3(.33)); gEm=body*(uZen*.7+uHor*.55)*.9+uSunCol*body*.7*max(uSunDir.y,0.);
vec3 sk=skyBase(r); float trees=smoothstep(.115,.03,r.y+(a.g-.5)*.06)*.55; sk=mix(sk,vec3(.025,.05,.035)*(.3+lum),trees*(1.-uNight*.5)); gEm=mix(gEm,sk,fr); float gl=pow(max(dot(r,uSunDir),0.),240.)*3.2+pow(max(dot(r,uSunDir),0.),26.)*.16; gEm+=uSunCol*gl*(.5+c2.g*1.4); gEm+=vec3(.6)*smoothstep(.55,.1,dep+c1.r*.3)*.14*lum; diffuseColor=vec4(vec3(0.),smoothstep(.02,.5,dep)*.55+smoothstep(.3,3.5,dep)*.45);`,
    fEmissive: 'totalEmissiveRadiance=gEm;',
  });
}
