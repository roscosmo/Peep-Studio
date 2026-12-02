import {BrowserRuntime,PublicError,toBase64} from '../browser/src/runtime';
import {audioImportCommands,pcmWave} from '../browser/src/audioAuthoring';
import {publishOrdinaryFlows} from '../browser/src/ordinaryFlows';
import {objectFacing} from '../browser/src/facingAuthoring';
import type {DocumentResult} from '../browser/src/model';
import pin from '../browser/runtime-release.json';

/** Public-worker audit only. Never rewrites the user's project or runtime. */
export async function actionOrderAudit(archive:string){
 const runtime=new BrowserRuntime(),results:any[]=[];
 let snapshot:any;
 const failure=(error:unknown)=>error instanceof PublicError?{code:error.code,message:error.message,details:error.details}:{message:String(error)};
 try{
  const hello=await runtime.initialize();
  const {root}=await runtime.transport('project.import',{data_base64:archive});
  let doc=await runtime.rpc<DocumentResult>('project.load',{path:root});
  const apply=async(commands:any[])=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
  await runtime.transport('file.write',{root,path:'imports/order-silence.wav',data_base64:toBase64(pcmWave(new Float32Array(160),16000))});
  await apply([...audioImportCommands(doc,'audit_sfx','imports/order-silence.wav','Silent audit cue',hello.state_scene_audio),{kind:'package_variable.add',variable:{variable_id:'audit_order',value_type:'int32',initial:0,minimum:0,maximum:100}}]);
  // Down from the initial cell is clear; down after moving one cell is blocked.
  await apply([{kind:'map.paint',asset_id:'world',layer_id:3,cells:[{x:2,y:4,tile:1}]}]);
  const scene=doc.document.scenes[0],base=structuredClone(scene.machine_logic);
  base.destinations=[...(base.destinations??[]) as any[],{destination_id:'audit_down',entity_ref:'player',cell:{kind:'adjacent',direction:'down'},include_actors:false}];
  const trigger=scene.input_actions.find(a=>a.logical_source==='BUTTON_A')!.action_id;
  const route=base.routes.find(r=>r.event_ref===trigger)!;
  base.events.push({event_id:'audit_enemy_turn',display_name:'Enemy turn'});
  base.machines[0].variable_writes.push({scope:'package',variable_ref:'audit_order'});
  base.routes.push({route_id:'audit_receiver',machine_ref:'main',event_ref:'audit_enemy_turn',from_states:['start'],response:{root:'received',nodes:[{node_id:'received',kind:'actions',actions:[{kind:'set_variable',variable_scope:'package',variable_ref:'audit_order',operation:'add',value:10}],next:'end'},{node_id:'end',kind:'return',target_state:'start'}]}});
  const actions:Record<string,any>={
   M:{kind:'destination.move',destination_ref:'audit_down'},F:{kind:'facing.set',reference_ref:objectFacing(scene,'player')!.reference_id,direction:'down'},
   S:{kind:'play_sfx',cue_ref:'audit_sfx'},E:{kind:'send_event',machine_ref:'main',event_ref:'audit_enemy_turn'},
   W:{kind:'world.add',reference_ref:'player.y',value:16},
   A:{kind:'set_variable',variable_scope:'package',variable_ref:'audit_order',operation:'assign',value:1},
   B:{kind:'set_variable',variable_scope:'package',variable_ref:'audit_order',operation:'add',value:2},
  };
  const permutations=(s:string):string[]=>s.length?s.split('').flatMap((c,i)=>permutations(s.slice(0,i)+s.slice(i+1)).map(rest=>c+rest)):[''];
  const sequences=[...permutations('MFSE').map(s=>'C'+s),'FCMSE','MF CSE'.replaceAll(' ',''),'FMCSE','MCFSE','MFSE','CMM','CMCM','CHM','HCM','CAM','CWM','CWCM','WFC','CFW','AB','BA','CAE','CEA'];
  for(const context of ['ordinary_response','response_local_flow'])for(const sequence of sequences){
   if(snapshot?.debugger){await runtime.rpc('project.preview_debug',{project_revision:snapshot.project_revision,preview_revision:snapshot.preview_revision,debug_revision:snapshot.debugger.debug_revision,command:'stop'});snapshot=null;}
   const graph=structuredClone(base),target=graph.routes.find(r=>r.route_id===route.route_id)!;
   const nodes:any[]=sequence.split('').map((token,index)=>{
    const next=index===sequence.length-1?'end':`op_${index+1}`;
    return token==='C'?{node_id:`op_${index}`,kind:'decision',label:'Clear Down?',condition:{kind:'destination.clear',destination_ref:'audit_down'},when_true:{label:'Clear',next},when_false:{label:'Blocked',next:'end'}}:
     token==='H'?{node_id:`op_${index}`,kind:'call',flowchart_ref:'audit_helper',arguments:{},continuations:{out:next}}:
     {node_id:`op_${index}`,kind:'actions',actions:[structuredClone(actions[token])],next};
   });
   nodes.push({node_id:'end',kind:'return',target_state:'start'});
   graph.flowcharts=[{flowchart_id:'audit_helper',display_name:'No-op helper',parameters:[],outputs:[{output_id:'out',label:'Out'}],root:'return',nodes:[{node_id:'return',kind:'return',output_ref:'out'}]}];
   target.response={root:'op_0',nodes};
   if(context==='response_local_flow'){
    graph.flowcharts.push({flowchart_id:'audit_local',display_name:'Audit local flow',parameters:[],outputs:[{output_id:'out',label:'Out'}],root:'op_0',nodes:nodes.map(n=>n.node_id==='end'?{node_id:'end',kind:'return',output_ref:'out'}:n),layout:{responseLocal:true}});
    target.response={root:'call_local',nodes:[{node_id:'call_local',kind:'call',flowchart_ref:'audit_local',arguments:{},continuations:{out:'end'}},{node_id:'end',kind:'return',target_state:'start'}]};
   }
   const published=publishOrdinaryFlows(graph).graph;
   const result:any={context,sequence,requestedGraph:graph,publishedGraph:published,request:{operation:'project.apply_commands',params:{project_revision:doc.project_revision,commands:[{kind:'scene.machines.set',scene_id:'main',machine_logic:published}]}}};results.push(result);
   try{
    await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:published}]);result.authoring='accepted';result.executionIssues=doc.execution_issues??[];
   }catch(error){result.authoring=failure(error);continue;}
   try{await runtime.rpc('project.audio_audition',{project_revision:doc.project_revision,cue_id:'audit_sfx',scope_host:{version:1}});result.audioPreparation='accepted';}catch(error){result.audioPreparation=failure(error);}
   try{
    snapshot=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main',debug_mode:'logic'});
    const debug=async(params:Record<string,unknown>)=>snapshot=await runtime.rpc('project.preview_debug',{project_revision:snapshot.project_revision,preview_revision:snapshot.preview_revision,debug_revision:snapshot.debugger.debug_revision,...params});
    await debug({command:'continue'});await debug({command:'input',logical_source:'BUTTON_A',event_kind:'press'});
    for(let i=0;snapshot.debugger.next&&i<120;i++)await debug({command:'step',mode:'logic'});
    if(snapshot.debugger.next)throw Error('Audit exceeded 120 checkpoints');
    result.preview='accepted';result.trace=snapshot.debugger.executed;
    result.executedActions=result.trace.filter((s:any)=>s.kind==='action'&&s.route_id===route.route_id).map((s:any)=>s.action);
    result.committed=snapshot.debugger.committed;result.playerVisual=snapshot.objects.find((o:any)=>o.object_id==='object_1')?.effective;
    const checks=result.trace.filter((s:any)=>s.kind==='decision').map((s:any)=>({node:s.node_id,result:s.result,selected_port:s.selected_port,operands:s.operands}));result.checks=checks;
    const requested=sequence.split('').filter(t=>!!actions[t]).map(t=>actions[t]);
    const actual=result.executedActions;
    result.actionOrderPreserved=actual.every((a:any,i:number)=>JSON.stringify(a)===JSON.stringify(requested[i]));
    if(!result.actionOrderPreserved)throw Error('Executed actions differ from the authored order');
   }catch(error){result.preview=failure(error);}
  }
  return {runtime:pin,fixture:{scene:'main',pauseMenu:false,execution_semantics:'terminal_order_v1',target:doc.document.project.selected_target_profile,initial_cell:{x:2,y:2},blocked_cell:{x:2,y:4},destination:{kind:'adjacent',direction:'down',include_actors:false}},tokens:{C:'Clear Down?',M:'Move to checked Down cell',F:'Set Facing Down',S:'Play SFX (silent fixture)',E:'Send Enemy Turn',W:'Add 16 pixels to player Y',A:'Assign variable 1',B:'Add variable 2',H:'Call no-op helper'},results};
 }finally{runtime.close();}
}
