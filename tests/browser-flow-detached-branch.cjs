'use strict';
const assert=require('node:assert/strict');
// Saved executable source may encode an unwired branch as the established
// no-State-change Finish. The editor hides that explicitly marked lowering.
module.exports=function(definition,id,port){
 const next=definition.nodes.find(n=>n.node_id===id)[port].next;
 if(next==='unconnected')return;
 const marker=definition.layout?.disconnectedFinish;
 assert.equal(next,marker?.node,'detachment must not substitute another authored destination');
 const finish=definition.nodes.find(n=>n.node_id===next);
 assert.equal(finish?.kind,'return');assert.equal(finish.output_ref,marker.output);
};
