import {movementGraphView,movementFlowView} from './movementEditing';
import {continuationNext} from './continuations';
import {restoreOrdinaryFlows,type OrdinaryFlows} from './ordinaryFlows';
import {projectConditionBindings} from './flowConditionProjection';
import {overlayFlowNodes,projectFlowNodes,type FlowNodeDrafts} from './flowWorkspace';
import {graphCommand,type Command,type Logic,type Route,type Scene,type State,type DocumentResult,type FlowDefinition} from './model';
import {sceneEditingView} from './sceneAuthoring';

/** Editor source, not a package format or a second executor. Only attached
 * material is submitted to PeepOS, which remains the validator/executor. */
export type LogicWorkspace={detachedMapLogic?:Logic;detachedMapBinding?:import('./mapAuthoring').MapBinding;detachedSources?:Record<string,string[]>;ordinaryFlows?:OrdinaryFlows;flowNodes?:FlowNodeDrafts;states:State[];routes:Route[];inputs:Scene['input_actions'];managed:string[];flows?:FlowDefinition[];links?:NonNullable<Logic['flowchart_links']>;managedFlows?:string[];actions?:Record<string,import('./stagedActions').StagedAction>};
export const WORKSPACE_MACHINE='studio.workspace';
export const emptyWorkspace=():LogicWorkspace=>({states:[],routes:[],inputs:[],managed:[]});
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const id=(value:unknown):value is string=>typeof value==='string'&&/^[a-z][a-z0-9_.-]{0,63}$/.test(value)&&value!=='__proto__';
export function readLogicWorkspace(value:unknown):LogicWorkspace{
 const w=value as LogicWorkspace;
 if(!w||typeof w!=='object'||!(['states','routes','inputs','managed'] as const).every(k=>Array.isArray(w[k])&&w[k].length<=4096)||JSON.stringify(w).length>2097152)throw Error('Invalid saved Logic workspace.');
 if(w.states.some(s=>!s||!id(s.state_id)||typeof s.display_name!=='string'||s.display_name.length>96||!Array.isArray(s.object_overrides))||w.routes.some(r=>!r||!id(r.route_id)||!id(r.machine_ref)||!id(r.event_ref)||!Array.isArray(r.from_states)||!r.from_states.every(id)||!r.response||typeof r.response.root!=='string'||!Array.isArray(r.response.nodes))||w.inputs.some(i=>!i||!id(i.action_id)||typeof i.logical_source!=='string')||!w.managed.every(id))throw Error('Invalid saved Logic workspace content.');
 if(w.detachedMapBinding&&(!id(w.detachedMapBinding.asset_ref)||!Array.isArray(w.detachedMapBinding.occupancy)))throw Error('Invalid retained map binding.');
 if(w.detachedMapLogic&&(!Array.isArray(w.detachedMapLogic.machines)||!Array.isArray(w.detachedMapLogic.routes)||w.detachedMapLogic.model!=='scene_machines_v1'))throw Error('Invalid retained map logic.');
 if(w.flows!==undefined&&(!Array.isArray(w.flows)||w.flows.length>4096||w.flows.some(f=>!f||!id(f.flowchart_id)||!Array.isArray(f.nodes)||!Array.isArray(f.parameters)||!Array.isArray(f.outputs)||typeof f.root!=='string')))throw Error('Invalid staged flowchart.');
 if(w.managedFlows!==undefined&&(!Array.isArray(w.managedFlows)||w.managedFlows.length>4096||!w.managedFlows.every(id)))throw Error('Invalid staged flowchart identities.');
 if(w.links!==undefined&&(!Array.isArray(w.links)||w.links.length>4096||w.links.some(l=>!l||!id(l.flowchart_id)||!id(l.definition_ref))))throw Error('Invalid staged flowchart links.');
 if(w.actions!==undefined&&(!w.actions||typeof w.actions!=='object'||Array.isArray(w.actions)||Object.keys(w.actions).length>4096||Object.entries(w.actions).some(([key,a])=>!id(key)||!a?.value||typeof a.value.kind!=='string'||(a.context!==undefined&&a.context!=='typed_callable_flow')||(a.flowId!==undefined&&(typeof a.flowId!=='string'||!/^[a-z][a-z0-9_.-]{0,255}$/.test(a.flowId)||a.flowId==='__proto__'))||!a.position||![a.position.x,a.position.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=100000))))throw Error('Invalid staged actions.');
 if(w.detachedSources!==undefined&&(!w.detachedSources||typeof w.detachedSources!=='object'||Array.isArray(w.detachedSources)||Object.entries(w.detachedSources).some(([key,rows])=>!id(key)||!Array.isArray(rows)||rows.length>4096||!rows.every(id))))throw Error('Invalid detached transition origins.');
 if(w.ordinaryFlows!==undefined&&(!w.ordinaryFlows||typeof w.ordinaryFlows!=='object'||Array.isArray(w.ordinaryFlows)||Object.values(w.ordinaryFlows).some(r=>!r?.definition||!id(r.definition.flowchart_id)||!Array.isArray(r.definition.nodes)||!Array.isArray(r.calls)||r.calls.some(c=>!id(c.route)||!c.call||!id(c.call.node_id)||!Array.isArray(c.nodes)||!c.nodes.every(id)||!Array.isArray(c.publishedNodes)||!Number.isInteger(c.index)||c.index<0||!Array.isArray(c.incoming)||c.incoming.some(e=>!id(e.node)||typeof e.port!=='string')))))throw Error('Invalid response-local flowchart metadata.');
 if(w.flowNodes!==undefined&&(!w.flowNodes||typeof w.flowNodes!=='object'||Array.isArray(w.flowNodes)||Object.entries(w.flowNodes).some(([key,d])=>(!/^[a-z][a-z0-9_.-]{0,255}$/.test(key)||key==='__proto__')||!d||!Array.isArray(d.nodes)||d.nodes.length>4096||d.nodes.some(n=>!id(n.node_id)||typeof n.kind!=='string')||!Array.isArray(d.managed)||!d.managed.every(id)||(d.parameters!==undefined&&(!Array.isArray(d.parameters)||d.parameters.length>4096||d.parameters.some(p=>!p||!id(p.parameter_id)||typeof p.type!=='string')))||(d.layout!==undefined&&(!d.layout||typeof d.layout!=='object'||Array.isArray(d.layout))))))throw Error('Invalid staged flow nodes.');
 for(const d of Object.values(w.flowNodes??{})){
  if(d.outputs!==undefined&&(!Array.isArray(d.outputs)||d.outputs.length>4096||d.outputs.some(o=>!o||!id(o.output_id)||typeof o.label!=='string')))throw Error('Invalid staged flow outputs.');
  if(d.calls!==undefined&&(!Array.isArray(d.calls)||d.calls.length>4096||d.calls.some(c=>!c||!id(c.route)||!id(c.call)||!Array.isArray(c.nodes)||c.nodes.length>4096||c.nodes.some(n=>!n||!id(n.node_id)||typeof n.kind!=='string')||!c.continuations||typeof c.continuations!=='object'||Array.isArray(c.continuations)||Object.entries(c.continuations).some(([key,value])=>!id(key)||!id(continuationNext(value))||(typeof value==='object'&&value!==null&&Object.hasOwn(value,'bindings')&&(!(value as any).bindings||typeof (value as any).bindings!=='object'||Array.isArray((value as any).bindings)||Object.entries((value as any).bindings).some(([k,v])=>!id(k)||!id(v))))))))throw Error('Invalid staged caller tails.');
 }
 for(const [rows,key]of [[w.states,'state_id'],[w.routes,'route_id'],[w.inputs,'action_id']] as const){const ids=rows.map(row=>(row as unknown as Record<string,string>)[key]);if(new Set(ids).size!==ids.length)throw Error('Duplicate saved Logic workspace identity.');}
 return structuredClone(w);
}
export function workspaceScene(source:Scene,workspace?:LogicWorkspace,definitions:FlowDefinition[]=[]):Scene{
 const scene=structuredClone(sceneEditingView(source));if(workspace?.detachedMapLogic)scene.machine_logic=structuredClone(workspace.detachedMapLogic);scene.machine_logic=movementGraphView(scene.machine_logic,definitions);if(!workspace)return scene;
 restoreOrdinaryFlows(scene.machine_logic,workspace.ordinaryFlows);
 const merge=<T,>(live:T[],draft:T[],key:(row:T)=>string)=>[...live,...draft.filter(d=>!live.some(s=>key(s)===key(d)))].map(row=>structuredClone(row));
 scene.states=merge(scene.states,workspace.states,s=>s.state_id);
 scene.input_actions=merge(scene.input_actions??[],workspace.inputs,i=>i.action_id);
 scene.machine_logic.routes=merge(scene.machine_logic.routes,workspace.routes,r=>r.route_id);
 if(workspace.flows?.length)scene.machine_logic.flowcharts=merge(scene.machine_logic.flowcharts??[],workspace.flows,f=>f.flowchart_id);
 if(workspace.links?.length)scene.machine_logic.flowchart_links=merge(scene.machine_logic.flowchart_links??[],workspace.links,f=>f.flowchart_id);
 overlayFlowNodes(scene,workspace.flowNodes);
 return scene;
}
export function workspaceDocument(doc:DocumentResult,workspaces?:Record<string,LogicWorkspace>):DocumentResult{return {...doc,document:{...doc.document,project:{...doc.document.project,flowchart_definitions:doc.document.project.flowchart_definitions?.map(movementFlowView)},scenes:doc.document.scenes.map(s=>workspaceScene(s,workspaces?.[s.scene_id],doc.document.project.flowchart_definitions))}};}
/** Reachable response nodes only. An old terminal behind `unconnected` is not a wire. */
export function connectedResponseNodes(route:Route){
 const nodes=route.response?.nodes??[],pending=[route.response?.root],seen=new Set<string>();
 while(pending.length){const key=pending.pop();if(!key||key==='unconnected'||seen.has(key))continue;const node=nodes.find(n=>n.node_id===key);if(!node)continue;seen.add(key);
  if(typeof node.next==='string')pending.push(node.next);
  for(const key of ['when_true','when_false','when_found','when_missing']){const edge=node[key] as {next?:string}|undefined;if(edge?.next)pending.push(edge.next);}
  if(node.kind==='call')pending.push(...Object.values(node.continuations as Record<string,unknown>??{}).map(continuationNext));
 }
 return nodes.filter(n=>seen.has(n.node_id));
}
/** Structural attachment, deliberately independent of runtime branch results. */
export function stateAttachments(scene:Scene,pins:Record<string,string>={}){
 const adjacent=new Map(scene.states.map(s=>[s.state_id,new Set<string>()]));
 for(const route of scene.machine_logic.routes){if(route.machine_ref.startsWith('behavior.'))continue;const targets=connectedResponseNodes(route).flatMap(n=>typeof n.target_state==='string'?[n.target_state]:[]);
  for(const from of route.from_states)for(const to of [...route.from_states,...targets])if(adjacent.has(from)&&adjacent.has(to)){adjacent.get(from)!.add(to);adjacent.get(to)!.add(from);}
 }
 const owners:Record<string,string>=Object.create(null);
 for(const machine of scene.machine_logic.machines){if(machine.machine_id.startsWith('behavior.'))continue;const anyTargets=scene.machine_logic.routes.filter(r=>r.machine_ref===machine.machine_id&&r.trigger_scope==='any').flatMap(r=>connectedResponseNodes(r).flatMap(n=>typeof n.target_state==='string'?[n.target_state]:[]));const pending=[...(machine.entry_state?[machine.entry_state]:[]),...Object.keys(pins).filter(s=>pins[s]===machine.machine_id),...anyTargets];
  while(pending.length){const state=pending.pop()!;if(!adjacent.has(state))continue;if(owners[state]){if(owners[state]!==machine.machine_id)throw Error('These States belong to different machines. Disconnect one machine before joining them.');continue;}owners[state]=machine.machine_id;pending.push(...adjacent.get(state)!);}
 }
 return owners;
}

