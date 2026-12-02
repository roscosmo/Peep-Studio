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

test('stall evidence, preview workload and parent IDs survive routine event rollover',()=>{
 let time=0;const d=new Diagnostics(()=>time,3);
 d.count('view.workspace.logic');d.gauge('history.entries',3);d.sampleResources();
 const parent=d.begin('ui.preview');parent.start();const rpc=d.begin('rpc.project.preview_advance',{parentId:parent.id});rpc.start();
 rpc.metrics({elapsedMs:250,replyObjects:20,replyFramebufferChars:1200,PRIVATE:123});
 time=17000;d.incident('event-loop',16000);rpc.finish();parent.finish();
 for(let i=0;i<10000;i++)d.measure('flow.routeLayout',()=>{});
 const s=d.snapshot();assert.equal(s.events.length,3);assert.equal(s.incidents.length,1);
 const incident=s.incidents[0];assert.equal(incident.workspace,'logic');assert.equal(incident.durationMs,17000);
 assert.ok(incident.active.some(a=>a.id===rpc.id&&a.metrics.elapsedMs===250));
 assert.equal(incident.operations.find(o=>o.id===rpc.id).parentId,parent.id);
 assert.equal(incident.operations.find(o=>o.id===rpc.id).metrics.replyObjects,20);
 assert.ok(!JSON.stringify(s).includes('PRIVATE'));assert.ok(incident.after.length<=12);
 incident.operations[0].operation='mutated';assert.notEqual(d.snapshot().incidents[0].operations[0].operation,'mutated');
});

test('frequent lesser lags cannot evict the worst episode, while resource history stays bounded',()=>{
 let time=0;const d=new Diagnostics(()=>time);d.incident('event-loop',20000);
 for(let i=0;i<1000;i++){time+=6000;d.gauge('memory.pageHeapUsedBytes',i);d.sampleResources();d.incident('event-loop',600);}
 const s=d.snapshot();assert.equal(s.incidents.length,6);assert.equal(s.incidents[0].durationMs,20000);assert.equal(s.incidents.at(-1).observedAtMs,time);assert.equal(s.resourceSamples.length,24);
 for(const incident of s.incidents){assert.ok(incident.resources.length<=4);assert.ok(incident.before.length<=12);assert.ok(incident.after.length<=12);}
});

test('incident context includes recovery resources, but excludes later unrelated traffic',()=>{
 let time=0;const d=new Diagnostics(()=>time);d.gauge('audio.liveVoices',1);d.sampleResources();
 time=5000;d.sampleResources();time=21000;d.gauge('audio.liveVoices',2);d.incident('input-queue',17000);
 time=21020;d.incident('input-frame',17020);assert.equal(d.snapshot().incidents.length,1);
 time=25000;d.gauge('audio.liveVoices',0);d.sampleResources();d.measure('rpc.recovery',()=>{});
 time=36000;d.measure('rpc.unrelated',()=>{});d.sampleResources();
 const incident=d.snapshot().incidents[0];assert.ok(incident.resources.some(r=>r.gauges['audio.liveVoices']===2));assert.ok(incident.resources.some(r=>r.gauges['audio.liveVoices']===0));assert.ok(!incident.after.some(e=>e.operation==='rpc.unrelated'));
});

test('Firefox ErrorEvent fallback and allocation classification work without an Error object',()=>{
 const {recordClientFault,clientFaults,codeLocation}=require('../browser/src/diagnostics.ts');
 recordClientFault('UNCAUGHT_ERROR',undefined,'',{filename:'https://private.example/peep-studio/assets/index-abc.js?SECRET=1',lineno:42,colno:9,message:'out of memory PRIVATE VALUE'});
 const fault=clientFaults().at(-1);assert.deepEqual(fault.frames,['assets/index-abc.js:42:9']);assert.equal(fault.category,'memory-exhaustion');assert.equal(fault.errorObjectAvailable,false);assert.ok(!JSON.stringify(fault).includes('PRIVATE'));assert.ok(!JSON.stringify(fault).includes('SECRET'));
 recordClientFault('UNCAUGHT_ERROR',new Error('ResizeObserver loop completed with undelivered notifications.'));assert.equal(clientFaults().at(-1).category,'resize-observer-loop');
 assert.equal(codeLocation('file:///C:/private/src/project.js',1,2),undefined);assert.equal(codeLocation('https://host/assets/../private.js',1,2),undefined);
 recordClientFault('UNCAUGHT_ERROR',{name:'TypeError',stack:'fn@http://localhost/src/Panel.tsx?t=3:14:2\nfn@http://localhost/node_modules/.vite/deps/chunk-X.js?v=3:4:6'});
 assert.deepEqual(clientFaults().at(-1).frames,['src/Panel.tsx:14:2','node_modules/.vite/deps/chunk-X.js:4:6']);
});

test('unavailable page memory is explicit; supported estimates contain numbers only',()=>{
 const {sampleBrowserMemory}=require('../browser/src/diagnostics.ts'),saved=global.performance;
 try{global.performance={now:()=>0};sampleBrowserMemory();assert.equal(diagnostics.snapshot().gauges['memory.pageHeapSupported'],0);
 global.performance={now:()=>0,memory:{usedJSHeapSize:100,totalJSHeapSize:200,jsHeapSizeLimit:300,secret:'PRIVATE'}};sampleBrowserMemory();assert.equal(diagnostics.snapshot().gauges['memory.pageHeapUsedBytes'],100);assert.ok(!JSON.stringify(diagnostics.snapshot()).includes('PRIVATE'));}
 finally{global.performance=saved;}
});

