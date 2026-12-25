// node tests/cafeRide.cjs — Không đặt lại vị trí sau khi vào mốc Gặp cả nhóm.
// Thay thao tác kéo giữ bằng tín hiệu cần ảo, cho Input tự lọc và xe tự chạy.
// Chạm nút trên giao diện. Chỉ tắt vẽ GPU, vẫn nạp ô bản đồ, tính va chạm và GPS.
const assert = require('node:assert/strict');
const { open } = require('./lib.cjs');
const { LAI } = require('./story.cjs');

(async () => {
  const g = await open({url:'/index.html?manual', w:852, h:393, mobile:true});
  assert(g.ready);
  const p = g.p;
  await p.evaluate(LAI+'1');
  await p.evaluate(async () => {
    VAO('m01',7);
    A.V.frame=()=>{};
    window.frame=async (n=1,keys={})=>{
      for(let i=0;i<n;i++) {
        Object.assign(A.in.touch,{gas:0,brake:0,steer:0,my:0,run:0},keys);
        A.tick(A.now+=33.34);
        if(!((A.now/33.34|0)%10)){
          A.V.stream.update(A.V.cam.position);
          await new Promise(r=>setTimeout(r,0));
        }
      }
    };
    window.walk=async (x,z,r)=>{
      for (let n=0;n<800;n++) {
        const p=A.me.w.p, d=Math.hypot(p.x-x,p.z-z);
        if(d<r) break;
        const ang=A.rig.yaw-Math.atan2(x-p.x,z-p.z);
        await frame(1,{steer:Math.sin(ang),my:Math.cos(ang),run:d>3});
      }
      await frame(12);
    };
    await frame(15);
    const c=A.missions.cx.cho;
    await walk(c.x,c.z,5.7);
    A.talk.skip();
    await frame(120);
  });
  await p.waitForFunction(()=>A.missions.cx?.M.id==='m02',null,{timeout:15000});
  async function advance(until) {
    const state=await p.evaluate(async id=>{
      for(let i=0;i<2400;i++) {
        if(A.talk.cho)return 'choice';
        if(A.missions.cx?.cho || A.missions.done(id))return 'ready';
        await frame();
      }
      return 'timeout';
    },until);
    assert.notEqual(state,'timeout');
    return state;
  }
  const tap=async label=>{
    const btn=p.locator('#b_tt');
    assert.equal(await p.evaluate(()=>A.hud.L[0]?.ten),label);
    const box=await btn.boundingBox();
    assert(box && box.width>=44 && box.height>=44);
    await btn.tap({timeout:4500});
    await p.evaluate(()=>frame(65));
  };
  await p.evaluate(async()=>{await frame(55);A.talk.skip()});
  assert.equal(await advance('m02'),'choice');
  await p.locator('.chonloi button').first().tap();
  assert.equal(await advance('m02'),'ready');
  await p.evaluate(async()=>{
    const b=A.veh('ab_tienno').b;
    await walk(b.x+Math.cos(b.yaw)*.85,b.z-Math.sin(b.yaw)*.85,.50);
  });
  await tap('Lên xe');
  await tap('Nổ máy');
  await tap('Mời bạn');
  const ride=await p.evaluate(async()=>{
    await frame(175);
    const v=A.cur, b=v.b, c=A.missions.cx.cho;
    const {findPath}=await import('./js/game/gps.js');
    const route=findPath(A.W,b.x,b.z,c.x,c.z);
    const path=[...route.P,c.x,c.z];
    let idx=0, stalled=0;
    for(let i=0;i<6400&&A.on==='xe';i++) {
      const delta=j=>Math.hypot(path[j]-b.x,path[j+1]-b.z);
      if(delta(idx)<4.8 && idx+2<path.length)idx+=2;
      let j=idx;
      while(j+2<path.length && delta(j)<4.4)j+=2;
      const d=Math.hypot(c.x-b.x,c.z-b.z);
      const turn=Math.atan2(path[j]-b.x,path[j+1]-b.z)-b.yaw;
      const da=Math.atan2(Math.sin(turn),Math.cos(turn));
      const steer=Math.max(-1,Math.min(1,-da*1.4+b.r*.25));
      const diff=Math.min(5.2,1.9+4*Math.exp(-Math.abs(da)*3),Math.max(0,(d-2)*.85))-b.speed;
      await frame(1,{steer,gas:Math.max(0,Math.min(.8,diff*.75)),brake:Math.max(0,Math.min(.9,-diff*.55))});
      // Nếu bị chặn lúc xuất phát, dùng chân dắt lùi rồi vòng qua.
      stalled=b.speed<.4 && d>8 ? stalled+1 : 0;
      if (stalled>60) {
        await frame(75,{rev:1,steer:.55});
        await frame(15,{brake:1,rev:0});
        await frame(37,{steer:-.76,gas:.47});
        stalled=0;
      }
      if(d<4.1 && b.speed<.28)break;
    }
    await frame(22,{brake:1});
    return {x:b.x,z:b.z,len:route.L,seats:v.pax.filter(Boolean).length};
  });
  assert(Math.hypot(ride.x-280.35,ride.z-17.74)<5,'Không đến được chỗ đỗ');
  console.log('Đến quán',ride);
  assert.equal(ride.seats,1);
  await tap('Gạt chống, đỗ xe');
  await p.evaluate(async()=>{
    const c=A.missions.cx.cho;
    await walk(c.x,c.z,1);
    await frame(180);
  });
  if (await p.evaluate(()=>A.hud.L[0]?.ten==='Gọi cả nhóm')) await tap('Gọi cả nhóm');
  await tap('Ngồi vào bàn');
  for (const label of ['Sữa đá','Uống','Ở lại','Tính tiền','Tienno trả']) {
    assert.equal(await advance('m02'),'choice');
    await p.locator('.chonloi button').filter({hasText:label}).first().tap({timeout:4000});
  }
  assert.equal(await advance('m02'),'ready');
  await p.waitForFunction(()=>A.missions.cx?.M.id==='m03',null,{timeout:15000});
  const state=await p.evaluate(()=>{
    const b=A.veh('ab_tienno').b;
    return [b.x,b.z,A.S.d.truyen.chon['m02.hoadon']?.sum,A.V.errors];
  });
  assert.deepEqual(state,[ride.x,ride.z,63000,[]]);
  assert.deepEqual([...g.log.page,...g.log.error,...g.log.net],[]);
  console.log('ĐẠT m01 → m02 → m03, xe giữ nguyên chỗ đỗ');
  await g.close();
})().catch(e=>{console.error(e);process.exit(1)});