/** Apply only Studio's structural edit vocabulary to an editor view. No runtime
 * behavior is evaluated here. Unknown operations remain public API commands. */
export function editWorkspaceView(before:Scene,commands:Command[]){
 const scene=structuredClone(before),forward:Command[]=[];
 for(const c of commands){
  if(c.scene_id!==undefined&&c.scene_id!==scene.scene_id){forward.push(c);continue;}
  switch(c.kind){
   case 'state.add': scene.states.push(structuredClone(c.state as State));break;
   case 'state.rename': {const state=scene.states.find(s=>s.state_id===c.state_id);if(!state)throw Error('This State no longer exists.');state.display_name=String(c.display_name);break;}
   case 'state.delete': scene.states=scene.states.filter(s=>s.state_id!==c.state_id);scene.machine_logic.machines=scene.machine_logic.machines.map(m=>({...m,states:m.states.filter(s=>s!==c.state_id),entry_state:m.entry_state===c.state_id?null:m.entry_state}));scene.machine_logic.routes=scene.machine_logic.routes.filter(r=>!r.from_states.includes(String(c.state_id)));break;
   case 'scene.machines.set': scene.machine_logic=structuredClone(c.machine_logic as Logic);break;
   case 'scene.response.set': {const route=structuredClone(c.route as Route),i=scene.machine_logic.routes.findIndex(r=>r.route_id===route.route_id);if(i<0)scene.machine_logic.routes.push(route);else scene.machine_logic.routes[i]=route;break;}
   case 'scene.response.remove': scene.machine_logic.routes=scene.machine_logic.routes.filter(r=>r.route_id!==c.route_id);break;
   case 'scene.machine.set_entry': {const machine=scene.machine_logic.machines.find(m=>m.machine_id===c.machine_id);if(!machine)throw Error('This machine no longer exists.');machine.entry_state=c.state_id as string|null;break;}
   case 'scene.machine.set': {const machine=structuredClone(c.machine as Logic['machines'][number]),i=scene.machine_logic.machines.findIndex(m=>m.machine_id===machine.machine_id);if(i<0)scene.machine_logic.machines.push(machine);else scene.machine_logic.machines[i]=machine;break;}
   case 'input_action.add': scene.input_actions.push(structuredClone(c.input_action as Scene['input_actions'][number]));break;
   case 'scene.flowchart.link': scene.machine_logic.flowchart_links=[...(scene.machine_logic.flowchart_links??[]).filter(l=>l.flowchart_id!==c.flowchart_id),{flowchart_id:String(c.flowchart_id),definition_ref:String(c.definition_ref)}];break;
   case 'scene.flowchart.unlink': scene.machine_logic.flowchart_links=scene.machine_logic.flowchart_links?.filter(l=>l.flowchart_id!==c.flowchart_id);break;
   default: forward.push(c);
  }
 }
 return {scene,forward};
}
export type WorkspaceEdit={projectedGraph?:Logic;commands:Command[];workspace:LogicWorkspace;scene:Scene;owners:Record<string,string>};
/** Produce one atomic public transaction plus its matching saved editor state.
 * The caller publishes neither side if PeepOS rejects the transaction. */
