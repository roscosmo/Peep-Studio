import {enableBehaviorFacing} from "./facingAuthoring";
import {sceneEditingView} from './sceneAuthoring';
import {nextId,graphCommand,type Scene,type Logic,type State,type Route,type Command,type DocumentResult} from './model';
import {gridEntities} from './gridAuthoring';
import {mapBinding} from './mapAuthoring';
export type Behavior={behavior_id:string;properties:Record<string,unknown>[];collision_queries:unknown[];states:State[];machine_logic:Logic;interface:{inputs:string[];outputs:string[];input_arguments?:Record<string,Record<string,'int32'|'boolean'>>};destinations?:{destination_id:string;cell:{kind:'adjacent';direction:string};include_actors:boolean}[]};
export type Instance={visual_bindings?:{binding_ref:string;object_ref:string}[];instance_id:string;behavior_ref:string;entity:{asset_id:string;owner_id:string;field:string;value_type:string};writer_ref:string;target:Instance['entity']|null};
export type Behaviors={version:3|4;behaviors:Behavior[];instances:Instance[];bridges:unknown[];[key:string]:unknown};
export const behaviors=(s:Scene):Behaviors=>(s.machine_logic?.instance_behaviors as Behaviors)??{version:3,behaviors:[],instances:[],bridges:[]};
export const behaviorKey=(b:string,id:string)=>`behavior.${b}.${id}`;
export function behaviorSelection(s:Scene,id:string){for(const b of behaviors(s).behaviors){const p=`behavior.${b.behavior_id}.`;if(id.startsWith(p))return {behavior:b,id:id.slice(p.length)};}return null;}
export const objectBehavior=(s:Scene,id:string)=>behaviors(s).instances.find(i=>i.entity.owner_id===id);
export function changeBehavior(s:Scene,id:string,change:(b:Behavior)=>void):Command[]{const all=structuredClone(behaviors(s));const b=all.behaviors.find(b=>b.behavior_id===id);if(!b)throw Error('Behaviour no longer exists.');change(b);return [graphCommand(s,{...s.machine_logic,instance_behaviors:all})];}
export function attachBehavior(s:Scene,entityId:string,ref?:string){
 const entity=gridEntities(s).find(e=>e.entity_id===entityId),map=mapBinding(s);if(!entity||!map)throw Error('Select an object on an attached map.');
 const all=structuredClone(behaviors(s));if(![3,4].includes(all.version))throw Error('This Prefab source version is not supported. Existing source is preserved.');
 const old=objectBehavior(s,entityId),owners=s.machine_logic.machines.filter(m=>!m.machine_id.startsWith('behavior.'));const writer=entity.position_writer??(owners.length===1?owners[0].machine_id:null);
 if(!writer)throw Error('Choose the position controller before attaching a behaviour.');
 const id=ref??nextId('behavior',all.behaviors.map(b=>b.behavior_id));
 if(!ref)all.behaviors.push({behavior_id:id,properties:[{name:'x',owner:'self',field:'entity_x',value_type:'int32',writable:true},{name:'y',owner:'self',field:'entity_y',value_type:'int32',writable:true}],collision_queries:[],states:[],interface:{inputs:[],outputs:[]},machine_logic:{model:s.machine_logic.model,seed:1,machines:[{machine_id:'self',display_name:'New behaviour',states:[],entry_state:null,variable_writes:[],object_writes:[]}],events:[],routes:[],input_receivers:{},timer_receivers:{}}});
 if(!all.behaviors.some(b=>b.behavior_id===id))throw Error('Choose an existing behaviour.');
 const instance:Instance={...old,instance_id:old?.instance_id??nextId('instance',all.instances.map(i=>i.instance_id)),behavior_ref:id,entity:{asset_id:map.asset_ref,owner_id:entityId,field:'entity_x',value_type:'int32'},writer_ref:writer,target:old?.target??null};
 all.instances=[...all.instances.filter(i=>i.instance_id!==instance.instance_id),instance];
 const base:Command={kind:'scene.entity.set',scene_id:s.scene_id,entity_id:entityId,changes:{position_writer:writer}};
 const staged={...s,machine_logic:{...s.machine_logic,instance_behaviors:all}};
 return {id,commands:[base,...(all.behaviors.find(b=>b.behavior_id===id)!.properties.some(p=>p.semantic==='facing')?enableBehaviorFacing(staged,id):[graphCommand(s,staged.machine_logic)])]};
}
// Presentation IDs are scoped to the definition. They never enter authored runtime graphs.
export function behaviorScene(s:Scene):Scene{
 s=sceneEditingView(s);
 if(!s.machine_logic?.instance_behaviors)return s;
 const states=s.states.filter(x=>!behaviorSelection(s,x.state_id)),machines=s.machine_logic.machines.filter(x=>!behaviorSelection(s,x.machine_id)),routes=s.machine_logic.routes.filter(x=>!behaviorSelection(s,x.route_id)),events=s.machine_logic.events.filter(x=>!behaviorSelection(s,(x as {event_id:string}).event_id));
 for(const b of behaviors(s).behaviors){const key=(id:string)=>behaviorKey(b.behavior_id,id);states.push(...b.states.map(x=>({...x,state_id:key(x.state_id)})));
 machines.push(...b.machine_logic.machines.map(m=>({...m,machine_id:key(m.machine_id),display_name:m.display_name+' · Behaviour',states:m.states.map(key),entry_state:m.entry_state?key(m.entry_state):null})));
 events.push(...b.machine_logic.events.map(e=>{const v=e as {event_id:string};return {...v,event_id:key(v.event_id)};}));
 routes.push(...b.machine_logic.routes.map(r=>({...r,route_id:key(r.route_id),machine_ref:key(r.machine_ref),event_ref:key(r.event_ref),from_states:r.from_states.map(key),response:r.response?{...r.response,nodes:r.response.nodes.map(n=>({...n,...(n.target_state?{target_state:key(n.target_state)}:{})}))}:undefined})));
 }return {...s,states,machine_logic:{...s.machine_logic,machines,routes,events}};
}
export function behaviorDocument(d:DocumentResult):DocumentResult{return {...d,document:{...d.document,scenes:d.document.scenes.map(behaviorScene)}};}

