import {captureMovementGraph} from './checkedMovement';
import type {Command,DocumentResult} from './model';
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
/** A presentation of public captured values using Studio's existing cell controls.
 * Does not execute logic; the public graph remains the persistence authority. */
export function movementFlowView(source:any){
 const d=structuredClone(source),check=d.nodes?.find((n:any)=>n.node_id===d.root);
 if(check?.kind!=='destination.check'||!check.destination_ref?.parameter_ref||d.nodes.length!==3)return d;
 const end=d.nodes.find((n:any)=>n.node_id===check.when_clear.next),value=Object.keys(end?.values??{}).find(k=>end.values[k]?.checked_destination_ref===check.when_clear.value_id);
 if(!value||Object.keys(end.values).length!==1)return d;
 const out=d.outputs.find((o:any)=>o.output_id===end.output_ref);if(out?.values?.length!==1||out.values[0].value_id!==value)return d;
 delete out.values;delete end.values;uncapture(check);return d;
}
function uncapture(n:any){n.kind='decision';n.condition={kind:'destination.clear',destination_ref:n.destination_ref};n.when_true={...n.when_clear};delete n.when_true.value_id;n.when_false=n.when_blocked;delete n.destination_ref;delete n.when_clear;delete n.when_blocked;}
export function movementGraphView(source:any,definitions:any[]=[]){
 const graph=structuredClone(source);
 for(const b of graph.instance_behaviors?.behaviors??[]){const g=movementGraphView({...b.machine_logic,animated_moves:b.animated_moves},definitions);b.animated_moves=g.animated_moves;delete g.animated_moves;b.machine_logic=g;}
 const defs=new Map<string,any>((graph.flowcharts??[]).map((d:any)=>[d.flowchart_id,d]));for(const l of graph.flowchart_links??[]){const d=definitions.find(d=>d.flowchart_id===l.definition_ref);if(d)defs.set(l.flowchart_id,d);}
 for(const r of graph.routes??[]){const values=new Map<string,string>();
  for(const n of r.response?.nodes??[]){
   if(n.kind==='destination.check'&&typeof n.destination_ref==='string')values.set(n.when_clear.value_id,n.destination_ref);
   if(n.kind==='call'){const d=defs.get(n.flowchart_ref),check=d?.nodes.find((n:any)=>n.node_id===d.root);if(check?.kind!=='destination.check'||!check.destination_ref?.parameter_ref)continue;
    const end=d.nodes.find((n:any)=>n.node_id===check.when_clear.next),key=Object.keys(end?.values??{}).find(k=>end.values[k]?.checked_destination_ref===check.when_clear.value_id),edge=n.continuations?.[end?.output_ref],destination=n.arguments?.[check.destination_ref.parameter_ref];
    if(key&&typeof destination==='string'&&edge?.bindings?.[key]){values.set(edge.bindings[key],destination);const bindings={...edge.bindings};delete bindings[key];n.continuations[end.output_ref]=Object.keys(bindings).length?{...edge,bindings}:edge.next;}
   }
  }
  for(const n of r.response?.nodes??[]){
   for(let i=0;i<(n.actions??[]).length;i++){const a=n.actions[i],destination=values.get(a.checked_destination?.checked_destination_ref);if(!destination)continue;
    if(a.kind==='destination.move_checked')n.actions[i]={kind:'destination.move',destination_ref:destination};
    if(a.kind==='movement.start_checked'){
     const moves=(graph.animated_moves??={version:1,moves:[]}).moves;
     let m=moves.find((m:any)=>m.destination_ref===destination&&m.duration_ms===a.duration_ms&&same(m.completion,a.completion)&&same(m.clip,a.clip));
     if(!m){let serial=1;while(moves.some((m:any)=>m.move_id==='checked_move_'+serial))serial++;const actor=graph.destinations?.find((d:any)=>d.destination_id===destination)?.entity_ref;m={move_id:'checked_move_'+serial,destination_ref:destination,duration_ms:a.duration_ms,completion:a.completion,...(actor?{owner_ref:r.machine_ref,entity_ref:actor}:{}),...(a.clip?{clip:a.clip}:{})};moves.push(m);}
     n.actions[i]={kind:'movement.start',move_ref:m.move_id};
    }
   }
   if(n.kind==='destination.check'&&values.has(n.when_clear.value_id))uncapture(n);
  }
 }
 if(graph.flowcharts)graph.flowcharts=graph.flowcharts.map(movementFlowView);
 return graph;
}
/** Publish all callers together when a shared grid-check definition gains a value.
 * Only invoked by an explicit edit transaction, never by load or Save. */
