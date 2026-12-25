// Buổi sáng ở U-ories 2. Chỉ lưu dữ liệu thuần trong m.v, không lưu xương hay mesh.
import { T } from '../../gfx/shader.js';
import { makeDrink, tray, grasp, sipPose, sipTime } from '../../actors/coffee.js';
import { wrapA, smooth } from '../../core/util.js';
import { ITEMS } from '../items.js';
import { NG, noi, may } from './kit.js';
import { MENU, order, total, shares, settle } from './bill.js';
import { enterCafe } from './toCafe.js';

const names = ['Tienno','Duyno','Duccong','Rom'];
const labels = ['Đen đá','Sữa đá','Trà đá'];
const price = n => n.toLocaleString('vi-VN')+' đ';
const up = new T.Vector3(0,1,0);
const point = (P,s,q,h) => new T.Vector3(...P.p3(s,q,h));
const lerp = T.MathUtils.lerp;
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const repeat = (m,f,sec,fn) => {
  let t=0;
  return m.until(dt=>{
    t = f.fast ? sec : Math.min(sec,t+dt);
    fn(t/sec,dt);
    return t>=sec;
  });
};

// Các mốc đi bộ cũng dùng bộ xương và nhịp bước của Walker, tính theo quãng đường.
async function walk(m,f,k,points,speed=1.32,carry) {
  const man=m.man(k), w=man.w;
  for (const p of points) {
    const start=w.p.clone(), d=dist(start,p), yaw=w.yaw;
    const angle=d>.01 ? Math.atan2(p.x-start.x,p.z-start.z) : yaw;
    const span=Math.max(.25,d/speed);
    let prev=0;
    await repeat(m,f,span,(u,dt)=>{
      const s=(u<.12 ? u*u/.24 : u>.88 ? .88-(1-u)**2/.24 : u-.06)/.88;
      const ds=d*(s-prev); prev=s;
      w.yaw=yaw+wrapA(angle-yaw)*smooth(0,Math.min(.8,.32/span),u);
      w.p.lerpVectors(start,p,s);
      w.y=w.p.y;
      w.v=Math.min(1.65,ds/dt);
      w.ph=(w.ph+ds/1.48)%1;
      w.pose(dt);
      if (carry) carry();
      w.apply();
    });
  }
  w.v=0;
}

async function turn(m,f,k,to,carry) {
  const w=m.man(k).w, from=w.yaw;
  await repeat(m,f,.47,(u,dt)=>{
    w.yaw=from+wrapA(to-from)*smooth(0,1,u);
    w.pose(dt);
    if (carry) carry();
    w.apply();
  });
}

function table(m,P,index) {
  const [s,q]=P.ban[index];
  const seats=m.a.W.ghe.filter(g=>g.noi==='uories2').slice(index*4,index*4+4);
  return {s,q,seats,index,at:(x,z,h=0)=>P.at(s+x,q+z,h),
    view:(eye,target,fov)=>may(P,[s+eye[0],q+eye[1],eye[2]],[s+target[0],q+target[1],target[2]],fov)};
}
function empty(m,Tb) {
  return Tb.seats.length===4 && !Tb.seats.some(seat=>m.a.traffic?.S.some(o=>o.fix && dist(seat,o)<.43));
}

function guest(m,P,tb,visit,i) {
  const k=NG[i], man=m.man(k), slot=[1,0,2,3][i], seat={...tb.seats[slot]};
  const side=slot<2?1:-1, front=slot===0||slot===3?1:-1;
  const base=point(P,tb.s+side*.224,tb.q+front*.163,P.tableHeight+.001);
  const origin=new T.Vector3(seat.x,seat.y,seat.z);
  const o={k,man,seat,origin,base,side,front,lean:[.105,.04,.13,.07][i],look:0,
    sips:()=>visit.sips[i],
    interest() {
      const talk=m.a.talk, other=talk.on && !talk.cho && talk.sayer!==k && m.man(talk.sayer);
      if (!other) return .19*Math.sin(man.w.t*.67+i*2.1);
      const p=other.w.p;
      return T.MathUtils.clamp(wrapA(Math.atan2(p.x-seat.x,p.z-seat.z)-seat.yaw),-.96,.96);
    },
    putBack() {
      if (!o.drink) return;
      const cup=o.drink.root;
      cup.position.copy(base);
      cup.rotation.set(0,seat.yaw,0);
      o.drink.fill(o.sips());
    },
    event(n) {
      if (n==='uong' && o.sips()<3) {
        const stats=ITEMS[visit.drinks[i]].hieu;
        visit.sips[i]++;
        const delta={};
        for (const key in stats) delta[key]=stats[key]/3;
        m.S.stat(k,delta);
        m.S.save();
      }
    }
  };
  return o;
}