// Bind existing Scene-authored placements in the behaviour's own public namespace.
// Destinations become Self only when their selected entity is an instance of this behaviour.
export function repairBehaviorReferences(s:Scene, replaceCells=new Set<string>(),replaceLinks=new Set<string>()):Command[]{
 const all=structuredClone(behaviors(s));let changed=false;
 const destinations=(s.machine_logic.destinations??[]) as {destination_id:string;entity_ref:string;cell:{kind:'adjacent';direction:string};include_actors:boolean}[];
 for(const b of all.behaviors){
  const links=b.machine_logic.flowchart_links??[];
  const calls=b.machine_logic.routes.flatMap(r=>r.response?.nodes.filter(n=>n.kind==='call')??[]);
  for(const call of calls){
   const alias=String(call.flowchart_ref),source=s.machine_logic.flowchart_links?.find(l=>l.flowchart_id===alias);
   const existing=links.find(l=>l.flowchart_id===alias);
   if(source&&(!existing||replaceLinks.has(alias))&&JSON.stringify(source)!==JSON.stringify(existing)){
    if(existing)Object.assign(existing,structuredClone(source));else links.push(structuredClone(source));changed=true;
   }
  }
  if(links.length)b.machine_logic.flowchart_links=links;
  const refs=new Set<string>();
  const scan=(v:unknown):void=>{
   if(!v||typeof v!=='object')return;
   if(Array.isArray(v)){v.forEach(scan);return;}
   const o=v as Record<string,unknown>;
   if(typeof o.destination_ref==='string')refs.add(o.destination_ref);
   if(o.kind==='call'&&o.arguments&&typeof o.arguments==='object')for(const value of Object.values(o.arguments))if(typeof value==='string')refs.add(value);
   Object.values(o).forEach(scan);
  };
  scan(b.machine_logic.routes);
  for(const id of refs){
   const source=destinations.find(d=>d.destination_id===id),existing=b.destinations?.find(d=>d.destination_id===id);
   if(!source||existing&&!replaceCells.has(id))continue;
   if(!all.instances.some(i=>i.behavior_ref===b.behavior_id&&i.entity.owner_id===source.entity_ref))continue;
   const local={destination_id:id,cell:structuredClone(source.cell),include_actors:source.include_actors};
   if(JSON.stringify(local)===JSON.stringify(existing))continue;
   b.destinations=[...(b.destinations??[]).filter(d=>d.destination_id!==id),local];changed=true;
  }
 }
 return changed?[graphCommand(s,{...s.machine_logic,instance_behaviors:all})]:[];
}

