'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
// Public worker integration checks; no Studio GUI or user project is used here.
module.exports=async function(win){
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {BrowserRuntime,model,sceneExits:exits}=await import('/test-host.mjs');
  const runtime=new BrowserRuntime(),fresh=new BrowserRuntime(),checks=[];
  const check=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
  let doc,root;const apply=async commands=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
  const history=async operation=>doc=await runtime.rpc('project.'+operation,{project_revision:doc.project_revision});
  const scene=id=>doc.document.scenes.find(s=>s.scene_id===id);
  const issueList=result=>[...(result.execution_issues??[]),...(result.target_issues??[])];
  const openSaved=async()=>{await runtime.rpc('project.save',{project_revision:doc.project_revision});const saved=await runtime.transport('project.export',{root});const imported=await fresh.transport('project.import',{data_base64:saved.data_base64});return fresh.rpc('project.load',{path:imported.root});};
  try{
   const hello=await runtime.initialize();await fresh.initialize();
   check(hello.service_api_version===${require('../browser/runtime-release.json').api},'pinned worker API matches');
   check(hello.authoring_foundation.scene_lifecycle.commands.includes('scene.delete')&&hello.authoring_foundation.scene_lifecycle.undo_redo,'Scene deletion/history discovery');
   check(hello.scene_thumbnails.scene_filter.field==='scene_id'&&hello.scene_thumbnails.live_preview==='preserved','targeted entry preview discovery');
   const received=hello.targeted_inputs.received_comparisons,callables=hello.execution_semantics.contracts.terminal_order_v1.callable_flows;
   check(received.response_program_revision===12&&received.bounded_variable_writes==='saturate_to_declared_minimum_and_maximum','received comparison and bounded saturation discovery');
   check(callables.types.includes('visual')&&callables.types.includes('facing')&&callables.value_arguments.includes('current_received_argument')&&!callables.dynamic_event_payload_forwarding,'typed received/callable binding discovery');
   ({root}=await runtime.transport('project.allocate'));doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
   const add=async name=>{const before=new Set(doc.document.scenes.map(s=>s.scene_id));await apply([{kind:'scene.add',display_name:name,scene_schema_version:2}]);return doc.document.scenes.find(s=>!before.has(s.scene_id)).scene_id;};
   const foundation=async id=>apply([{kind:'state.add',scene_id:id,state:{state_id:'start',display_name:'Start',object_overrides:[]}},{kind:'scene.machine.set',scene_id:id,machine:{machine_id:'main',display_name:'Main',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}}]);
   const garden=await add('Garden');await foundation(garden);const unrelated=await add('Unrelated');await foundation(unrelated);
   await apply([exits.createSceneExit(doc,'main',garden)]);const exit=exits.sceneExits(scene('main'))[0].scene_exit_id;
   const trigger=model.addTrigger(scene('main'),'start','BUTTON_A','press');await apply(trigger.commands);await apply([exits.bindSceneExit(scene('main'),trigger.id,exit)]);
   const live=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});
   const thumb=()=>runtime.rpc('project.scene_thumbnails',{project_revision:doc.project_revision,scene_id:'main'});
   const first=await thumb(),identity=first.thumbnails[0].dependency.identity;
   check(first.selection.mode==='single_scene_entry'&&first.thumbnails.length===1&&first.thumbnails[0].scene_id==='main','filtered preview returns exactly requested Scene');
   check(first.selection.compiled_scene_ids.includes(garden)&&!first.selection.compiled_scene_ids.includes(unrelated),'thumbnail dependency closure includes Go to Scene and excludes unrelated Scene');
   check(first.live_preview_preserved===true&&first.preview_revision===live.preview_revision,'thumbnail preserves live preview revision');
   await apply([{kind:'scene.rename',scene_id:unrelated,display_name:'Unrelated renamed'}]);
   check((await thumb()).thumbnails[0].dependency.identity===identity,'unrelated Scene edit preserves dependency identity');
   await apply([model.positionCommand(scene('main'),'start',{x:450,y:250})]);
   check((await thumb()).thumbnails[0].dependency.identity===identity,'editor layout preserves dependency identity');
   const unfinished=await add('Unfinished unrelated');
   check((await thumb()).thumbnails[0].dependency.identity===identity,'unrelated unfinished Scene does not block targeted thumbnail');
   let rejected=false;try{await runtime.rpc('project.scene_thumbnails',{project_revision:doc.project_revision,scene_id:'missing_scene'});}catch{rejected=true;}
   check(rejected,'unknown thumbnail Scene rejects instead of falling back');
   const continued=await runtime.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:live.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
   check(continued.scene.scene_id===garden,'original live preview continues through Scene transition after thumbnail work');
   await apply([{kind:'map.create',asset_id:'independent_map',width:8,height:6,tile_width:16,tile_height:16}]);
   const before=JSON.stringify(doc.document),revision=doc.project_revision;
   rejected=false;try{await apply([{kind:'scene.delete',scene_id:garden},{kind:'scene.rename',scene_id:'missing_scene',display_name:'Invalid'}]);}catch{rejected=true;}
   check(rejected&&doc.project_revision===revision,'failed deletion batch rejects atomically');
   await apply([{kind:'scene.rename',scene_id:unrelated,display_name:'Unrelated renamed'}]);check(JSON.stringify(doc.document)===before,'failed deletion batch leaves source and usable revision unchanged');
   const original=JSON.stringify(doc.document),incoming=JSON.stringify({exits:scene('main').scene_exits,routes:scene('main').machine_logic.routes});
   await apply([{kind:'scene.delete',scene_id:garden}]);
   check(!scene(garden)&&doc.document.map_assets.length===1,'Scene deletion preserves independent map asset');
   check(JSON.stringify({exits:scene('main').scene_exits,routes:scene('main').machine_logic.routes})===incoming,'incoming Scene references remain authored without retargeting');
   check(issueList(doc).some(i=>i.code==='AUTHORING_REFERENCE_UNRESOLVED'&&i.path.includes('main')),'deleted destination reports unresolved reference with authored Scene path');
   await history('undo');check(JSON.stringify(doc.document)===original,'deletion undo restores exact source and stable identities');
   await history('redo');check(!scene(garden),'deletion redo removes same Scene');
   const reopened=await openSaved();check(!reopened.document.scenes.some(s=>s.scene_id===garden)&&issueList(reopened).some(i=>i.code==='AUTHORING_REFERENCE_UNRESOLVED'),'deleted target and diagnosed incoming references survive fresh-worker Save/reopen');
   for(const operation of ['project.preview_reset','project.build_package']){rejected=false;try{await runtime.rpc(operation,{project_revision:doc.project_revision,...(operation==='project.preview_reset'?{scene_id:'main'}:{})});}catch{rejected=true;}check(rejected,operation+' refuses unresolved source');}
   await apply([{kind:'scene.delete',scene_id:'main'}]);check(doc.document.project.entry_scene===null&&!scene('main'),'entry Scene deletion clears entry without replacement');
   const remaining=doc.document.scenes.map(s=>s.scene_id);await apply(remaining.map(scene_id=>({kind:'scene.delete',scene_id})));
   check(doc.document.scenes.length===0&&doc.document.project.entry_scene===null&&doc.document.map_assets.length===1,'last Scene deletion leaves empty project and independent assets');
   await history('undo');check(doc.document.scenes.length===remaining.length,'empty-project deletion undo restores remaining Scenes');await history('redo');
   const empty=await openSaved();check(empty.document.scenes.length===0&&empty.document.project.entry_scene===null&&empty.document.map_assets.length===1,'empty project and independent map persist through fresh-worker Save/reopen');
   return {passed:true,api:hello.service_api_version,checks,thumbnail:{identity,selection:first.selection,dependency:first.thumbnails[0].dependency},unresolvedIssues:issueList(reopened)};
  }finally{runtime.close();fresh.close();}
 })()`);
 assert.equal(result.passed,true);fs.writeFileSync('dist-test/browser/api157-integration.json',JSON.stringify(result,null,2));console.log('PASS API157 public integration ('+result.checks.length+' checks)');
};
