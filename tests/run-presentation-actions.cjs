(async()=>{
 const {build}=await import('vite');await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'dist-test/presentation-actions',emptyOutDir:true,lib:{entry:'browser/src/visualAuthoring.ts',formats:['cjs'],fileName:()=> 'model.cjs'}}});
 const {updateMoveAction}=require('../dist-test/presentation-actions/model.cjs'),assert=require('node:assert/strict');
 for(const [kind,fields,property]of [['object.set_visibility',{visible:false},'visible'],['object.set_frame',{frame_ref:'open'},'visual_ref'],['object.clear_frame',{},'visual_ref'],['object.play_clip',{animation_ref:'opening',end_policy:'hold_last'},'visual_ref'],['object.cancel_clip',{},'visual_ref']]){
 const s={scene_id:'main',objects:[{object_id:'trap'}],machine_logic:{machines:[{machine_id:'main',object_writes:[]}],routes:[{route_id:'r',machine_ref:'main',response:{root:'action',nodes:[{node_id:'action',kind:'actions',actions:[{kind:'studio.unconfigured',_studioDraft:true}],next:'end'},{node_id:'end',kind:'return'}]}}]}};
 const result=updateMoveAction(s,'r','action',0,{kind,object_ref:'trap',...fields,_studioDraft:true});
 assert.equal(result.at(-1).route.response.nodes[0].actions[0]._studioDraft,undefined);
 assert.ok(result.find(c=>c.kind==='scene.machines.set').machine_logic.machines[0].object_writes.some(w=>w.object_ref==='trap'&&w.properties.includes(property)));
 assert.equal(s.machine_logic.routes[0].response.nodes[0].actions[0].kind,'studio.unconfigured');
 }
 console.log('PASS visibility, artwork set/restore and one-shot play/cancel promote drafts and claim correct ownership without mutating source');
})().catch(e=>{console.error(e);process.exitCode=1;});
