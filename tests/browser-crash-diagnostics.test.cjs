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
