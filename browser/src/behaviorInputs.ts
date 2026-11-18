import {behaviors,behaviorSelection} from './behaviorAuthoring';
import {graphCommand,type Scene,type DocumentResult,type Command} from './model';

export function duplicateBehaviorInputs(scene:Scene){
 const result:{behaviorId:string;from:string;to:string;name:string}[]=[];
 for(const b of behaviors(scene).behaviors){
  const first=new Map<string,string>();
  for(const e of b.machine_logic.events as {event_id:string;display_name?:string}[]){
   if(!b.interface.inputs.includes(e.event_id))continue;
   const name=e.display_name??e.event_id,key=name.trim().toLowerCase(),to=first.get(key);
   if(to)result.push({behaviorId:b.behavior_id,from:e.event_id,to,name});else first.set(key,e.event_id);
  }
 }
 return result;
}
export function consolidateBehaviorInputs(scene:Scene,doc:DocumentResult):Command[]{
 const duplicates=duplicateBehaviorInputs(scene);if(!duplicates.length)return [];
 const graph=structuredClone(scene.machine_logic),all=graph.instance_behaviors as ReturnType<typeof behaviors>;
 // The inspector receives projected canvas IDs. Never write those into source.
 graph.machines=graph.machines.filter(m=>!behaviorSelection(scene,m.machine_id));
 graph.routes=graph.routes.filter(r=>!behaviorSelection(scene,r.route_id));
 graph.events=graph.events.filter(e=>!behaviorSelection(scene,(e as {event_id:string}).event_id));
 const mapFor=(bid:string)=>new Map(duplicates.filter(d=>d.behaviorId===bid).map(d=>[d.from,d.to]));
 const targetMap=(id:unknown)=>mapFor(all.instances.find(i=>i.instance_id===id)?.behavior_ref??'');
 const rewrite=(value:unknown,self?:string):void=>{
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){value.forEach(v=>rewrite(v,self));return;}
  const o=value as Record<string,unknown>;
  if((o.kind==='send_event'||o.kind==='send_input')&&typeof o.event_ref==='string'){
   const map=o.instance_ref?targetMap(o.instance_ref):self&&o.machine_ref==='self'?mapFor(self):new Map<string,string>();
   o.event_ref=map.get(o.event_ref)??o.event_ref;
  }
  Object.values(o).forEach(v=>rewrite(v,self));
 };
 for(const b of all.behaviors){
  const map=mapFor(b.behavior_id);
  const occupied=new Set<string>();
  for(const r of b.machine_logic.routes){
   const event=map.get(r.event_ref)??r.event_ref;
   for(const state of r.from_states){const key=r.machine_ref+':'+state+':'+event;
    if(occupied.has(key)&&duplicates.some(d=>d.behaviorId===b.behavior_id&&d.to===event))throw Error('Cannot combine these inputs: the same State already has responses to both. Keep both responses and resolve that conflict first.');
    occupied.add(key);
   }
   r.event_ref=event;
  }
  if(b.interface.outputs.some(id=>map.has(id)))throw Error('A duplicate input is also an output. Its separate output binding must be resolved first.');
  for(const [from,to] of map){
   const args=b.interface.input_arguments??{};
   if(JSON.stringify(Object.entries(args[from]??{}).sort())!==JSON.stringify(Object.entries(args[to]??{}).sort()))throw Error('These inputs have different argument definitions. Resolve them before combining.');
   delete args[from];
  }
  b.interface.inputs=[...new Set(b.interface.inputs.map(id=>map.get(id)??id))];
  b.machine_logic.events=b.machine_logic.events.filter(e=>!map.has((e as {event_id:string}).event_id));
  rewrite(b.machine_logic,b.behavior_id);
 }
 rewrite(graph.routes);rewrite(graph.flowcharts);
 for(const instance of all.instances)rewrite((instance as unknown as Record<string,unknown>).output_responses);
 for(const bridge of all.bridges as Record<string,unknown>[]){
  if(bridge.query&&duplicates.some(d=>d.from===bridge.target_event_ref))throw Error('A queried event delivery uses this duplicate input. Resolve its recipients before combining.');
  const map=targetMap(bridge.instance_ref);if(typeof bridge.target_event_ref==='string')bridge.target_event_ref=map.get(bridge.target_event_ref)??bridge.target_event_ref;
 }
 const commands:Command[]=[graphCommand(scene,graph)];
 for(const def of doc.document.project.flowchart_definitions??[]){
  const copy=structuredClone(def);rewrite(copy);
  if(JSON.stringify(copy)===JSON.stringify(def))continue;
  // Instance identifiers in project flows may resolve differently in another Scene.
  for(const other of doc.document.scenes.filter(s=>s.scene_id!==scene.scene_id))
   if(behaviors(other).instances.some(i=>all.instances.some(j=>j.instance_id===i.instance_id)))throw Error('A shared flowchart also addresses objects in another Scene. Resolve those bindings before combining inputs.');
  commands.push({kind:'project.flowchart.set',definition:copy});
 }
 return commands;
}
