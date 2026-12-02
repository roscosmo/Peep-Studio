import {debugInspection,debugValueText} from '../browser/src/DebugInspector';
import {BrowserRuntime,fromBase64,toBase64} from '../browser/src/runtime';
import {PreviewHost} from '../browser/src/preview';
import * as model from '../browser/src/model';
import * as behavior from '../browser/src/behaviorAuthoring';
import {attachMap,relativeResource} from '../browser/src/mapAuthoring';
import {setGroup,groupMemberChange} from '../browser/src/gameplayGroups';
import {bindProperty} from '../browser/src/objectProperties';
import {debugActionFeedback} from '../browser/src/debugPresentation';
import {debugSource,debugExecutionLabel,type DebugCheckpoint} from '../browser/src/debugger';
import {saveArchive} from '../browser/src/projectArchive';
import {emptyLayout} from '../browser/src/layout';

export async function debuggerGroupCheck(){
 const r=new BrowserRuntime(),h=new PreviewHost(r),checks:string[]=[];
 const check=(value:unknown,label:string)=>{if(!value)throw Error(label);checks.push(label);};
 try{
  await r.initialize();const {root}=await r.transport('project.allocate');
  let d=await r.rpc<model.DocumentResult>('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const scene=()=>d.document.scenes[0],view=()=>behavior.behaviorScene(scene());
  const apply=async(commands:model.Command[])=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:behavior.translateBehaviorCommands(scene(),commands)});
  await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy',display_name:'Enemy',position:{x:2,y:2}},{kind:'map.create',asset_id:'world',width:8,height:8,tile_width:16,tile_height:16}]);
  const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;canvas.getContext('2d')!.fillRect(0,0,16,16);
  await r.transport('file.write',{root,path:'imports/tile.png',data_base64:canvas.toDataURL('image/png').split(',')[1]});
  await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[{firstgid:1,name:'Tile',image:relativeResource(d.document.map_assets[0].source_path,'imports/tile.png'),imagewidth:16,imageheight:16,tilewidth:16,tileheight:16,columns:1,tilecount:1}]}]);
  await apply([attachMap(scene(),d.document.map_assets[0])]);
  const attached=behavior.attachBehavior(scene(),'enemy');await apply(attached.commands);
  const state=model.createState(view(),behavior.behaviorKey(attached.id,'self'),{x:800,y:300});await apply(state.commands);
  await apply(behavior.addBehaviorInput(scene(),attached.id,behavior.behaviorSelection(scene(),state.id)!.id,'','Take turn'));
  const routeId=behavior.behaviors(scene()).behaviors[0].machine_logic.routes[0].route_id;
  await apply([model.connectRoute(view(),behavior.behaviorKey(attached.id,routeId),state.id),{kind:'scene.machine.set_entry',scene_id:'main',machine_id:behavior.behaviorKey(attached.id,'self'),state_id:state.id}]);
  const instance=behavior.behaviors(scene()).instances[0];
  await apply([setGroup(scene(),{group_id:'enemies',display_name:'Enemies',input_ref:'input_1',members:[{entity_ref:'enemy',instance_ref:instance.instance_id}]})]);
  await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy2',display_name:'Enemy 2',position:{x:3,y:2}}]);await apply(behavior.attachBehavior(scene(),'enemy2',attached.id).commands);
  const second=behavior.behaviors(scene()).instances[1];await apply(groupMemberChange(scene(),'enemies',second.entity.owner_id));
  await apply(['enemy','enemy2'].map(entity_id=>({kind:'scene.entity.set',scene_id:'main',entity_id,changes:{properties:[{name:'Health',type:'int',value:0}]}})));
  await apply(bindProperty(scene(),behavior.behaviorKey(attached.id,routeId),'Health'));
  await apply(behavior.changeBehavior(scene(),attached.id,b=>{
   b.interface.outputs.push('acted');b.machine_logic.events.push({event_id:'acted',display_name:'Acted'});
   const response=b.machine_logic.routes[0].response!;response.nodes.push({node_id:'changes',kind:'actions',actions:[{kind:'property.set',property_ref:'Health',value:2},{kind:'property.add',property_ref:'Health',value:3},{kind:'emit_output',event_ref:'acted'}],next:response.root});response.root='changes';
  }));
  const trigger=model.addTrigger(scene(),'start','BUTTON_A','press');await apply(trigger.commands);
  const route=scene().machine_logic.routes.find(v=>v.route_id===trigger.id)!;
  await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'dispatch',nodes:[{node_id:'dispatch',kind:'group',group_ref:'enemies',next:'done'},{node_id:'done',kind:'return',target_state:'start'}]}}}]);
  if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));await h.start(d,'main','logic');await h.stepDebug('run');await h.debugInput('BUTTON_A',true,undefined);
  const trace:DebugCheckpoint[]=[];
  for(let i=0;i<60&&h.snapshot?.debugger?.next;i++){trace.push(h.snapshot.debugger.next);await h.stepDebug('logic');const action=h.snapshot?.debugger?.executed.at(-1)?.action as {kind?:string}|undefined;if(action?.kind==='property.add'){check(debugActionFeedback(d,h.snapshot)==='Health = 5','property feedback uses the actual instance result');const view=debugInspection(d,h.snapshot!);check(view.instances.length===2,'debug inspector includes both shared behaviour instances');const semanticDoc=structuredClone(d),semanticPreview=structuredClone(h.snapshot!);behavior.behaviors(semanticDoc.document.scenes[0]).behaviors[0].properties.push({name:'Heading',owner:'self',field:'property',semantic:'facing'});semanticPreview.instances![0].properties.Heading=0;const heading=debugInspection(semanticDoc,semanticPreview).instances[0].properties.find(p=>p.id==='Heading')!;check(debugValueText(heading,heading.committed)==='Left','semantic facing binding displays direction even with a custom property name');const position=view.instances[0].properties.find(p=>p.id==='x')!;check(debugValueText(position,position.committed)==='2','behaviour position is displayed in cells');const values=view.instances.find(v=>v.id===h.snapshot!.debugger!.executed.at(-1)!.instance_id)!.properties.find(p=>p.id==='Health')!;check(values.committed===0&&values.pending===5,'debug inspector separates committed instance property from actual step result');check(debugValueText(values,0)==='0','ordinary integer properties are not mistaken for Facing');}}
  check(!h.snapshot?.debugger?.next,'group stepping settles');
  const executed=h.snapshot!.debugger!.executed;
  const group=executed.filter(n=>n.kind==='group');
  check(group.some(n=>n.operation==='begin')&&group.some(n=>n.operation==='complete'),'group begin and completion are observable');
  const members=group.filter(n=>n.operation==='member');check(members.length===2&&members[0].instance_ref===instance.instance_id&&members[1].instance_ref===second.instance_id,'group members follow authored order');
  const firstEnd=executed.findIndex(n=>n.kind==='group'&&n.operation==='member_complete'&&n.instance_ref===instance.instance_id);
  const secondStart=executed.findIndex(n=>n.kind==='group'&&n.operation==='member'&&n.instance_ref===second.instance_id);
  const complete=executed.findIndex(n=>n.kind==='group'&&n.operation==='complete'),senderEnd=executed.findIndex(n=>n.kind==='terminal'&&!n.instance_id&&n.route_id===trigger.id);
  check(firstEnd>=0&&firstEnd<secondStart&&complete<senderEnd,'members finish before the sender returns to its State');
  for(const member of [instance,second]){
   const nested=trace.find(n=>n.instance_id===member.instance_id&&n.kind==='handler');
   check(!!nested&&debugSource(d,nested)?.routeId===behavior.behaviorKey(attached.id,routeId),'member checkpoint resolves to shared behaviour canvas');
   check(!!nested&&debugExecutionLabel(d,nested).includes(member===instance?'Enemy ·':'Enemy 2 ·'),'shared behaviour identifies the executing member');
  }
  check(debugExecutionLabel(d,{...members[0],eligible:false}).startsWith('Skip Enemy'),'ineligible member is explicitly labelled skipped');
  await h.stop();
  await apply(behavior.addBehaviorInput(scene(),attached.id,behavior.behaviors(scene()).behaviors[0].states[0].state_id,'','Receive value'));
  const typedEvent=behavior.behaviors(scene()).behaviors[0].interface.inputs.at(-1)!;
  await apply(bindProperty(scene(),behavior.behaviorKey(attached.id,routeId),'Health'));
  await apply(behavior.changeBehavior(scene(),attached.id,b=>{(b.interface.input_arguments??={})[typedEvent]={Amount:'int32'};const r=b.machine_logic.routes.find(r=>r.event_ref===typedEvent)!;r.response={root:'receive',nodes:[{node_id:'receive',kind:'input.apply',argument_ref:'Amount',property_ref:'Health',operation:'set',next:'end'},{node_id:'end',kind:'return',target_state:r.from_states[0]}]};}));
  const typedTrigger=model.addTrigger(scene(),'start','BUTTON_B','press');await apply(typedTrigger.commands);const typedRoute=scene().machine_logic.routes.find(r=>r.route_id===typedTrigger.id)!;
  await apply([{kind:'scene.response.set',scene_id:'main',route:{...typedRoute,response:{root:'send',nodes:[{node_id:'send',kind:'send_input',instance_ref:instance.instance_id,event_ref:typedEvent,arguments:{Amount:7},next:'end'},{node_id:'end',kind:'return',target_state:'start'}]}}}]);
  if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));await h.start(d,'main','logic');await h.stepDebug('run');await h.debugInput('BUTTON_B',true,undefined);let sawSend=false,sawApply=false;
  for(let i=0;i<30&&h.snapshot?.debugger?.next;i++){await h.stepDebug('logic');const result=debugActionFeedback(d,h.snapshot);sawSend||=result==='Queued '+typedEvent;sawApply||=result==='Health = 7';}
  check(sawSend&&sawApply,'typed sends and input.apply show their results at their own checkpoints');
  await h.stop();await r.rpc('project.save',{project_revision:d.project_revision});const exported=await r.transport('project.export',{root});
  return {checks,trace,archive:toBase64(saveArchive(fromBase64(exported.data_base64),emptyLayout()))};
 }finally{await h.stop();r.close();}
}
