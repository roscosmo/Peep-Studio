const {test}=require('node:test'),assert=require('node:assert/strict');
const {CrashRecorder,CRASH_KEY}=require('../browser/src/crashDiagnostics.ts'),{Diagnostics}=require('../browser/src/diagnostics.ts');
const store=()=>{const values=new Map();return {values,getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
test('diagnostics survive abrupt session replacement without saving a project',()=>{
 const storage=store(),d=new Diagnostics(),capture=()=>({runtime:{api:159,revision:'pinned'},measurements:d.snapshot()});
 const first=new CrashRecorder(storage,'first',capture);const operation=d.begin('rpc.project.preview_advance');operation.start();first.checkpoint();
 const next=new CrashRecorder(storage,'second',capture);assert.equal(next.recovered[0].measurements.activeOperations[0].operation,'rpc.project.preview_advance');assert.equal(storage.values.size,1);assert.equal(storage.values.has(CRASH_KEY),true);
 next.checkpoint('session-start');assert.equal(new CrashRecorder(storage,'third',capture).recovered.length,2);
});
test('repeated crash checkpoints remain bounded and discard previous raw samples',()=>{
 const storage=store(),d=new Diagnostics();const r=new CrashRecorder(storage,'session',()=>({runtime:{api:159,revision:'pin'},measurements:d.snapshot()}));
 for(let i=0;i<1000;i++){d.measure('rpc.preview',()=>{});assert.ok(r.checkpoint());}const records=JSON.parse(storage.getItem(CRASH_KEY));assert.equal(records.length,1);assert.equal(records[0].samples.length,24);assert.equal(records[0].measurements.events.length,60);assert.ok(storage.getItem(CRASH_KEY).length<192*1024);
});
test('corrupt or unavailable diagnostic storage cannot break authoring',()=>{
 const d=new Diagnostics(),capture=()=>({runtime:{api:159,revision:'pin'},measurements:d.snapshot()});
 const broken=new CrashRecorder({getItem:()=>'{bad',setItem:()=>{throw Error('quota');}},'session',capture);assert.deepEqual(broken.recovered,[]);assert.equal(broken.checkpoint(),false);assert.equal(broken.failed,true);assert.equal(broken.checkpoint(),false);
});

test('a pre-update diagnostics snapshot remains checkpointable after hot reload',()=>{
 const storage=store(),d=new Diagnostics();const legacy=d.snapshot();delete legacy.activeOperations;
 const recorder=new CrashRecorder(storage,'legacy',()=>({runtime:{api:159,revision:'pin'},measurements:legacy}));assert.ok(recorder.checkpoint());assert.deepEqual(JSON.parse(storage.getItem(CRASH_KEY))[0].measurements.activeOperations,[]);
});

test('slow calls and stall context survive crash recovery after normal log rollover',()=>{
 let time=0;const storage=store(),d=new Diagnostics(()=>time,3),capture=()=>({runtime:{api:159,revision:'pinned'},measurements:d.snapshot()});
 const recorder=new CrashRecorder(storage,'first',capture);const op=d.begin('rpc.project.preview_advance');op.start();op.metrics({elapsedMs:250});time=17000;op.finish();
 for(let i=0;i<10000;i++)d.measure('rpc.preview',()=>{});
 assert.ok(recorder.checkpoint('stall'));const recovered=new CrashRecorder(storage,'next',capture).recovered[0];
 assert.equal(recovered.measurements.captureVersion,2);assert.equal(recovered.measurements.incidents[0].operations[0].id,op.id);assert.equal(recovered.measurements.incidents[0].operations[0].metrics.elapsedMs,250);
});

test('saturated bounded stall context stays within the crash storage budget',()=>{
 let time=0;const storage=store(),d=new Diagnostics(()=>time),capture=()=>({runtime:{api:159,revision:'pinned'},measurements:d.snapshot()});
 const recorder=new CrashRecorder(storage,'first',capture);
 for(let i=0;i<64;i++){d.gauge('preview.'+i,Number.MAX_SAFE_INTEGER);d.count('graph.'+i,Number.MAX_SAFE_INTEGER);}
 for(let i=0;i<100;i++){
  time+=6000;d.sampleResources();
  const pending=Array.from({length:16},()=>d.begin('rpc.'+'x'.repeat(90)));pending.forEach(p=>p.start());
  for(let j=0;j<12;j++){const op=d.begin('rpc.'+'x'.repeat(90),{path:'scenes['+'x'.repeat(220)+']'});op.start();op.metrics({elapsedMs:600000});time+=501;op.finish();}
  pending.forEach(p=>p.finish());assert.ok(recorder.checkpoint());
 }
 assert.equal(recorder.failed,false);assert.ok(storage.getItem(CRASH_KEY).length<=192*1024+2);assert.ok(new CrashRecorder(storage,'next',capture).recovered[0].measurements.incidents.length);
});