test('new incident notification checkpoints once per clustered episode and unsubscribes',()=>{
 const {onDiagnosticIncident}=require('../browser/src/diagnostics.ts');let time=0,calls=0;const d=new Diagnostics(()=>time),release=onDiagnosticIncident(()=>{calls++;});
 d.incident('event-loop',17000);time=20;d.incident('input-queue',17020);assert.equal(calls,1);release();time=6000;d.incident('event-loop',1000);assert.equal(calls,1);
});

test('Firefox-style monitoring records a stall with one shared timer and releases every listener',()=>{
 const saved={window:global.window,document:global.document,performance:global.performance,setInterval:global.setInterval,clearInterval:global.clearInterval,PerformanceObserver:global.PerformanceObserver};
 let time=0,callback,created=0,cleared=0;global.window=new EventTarget();global.document=new EventTarget();document.hidden=false;global.performance={now:()=>time,timeOrigin:0};global.PerformanceObserver=class{static supportedEntryTypes=[];};global.setInterval=fn=>{created++;callback=fn;return 1;};global.clearInterval=()=>{cleared++;};
 try{const a=observePerformance(),b=observePerformance();assert.equal(created,1);time=18000;callback();const s=diagnostics.snapshot();assert.equal(s.gauges['memory.pageHeapSupported'],0);assert.equal(s.gauges['performance.longTaskSupported'],0);assert.ok(s.incidents.some(i=>i.signals.includes('event-loop')&&i.durationMs>=17000));a();b();assert.equal(cleared,1);assert.equal(diagnostics.snapshot().gauges['performance.inputMonitors'],0);}
 finally{Object.assign(global,saved);}
});

test('optional long-frame attribution retains code paths but no invoker or function values',()=>{
 const saved={document:global.document,PerformanceObserver:global.PerformanceObserver};const observers=[];
 global.document={hidden:false};global.PerformanceObserver=class{static supportedEntryTypes=['long-animation-frame'];constructor(cb){this.cb=cb;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}};
 // No mounted document surface is needed to exercise the optional observer.
 const windowSaved=global.window;global.window=undefined;let release;
 try{
  // observePerformance's browser listeners need a real EventTarget document/window.
  global.document=new EventTarget();document.hidden=false;global.window=new EventTarget();
  release=observePerformance();observers[0].cb({getEntries:()=>[{duration:900,startTime:100,scripts:[{sourceURL:'https://host/src/Panel.tsx?PRIVATE',duration:850,invoker:'PRIVATE',sourceFunctionName:'PRIVATE'}]}]});
  const incidents=diagnostics.snapshot().incidents;assert.ok(incidents.some(i=>i.scripts.some(s=>s.source==='src/Panel.tsx'&&s.durationMs===850)));assert.ok(!JSON.stringify(incidents).includes('PRIVATE'));
  release();release=undefined;assert.ok(observers.every(o=>o.disconnected));
 }finally{release?.();global.document=saved.document;global.PerformanceObserver=saved.PerformanceObserver;global.window=windowSaved;}
});

test('React timing cleanup removes only React entries and drains pending details on teardown',()=>{
 const {observeReactTiming}=require('../browser/src/diagnostics.ts');const saved={performance:global.performance,PerformanceObserver:global.PerformanceObserver};let instance,callback,released=0;const cleared=[];
 global.performance={clearMeasures:name=>cleared.push(name),now:()=>0};
 global.PerformanceObserver=class{static supportedEntryTypes=['measure'];constructor(cb){callback=cb;instance=this;}observe(options){assert.deepEqual(options,{type:'measure',buffered:false});}takeRecords(){return [{name:'pending-react',detail:{devtools:{track:'Components ⚛'}}}];}disconnect(){this.disconnected=true;}};
 try{const stop=observeReactTiming(n=>released+=n);callback({getEntries:()=>[
  {name:'Frame',detail:{devtools:{track:'Components ⚛',properties:[['PRIVATE PROP','PRIVATE VALUE']]}}},
  {name:'Frame',detail:{devtools:{track:'Components ⚛'}}},
  {name:'Update',detail:{devtools:{track:'Blocking',trackGroup:'Scheduler ⚛'}}},
  {name:'custom',detail:{devtools:{track:'Other'}}},{name:'plain',detail:null},
 ]});assert.deepEqual(cleared,['Frame','Update']);assert.equal(released,3);stop();assert.equal(released,4);assert.equal(instance.disconnected,true);assert.ok(!JSON.stringify(diagnostics.snapshot()).includes('PRIVATE VALUE'));}
 finally{Object.assign(global,saved);}
});

test('React measure observer is shared across app mounts and fails closed without the API',()=>{
 const {observeReactTiming}=require('../browser/src/diagnostics.ts');const saved={performance:global.performance,PerformanceObserver:global.PerformanceObserver};let created=0,disconnected=0;
 global.performance={clearMeasures:()=>{},now:()=>0};global.PerformanceObserver=class{static supportedEntryTypes=['measure'];constructor(){created++;}observe(){}takeRecords(){return [];}disconnect(){disconnected++;}};
 try{const a=observePerformance(),b=observePerformance();assert.equal(created,1);a();assert.equal(disconnected,0);b();assert.equal(disconnected,1);global.PerformanceObserver.supportedEntryTypes=[];assert.equal(observeReactTiming(()=>{}),undefined);}
 finally{Object.assign(global,saved);}
});
