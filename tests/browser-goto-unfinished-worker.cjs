'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function(win){
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {BrowserRuntime,model,flows,sceneExits:exits,pendingGoTo:pending,saveArchive,openArchive,fromBase64,toBase64}=await import('/test-host.mjs');
  const r=new BrowserRuntime(),fresh=new BrowserRuntime(),checks=[];let doc,root;
  const check=(value,label)=>{if(!value)throw Error(label);checks.push(label);},apply=async commands=>doc=await r.rpc('project.apply_commands',{project_revision:doc.project_revision,commands}),main=()=>doc.document.scenes[0];
  try{
   await r.initialize();await fresh.initialize();({root}=await r.transport('project.allocate'));doc=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
   const trigger=model.addTrigger(main(),'start','BUTTON_A','press');await apply(trigger.commands);
   const placed=flows.placeFlow(doc,main());await apply(placed.commands);await apply(flows.updateFlowDefinition(main(),placed.id,flows.checkFlow(flows.definitionFor(doc,main(),placed.id))));await apply(flows.attachFlow(main(),placed.id,flows.definitionFor(doc,main(),placed.id),trigger.id));
   const variable=flows.createVariable(doc,'steps',0);await apply([...variable.commands,...flows.setArguments(main(),placed.id,{value:{variable_scope:'package',variable_ref:variable.id},limit:1})]);
   const wires=[{routeId:trigger.id,flowId:placed.id,output:'out'},{routeId:trigger.id,flowId:placed.id,output:'blocked'}];let layout={version:1,scenes:{main:{machines:{},states:{}}},goToDrafts:{main:{draft_goto_1:{name:'Leave',position:{x:800,y:200}}}}};
   for(const wire of wires){await apply(pending.unfinishGoToSource(main(),wire));layout=pending.connectPendingGoTo(layout,'main','draft_goto_1',wire);}
   check(wires.every(w=>pending.pendingGoToActive(main(),w)),'public flow Out and Blocked remain genuinely unfinished before destination selection');
   check((main().scene_exits??[]).length===0&&!main().machine_logic.routes.some(r=>r.response.nodes.some(n=>n.scene_exit_ref||n.target_scene)),'no fabricated runtime exit, target or replacement State');
   await r.rpc('project.save',{project_revision:doc.project_revision});const archive=await r.transport('project.export',{root}),packed=saveArchive(fromBase64(archive.data_base64),layout),opened=await openArchive(packed);const imported=await fresh.transport('project.import',{data_base64:toBase64(opened.archive)}),reopened=await fresh.rpc('project.load',{path:imported.root});
   check(opened.layout.goToDrafts.main.draft_goto_1.connections.length===2&&wires.every(w=>pending.pendingGoToActive(reopened.document.scenes[0],w)),'public Save/fresh worker reopen retains unfinished flow continuations and editor wires');
   let refused=false;try{await r.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});}catch{refused=true;}check(refused,'strict Run refuses the explicitly unfinished execution paths');
   await apply([{kind:'scene.add',display_name:'Garden',scene_schema_version:2}]);const garden=doc.document.scenes[1].scene_id;await apply([{kind:'state.add',scene_id:garden,state:{state_id:'start',display_name:'Arrival',object_overrides:[]}},{kind:'scene.machine.set',scene_id:garden,machine:{machine_id:'garden',display_name:'Garden',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}}]);
   await apply([exits.createSceneExit(doc,'main',garden)]);const exit=exits.sceneExits(main())[0].scene_exit_id;await apply(pending.finishPendingGoTo(main(),layout.goToDrafts.main.draft_goto_1,exit));
   const response=main().machine_logic.routes.find(r=>r.route_id===trigger.id).response,call=response.nodes.find(n=>n.kind==='call');check(['out','blocked'].every(output=>response.nodes.some(n=>n.node_id===call.continuations[output]&&n.scene_exit_ref===exit&&n.target_scene===garden)),'one public batch configures both continuations without overwriting either');
   for(const initial of [0,1]){const v=doc.document.project.package_variables.find(v=>v.variable_id===variable.id);await apply([{kind:'package_variable.update',variable:{...v,initial}}]);let snapshot=await r.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});snapshot=await r.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:snapshot.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});check(snapshot.scene.scene_id===garden,'actual '+(initial===1?'Out':'Blocked')+' follows the configured Scene continuation');}
   await apply([{kind:'scene.delete',scene_id:garden}]);const second=model.addTrigger(main(),'start','BUTTON_B','press');await apply(second.commands);await apply([exits.bindSceneExit(main(),second.id,exit)]);check(main().machine_logic.routes.find(route=>route.route_id===second.id).response.nodes.some(n=>n.scene_exit_ref===exit&&n.target_scene===garden),'new input can connect to an existing Go to Scene whose destination was deleted');
   return {passed:true,checks};
  }finally{r.close();fresh.close();}
 })()`);
 assert.equal(result.passed,true);fs.writeFileSync('dist-test/browser/goto-unfinished-worker.json',JSON.stringify(result,null,2));console.log('PASS wire-before-config callable worker ('+result.checks.length+' checks)');
};