export function captureMovementCommands(doc:DocumentResult,commands:Command[]):Command[]{
 if(!commands.some(c=>['scene.machines.set','scene.response.set','project.flowchart.set','scene.animated_move.set'].includes(String(c.kind))))return commands;
 const active=new Set(commands.filter(c=>['scene.machines.set','scene.response.set','scene.animated_move.set'].includes(String(c.kind))).map(c=>String(c.scene_id)));
 const scenes=structuredClone(doc.document.scenes),definitions=structuredClone(doc.document.project.flowchart_definitions??[]) as any[];
 for(const c of commands){const s=scenes.find(s=>s.scene_id===c.scene_id);if(c.kind==='project.flowchart.set'){const d=c.definition as any,i=definitions.findIndex(x=>x.flowchart_id===d.flowchart_id);if(i<0)definitions.push(structuredClone(d));else definitions[i]=structuredClone(d);}
  if(!s)continue;
  if(c.kind==='scene.machines.set')s.machine_logic=structuredClone(c.machine_logic as any);
  if(c.kind==='scene.machine.set_entry'){const m=s.machine_logic.machines.find(m=>m.machine_id===c.machine_id);if(m)m.entry_state=c.state_id as string;}
  if(c.kind==='scene.response.remove')s.machine_logic.routes=s.machine_logic.routes.filter(r=>r.route_id!==c.route_id);
  if(c.kind==='scene.flowchart.unlink')s.machine_logic.flowchart_links=s.machine_logic.flowchart_links?.filter(l=>l.flowchart_id!==c.flowchart_id);
  if(c.kind==='scene.flowchart.link')s.machine_logic.flowchart_links=[...(s.machine_logic.flowchart_links??[]).filter(l=>l.flowchart_id!==c.flowchart_id),{flowchart_id:String(c.flowchart_id),definition_ref:String(c.definition_ref)}];
  if(c.kind==='scene.response.set'){const route=c.route as any;const i=s.machine_logic.routes.findIndex(r=>r.route_id===route.route_id);if(i<0)s.machine_logic.routes.push(structuredClone(route));else s.machine_logic.routes[i]=structuredClone(route);}

 }
 for(const c of commands.filter(c=>c.kind==='scene.animated_move.set')){const s=scenes.find(s=>s.scene_id===c.scene_id);if(!s)continue;
  if(c.kind==='scene.animated_move.set'){const g:any=c.behavior_ref?(s.machine_logic.instance_behaviors as any)?.behaviors.find((b:any)=>b.behavior_id===c.behavior_ref):s.machine_logic;if(g){const move=c.move as any;g.animated_moves={version:1,moves:[...(g.animated_moves?.moves??[]).filter((m:any)=>m.move_id!==move.move_id),structuredClone(move)]};}}
 }
 const links=(g:any):any[]=>[...g.flowchart_links??[],...(g.instance_behaviors?.behaviors??[]).flatMap((b:any)=>links(b.machine_logic))];
 const usedDefinitions=new Set([...commands.filter(c=>c.kind==='project.flowchart.set').map(c=>(c.definition as any).flowchart_id),...scenes.filter(s=>active.has(s.scene_id)).flatMap(s=>links(s.machine_logic).map(l=>l.definition_ref))]);
 const upgraded=captureMovementGraph({routes:[],flowcharts:definitions.filter(d=>usedDefinitions.has(d.flowchart_id))}).flowcharts;
 const publishedDefinitions=definitions.map(d=>upgraded.find((u:any)=>u.flowchart_id===d.flowchart_id)??d);
 const changedDefinitions=new Set(publishedDefinitions.filter((d:any)=>!same(d,doc.document.project.flowchart_definitions?.find(x=>x.flowchart_id===d.flowchart_id))).map((d:any)=>d.flowchart_id));
 const extras:Command[]=[];
 for(const d of publishedDefinitions)if(!same(d,doc.document.project.flowchart_definitions?.find(x=>x.flowchart_id===d.flowchart_id)))extras.push({kind:'project.flowchart.set',definition:d});
 const publish=(g:any):any=>{
  const embedded=g.flowcharts??[],links=g.flowchart_links??[],expanded=links.flatMap((l:any)=>{const d=publishedDefinitions.find((d:any)=>d.flowchart_id===l.definition_ref);return d?[{...d,flowchart_id:l.flowchart_id}]:[];});
  // Behaviours get the same shared definitions while retaining their links.
  const base={...g,instance_behaviors:g.instance_behaviors?{...g.instance_behaviors,behaviors:g.instance_behaviors.behaviors.map((b:any)=>({...b,machine_logic:publish({...b.machine_logic,animated_moves:b.animated_moves})}))}:undefined};
  for(const b of base.instance_behaviors?.behaviors??[])delete b.machine_logic.animated_moves;
  if(!g.instance_behaviors)delete base.instance_behaviors;
  const result=captureMovementGraph({...base,flowcharts:[...embedded,...expanded]});result.flowcharts=result.flowcharts.filter((d:any)=>embedded.some((e:any)=>e.flowchart_id===d.flowchart_id));if(!g.flowcharts&&!result.flowcharts.length)delete result.flowcharts;return result;
 };
 for(const s of scenes){if(!active.has(s.scene_id)&&!links(s.machine_logic).some(l=>changedDefinitions.has(l.definition_ref)))continue;const g=publish(s.machine_logic);if(!same(g,doc.document.scenes.find(old=>old.scene_id===s.scene_id)?.machine_logic))extras.push({kind:'scene.machines.set',scene_id:s.scene_id,machine_logic:g});}
 return [...commands,...extras];
}
