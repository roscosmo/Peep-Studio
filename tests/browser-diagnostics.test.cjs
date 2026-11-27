const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Diagnostics,authoredPath,observePerformance,diagnostics}=require('../browser/src/diagnostics.ts');
test('queue time, execution time, parent identity and failures remain independently traceable',()=>{
 let time=0;const d=new Diagnostics(()=>time,4);
 const parent=d.begin('ui.edit');time=5;parent.start();
 const child=d.begin('rpc.project.apply_commands',{parentId:parent.id,revision:7,path:'scenes[main].state_id[start]'});
 time=12;child.start();time=30;child.finish('error','TARGET_AUTHORING_UNSUPPORTED');parent.finish('error');
 child.finish();const s=d.snapshot();assert.equal(s.events[0].queueMs,7);assert.equal(s.events[0].durationMs,18);
 assert.equal(s.events[0].parentId,parent.id);assert.equal(s.events[0].revision,7);assert.equal(s.events[0].path,'scenes[main].state_id[start]');
 assert.equal(s.operations['rpc.project.apply_commands'].errors,1);assert.equal(s.totals.waiting,0);assert.equal(s.totals.executing,0);
 for(let i=0;i<20;i++)d.measure('rpc.preview',()=>{});
 assert.equal(d.snapshot().events.length,4);assert.equal(d.snapshot().errors[0].id,child.id,'Preview activity must not immediately evict failure detail');
 assert.throws(()=>d.measure('ui.failed',()=>{throw Error('private value');}));assert.equal(d.snapshot().totals.executing,0);
});
test('a long session retains bounded detail and complete counts without request bodies',()=>{
 let time=0;const d=new Diagnostics(()=>time,20);
 for(let i=0;i<10000;i++){const t=d.begin('rpc.preview');t.start();time++;t.finish();}
 const s=d.snapshot();assert.equal(s.events.length,20);assert.equal(s.totals.operations,10000);assert.equal(s.operations['rpc.preview'].count,10000);assert.equal(s.operations['rpc.preview'].p95Ms,1);
 const secret={commands:[{kind:'object.set_text',scene_id:'main',object_id:'score',text:'PRIVATE VALUE',source_path:'C:/private/project'}]};
 const t=d.begin('rpc.edit',{path:authoredPath(secret)});t.finish('error','INVALID CODE private');
 assert.ok(!JSON.stringify(d.snapshot()).includes('PRIVATE'));assert.ok(!JSON.stringify(d.snapshot()).includes('C:/private'));assert.equal(d.snapshot().events.at(-1).code,undefined);
 const bad=d.begin('rpc.edit',{path:'C:/private/project'});bad.finish();assert.equal(d.snapshot().events.at(-1).path,undefined);
 const fractional=new Diagnostics(()=>0,1.5);for(let i=0;i<100;i++)fractional.measure('event',()=>{});assert.equal(fractional.snapshot().events.length,1);
 assert.equal(new Diagnostics(()=>0,NaN).capacity,300);
});
test('cancelled queued operations and resource gauges drain without losing semantic work',()=>{
 const d=new Diagnostics(()=>10);const tasks=Array.from({length:200},()=>d.begin('rpc.wait'));
 assert.equal(d.snapshot().totals.waiting,200);assert.equal(d.snapshot().totals.activeDetailsTruncated,true);
 tasks.forEach(t=>t.finish('cancelled'));assert.equal(d.snapshot().totals.waiting,0);assert.equal(d.snapshot().totals.oldestTrackedAgeMs,0);
 d.gauge('listeners',2);d.gauge('listeners',0);assert.equal(d.snapshot().gauges.listeners,0);
});
test('performance observation shares one observer and releases it after repeated mount cycles',()=>{
 const original=global.PerformanceObserver;let created=0,disconnected=0;
 global.PerformanceObserver=class {static supportedEntryTypes=['longtask'];constructor(){created++;}observe(){}disconnect(){disconnected++;}};
 try{for(let i=0;i<100;i++){const a=observePerformance(),b=observePerformance();a();a();assert.equal(diagnostics.snapshot().gauges['performance.observers'],1);b();}assert.equal(created,100);assert.equal(disconnected,100);assert.equal(diagnostics.snapshot().gauges['performance.observers'],0);}finally{global.PerformanceObserver=original;}
});


