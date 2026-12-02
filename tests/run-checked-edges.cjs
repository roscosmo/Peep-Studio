const assert=require('node:assert/strict');
(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'dist-test/checked-edges',emptyOutDir:true,lib:{entry:'browser/src/flowGraph.ts',formats:['cjs'],fileName:()=> 'model.cjs'}}});
 const {flowPorts,wireFlow,removeFlowNode}=require('../dist-test/checked-edges/model.cjs');
 const graph={flowchart_id:'test',parameters:[],outputs:[],root:'call',nodes:[
 {node_id:'call',kind:'call',continuations:{clear:{next:'action',bindings:{cell:'captured'}},blocked:'end'}},
 {node_id:'action',kind:'actions',actions:[],next:'end'},
 {node_id:'end',kind:'return'}]};
 assert.equal(flowPorts(graph.nodes[0])[0].next,'action');
 const wired=wireFlow(graph,'call','continuation:clear','end');
 assert.deepEqual(wired.nodes[0].continuations.clear,{next:'end',bindings:{cell:'captured'}});
 assert.equal(graph.nodes[0].continuations.clear.next,'action');
 assert.deepEqual(removeFlowNode(graph,'action').nodes[0].continuations.clear,{next:'end',bindings:{cell:'captured'}});
 assert.deepEqual(flowPorts({node_id:'check',kind:'destination.check',when_clear:{next:'yes',value_id:'cell'},when_blocked:{next:'no'}}).map(p=>p.next),['yes','no']);
 assert.equal(wireFlow(graph,'call','continuation:blocked','action').nodes[0].continuations.blocked,'action');
 console.log('PASS: checked branch traversal, binding-preserving rewiring/removal, source immutability and legacy edges');
})().catch(e=>{console.error(e);process.exitCode=1});
