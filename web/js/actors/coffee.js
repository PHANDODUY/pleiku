// Gốc ly tại đáy. Một vật thể xuyên suốt, dùng chung hình học giữa các bàn.
import { T } from '../gfx/shader.js';
import { G3, propMesh } from './shape3.js';
import { sit, onlap } from './emotes.js';
import { gripFrame } from './handheld.js';

const cache = new Map();
const glass = new T.MeshBasicMaterial({ color:0x91b3b3, transparent:true, opacity:.075, depthWrite:false });
const colors = { ca_phe:'#b97542', ca_phe_den:'#432010', tra_da:'#c18129' };
const geo = (key, build) => {
  if (!cache.has(key)) {
    const g = new G3();
    build(g);
    cache.set(key, g.build());
  }
  return cache.get(key);
};

export function tray(noise) {
  return propMesh(geo('tray', g => {
    g.mat('#342623',.54,0,1).lathe([[0,-.014],[.188,-.014],[.202,.015],[.197,.017],[.185,0],[0,0]],28);
    g.mat('#bd9560',.34,.6).lathe([[.203,.011],[.203,.016],[.197,.017]],28);
  }), noise);
}

export function makeDrink(id, noise) {
  const root = new T.Group(), straw = id !== 'tra_da';
  root.name = straw ? 'ly_cf' : 'ly_tra';
  root.userData.item = id;
  // Vành, đáy dày, lớp sữa và những giọt đọng ở ngoài ly.
  const rim = propMesh(geo('cup'+id, g => {
    g.mat('#c7e1dc',.1,.13,8).lathe([[0,0],[.034,0],[.035,.009],[.032,.013]],20)
      .lathe([[.043,.125],[.043,.131],[.04,.131],[.04,.126]],20);
    for (let i=0;i<15;i++) {
      const a=i*2.4, y=.027+(i*13%17)*.004, r=.035+.067*y;
      g.at(r*Math.cos(a),y,r*Math.sin(a), q => q.ball(.0014,.0025,.0014,4));
    }
    if (id==='ca_phe') g.mat('#f3d59b',.25).lathe([[.033,.01],[.034,.025]],20);
    if (straw) g.mat(id==='ca_phe'?'#af4533':'#28282b',.4)
      .tube([[0,.016,.019],[0,.15,-.01],[0,.185,-.031]],.0034,7);
    else {
      g.mat('#b8b7ab',.2,.8).tube([[.014,.02,.01],[.047,.155,.018]],.0026,6);
      g.at(.047,.155,.018,q=>q.ball(.005,.012,.002,6));
    }
  }), noise);
  const shell = new T.Mesh(geo('wall',g=>g.lathe([[.034,0],[.043,.13],[.04,.13],[.032,.01]],20)),glass);
  const fluid = propMesh(geo(id,g=>g.mat(colors[id],.15,0,8)
    .lathe([[0,0],[.0325,0],[.039,.095],[0,.095]],20)),noise);
  const ice = propMesh(geo('ice',g=>{
    for (const [x,y,z,a] of [[-.017,.002,.008,.4],[.016,-.003,.013,1.1],[.006,0,-.017,2.3]]) {
      g.mat('#d5e2d7',.12,.07,8).at(x,y,z,q=>q.box(.024,.022,.024,.004),[a*.24,a,.22]);
    }
  }), noise);
  root.add(rim,shell,fluid,ice);
  const contact = new T.Vector3(0,straw?.185:.131,straw?-.031:-.041);
  function fill(n, motion=0, angle=0) {
    fluid.position.y=.011;
    fluid.scale.y=1-.18*n;
    // Bù góc khi nghiêng mép ly. Mặt nước gần ngang, đá trôi trên mặt.
    fluid.rotation.x=-angle;
    fluid.position.z=Math.sin(angle)*.047;
    ice.position.set(.003*motion,.011+.095*fluid.scale.y,-Math.sin(angle)*.026);
    ice.rotation.set(-angle,n*.34+motion*.13,motion*.11);
  }
  fill(0);
  return {root,contact,straw,fill};
}

