// Chạy cảnh bằng đúng menu trên điện thoại. Chờ streaming và tài nguyên, xuất ảnh cùng kích thước.
const { open, arg } = require('./lib.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const out = arg('out', 'tests/out/square'), q = arg('q','medium');
  fs.mkdirSync(path.dirname(out), {recursive:true});
  const g = await open({url:'/index.html?manual',w:852,h:393,mobile:true});
  const p = g.p;
  const snap = async name => {
    const stats = await p.evaluate(async () => {
      const a = APP, v = a.V, pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
      const render = v.frame;
      v.frame = () => {};
      try {
        a.tick(a.now+=33);
        v.stream.snap = true;
        for (let i=0;i<500;i++) {
          v.cam.updateMatrixWorld();
          v.stream.update(v.cam.position);
          v.mon?.update(v.cam);
          v.trees.update(v.cam,0);
          v.pset?.update(v.cam);
          if (i>5 && !v.stream.busy && !v.assets.stats().load) break;
          await pause(12);
        }
      } finally {
        v.frame = render;
        v.stream.snap = false;
      }
      v.cut = true;
      a.tick(a.now+=33);
      return {calls:v.post.stats.calls, tris:v.post.stats.tris, mode:a.mode};
    });
    await p.screenshot({path: out+'_'+name+'.jpg',quality:92,type:'jpeg',timeout:160000});
    console.log(name,stats);
  };
  try {
    assert.ok(g.ready,JSON.stringify(g.log));
    await p.evaluate(async q => {
      const {make}=await import('./js/gfx/quality.js');
      APP.V.apply({...make(q),aa:'fxaa'});
      APP.set.dyn=0;
      APP.now=1000;
    },q);
    await snap('menu');
    await p.getByRole('button',{name:'Khám phá tự do'}).tap();
    const sel = p.getByRole('combobox',{name:'Điểm xuất phát'});
    await sel.waitFor({state:'visible'});
    assert.equal(await sel.evaluate(e=>e.value),'quang_truong');
    const go=p.getByRole('button',{name:'Lên đường'});
    await p.waitForFunction(()=>document.querySelector('.bang.mo')?.getBoundingClientRect().right<=innerWidth+1);
    await p.screenshot({path:out+'_chon.jpg',type:'jpeg',quality:90});
    const b=await go.boundingBox();
    assert.ok(b.y>=0 && b.y+b.height<=393,'Nút Lên đường nằm ngoài màn hình');
    await go.tap();
    const d=await p.evaluate(()=>{
      const a=APP,b=a.cur.b,e=a.W.entry.quang_truong;
      return {free:a.S.free,mode:a.mode,d:Math.hypot(b.x-e.x,b.z-e.z)};
    });
    assert.ok(d.free && d.mode==='choi' && d.d<1, JSON.stringify(d));
    await snap('san');
    await p.evaluate(()=>{ APP.bigmap.open(); APP.bigmap.zoom(3); APP.bigmap.close(); });
    await p.evaluate(()=>APP.toMenu());
    await p.getByRole('button',{name:'Khám phá tự do'}).tap();
    await sel.selectOption({label:'Đường Hùng Vương'});
    await go.tap();
    const dist=await p.evaluate(()=>Math.hypot(APP.cur.b.x-APP.W.entry.quang_truong.x,APP.cur.b.z-APP.W.entry.quang_truong.z));
    assert.ok(dist>300, 'Không quay về được Hùng Vương');
    assert.deepEqual(g.log.error,[]);
    assert.deepEqual(g.log.page,[]);
    assert.deepEqual(g.log.net,[]);
    console.log('ĐẠT');
  } finally {
    if (g.log.error.length || g.log.page.length || g.log.net.length) console.log(JSON.stringify(g.log).slice(0,2000));
    await g.close();
  }
})().catch(e=>{ console.error(e); process.exitCode=1; });
