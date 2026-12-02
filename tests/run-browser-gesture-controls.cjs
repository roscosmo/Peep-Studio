(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'dist-test/gesture-controls',emptyOutDir:true,lib:{entry:'browser/src/stateConnections.ts',formats:['cjs'],fileName:()=> 'model.cjs'}}});
 const assert=require('node:assert/strict'),{rowRoutes,cardHeight,outputPoint,routeControl}=require('../dist-test/gesture-controls/model.cjs');
 assert.equal(cardHeight([]),130,'Empty States do not reserve controller space');
 const named=[{id:'turn',source:'',event:'turn'},{id:'damage',source:'',event:'damage'}];
 assert.equal(cardHeight(named),226,'Named-event States reserve only their trigger rows');
 assert.equal(outputPoint('damage',named,{x:0,y:0,width:300,height:cardHeight(named)}).y,147); const gestures=['press','short_press','hold','release','repeat'],sources=['BUTTON_A','BUTTON_B','BUTTON_L','BUTTON_R'];
 const route=(source,event)=>({id:source+':'+event,source,event});
 const point=(r,rs)=>outputPoint(r.id,rs,{x:0,y:0,width:300,height:cardHeight(rs)});
 let checks=0;
 for(const source of sources)for(let mask=1;mask<32;mask++){
  const rs=gestures.filter((_,i)=>mask&(1<<i)).map(g=>route(source,g));
  assert.deepEqual(rowRoutes(rs),[]);
  for(const r of rs){assert.deepEqual(routeControl(r,rs),routeControl(r,[r]));assert.deepEqual(point(r,rs),point(r,[r]));checks++;}
  for(const gesture of gestures){if(rs.some(r=>r.event===gesture))continue;const next=[...rs,route(source,gesture)];for(const r of rs){assert.deepEqual(point(r,rs),point(r,next));checks++;}}
 }
 const all=sources.flatMap(s=>gestures.map(g=>route(s,g)));
 assert.equal(new Set(all.map(r=>JSON.stringify(point(r,all)))).size,20);
 for(const r of all){assert.deepEqual(point(r,all),point(r,[r]));assert.deepEqual(point(r,all),point(r,[...all].reverse()));checks+=2;}
 for(const a of sources)for(const b of sources.filter(s=>s!==a))for(const g of gestures)for(const h of gestures){const rs=[route(a,'press'),...(g==='press'?[]:[route(a,g)])],next=[...rs,route(b,'press'),...(h==='press'?[]:[route(b,h)])];for(const r of rs){assert.deepEqual(point(r,rs),point(r,next));checks++;}}
 console.log('PASS '+checks+' gesture geometry checks: all subsets, add/remove, layer visibility, order, cross-button additions and distinct exits');
})().catch(e=>{console.error(e);process.exitCode=1;});