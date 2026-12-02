'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readLayout,pruneLayout,EditHistory}=require('../dist-test/transition-layout/layout.js');
const {saveArchive,openArchive}=require('../dist-test/transition-layout/projectArchive.js');
const keys=['entry:main','route:response_1:start','blocked:response_1:start','flow-in:response_1:start','check:response_1:start','when_true:response_1:start','when_false:response_1:start','output:response_1:output_2','scene-ending:response_1:start','pending-scene:response_1:out:exit_1:start','flow-in:flow_1:internal:node_1:when_true','flow-in:flow_1:internal:join:node_2','future-editor-edge:response_1:custom'];
const port='entry-top-left:left',pin='start:'+port;
const wire={source:{x:-40.5,y:32.25},points:[{x:80.25,y:32.25},{x:80.25,y:170.75}]};
const layoutFor=key=>({version:1,scenes:{main:{machines:{},states:{start:{x:0,y:0}},wireRoutes:{[key]:structuredClone(wire)},actionPositions:{[key]:[.2,.8]},connections:{[key]:{target:'start',port}},arrowOrders:{[pin]:[key]}}}});
const blankZip=()=>{const bytes=new Uint8Array(22);new DataView(bytes.buffer).setUint32(0,0x06054b50,true);return bytes;};
for(const key of keys)test(key+' retains all transition metadata through archive Save/reopen',async()=>{
 const before=layoutFor(key),unchanged=structuredClone(before);
 assert.deepEqual(readLayout(before),before);
 assert.deepEqual((await openArchive(saveArchive(blankZip(),before))).layout,before);
 assert.deepEqual(before,unchanged,'Validation and export cannot rewrite the live layout');
});
test('mixed route kinds keep exact bends, pins, action positions and ordering through history and repeated Save',async()=>{
 const combined=layoutFor(keys[0]),scene=combined.scenes.main;
 for(const key of keys.slice(1)){const next=layoutFor(key).scenes.main;for(const field of ['wireRoutes','actionPositions','connections'])Object.assign(scene[field],next[field]);}
 scene.arrowOrders[pin]=[...keys];
 const history=new EditHistory();history.reset({version:1,scenes:{}});history.record('layout',combined);history.markSaved(combined);
 assert.equal(history.dirty,false);history.finish('undo');assert.deepEqual(history.layout,{version:1,scenes:{}});history.finish('redo');assert.deepEqual(history.layout,combined);
 const first=saveArchive(blankZip(),history.layout),again=saveArchive(first,history.layout);
 assert.deepEqual((await openArchive(again)).layout,combined);
});
test('custom-output endpoint pins survive initialization pruning while the owning response and target exist',()=>{
 const key='output:response_1:output_2',before=layoutFor(key);
 const scene={scene_id:'main',states:[{state_id:'start'}],machine_logic:{machines:[],routes:[{route_id:'response_1',from_states:['origin'],response:{root:'unconnected',nodes:[]}}]}};
 const doc={document:{project:{},scenes:[scene]}};
 const result=pruneLayout(before,doc);assert.deepEqual(result.scenes.main.connections,before.scenes.main.connections);
 const staged=structuredClone(doc);staged.document.scenes[0].machine_logic.routes[0].from_states=[];
 assert.deepEqual(pruneLayout(before,staged).scenes.main.connections,before.scenes.main.connections);
 const removed=structuredClone(doc);removed.document.scenes[0].machine_logic.routes=[];
 assert.deepEqual(pruneLayout(before,removed).scenes.main.connections,{});
 const missing=structuredClone(doc);missing.document.scenes[0].states=[];
 assert.deepEqual(pruneLayout(before,missing).scenes.main.connections,{});
 assert.deepEqual(doc.document.scenes[0],scene);
});
test('malformed geometry and unsafe identities remain rejected with the affected metadata path',()=>{
 const key='output:response_1:output_2';
 for(const bad of [null,{source:{x:NaN,y:0},points:[]},{source:{x:0,y:0},points:[{x:Infinity,y:0}]},{source:{x:0,y:0},points:Array.from({length:257},()=>({x:1,y:2}))}]){
  const value=layoutFor(key);value.scenes.main.wireRoutes[key]=bad;
  assert.throws(()=>readLayout(value),/scenes\[main\]\.wireRoutes\[output:response_1:output_2\]/);
 }
 for(const bad of ['output:../file','output:response_1:bad/value','output::start','output:response_1:\0','__proto__']){
  const value=layoutFor(bad);assert.throws(()=>readLayout(value));
 }
});
test('action fractions, endpoint ports and duplicate arrow order keep their structural checks',()=>{
 const key='output:response_1:output_2';
 const fractions=layoutFor(key);fractions.scenes.main.actionPositions[key]=[.8,.2];assert.throws(()=>readLayout(fractions),/actionPositions/);
 const connection=layoutFor(key);connection.scenes.main.connections[key].port='bad';assert.throws(()=>readLayout(connection),/connections/);
 const order=layoutFor(key);order.scenes.main.arrowOrders[pin]=[key,key];assert.throws(()=>readLayout(order),/arrowOrders/);
});
