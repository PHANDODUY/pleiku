// Mặt hồ: sóng nhỏ, phản chiếu trời, lấp lánh nắng, mép nước theo độ sâu.
import { T, G, standard, SKY_FN } from '../gfx/shader.js';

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
  if (M) return M; return M = standard({ transparent: true, roughness: .06 }, {
    key: 'water', uniforms: { uNoise: { value: tx.noise } }, fPars: `uniform sampler2D uNoise; uniform highp sampler2D uHt; uniform vec4 uHg; float ht(ivec2 p){ return texelFetch(uHt,p,0).r; }`,
    fSurf: `vec2 P=vW.xz; float dst=length(vW-cameraPosition); vec2 q=(P-uHg.xy)/uHg.z,b=floor(q),f=q-b; ivec2 i=ivec2(b); f=f*f*(3.-2.*f); float gh=mix(mix(ht(i),ht(i+ivec2(1,0)),f.x),mix(ht(i+ivec2(0,1)),ht(i+ivec2(1,1)),f.x),f.y), dep=max(vW.y-gh,0.);
vec2 t=vec2(uTime*.017,uTime*.011); vec4 a=texture2D(uNoise,P*.021+t),c1=texture2D(uNoise,P*.083-t*2.1),c2=texture2D(uNoise,P*.27+t.yx*4.); float am=(.045+.02*uRain)/(1.+dst*.0016); vec2 nn=((a.rg-.5)*1.1+(c1.gr-.5)*.9+(c2.ga-.5)*.7*exp(-dst*.02))*am*2.; normal=normalize((viewMatrix*vec4(normalize(vec3(nn.x,1.,nn.y)),0.)).xyz);
vec3 deep=mix(vec3(.010,.052,.058),vec3(.022,.075,.066),a.r), sh=vec3(.13,.15,.075); diffuseColor=vec4(mix(sh,deep,1.-exp(-dep*.42)),smoothstep(.02,.5,dep)*.55+smoothstep(.3,3.5,dep)*.45); roughnessFactor=.05+.10*smoothstep(60.,900.,dst);`,
  });
}