async function seatGuest(m,f,tb,g,i,restore) {
  const {man,k,seat,side,front}=g;
  man.pf.stop(1);
  const edge=tb.at(side*.80,front*.48);
  if (!restore) {
    await m.guard(f.wait([0,.58,.28,1.05][i]));
    const route=[tb.at(side*1.19,1.17)];
    if (front<0) route.push(tb.at(side*1.17,-.49));
    route.push(edge);
    await walk(m,f,k,route);
    await turn(m,f,k,seat.yaw);
  } else m.put(k,seat.x,seat.z,seat.yaw,seat.y);
  seat.ra=edge;
  m.act(k,'uong_cf',{seat,h:seat.h,cafe:g,pose:sipPose,ev:g.event,khoa:1});
  if (restore || f.fast) {
    const c=man.pf.cur;
    c.ph='lap'; c.w=1;
    man.pf.body(.016); man.w.apply();
  } else await m.guard(f.wait(.95));
}

async function rise(m,f,tb,g,i) {
  const {man,side,front,k}=g;
  await m.guard(f.wait([0,.24,.51,.80][i]));
  m.halt(k,f.fast);
  await m.guard(f.wait(.86));
  m.halt(k,1);
  await turn(m,f,k,Math.atan2(tb.at(side*1.24,1.85).x-man.w.p.x,tb.at(side*1.24,1.85).z-man.w.p.z));
  const route=[];
  if (front<0) route.push(tb.at(side*1.20,.48));
  route.push(tb.at(side*(front<0?.48:1.42),front<0?2.38:1.81));
  await walk(m,f,k,route);
  const v=m.car(m.v.park?.[0] || 'ab_tienno').b;
  await turn(m,f,k,Math.atan2(v.x-man.w.p.x,v.z-man.w.p.z));
  if (man.fr) man.fr.yaw=man.w.yaw;
}

function drawDrinks(m,people,visit) {
  for (const [i,g] of people.entries()) {
    g.drink=makeDrink(visit.drinks[i],m.a.V.tx.noise);
    m.a.V.scene.add(g.drink.root);
    m.clean.push(()=>g.drink.root.removeFromParent());
    g.putBack();
  }
}