export function translateBehaviorCommands(s:Scene,commands:Command[]):Command[]{
 let all=structuredClone(behaviors(s));let touched=false;const ordinary:Command[]=[];const addedStates:{behavior:string;state:State}[]=[];
 const find=(value:unknown)=>typeof value==='string'?behaviorSelection(s,value):null;
 for(const c of commands){
 const owner=find(c.machine_id??c.state_id??(c.machine as {machine_id?:string})?.machine_id??(c.route as Route)?.machine_ref);
 if(c.kind==='state.add'&&find((c.state as State).state_id)){const x=find((c.state as State).state_id)!;const state={...c.state as State,state_id:x.id};all.behaviors.find(b=>b.behavior_id===x.behavior.behavior_id)!.states.push(state);addedStates.push({behavior:x.behavior.behavior_id,state});touched=true;continue;}
 if(c.kind==='scene.machines.set'){
  const graph=c.machine_logic as Logic;let changed=false;
  if(graph.instance_behaviors){const incoming=structuredClone(graph.instance_behaviors as Behaviors);for(const b of incoming.behaviors){for(const st of addedStates.filter(x=>x.behavior===b.behavior_id).map(x=>x.state))if(!b.states.some(x=>x.state_id===st.state_id))b.states.push(st);}all=incoming;}
  const baseline=behaviorScene(s);
  for(const b of all.behaviors){const projected=graph.machines.find(m=>m.machine_id===behaviorKey(b.behavior_id,b.machine_logic.machines[0].machine_id));if(projected&&JSON.stringify(projected)!==JSON.stringify(baseline.machine_logic.machines.find(m=>m.machine_id===projected.machine_id))){const strip=(id:string)=>id.slice(`behavior.${b.behavior_id}.`.length);b.machine_logic.machines=[{...projected,machine_id:strip(projected.machine_id),display_name:projected.display_name.replace(/ · Behaviour$/,''),states:projected.states.map(strip),entry_state:projected.entry_state?strip(projected.entry_state):null}];changed=true;}}
  if(changed||graph.machines.some(m=>find(m.machine_id))){touched=true;ordinary.push({...c,machine_logic:{...graph,machines:graph.machines.filter(m=>!find(m.machine_id)),routes:graph.routes.filter(r=>!find(r.machine_ref)),events:graph.events.filter(e=>!find((e as {event_id:string}).event_id))}});continue;}
 }
 if(c.kind==='editor.state_graph.set_node_position'&&find(c.node_id))continue;
 if(!owner){ordinary.push(c);continue;}
 const b=all.behaviors.find(b=>b.behavior_id===owner.behavior.behavior_id)!;const strip=(id:string)=>{const p=`behavior.${b.behavior_id}.`;if(!id.startsWith(p))throw Error('Connect within the same behaviour.');return id.slice(p.length);};
 if(c.kind==='state.rename')b.states=b.states.map(x=>x.state_id===owner.id?{...x,display_name:c.display_name as string}:x);
 else if(c.kind==='state.delete'){b.states=b.states.filter(x=>x.state_id!==owner.id);b.machine_logic.machines=b.machine_logic.machines.map(m=>({...m,states:m.states.filter(id=>id!==owner.id),entry_state:m.entry_state===owner.id?null:m.entry_state}));}
 else if(c.kind==='scene.machine.set_entry')b.machine_logic.machines=b.machine_logic.machines.map(m=>m.machine_id===owner.id?{...m,entry_state:c.state_id?strip(c.state_id as string):null}:m);
 else if(c.kind==='scene.machine.set'){const m=c.machine as Logic['machines'][number];b.machine_logic.machines=[{...m,machine_id:strip(m.machine_id),states:m.states.map(strip),entry_state:m.entry_state?strip(m.entry_state):null}];}
 else if(c.kind==='scene.response.set'){const r=structuredClone(c.route as Route);r.route_id=strip(r.route_id);r.machine_ref=strip(r.machine_ref);r.event_ref=strip(r.event_ref);r.from_states=r.from_states.map(strip);r.response?.nodes.forEach(n=>{if(n.target_state)n.target_state=strip(n.target_state);});b.machine_logic.routes=[...b.machine_logic.routes.filter(x=>x.route_id!==r.route_id),r];}
 else throw Error('Use the behaviour inspector for this operation.');touched=true;
 }
 if(touched){const graphEdit=[...ordinary].reverse().find(c=>c.kind==='scene.machines.set');if(graphEdit)(graphEdit.machine_logic as Logic).instance_behaviors=all;else ordinary.push(graphCommand(s,{...s.machine_logic,instance_behaviors:all}));}
 const graphEdit=[...ordinary].reverse().find(c=>c.kind==='scene.machines.set');
 const graph=structuredClone((graphEdit?.machine_logic as Logic)??s.machine_logic);
 for(const c of ordinary)if(c.kind==='scene.flowchart.link')graph.flowchart_links=[...(graph.flowchart_links??[]).filter(l=>l.flowchart_id!==c.flowchart_id),{flowchart_id:c.flowchart_id as string,definition_ref:c.definition_ref as string}];
 const changedCells=new Set(((graph.destinations??[]) as {destination_id:string}[]).filter(d=>JSON.stringify(d)!==JSON.stringify(((s.machine_logic.destinations??[]) as {destination_id:string}[]).find(old=>old.destination_id===d.destination_id))).map(d=>d.destination_id));
 const changedLinks=new Set((graph.flowchart_links??[]).filter(l=>JSON.stringify(l)!==JSON.stringify(s.machine_logic.flowchart_links?.find(old=>old.flowchart_id===l.flowchart_id))).map(l=>l.flowchart_id));
 const repairs=repairBehaviorReferences({...s,machine_logic:graph},changedCells,changedLinks);
 if(repairs.length){if(graphEdit)graphEdit.machine_logic=repairs[0].machine_logic;else ordinary.push(...repairs);}
 return ordinary;
}
export function addBehaviorInput(s:Scene,behaviorId:string,stateId:string,eventId:string,name:string):Command[]{return changeBehavior(s,behaviorId,b=>{
 const events=b.machine_logic.events as {event_id:string;display_name?:string}[];
 const label=name.trim()||'New input',key=label.toLowerCase();
 const existing=events.find(e=>b.interface.inputs.includes(e.event_id)&&(e.display_name??e.event_id).trim().toLowerCase()===key);
 const event=eventId||existing?.event_id||nextId('input',events.map(e=>e.event_id));
 if(eventId&&!b.interface.inputs.includes(eventId))throw Error('Choose an existing input.');
 if(!eventId&&!existing){b.machine_logic.events.push({event_id:event,display_name:label});b.interface.inputs.push(event);}
 const machine=b.machine_logic.machines.find(m=>m.states.includes(stateId));if(!machine)throw Error('Choose a State.');
 if(b.machine_logic.routes.some(r=>r.event_ref===event&&r.from_states.includes(stateId)))throw Error('This State already handles that input.');
 b.machine_logic.routes.push({route_id:nextId('response',b.machine_logic.routes.map(r=>r.route_id)),machine_ref:machine.machine_id,event_ref:event,from_states:[stateId],response:{root:'unconnected',nodes:[{node_id:'end',kind:'return'}]}});
 });}

