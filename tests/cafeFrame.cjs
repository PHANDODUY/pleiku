// Đối chiếu m02 ở cùng góc máy, 07:36 nắng nhẹ, 852 × 393.
// --root=.../web cho bản cũ, --out=tests/out/ban.jpg, --can để soi ly gần môi.
const {open,arg}=require('./lib.cjs');
const {LAI}=require('./story.cjs');
const assert=require('node:assert/strict');
(async()=>{
  const g=await open({root:arg('root'),url:'/index.html?manual',w:852,h:393,mobile:true});
  assert(g.ready);
  const p=g.p;
  await p.evaluate(LAI+'1');
  const stats=await p.evaluate(async close=>{
    VAO('m02',2);
    const cx=A.missions.cx,{noi}=await import('./js/game/story/kit.js');
    const P=noi('quan_uories2'),V=A.V;
    const legacy=typeof P.tableHeight==='undefined';
    const elapsed=await CHAY(100,()=>legacy ? A.talk.full?.includes('Trời đất') : cx.cafe?.people[0].sip?.time>2.06);
    if(elapsed>=100)throw Error('Không tới bàn');
    await CHAY(legacy?1.1:.1);
    V.env.auto=false; V.env.rate=0; V.env.hour=7.6; V.env.setWeather('nang_nhe',true); V.env.now=1;
    const cam=()=>{
      V.cam.position.set(...P.p3(...(close?[-.08,5.44,1.32]:[.1,7.4,1.48])));
      V.cam.up.set(0,1,0); V.cam.lookAt(...P.p3(...(close?[.51,4.23,1.055]:[0,4.7,.81])));
      V.cam.fov=close?34:39; V.cam.updateProjectionMatrix();
    };
    cam(); V.stream.snap=true;
    for(let i=0;i<500;i++){
      V.cam.updateMatrixWorld(); V.stream.update(V.cam.position);
      V.mon?.update(V.cam); V.trees.update(V.cam,0); V.pset?.update(V.cam);
      if(i>10&&!V.stream.busy&&!V.assets.stats().load)break;
      await new Promise(r=>setTimeout(r,20));
    }
    V.stream.snap=false; V.cut=true; A.dark(0);
    document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.style.display='none');
    const ms=[];
    for(let i=0;i<2;i++){
      cam(); const start=performance.now();
      V.frame(1/30);
      const gl=V.r.getContext();
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      ms.push(Math.round(performance.now()-start));
    }
    return {preset:V.q.preset,ms,calls:V.post.stats.calls,tris:V.post.stats.tris,
      bytes:performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0),errors:V.errors};
  },!!arg('can'));
  console.log(stats);
  await p.screenshot({path:arg('out','tests/out/ban.jpg'),type:'jpeg',quality:95,timeout:160000});
  assert.deepEqual([...stats.errors,...g.log.error,...g.log.page,...g.log.net],[]);
  await g.close();
})().catch(e=>{console.error(e);process.exit(1)});