// Bưng bằng tay trái, đặt bằng tay phải. Đi qua lối bên thay vì vươn xuyên bàn.
async function serve(m,f,tb,people,host) {
  if (!host || f.fast) return;
  const w=host.w,r=host.a.rig, board=tray(m.a.V.tx.noise), hand=new T.Vector3();
  m.a.V.scene.add(board);
  m.clean.push(()=>board.removeFromParent());
  const slots=people.map((g,i)=>new T.Vector3(i%2?.075:-.075,0,i<2?.075:-.075));
  const waiting=new Set(people);
  const knee=new T.Vector3(), foot=new T.Vector3(), front=new T.Vector3(0,0,1);
  const ankle=r.rest[r.i.chan_t].y;
  const elbow=new T.Vector3(.86,-1,-.4), fingers=new T.Vector3(0,0,1), palmDown=new T.Vector3(0,-1,0);
  function carry(bend=0) {
    // Hạ gối khi đặt ly, giữ bàn chân ở nền trong khi thân người với ra.
    r.root.y-=.14*bend;
    r.set('lung1',.26*bend,0,0).set('lung2',.34*bend,0,0).set('dau',.12-.18*bend,0,0).solve();
    if (bend>0) for(const side of [1,-1]) {
      const leg=side===1?'_t':'_p';
      r.leg(leg,foot.set(.105*side,ankle,side*.08),knee.set(.2*side,.15,1)).foot(leg,front,up);
    }
    const palm=hand.set(.23,1.035-.105*bend,.23);
    r.arm('_t',palm,elbow).hand('_t',fingers,palmDown).grip('_t',.12).solve();
    board.rotation.y=w.yaw;
    board.position.copy(r.p[r.i.ban_t]).add(hand.set(0,.045,.075)).applyAxisAngle(up,w.yaw).add(w.p);
    for (const g of waiting) {
      const cup=g.drink.root;
      cup.position.copy(slots[people.indexOf(g)]).applyAxisAngle(up,w.yaw).add(board.position);
      cup.rotation.y=w.yaw;
    }
  }
  carry();
  try {
    for (const side of [-1,1]) {
      const lane=side<0?[tb.at(0,-.745)]:[tb.at(-1.38,-1.07),tb.at(-1.38,1.12),tb.at(0,.745)];
      await walk(m,f,'ba_chu',lane,1.14,carry);
      const c=tb.at(0,0);
      await turn(m,f,'ba_chu',Math.atan2(c.x-w.p.x,c.z-w.p.z),carry);
      for (const g of people.filter(g=>g.front===side)) {
        const obj=g.drink.root, off=slots[people.indexOf(g)], from=new T.Vector3();
        waiting.delete(g);
        await repeat(m,f,1.48,(u,dt)=>{
          w.pose(dt);
          const take=smooth(.18,.77,u), bend=smooth(.16,.75,u)*(1-smooth(.78,1,u));
          carry(bend);
          from.copy(off).applyAxisAngle(up,w.yaw).add(board.position);
          obj.position.lerpVectors(from,g.base,take);
          obj.position.y+=.096*Math.sin(Math.PI*take);
          obj.rotation.y=w.yaw+wrapA(g.seat.yaw-w.yaw)*take;
          hand.copy(obj.position).sub(w.p).applyAxisAngle(up,-w.yaw); hand.y+=.068;
          const reach=smooth(0,.17,u)*(1-smooth(.81,1,u));
          grasp(r,hand,reach,smooth(.12,.2,u)*(1-smooth(.77,.84,u)),1.015);
          host.a.apply();
        });
        g.putBack();
        if (!f.fast) m.a.au.tone(1050,.085,.026,'triangle',790);
      }
    }
    await walk(m,f,'ba_chu',[tb.at(1.36,1.19),tb.at(1.38,-1.3),tb.at(.45,-3.45)],1.24,carry);
  } finally { board.removeFromParent(); }
}

async function drink(m,f,g) {
  if (g.sips()>=3) return;
  const a=g.sip={time:0,drink:g.drink,base:g.base.clone().sub(g.origin).applyAxisAngle(up,-g.seat.yaw)};
  try {
    await repeat(m,f,sipTime,u=>{ if (!f.fast) a.time=u*sipTime; });
  } finally { g.sip=null; g.putBack(); }
}