export function connectBehaviorBranch(s:Scene,bid:string,rid:string,branch:'when_true'|'when_false',target:string):Command[]{return changeBehavior(s,bid,b=>{const r=b.machine_logic.routes.find(r=>r.route_id===rid)!;const key=branch==='when_true'?'clear_end':'blocked_end';const end=r.response!.nodes.find(n=>n.node_id===key)!;delete end.target_state;if(target!=='stay'&&target)end.target_state=target;const decision=r.response!.nodes.find(n=>n.kind==='decision')!;const edge=decision[branch] as {next:string};const action=r.response!.nodes.find(n=>n.node_id===(branch==='when_true'?'clear_actions':'blocked_actions'));if(action)action.next=target?key:'unconnected';else edge.next=target?key:'unconnected';});}

export function addBehaviorCheck(s:Scene,bid:string,rid:string):Command[]{return changeBehavior(s,bid,b=>{const r=b.machine_logic.routes.find(r=>r.route_id===rid)!;if(r.response!.nodes.some(n=>n.kind!=='return'))throw Error('This response already contains authored actions.');const end=r.response!.nodes.find(n=>n.kind==='return')!;const destination_id='cell_'+r.route_id;(b.destinations??=[]).push({destination_id,cell:{kind:'adjacent',direction:'right'},include_actors:true});r.response={root:'check',nodes:[{node_id:'check',kind:'decision',label:'Cell clear',condition:{kind:'destination.clear',destination_ref:destination_id},when_true:{label:'Clear',next:r.response!.root==='unconnected'?'unconnected':'clear_end'},when_false:{label:'Blocked',next:'unconnected'}},{...end,node_id:'clear_end'},{node_id:'blocked_end',kind:'return'}]};});}
export function setBehaviorMove(s:Scene,bid:string,rid:string,enabled:boolean):Command[]{return changeBehavior(s,bid,b=>{const r=b.machine_logic.routes.find(r=>r.route_id===rid)!,root=r.response!.nodes.find(n=>n.kind==='decision')!,edge=root.when_true as {next:string};const existing=r.response!.nodes.find(n=>n.node_id==='clear_actions');if(enabled&&!existing){r.response!.nodes.push({node_id:'clear_actions',kind:'actions',actions:[{kind:'destination.move',destination_ref:(root.condition as {destination_ref:string}).destination_ref}],next:edge.next});edge.next='clear_actions';}else if(!enabled&&existing){edge.next=existing.next as string;r.response!.nodes=r.response!.nodes.filter(n=>n!==existing);}});}

export function detachBehavior(s:Scene,entityId:string):Command[]{const all=structuredClone(behaviors(s));all.instances=all.instances.filter(i=>i.entity.owner_id!==entityId);return [graphCommand(s,{...s.machine_logic,instance_behaviors:all})];}
export function activeBehaviorState(s:Scene,stateId:string,instances?:{instance_id:string;state_id:string}[]):boolean{const selected=behaviorSelection(s,stateId);if(!selected)return false;const attached=behaviors(s).instances.filter(i=>i.behavior_ref===selected.behavior.behavior_id);return attached.length===1&&!!instances?.some(i=>i.instance_id===attached[0].instance_id&&i.state_id===selected.id);}

export function editableBehaviorResponse(r:Route):boolean{const nodes=r.response?.nodes;if(!nodes?.length)return false;return nodes.every(n=>n.kind==='return'||n.kind==='actions'&&n.node_id==='clear_actions'&&Array.isArray(n.actions)&&n.actions.length===1&&(n.actions[0] as {kind:string}).kind==='destination.move'||n.kind==='decision'&&n.node_id==='check'&&(n.condition as {kind:string})?.kind==='destination.clear')&&nodes.filter(n=>n.kind==='decision').length<=1;}