export function planWorkspaceEdit(source:Scene,workspace:LogicWorkspace|undefined,commands:Command[]):WorkspaceEdit{
 if(workspace?.detachedMapLogic){
  const full={...source,machine_logic:workspace.detachedMapLogic},prior={...workspace};delete prior.detachedMapLogic;
  const normalized=commands.flatMap(c=>{
   if(c.kind!=='scene.machine.remove')return [c];
   const machine=full.machine_logic.machines.find(m=>m.machine_id===c.machine_id),removed=new Set(machine?.states??[]);
   const graph={...full.machine_logic,machines:full.machine_logic.machines.filter(m=>m.machine_id!==c.machine_id),routes:full.machine_logic.routes.filter(r=>r.machine_ref!==c.machine_id)};
   return [{kind:'scene.machines.set',scene_id:source.scene_id,machine_logic:graph},...[...removed].map(state_id=>({kind:'state.delete',scene_id:source.scene_id,state_id}))];
  });
  const plan=planWorkspaceEdit(full,prior,normalized);
  return {...plan,projectedGraph:undefined,commands:plan.commands.filter(c=>c.kind!=='scene.machines.set'),workspace:{...plan.workspace,detachedMapLogic:structuredClone(plan.scene.machine_logic),detachedMapBinding:workspace.detachedMapBinding}};
 }

 // Public deletion deliberately preserves unresolved references. Do not replace
 // its lifecycle policy with editor graph cleanup.
 if(!workspace?.detachedMapBinding&&commands.length===1&&commands[0].kind==='state.delete'&&source.states.some(s=>s.state_id===commands[0].state_id))return {commands,workspace:structuredClone(workspace??emptyWorkspace()),scene:workspaceScene(source,workspace),owners:stateAttachments(sceneEditingView(source))};
 const before=workspaceScene(source,workspace),edited=editWorkspaceView(before,commands),scene=edited.scene,base=structuredClone(sceneEditingView(source));
 restoreOrdinaryFlows(base.machine_logic,workspace?.ordinaryFlows);
 const beforeOwners=stateAttachments(before),managed=new Set([...(workspace?.managed??[]),...Object.keys(beforeOwners),...scene.states.filter(s=>!base.states.some(b=>b.state_id===s.state_id)).map(s=>s.state_id)]);
 // Old unconnected source stays intact; it is never silently migrated on load.
 const pins=Object.fromEntries(base.machine_logic.machines.flatMap(m=>m.states.filter(s=>!managed.has(s)).map(s=>[s,m.machine_id])));
 const owners=stateAttachments(scene,pins),graph=structuredClone(scene.machine_logic);
 const attachedStates=scene.states.filter(s=>owners[s.state_id]||scene.machine_logic.machines.some(m=>m.machine_id.startsWith('behavior.')&&m.states.includes(s.state_id)));
 const stagedStates=scene.states.filter(s=>!attachedStates.includes(s));
 const detachedSources:Record<string,string[]>={};
 for(const route of scene.machine_logic.routes)if(!route.from_states.length){const prior=before.machine_logic.routes.find(r=>r.route_id===route.route_id);const origins=prior?.from_states.length?prior.from_states:workspace?.detachedSources?.[route.route_id];if(origins?.length)detachedSources[route.route_id]=[...origins];}
 const attachedRoutes:Route[]=[],stagedRoutes:Route[]=[];
 for(const r of scene.machine_logic.routes){
  if(r.machine_ref.startsWith('behavior.')){attachedRoutes.push(r);continue;}
  if((r.trigger_scope==='any'||(base.machine_logic.routes.some(b=>b.route_id===r.route_id)&&(r.from_states.length>0||!before.machine_logic.routes.find(b=>b.route_id===r.route_id)?.from_states.length)&&!r.from_states.some(id=>managed.has(id))))&&scene.machine_logic.machines.some(m=>m.machine_id===r.machine_ref)){attachedRoutes.push(r);continue;}
  const found=[...new Set(r.from_states.map(s=>owners[s]).filter(Boolean))];
  if(found.length>1)throw Error('This response spans different machines. Disconnect it before changing ownership.');
  if(!found.length){stagedRoutes.push({...r,machine_ref:WORKSPACE_MACHINE});continue;}
  if(r.from_states.some(s=>!owners[s]))throw Error('Connect all source States to the same machine first.');
  attachedRoutes.push({...r,machine_ref:found[0]});
 }
 graph.machines=graph.machines.map(m=>m.machine_id.startsWith('behavior.')?m:{...m,states:[...m.states.filter(id=>owners[id]===m.machine_id),...scene.states.filter(s=>owners[s.state_id]===m.machine_id&&!m.states.includes(s.state_id)).map(s=>s.state_id)]});
 graph.routes=attachedRoutes;
 const called=(routes:Route[])=>routes.flatMap(r=>connectedResponseNodes(r).filter(n=>n.kind==='call'&&typeof n.flowchart_ref==='string').map(n=>String(n.flowchart_ref)));
 const managedFlows=new Set([...(workspace?.managedFlows??[]),...called(base.machine_logic.routes),...(scene.machine_logic.flowcharts??[]).filter(f=>!base.machine_logic.flowcharts?.some(b=>b.flowchart_id===f.flowchart_id)).map(f=>f.flowchart_id),...(scene.machine_logic.flowchart_links??[]).filter(f=>!base.machine_logic.flowchart_links?.some(b=>b.flowchart_id===f.flowchart_id)).map(f=>f.flowchart_id)]);
 const liveFlows=new Set([...called(attachedRoutes),...[...scene.machine_logic.flowcharts??[],...scene.machine_logic.flowchart_links??[]].filter(f=>!managedFlows.has(f.flowchart_id)).map(f=>f.flowchart_id)]);
 // Definitions may call other definitions; retain their transitive dependencies.
 let grew=true;while(grew){grew=false;for(const f of scene.machine_logic.flowcharts??[])if(liveFlows.has(f.flowchart_id))for(const node of f.nodes)if(node.kind==='call'&&typeof node.flowchart_ref==='string'&&!liveFlows.has(node.flowchart_ref)){liveFlows.add(node.flowchart_ref);grew=true;}}
 for(const f of scene.machine_logic.flowcharts??[])if(!f.outputs.length||!f.nodes.length)liveFlows.delete(f.flowchart_id);
 const stagedFlows=(scene.machine_logic.flowcharts??[]).filter(f=>!liveFlows.has(f.flowchart_id));
 const stagedLinks=(scene.machine_logic.flowchart_links??[]).filter(f=>!liveFlows.has(f.flowchart_id));
 if(scene.machine_logic.flowcharts!==undefined){const live=scene.machine_logic.flowcharts.filter(f=>liveFlows.has(f.flowchart_id)).map(f=>structuredClone(f));if(live.length||base.machine_logic.flowcharts!==undefined)graph.flowcharts=live;else delete graph.flowcharts;}
 if(scene.machine_logic.flowchart_links!==undefined){const live=scene.machine_logic.flowchart_links.filter(f=>liveFlows.has(f.flowchart_id));if(live.length||base.machine_logic.flowchart_links!==undefined)graph.flowchart_links=live;else delete graph.flowchart_links;}
 const flowNodes=projectFlowNodes(base,scene,graph,workspace?.flowNodes);
 projectConditionBindings(base,scene,graph);
 const inputOwners:Record<string,string>=Object.create(null);
 for(const r of attachedRoutes)if(scene.input_actions.some(i=>i.action_id===r.event_ref)){
  if(inputOwners[r.event_ref]&&inputOwners[r.event_ref]!==r.machine_ref)throw Error('This input is already used by another machine. Choose a different input.');inputOwners[r.event_ref]=r.machine_ref;
 }
 // Preserve independent receivers; remove only bindings whose routes are staged.
 const stagedEvents=new Set(stagedRoutes.map(r=>r.event_ref));
 graph.input_receivers={...Object.fromEntries(Object.entries(graph.input_receivers).filter(([key])=>!stagedEvents.has(key))),...inputOwners};
 const liveInputs=scene.input_actions.filter(i=>(base.input_actions.some(b=>b.action_id===i.action_id)&&!stagedEvents.has(i.action_id))||attachedRoutes.some(r=>r.event_ref===i.action_id));
 const result:Command[]=[];
 for(const state of attachedStates){const previous=base.states.find(s=>s.state_id===state.state_id);if(!previous)result.push({kind:'state.add',scene_id:scene.scene_id,state});else if(previous.display_name!==state.display_name)result.push({kind:'state.rename',scene_id:scene.scene_id,state_id:state.state_id,display_name:state.display_name});}
 for(const input of liveInputs)if(!base.input_actions.some(i=>i.action_id===input.action_id))result.push({kind:'input_action.add',scene_id:scene.scene_id,input_action:input});
 if(!equal(graph,base.machine_logic))result.push(graphCommand(scene,graph));
 for(const state of base.states)if(!attachedStates.some(s=>s.state_id===state.state_id))result.push({kind:'state.delete',scene_id:scene.scene_id,state_id:state.state_id});
 for(const input of base.input_actions)if(!liveInputs.some(i=>i.action_id===input.action_id))result.push({kind:'input_action.delete',scene_id:scene.scene_id,action_id:input.action_id});
 result.push(...edited.forward);
 // The UI view retains drafts, with ownership updated from the same graph.
 scene.machine_logic={...graph,routes:[...attachedRoutes,...stagedRoutes],...(scene.machine_logic.flowcharts!==undefined?{flowcharts:scene.machine_logic.flowcharts}:{}),...(scene.machine_logic.flowchart_links!==undefined?{flowchart_links:scene.machine_logic.flowchart_links}:{})};
 return {projectedGraph:graph,commands:result,workspace:{...(Object.keys(detachedSources).length?{detachedSources}:{}),...(Object.keys(flowNodes).length?{flowNodes}:{}),...(workspace?.actions?{actions:structuredClone(workspace.actions)}:{}),states:stagedStates,routes:stagedRoutes,inputs:scene.input_actions.filter(i=>!liveInputs.some(b=>b.action_id===i.action_id)),managed:[...managed].filter(id=>scene.states.some(s=>s.state_id===id)),...(managedFlows.size||stagedFlows.length||stagedLinks.length?{flows:stagedFlows,links:stagedLinks,managedFlows:[...managedFlows].filter(id=>[...scene.machine_logic.flowcharts??[],...scene.machine_logic.flowchart_links??[]].some(f=>f.flowchart_id===id))}:{})},scene,owners};
}