async function pay(m,visit) {
  const bill=total(visit.drinks), ai=m.v.ai ?? m.chosen('m02.bao') ?? 1;
  const who=[0,null,2,m.v.thang?1:0][ai];
  const cash=NG.map(k=>m.S.who(k).vi);
  const split=shares(bill,null,cash), options=[];
  const add=(due,t)=>{
    const debt=bill-due.reduce((a,b)=>a+b,0);
    const text=due.map((n,i)=>n?names[i]+' '+price(n):'').filter(Boolean);
    if (debt) text.push('Ghi sổ '+price(debt));
    options.push({t,phu:text.join(' · '),due});
  };
  const canSplit=cash.every(n=>n>=bill/4);
  if (who==null ? canSplit : cash[who]>=bill) add(shares(bill,who,cash),who==null?'Chia đều':names[who]+' trả cả bàn');
  else {
    await m.say('duccong',who==null ? 'Có người chưa đủ phần. Để tụi tao phụ.' :
      names[who]+' thiếu '+price(bill-cash[who])+'. Để tụi tao phụ.');
    add(split,'Cùng góp phần còn thiếu');
    cash.forEach((n,i)=>{ if (n>=bill) add(shares(bill,i,cash),names[i]+' bao thay'); });
  }
  const lines=MENU.map((id,i)=>{
    const n=visit.drinks.filter(v=>v===id).length;
    return n? n+' '+labels[i].toLowerCase()+' '+price(n*ITEMS[id].gia):'';
  }).filter(Boolean);
  const pick=await m.choose('ba_chu',lines.join(' · ')+' — Tổng '+price(bill),options);
  if (!settle(m.S,visit,options[pick].due)) return pay(m,visit);
  m.a.au.click();
}

async function talkAtTable(m,f,people,visit,tb) {
  while (visit.sips[0]<3) {
    const more=visit.sips[0]>0;
    const choices=[more?'Uống thêm':'Uống','Xem ảnh cũ'];
    if (more) choices.push('Tính tiền');
    const i=await m.choose('tienno',more?'Còn chút đá nè.':'Cà phê sáng, lâu lắm mới đủ mặt.',choices);
    f.fast=0;
    if (i===2) break;
    if (i===1) {
      const img=document.createElement('img');
      img.className='anh-quan'; img.src='./assets/story/anh-quan.svg';
      img.alt='Bốn chiếc ghế gỗ quanh bàn, áo khoác vắt trên lưng ghế bên phải.';
      document.body.append(img);
      try {
        await m.guard(img.decode().catch(()=>null));
        m.S.d.truyen.chon['m02.anh']=1; m.S.save();
        await m.say('rom','Ê, cái bàn này hồi trước cũng ngồi bốn người nè.');
        await m.say('tienno','Cái áo khoác vắt trên lưng ghế… Ai để quên ta?');
      } finally { img.remove(); }
      continue;
    }
    f.shot(tb.view([-.08,.74,1.32],[.51,-.47,1.055],34));
    const sk=m.a.talk.sk, old=sk.firstChild.textContent;
    sk.firstChild.textContent='Đặt ly xuống';
    try {
      await Promise.all(people.map(async(g,n)=>{ await m.guard(f.wait([0,.65,1.1,.3][n])); if (!f.fast) await drink(m,f,g); }));
    } finally { sk.firstChild.textContent=old; }
    f.fast=0; m.a.talk.fast=0;
    f.shot(tb.view([.09,2.8,1.55],[0,0,.88],38));
    if (visit.sips[0] && visit.answer==null) {
      // Quạt cũ dưới hiên và một xe máy đi khuất. Không phát lặp khi rời cảnh.
      m.a.au.hiss(1.55,.045,185,1.3,'bandpass',0,135);
      m.a.au.tone(106,1.35,.017,'triangle',74,.12);
      m.a.au.hiss(.85,.025,450,1.4,'bandpass',.25,250);
      await m.guard(f.wait(.95));
      const j=visit.answer=await m.choose('duccong','Mà nói thiệt, tụi bây tính ở lại Pleiku luôn hả?',
        ['Ở lại. Làm cái gì đó chung đi','Chưa biết nữa, tới đâu hay tới đó','Hỏi gì nghiêm túc vậy, uống đi'],'olai');
      if (!j) m.bond(2);
      m.S.save();
      await m.say(...[['rom','Nghe được à nha. Miễn đừng bắt tao dậy sớm.'],['duyno','Vậy đi chơi cho hết chỗ đã. Chơi không hết đâu mà lo.'],['duccong','Ừ, uống. Mà câu hỏi tao vẫn để đó nha.']][j]);
    }
  }
}