test('active operations identify queued and executing work without request payloads',()=>{
 let time=0;const d=new Diagnostics(()=>time),a=d.begin('ui.edit'),b=d.begin('rpc.project.apply_commands',{parentId:a.id});
 time=10;a.start();time=50;const snapshot=d.snapshot();assert.equal(snapshot.activeOperations[0].phase,'executing');assert.equal(snapshot.activeOperations[0].executionMs,40);assert.equal(snapshot.activeOperations[1].phase,'queued');assert.equal(snapshot.activeOperations[1].parentId,a.id);
 a.finish();b.finish();assert.deepEqual(d.snapshot().activeOperations,[]);
});
test('visible-tab heartbeat distinguishes event-loop delay from hidden-tab throttling',()=>{
 const {recordEventLoopDelay}=require('../browser/src/diagnostics.ts');const before=diagnostics.snapshot().counters['mainThread.delayedHeartbeats']??0;
 recordEventLoopDelay(1000,32000,false);assert.equal(diagnostics.snapshot().counters['mainThread.delayedHeartbeats']??0,before);
 recordEventLoopDelay(1000,32000,true);assert.equal(diagnostics.snapshot().gauges['mainThread.maxTimerDelayMs'],31000);assert.equal(diagnostics.snapshot().counters['mainThread.delayedHeartbeats'],before+1);
});

test('frontend faults retain bounded code locations without messages, URLs or project paths',()=>{
 const {recordClientFault,clientFaults}=require('../browser/src/diagnostics.ts');const error=new TypeError('PRIVATE AUTHOR VALUE');error.stack='TypeError: PRIVATE AUTHOR VALUE\n at Panel (http://localhost:5174/peep-studio/src/DiagnosticsPanel.tsx?t=123:42:7)\n at private (file:///C:/private/project.json:2:3)';
 for(let i=0;i<100;i++)recordClientFault('RENDER_FAILED',error);const faults=clientFaults();assert.equal(faults.length,10);assert.deepEqual(faults[0].frames,['src/DiagnosticsPanel.tsx:42:7']);assert.ok(!JSON.stringify(faults).includes('PRIVATE'));assert.ok(!JSON.stringify(faults).includes('localhost'));assert.ok(!JSON.stringify(faults).includes('C:/private'));
});

test('page input timing is shared, value-free and cancelled on hide or teardown',()=>{
 const {observeInputFrames}=require('../browser/src/diagnostics.ts');const saved={window:global.window,document:global.document,performance:global.performance,raf:global.requestAnimationFrame,cancel:global.cancelAnimationFrame};
 let time=100,sequence=0;const frames=new Map();global.window=new EventTarget();global.document=new EventTarget();document.hidden=false;global.performance={now:()=>time};global.requestAnimationFrame=fn=>{frames.set(++sequence,fn);return sequence;};global.cancelAnimationFrame=id=>frames.delete(id);
 try{const release=observeInputFrames();const event=new Event('pointerdown');Object.defineProperty(event,'timeStamp',{value:80});window.dispatchEvent(event);window.dispatchEvent(new Event('keydown'));assert.equal(frames.size,1);time=150;const callback=[...frames.values()][0];frames.clear();callback();assert.equal(diagnostics.snapshot().gauges['input.lastFrameDelayMs'],70);assert.ok(!JSON.stringify(diagnostics.snapshot()).includes('PRIVATE KEY'));
 window.dispatchEvent(new Event('keydown'));assert.equal(frames.size,1);document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert.equal(frames.size,0);release();document.hidden=false;window.dispatchEvent(new Event('pointerdown'));assert.equal(frames.size,0);assert.equal(diagnostics.snapshot().gauges['performance.inputMonitors'],0);
 }finally{global.window=saved.window;global.document=saved.document;global.performance=saved.performance;global.requestAnimationFrame=saved.raf;global.cancelAnimationFrame=saved.cancel;}
});
