// Vật liệu quét thật (Poly Haven, ambientCG; CC0) nạp thành hai mảng texture nén KTX2, dùng chung cho đất, đường, tường, vỏ cây.
import { T } from './shader.js';
import { M, TILE, TILEY, AVG, RGH } from './matlist.js';
export { M, TILE, TILEY, AVG, RGH };

const N = TILE.length;
const dummy = (c, n = 1) => { const d = new Uint8Array(4 * n); for (let i = 0; i < n; i++) d.set(c, i * 4); const t = new T.DataArrayTexture(d, 1, 1, n); t.needsUpdate = true; return t; };
export const MU = {
  uMA: { value: dummy([128, 128, 128, 128], N) }, uMN: { value: dummy([128, 128, 128, 128], N) },
  uMT: { value: TILE.map((m, i) => new T.Vector4(1 / m, 1 / TILEY[i], RGH[i][4], 1)) }, uMR: { value: RGH.map(r => new T.Vector4(r[0], r[1], r[2], r[3])) },
};
export const mcol = id => { const a = AVG[M[id]]; return new T.Color(a[0], a[1], a[2]); };

// size: 512 hoặc 1024. Đổi mức texture lúc đang chơi cũng dùng hàm này. Ảnh lỗi thì dùng màu trung bình thật của từng vật liệu.
const avgTex = () => { const d = new Uint8Array(4 * N), g = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); AVG.forEach((a, i) => d.set([g(a[0]), g(a[1]), g(a[2]), 128], i * 4)); const t = new T.DataArrayTexture(d, 1, 1, N); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
export async function loadMats(assets, size, aniso) {
  const s = size >= 1024 ? '1k' : '512', old = MU.size; if (old !== s) { const id = c => `textures/terrain/surface_${c}_`, [a, n] = await Promise.all([assets.texture(id('a') + s, { aniso, pri: 1, fb: avgTex }), assets.texture(id('n') + s, { aniso, pri: 1, fb: () => dummy([128, 128, 128, 128], N) })]); MU.uMA.value = a; MU.uMN.value = n; MU.size = s; if (old) for (const c of 'an') assets.release(id(c) + old); }
  for (const k of ['uMA', 'uMN']) { const t = MU[k].value, v = Math.min(aniso, assets.aniso); if (t.anisotropy !== v) { t.anisotropy = v; t.needsUpdate = true; } }
}

const D = Object.entries(M).map(([k, i]) => `#define M_${k} ${i}`).join('\n');
// Hàm GLSL lấy mẫu vật liệu. p tính bằng mét; gx, gy là đạo hàm của p theo màn hình (không phụ thuộc rẽ nhánh nên không bị đường nối).
export const MAT_FN = /* glsl */`
${D}
uniform highp sampler2DArray uMA; uniform mediump sampler2DArray uMN; uniform vec4 uMT[${N}],uMR[${N}];
struct Mt { vec3 c; float h; vec2 n; float r; };
float mRough(int l,vec4 a){ return clamp(dot(a,uMR[l])+uMT[l].z,.06,1.); }
Mt mtx(int l,vec2 p,vec2 gx,vec2 gy){ vec2 k=uMT[l].xy; vec3 q=vec3(p*k,float(l)); vec4 a=textureGrad(uMA,q,gx*k,gy*k); return Mt(a.rgb,a.a,textureGrad(uMN,q,gx*k,gy*k).ra*2.-1.,mRough(l,a)); }
// Lấy mẫu không lộ vết lặp: trộn hai mẫu lệch ngẫu nhiên theo nhiễu tần số thấp z trong 0..1 (cách của Inigo Quilez)
Mt mtn(int l,vec2 p,vec2 gx,vec2 gy,float z){
#if DETAIL > 0
  vec2 k=uMT[l].xy, u=p*k; gx*=k; gy*=k; float q=z*11., i=floor(q), f=q-i; vec2 o1=fract(sin(vec2(3.1,7.7)*i)*43.7), o2=fract(sin(vec2(3.1,7.7)*(i+1.))*43.7);
  vec4 a=textureGrad(uMA,vec3(u+o1,float(l)),gx,gy), b=textureGrad(uMA,vec3(u+o2,float(l)),gx,gy); float w=smoothstep(.25,.75,f+(b.a-a.a)*.35); vec2 na=textureGrad(uMN,vec3(u+(w<.5?o1:o2),float(l)),gx,gy).ra*2.-1.; a=mix(a,b,w); return Mt(a.rgb,a.a,na,mRough(l,a));
#else
  return mtx(l,p,gx,gy);
#endif
}
// Trộn hai vật liệu theo độ cao: chỗ cao của lớp này đè lên chỗ thấp của lớp kia
Mt mBlend(Mt a,Mt b,float t){ float ha=a.h+(1.-t)*1.6, hb=b.h+t*1.6, m=max(ha,hb)-.28, wa=max(ha-m,0.), wb=max(hb-m,0.), w=wb/(wa+wb+1e-5); return Mt(mix(a.c,b.c,w),mix(a.h,b.h,w),mix(a.n,b.n,w),mix(a.r,b.r,w)); }
vec3 bumpN(vec3 N,vec2 t,vec2 uv,vec3 wp){ vec3 p1=dFdx(wp),p2=dFdy(wp); vec2 d1=dFdx(uv),d2=dFdy(uv); vec3 a=cross(p2,N),b=cross(N,p1),X=a*d1.x+b*d2.x,Y=a*d1.y+b*d2.y; float m=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20)); return normalize(N*sqrt(max(1.-dot(t,t),.05))+(X*t.x+Y*t.y)*m); }
`;