export async function coffee(m) {
  const a=m.a,P=noi('quan_uories2');
  const visit=m.v.cafe ||= {sips:[0,0,0,0]};
  await enterCafe(m);
  const tb=[2,0,1].map(i=>table(m,P,i)).find(t=>empty(m,t)) || table(m,P,2);
  // Dành bàn đã chọn trước khi khách nền tìm chỗ.
  const free=m.a.traffic?.S || [];
  const taken=free.filter(p=>p.fix && tb.seats.some(s=>dist(s,p)<.43));
  for (const p of taken) free.splice(free.indexOf(p),1);
  if (!visit.served) {
    const dest=tb.at(0,1.18);
    await m.use(dest.x,dest.z,{y:P.y,r:1.7,ten:'Ngồi vào bàn',ic:'ngoi',text:'Chọn bàn trống ngoài hiên',mr:.53});
  }
  const host=await m.npc('ba_chu','co_hang',...P.W(.45,.9),P.yaw(0),{ten:'Bà chủ quán',ao:'#8c6a7c',y:P.y});
  const people=NG.map((_,i)=>guest(m,P,tb,visit,i));
  const c=m.cafe={people,served:false};
  const skipText=a.talk.sk.firstChild;
  const caption=skipText.textContent;
  m.clean.push(()=>{
    for (const g of people) if (g.man.pf.cur?.o.cafe===g) g.man.pf.stop(1);
    document.querySelector('.anh-quan')?.remove();
    skipText.textContent=caption;
    a.ctl.auto(0);
  });
  a.ctl.auto(0); a.act.stop(1); a.gun?.holster(1);
  await m.film(async f=>{
    f.shot(tb.view([2.75,3.9,2.05],[0,.5,.8],43),tb.view([.4,3.1,1.62],[0,0,.9],39),6);
    await Promise.all(people.map((g,i)=>seatGuest(m,f,tb,g,i,!!visit.served)));
    if (!visit.drinks) {
      if (host) await walk(m,f,'ba_chu',[tb.at(0,-1.08)]);
      await m.say('ba_chu','Trời đất, bốn đứa bây hả? Hồi đó ngồi đây học bài mà toàn ngủ.');
      await m.say('duyno','Tụi con nhắm mắt để nhớ công thức đó bà.');
      await m.say('ba_chu','Nhắm mắt mà ngáy to dữ vậy con? Vẫn như cũ hả?');
      await m.say('rom','Dạ, con sữa đá. Duyno đen, Công trà đá.');
      const i=await m.choose('ba_chu','Còn con uống gì?',MENU.map((id,n)=>({t:labels[n],phu:price(ITEMS[id].gia)})),'mon');
      visit.drinks=order(i); m.S.save();
      f.fast=0;
      if (host) await walk(m,f,'ba_chu',[P.at(.45,.9)]);
    }
    drawDrinks(m,people,visit);
    if (!visit.served) {
      f.shot(tb.view([2.66,1.64,1.67],[0,0,.94],43),tb.view([2.32,.64,1.47],[0,0,.94],44),12);
      await serve(m,f,tb,people,host);
      people.forEach(g=>g.putBack());
      visit.served=true; m.S.save();
    }
    c.served=true;
    f.shot(tb.view([.1,2.7,1.48],[0,0,.81],39));
    if (!visit.receipt) {
      if (!visit.sips[0]) {
        await m.say('duyno','Hồi nãy ai nói ly đầu tao mời?');
        await m.say('tienno','Tao nói tao mời tụi bây đi cà phê.');
        await m.say('duccong','Ừ. Còn cái hóa đơn nó mời mày.');
      }
      await talkAtTable(m,f,people,visit,tb);
      await pay(m,visit);
    }
    f.fast=0;
    await m.say('tienno','Lát ghé trường cũ một vòng không?');
    await m.say('duyno','Đi! Coi cây phượng tao khắc tên còn không.');
    f.shot(tb.view([-2.62,3.68,1.84],[0,.8,.93],44));
    await Promise.all(people.map((g,i)=>rise(m,f,tb,g,i)));
    a.rig.yaw=a.me.w.yaw;
  },{auto:0});
}
