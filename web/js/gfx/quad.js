// Vẽ một tam giác phủ kín khung hình: nền của mọi bước hậu kỳ.
import * as T from '../../lib/three.module.min.js';
const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
const mesh = new T.Mesh(g), scene = new T.Scene(), cam = new T.Camera(); mesh.frustumCulled = false; scene.add(mesh); scene.matrixWorldAutoUpdate = false;
export const TRI = g;
export function quad(frag, uniforms, o = {}) {
  const mat = new T.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  return { mat, u: uniforms, draw(r, rt = null, layer = 0) { mesh.material = mat; const a = r.autoClear; r.autoClear = false; r.setRenderTarget(rt, layer); r.render(scene, cam); r.autoClear = a; }, dispose() { mat.dispose(); } };
}