const v = new T.Vector3(), pole = new T.Vector3(), forward = new T.Vector3(), back = new T.Vector3();
const grip = new T.Matrix4(), target = new T.Vector3(), lip = new T.Vector3();
const up = new T.Vector3(0,1,0), axis = new T.Vector3(1,0,0);
const ease = (t,a,b) => T.MathUtils.smoothstep(t,a,b);
const mix = T.MathUtils.lerp;
export const sipTime = 3.65;

// Cổ tay cách tâm nắm 86 mm dọc ngón và 30 mm về mu tay (gripFrame).
export function grasp(r, center, reach, close, restY=.625) {
  const d = forward.set(mix(.28,.56,reach),mix(-.3,.05,reach),1).normalize();
  const b = back.set(-.87,0,.49).normalize();
  v.copy(center).addScaledVector(d,-.086).addScaledVector(b,.03);
  v.set(mix(-.145,v.x,reach),mix(restY,v.y,reach)+.073*Math.sin(Math.PI*reach),mix(.27,v.z,reach));
  r.arm('_p',v,pole.set(-.76,-.8,-.24));
  r.hand('_p',d,b).grip('_p',mix(.1,.67,close),mix(.15,.56,close)).solve();
}

export function sipPose(r,t,x) {
  const o = x.o.cafe, a = o.sip, dt = x.dt;
  const interest = o.interest();
  o.look = T.MathUtils.damp(o.look,interest,4,dt);
  const u = a?.time ?? -1;
  const watch = ease(u,0,.35)*(1-ease(u,3.03,3.6));
  const reach = ease(u,.23,.91)*(1-ease(u,3,3.58));
  const close = ease(u,.83,1.04)*(1-ease(u,2.9,3.13));
  const lift = ease(u,1.04,1.89)*(1-ease(u,2.27,2.9));
  const tilt = a && !a.drink.straw ? -.27*ease(u,1.88,2.06)*(1-ease(u,2.12,2.27)) : 0;
  sit(r,t,{ h:x.o.h, footZ:.318, lean:o.lean+.24*reach-.18*lift,
    look:o.look*(1-watch), nod:.38*watch-.31*lift });
  onlap(r,x.o.h);
  if (!a) return;
  const {drink,base} = a;
  const head = r.i.dau;
  // Tọa độ môi đo trên LOD0, theo chiều cao đầu từng bộ xương.
  lip.set(0,-.024,.109).multiplyScalar(x.h).applyQuaternion(r.w[head]).add(r.p[head]);
  target.copy(lip).sub(v.copy(drink.contact).applyAxisAngle(axis,tilt));
  target.lerpVectors(base,target,lift);
  target.z += .048*Math.sin(lift*Math.PI);
  target.y += .04*Math.sin(lift*Math.PI);
  r.set('vai_p',0,-.04-.18*reach,.13-.12*lift).solve();
  grasp(r,v.set(0,.058,0).applyAxisAngle(axis,tilt).add(target),reach,close);
  if (u >= 1.04 && u < 2.9) {
    // Khi mang ly, khớp thật của tay quyết định vị trí, không sinh ly thứ hai.
    gripFrame(r,'_p',grip);
    v.setFromMatrixPosition(grip).sub(pole.set(0,.058,0).applyAxisAngle(axis,tilt));
    drink.root.position.copy(v).applyAxisAngle(up,o.seat.yaw).add(o.origin);
    drink.root.rotation.set(tilt,o.seat.yaw,0,'YXZ');
  } else o.putBack();
  if (u >= 2.04 && !a.swallowed) { a.swallowed = true; x.su('uong'); }
  if (u >= 2.9 && !a.down) { a.down = true; x.su('dat_ly'); }
  drink.fill(o.sips(),Math.sin(u*12)*lift,tilt);
}
