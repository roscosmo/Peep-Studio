import {continuationNext,retargetContinuation} from './continuations';
import type {FlowDefinition,Logic,Scene} from './model';
import {flowPorts} from './flowGraph';
type CallDraft={route:string;call:string;continuations:Record<string,unknown>;nodes:FlowDefinition['nodes']};
export type FlowNodeDrafts=Record<string,{nodes:FlowDefinition['nodes'];managed:string[];parameters?:FlowDefinition['parameters'];outputs?:FlowDefinition['outputs'];calls?:CallDraft[];layout?:Record<string,unknown>}>;
export function reachableFlowNodes(def:FlowDefinition){
 const seen=new Set<string>(),pending=[def.root],nodes=new Map(def.nodes.map(n=>[n.node_id,n]));
 while(pending.length){const id=pending.pop()!;if(seen.has(id))continue;const node=nodes.get(id);if(!node)continue;seen.add(id);pending.push(...flowPorts(node).map(p=>p.next));}return seen;
}
function graphs(scene:Scene){const rows=[{id:'',graph:scene.machine_logic}];for(const b of (scene.machine_logic.instance_behaviors as {behaviors?:{behavior_id:string;machine_logic:Logic}[]}|undefined)?.behaviors??[])rows.push({id:'behavior.'+b.behavior_id+'.',graph:b.machine_logic});return rows;}
export function overlayFlowNodes(scene:Scene,drafts?:FlowNodeDrafts){
 for(const {id,graph}of graphs(scene))for(const def of graph.flowcharts??[]){const draft=drafts?.[id+def.flowchart_id];if(!draft)continue;
  def.nodes.push(...structuredClone(draft.nodes.filter(n=>!def.nodes.some(l=>l.node_id===n.node_id))));
  def.parameters.push(...structuredClone((draft.parameters??[]).filter(p=>!def.parameters.some(l=>l.parameter_id===p.parameter_id))));
  def.outputs.push(...structuredClone((draft.outputs??[]).filter(p=>!def.outputs.some(l=>l.output_id===p.output_id))));
  for(const saved of draft.calls??[]){const response=graph.routes.find(r=>r.route_id===saved.route)?.response,call=response?.nodes.find(n=>n.node_id===saved.call);if(!response||!call)continue;
   const restored=Object.fromEntries(Object.entries(saved.continuations).filter(([id])=>def.outputs.some(o=>o.output_id===id)));if(!Object.keys(restored).length)continue;
   call.continuations={...restored,...call.continuations as object};response.nodes.push(...structuredClone(saved.nodes.filter(n=>!response.nodes.some(l=>l.node_id===n.node_id))));}
  if(draft.layout){const live=def.layout as Record<string,unknown>|undefined,layout={...live};for(const key of ['actionBindings','actionDrafts','conditionBindings','checkTypes'])if(draft.layout[key])layout[key]={...draft.layout[key] as object,...live?.[key] as object};def.layout=layout;}
 }
}
export function projectFlowNodes(base:Scene,view:Scene,graph:Logic,prior?:FlowNodeDrafts):FlowNodeDrafts{
 const drafts:FlowNodeDrafts={},before=graphs(base),live=graphs({...view,machine_logic:graph});
 for(const {id,graph:current}of live)for(const full of graphs(view).find(g=>g.id===id)?.graph.flowcharts??[]){
  const published=current.flowcharts?.find(f=>f.flowchart_id===full.flowchart_id);
  if(!published&&!current.routes.some(r=>r.response?.nodes.some(n=>n.kind==='call'&&n.flowchart_ref===full.flowchart_id)))continue;
  const def=published??structuredClone(full);
  const key=id+def.flowchart_id,old=before.find(g=>g.id===id)?.graph.flowcharts?.find(f=>f.flowchart_id===def.flowchart_id),managed=new Set([...(prior?.[key]?.managed??[]),...(old?reachableFlowNodes(old):[]),...full.nodes.filter(n=>!old?.nodes.some(o=>o.node_id===n.node_id)).map(n=>n.node_id)]),reached=reachableFlowNodes(full);
  const detached=full.nodes.filter(n=>managed.has(n.node_id)&&!reached.has(n.node_id));
  def.nodes=def.nodes.filter(n=>!managed.has(n.node_id)||reached.has(n.node_id));
  // A deliberately disconnected Entry remains unfinished public source. Keep one
  // existing return record if required by the schema; never invent an executable root.
  if(!def.nodes.length){const output=full.nodes.find(n=>n.kind==='return');if(output)def.nodes.push(structuredClone(output));}
  const data=full.layout as {actionBindings?:Record<string,unknown>;actionDrafts?:Record<string,unknown>;conditionBindings?:Record<string,unknown>;checkTypes?:Record<string,unknown>}|undefined;
  const used=JSON.stringify(def.nodes),bindings=data?.actionBindings??{};
  def.parameters=def.parameters.filter(p=>!Object.hasOwn(bindings,p.parameter_id)||used.includes('"parameter_ref":"'+p.parameter_id+'"'));
  if(data){const layout={...data};if(layout.conditionBindings){layout.conditionBindings=Object.fromEntries(Object.entries(layout.conditionBindings).filter(([id])=>def.nodes.some(n=>n.node_id===id)));if(!Object.keys(layout.conditionBindings).length)delete layout.conditionBindings;}if(layout.actionDrafts){layout.actionDrafts=Object.fromEntries(Object.entries(layout.actionDrafts).filter(([id])=>def.nodes.some(n=>n.node_id===id)));if(!Object.keys(layout.actionDrafts).length)delete layout.actionDrafts;}if(layout.actionBindings){layout.actionBindings=Object.fromEntries(Object.entries(layout.actionBindings).filter(([id])=>def.parameters.some(p=>p.parameter_id===id)));if(!Object.keys(layout.actionBindings).length)delete layout.actionBindings;}
   if(Object.keys(layout).length)def.layout=layout;else delete def.layout;
  }
  for(const route of current.routes)for(const call of route.response?.nodes??[])if(call.kind==='call'&&call.flowchart_ref===def.flowchart_id&&call.arguments)call.arguments=Object.fromEntries(Object.entries(call.arguments as object).filter(([id])=>def.parameters.some(p=>p.parameter_id===id)));
  // Unused outputs and their caller tails are editor drafts too. Leaving a
  // continuation to an unreachable output produces an unreachable expanded
  // response in the public runtime. Preserve it locally rather than reroute it.
  const usedOutputs=new Set(def.nodes.filter(n=>n.kind==='return').map(n=>n.output_ref)),inactive=def.outputs.filter(o=>!usedOutputs.has(o.output_id));
  const calls:CallDraft[]=structuredClone((prior?.[key]?.calls??[]).filter(c=>current.routes.some(r=>r.route_id===c.route&&r.response?.nodes.some(n=>n.node_id===c.call))).map(c=>({...c,continuations:Object.fromEntries(Object.entries(c.continuations).filter(([id])=>!full.outputs.some(o=>o.output_id===id)))})).filter(c=>Object.keys(c.continuations).length));
  const retired=new Set([...(old?.outputs??[]).filter(o=>!full.outputs.some(f=>f.output_id===o.output_id)).map(o=>o.output_id),...(prior?.[key]?.calls??[]).flatMap(c=>Object.keys(c.continuations)).filter(id=>!full.outputs.some(o=>o.output_id===id))]);
  const hidden=new Set([...(usedOutputs.size?inactive.map(o=>o.output_id):[]),...retired]);
  if(hidden.size){def.outputs=def.outputs.filter(o=>!hidden.has(o.output_id));
   for(const route of current.routes){const response=route.response;if(!response)continue;
    const affected=response.nodes.filter(n=>n.kind==='call'&&n.flowchart_ref===def.flowchart_id);if(!affected.length)continue;
    const original=structuredClone(response.nodes),added:CallDraft[]=[];
    for(const call of affected){const continuations=call.continuations as Record<string,string>,saved=Object.fromEntries(Object.entries(continuations).filter(([id])=>hidden.has(id)));if(Object.keys(saved).length)added.push({route:route.route_id,call:call.node_id,continuations:saved,nodes:[]});call.continuations=Object.fromEntries(Object.entries(continuations).filter(([id])=>!hidden.has(id)));}
    const reach=(nodes:typeof response.nodes)=>{const seen=new Set<string>(),pending=[response.root];while(pending.length){const id=pending.pop()!;if(seen.has(id))continue;const n=nodes.find(n=>n.node_id===id);if(!n)continue;seen.add(id);pending.push(...flowPorts(n).map(p=>p.next),...Object.values(n.continuations as Record<string,unknown>??{}).map(continuationNext));}return seen;};
    const beforeReach=reach(original),afterReach=reach(response.nodes),removed=response.nodes.filter(n=>beforeReach.has(n.node_id)&&!afterReach.has(n.node_id));response.nodes=response.nodes.filter(n=>!removed.includes(n));for(const c of added){const existing=calls.find(p=>p.route===c.route&&p.call===c.call);if(existing){existing.continuations={...existing.continuations,...c.continuations};existing.nodes.push(...structuredClone(removed.filter(n=>!existing.nodes.some(p=>p.node_id===n.node_id))));}else calls.push({...c,nodes:structuredClone(removed)});}
   }
  }
  if(managed.size||detached.length||calls.length)drafts[key]={nodes:structuredClone(detached),managed:[...managed].filter(id=>full.nodes.some(n=>n.node_id===id)),...(inactive.length?{outputs:structuredClone(inactive)}:{}),...(calls.length?{calls}:{}),...(detached.length?{parameters:structuredClone(full.parameters),layout:structuredClone(full.layout as Record<string,unknown>??{})}:{})};
 }
 return drafts;
}
