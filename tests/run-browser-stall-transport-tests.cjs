const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,root:path.resolve('.'),publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/')},build:{outDir:'dist-test/stall-transport',emptyOutDir:true,minify:false,lib:{entry:{runtime:path.resolve('browser/src/runtime.ts'),preview:path.resolve('browser/src/preview.ts')},formats:['cjs'],fileName:(_format,name)=>name+'.cjs'}}});
 let time=0,worker;const saved={Worker:global.Worker,location:global.location,performance:global.performance};
 global.performance={now:()=>time,timeOrigin:0};global.location={href:'http://localhost/peep-studio/'};
 global.Worker=class{constructor(){worker=this;}postMessage(message){this.message=message;}terminate(){this.closed=true;}};
 const {BrowserRuntime}=require('../dist-test/stall-transport/runtime.cjs'),{PreviewHost}=require('../dist-test/stall-transport/preview.cjs');
 const diagnostics=globalThis[Symbol.for('peep-studio.diagnostics.v1')],runtime=new BrowserRuntime();
 const tick=()=>new Promise(r=>setImmediate(r));
 const reply=()=>worker.onmessage({data:{id:worker.message.id,result:{ok:true,result:{project_revision:1,preview_revision:2,objects:new Array(20000),instances:[],machines:[],timer_events:[],audio_commands:[],framebuffer:{data_base64:'PRIVATE PIXELS'},debugger:{executed:new Array(1000),queued_deliveries:[],locations:[]},get toJSON(){throw Error('Must never serialize a preview');}}}}});
 try{
  const pending=runtime.rpc('project.preview_advance',{elapsed_ms:250},{parentId:'ui-parent'});await tick();
  assert.equal(diagnostics.snapshot().activeOperations[0].metrics.elapsedMs,250);
  time=17000;reply();await pending;
  const episode=diagnostics.snapshot().incidents[0],op=episode.operations[0];assert.equal(op.parentId,'ui-parent');assert.equal(op.metrics.elapsedMs,250);assert.equal(op.metrics.replyObjects,20000);assert.equal(op.metrics.replyDebugSteps,1000);assert.ok(!JSON.stringify(episode).includes('PRIVATE'));
  // Host calls keep the explicit UI parent through both advance and input.
  const host=new PreviewHost(runtime);host.snapshot={project_revision:1,preview_revision:1};
  time+=100;const advance=host.advance(125,{parentId:'ui-host'});await tick();reply();await advance;
  assert.equal(diagnostics.snapshot().events.at(-1).parentId,'ui-host');
  // The fake response's debugger is removed to exercise ordinary input.
  delete host.snapshot.debugger;
  const input=host.input('A',true,undefined,{parentId:'ui-input'});await tick();reply();await input;
  assert.equal(diagnostics.snapshot().events.at(-1).parentId,'ui-input');
  assert.equal(diagnostics.snapshot().gauges['worker.pendingRequests'],0);
  console.log('PASS preview round-trip stall retention, constant-time numeric reply summaries, redaction and explicit UI parent propagation');
 }finally{runtime.close();Object.assign(global,saved);}
})().catch(error=>{console.error(error);process.exitCode=1;});
