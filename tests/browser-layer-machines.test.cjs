const test=require('node:test'),assert=require('node:assert/strict');
const {unusedLayerMachines}=require('../dist-test/layer-machines/model.cjs');
test('Only machines with current-layer triggers remain visible; their destination States remain shared',()=>{
 const nodes=[
  {id:'m:one',type:'machine',data:{}},{id:'m:two',type:'machine',data:{}},{id:'m:empty',type:'machine',data:{}},
  {id:'s:start',type:'state',parentId:'m:one',data:{routes:[{id:'short'}]}},
  {id:'s:destination',type:'state',parentId:'m:one',data:{routes:[]}},
  {id:'s:other',type:'state',parentId:'m:two',data:{routes:[{id:'long'}]}},
 ];
 assert.deepEqual([...unusedLayerMachines(nodes,id=>id==='short')],['m:two','m:empty']);
 assert.deepEqual([...unusedLayerMachines(nodes,id=>id==='long')],['m:one','m:empty']);
 assert.deepEqual([...unusedLayerMachines(nodes,()=>false)],['m:one','m:two','m:empty']);
 assert.deepEqual([...unusedLayerMachines(nodes,()=>true)],['m:empty']);
 assert.equal(nodes[3].data.routes[0].id,'short');
});
