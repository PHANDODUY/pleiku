// Dùng lại bộ điều khiển của story.cjs. Dừng ở khung tay chạm ly để kiểm tra hủy,
// nạp lại mốc cũ và mốc vừa thanh toán, kiểm tra từng người trả trong trò chơi.
const {open}=require('./lib.cjs');
const {LAI}=require('./story.cjs');
const assert=require('node:assert/strict');

(async()=>{
  const g=await open({url:'/index.html?manual',w:852,h:393,mobile:true});
  const p=g.p;
  assert(g.ready);
  await p.evaluate(LAI+'1');
  const results=await p.evaluate(async()=>{
    const out=[], bad=[], {NV}=await import('./js/game/state.js');
    const check=(ok,why)=>{if(!ok)bad.push(why)};
    for(const [choice,won,mon,expect] of [[0,0,0,0],[1,0,1,-1],[2,0,2,2],[3,0,1,0],[3,1,2,1],[0,0,1,-1]]) {
      VAO('m02',2);
      const cx=A.missions.cx, st=A.S.d.truyen;
      // Mốc lưu cũ chỉ lưu m02.bao, không có ai.
      st.chon['m02.bao']=choice;
      cx.v.thang=won;
      const poor=choice===0 && mon===1;
      if(poor) A.S.who('tienno').vi=3000;
      const cash=()=>NV.map(k=>A.S.who(k).vi);
      const before=cash();
      let seen=false,cancel=false,verified=false,gap=0,hit=0,uuid,photo=false;
      const input=()=>{
        const c=cx.cafe,T=A.talk;
        if (c?.served) {
          const o=c.people[0], cup=o.drink.root;
          uuid ||= cup.uuid;
          check(uuid===cup.uuid,'đổi ly');
          const sip=o.sip;
          if(sip && sip.time>1.28 && !cancel && choice===0 && !poor) {
            cancel=true;T.skip();return true;
          }
          if (sip && sip.time>=2.09 && sip.time<2.19) {
            const a=o.man.a,r=a.rig,j=r.i.dau;
            a.root.updateMatrixWorld(true);cup.updateMatrixWorld(true);
            const mouth=o.drink.contact.clone().set(0,-.024,.109).applyQuaternion(r.w[j]).add(r.p[j]).applyMatrix4(a.root.matrixWorld);
            const lip=o.drink.contact.clone().applyMatrix4(cup.matrixWorld);
            gap=Math.max(gap,mouth.distanceTo(lip)); hit++;
            check(o.man.pf.cur.P.length===0,'ly thứ hai');
          }
        }
        if(document.querySelector('.anh-quan')?.naturalWidth) photo=true;
        if(T.on&&T.cho){
          const L=[...T.ch.children];
          for (const b of L) {
            const r=b.getBoundingClientRect();
            check(r.height>=44&&r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1,'nút '+b.textContent);
          }
          let i=0;
          if(T.full.includes('uống gì')) i=mon;
          if(L[0].textContent==='Uống' && !seen && choice===0 && !poor){i=1;seen=true;}
          if(L[0].textContent==='Uống thêm') i=2;
          if(T.full.includes('Tổng')){
            const o=c.people[0];
            check(o.sips()===1 && o.drink.root.position.distanceTo(o.base)<.001,'đặt ly, số ngụm');
            verified=true;
          }
          L[i].click();
          return true;
        }
        if(choice!==0 && A.film && !c?.served && !T.cho) T.skip();
        return false;
      };
      await CHAY(100,()=>cx.v.cafe?.receipt||cx.dead,input);
      const bill=cx.v.cafe?.receipt;
      check(!!bill&&verified&&hit>0,'không qua thanh toán '+choice);
      if(!bill)break;
      if (seen) check(photo&&cancel&&st.chon['m02.anh']===1,'ảnh hoặc hủy '+[photo,cancel,st.chon['m02.anh']]);
      check(gap<.012,'miệng cách ly '+gap);
      check(bill.sum===[61000,63000,48000][mon],'tổng');
      check(expect<0 ? bill.due.filter(Boolean).length===4 : bill.due[expect]===bill.sum,'người trả');
      const after=cash();
      check(after.every((x,i)=>x===before[i]-bill.due[i]),'sai số dư');
      if(seen) {
        const v=JSON.parse(JSON.stringify(st.cur.v));
        A.missions.leave(1);
        A.missions.start('m02',2,{dat:1,v});
      }
      await CHAY(50,()=>!A.missions.cx);
      check(A.missions.done('m02')&&A.missions.next()?.id==='m03','mở m03');
      check(!A.film&&!A.act.lock&&!A.cast.ba_chu&&A.on==='bo','kẹt sau khi đứng dậy');
      check(cash().every((x,i)=>x===after[i]),'trừ hai lần');
      out.push({choice,won,mon,paid:bill.due,gapMM:Math.round(gap*1000)});
    }
    return {out,bad:[...new Set(bad)].slice(0,12),errors:A.V.errors};
  });
  console.log(JSON.stringify(results));
  assert.deepEqual(results.bad,[]);
  assert.deepEqual(results.errors,[]);
  assert.deepEqual([...g.log.page,...g.log.error,...g.log.net],[]);
  await g.close();
})().catch(e=>{console.error(e);process.exit(1)});
