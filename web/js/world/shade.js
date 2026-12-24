// Uniform dùng chung và phần shader dùng chung: sương mù theo màu trời, gió, độ ướt.
import * as T from '../../lib/three.module.min.js';

export const NEAR = 0.25, FAR = 26000;
const u = v => ({ value: v });
// Mọi vật liệu trong game đều trỏ tới các uniform này nên chỉ cần cập nhật một chỗ.
export const G = {
  uTime: u(0), uWind: u(1), uWet: u(0), uNight: u(0), uSnowy: u(0),
  uSunDir: u(new T.Vector3(0, 1, 0)), uSunCol: u(new T.Color(1, 1, 1)),
  uZen: u(new T.Color()), uHor: u(new T.Color()), uGlow: u(new T.Color()),
  uFogD: u(0.00012), uFogH: u(0.004), uFogY: u(60), uFogMix: u(0), uHour: u(12), uBloom: u(0), uLampOn: u(0), uSeason: u(0), uRainK: u(0),
  uHead: u(new T.Vector4(0, -999, 0, 0)), uHeadD: u(new T.Vector4(0, 0, 1, 0)),
};

export const SKY_FN = /* glsl */`
uniform vec3 uSunDir,uSunCol,uZen,uHor,uGlow; uniform float uFogD,uFogH,uFogY,uFogMix;
vec3 skyBase(vec3 d){ float h=max(d.y,0.), k=pow(1.-min(h,1.),4.5), s=max(dot(normalize(vec3(d.x,0.02,d.z)),normalize(vec3(uSunDir.x,0.02,uSunDir.z))),0.);
  vec3 hor=mix(uHor,uGlow,s*s*(.35+.65*s*s)); return mix(uZen,hor,k); }
vec3 applyFog(vec3 c,vec3 wp,vec3 cp){ vec3 v=wp-cp; float d=length(v); vec3 r=v/max(d,1e-3);
  float hy=max(cp.y-uFogY,0.), dy=r.y*d, f=uFogD*d; float e=exp(-uFogH*hy); f+=uFogMix*e*(abs(dy)>.01?(1.-exp(-uFogH*max(dy,-hy)))/(uFogH*dy):1.)*d;
  f=1.-exp(-f); return mix(c,skyBase(vec3(r.x,max(r.y,0.)*.6,r.z)),clamp(f,0.,1.)); }
`;

T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogW=(inverse(viewMatrix)*vec4(mvPosition.xyz,1.)).xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vFogW;\n' + SKY_FN + '\n#endif';
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vFogW,cameraPosition);\n#endif';
// sương mù phải trộn ở không gian tuyến tính, trước khi tone mapping
const swapFog = s => s.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#include <fog_fragment>').replace(/#include <fog_fragment>(?![\s\S]*#include <opaque_fragment>)(?=\s*\n\s*#include <premultiplied)/, '');

let nid = 0;
// Bọc vật liệu có sẵn của three.js, chèn mã GLSL vào đúng chỗ.
export function patch(mat, o = {}) {
  const id = o.key || 'p' + (nid++);
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, o.uniforms || {});
    let v = s.vertexShader, f = s.fragmentShader;
    v = v.replace('#include <common>', '#include <common>\n' + 'uniform float uTime,uWind;\n' + (o.vPars || ''));
    if (o.vBegin) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vBegin);
    if (o.vNormal) v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNormal);
    if (o.vEnd) v = v.replace(/}\s*$/, o.vEnd + '\n}');
    f = f.replace('#include <common>', '#include <common>\n' + 'uniform float uTime,uWet,uNight,uHour,uLampOn,uSeason,uRainK; uniform vec4 uHead,uHeadD;\n' + (o.fPars || ''));
    if (o.fColor) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.fColor);
    if (o.fNormal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.fNormal);
    if (o.fEmissive) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.fEmissive);
    if (o.fRough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.fRough);
    if (o.fOut) f = f.replace('#include <opaque_fragment>', o.fOut + '\n#include <opaque_fragment>');
    s.vertexShader = v; s.fragmentShader = swapFog(f);
    if (o.after) o.after(s);
  };
  mat.customProgramCacheKey = () => id; return mat;
}
export const lambert = (p, o) => patch(new T.MeshLambertMaterial(p), o);
export const standard = (p, o) => patch(new T.MeshStandardMaterial(p), o);

// Ánh đèn pha của người chơi, tính ngay trong shader mặt đất và nhà: rẻ hơn SpotLight nhiều
export const HEAD_FN = /* glsl */`
vec3 headLight(vec3 wp,vec3 n){ vec3 v=wp-uHead.xyz; float d=length(v); vec3 r=v/max(d,.01); float c=dot(r,uHeadD.xyz), a=smoothstep(.80,.97,c)*uHead.w/(1.+d*d*.0045)*smoothstep(75.,20.,d); return vec3(1.,.93,.78)*a*(.35+.65*max(dot(n,-r),0.)); }
`;
export { T };
