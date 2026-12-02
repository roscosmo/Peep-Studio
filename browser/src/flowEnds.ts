import {continuationNext,retargetContinuation} from './continuations';
import type {FlowDefinition, Logic} from './model';
import {flowPorts,setFlowPort} from './flowGraph';

type Finish = {output:string;node:string};
const marker=(def:FlowDefinition)=>(def.layout as {disconnectedFinish?:Finish}|undefined)?.disconnectedFinish;
/** Authoring keeps unwired ports unwired. The public graph encodes their no-State-change finish. */
export function editableFlowEnds(def:FlowDefinition):FlowDefinition {
 const end=marker(def);if(!end)return def;
 const copy=structuredClone(def);
 copy.outputs=copy.outputs.filter(o=>o.output_id!==end.output);
 copy.nodes=copy.nodes.filter(n=>n.node_id!==end.node);
 for(const n of copy.nodes)for(const p of flowPorts(n))if(p.next===end.node){setFlowPort(n,p.id,'unconnected');}
 return copy;
}
export function finishFlowEnds(def:FlowDefinition):FlowDefinition {
 const copy=structuredClone(editableFlowEnds(def));
 const local=new Map(copy.nodes.map(n=>[n.node_id,n])),seen=new Set<string>(),pending=[copy.root];
 const ends:{node:FlowDefinition['nodes'][number];port:string}[]=[];
 while(pending.length){const id=pending.pop()!;if(seen.has(id))continue;seen.add(id);const n=local.get(id);if(!n)continue;
  for(const p of flowPorts(n)){if(p.next==='unconnected')ends.push({node:n,port:p.id});else pending.push(p.next);}
 }
 if(!ends.length)return copy;
 let end=marker(copy);
 if(!end){let i=1;while(copy.outputs.some(o=>o.output_id==='implicit_finish_'+i)||local.has('implicit_finish_'+i))i++;end={output:'implicit_finish_'+i,node:'implicit_finish_'+i};}
 copy.layout={...(copy.layout as object??{}),disconnectedFinish:end};
 copy.outputs.push({output_id:end.output,label:'Finish'});
 copy.nodes.push({node_id:end.node,kind:'return',output_ref:end.output});
 for(const e of ends){setFlowPort(e.node,e.port,end.node);}
 return copy;
}
export function finishGraphFlowEnds(graph:Logic):void {
 if(graph.flowcharts)graph.flowcharts=graph.flowcharts.map(finishFlowEnds);
 for(const route of graph.routes)for(const call of [...route.response?.nodes??[]]){
  if(call.kind!=='call')continue;
  const def=graph.flowcharts?.find(f=>f.flowchart_id===call.flowchart_ref),end=def&&marker(def);if(!end)continue;
  const continuations={...call.continuations as Record<string,unknown>};
  if(!def!.outputs.some(o=>o.output_id===end.output)){delete continuations[end.output];call.continuations=continuations;continue;}
  const existing=route.response!.nodes.find(n=>n.node_id===continuationNext(continuations[end.output]));
  if(existing?.kind==='return'&&Object.keys(existing).every(k=>k==='kind'||k==='node_id'))continue;
  let i=1;while(route.response!.nodes.some(n=>n.node_id==='output_end_'+i))i++;
  const id='output_end_'+i;route.response!.nodes.push({node_id:id,kind:'return'});continuations[end.output]=retargetContinuation(continuations[end.output],id);call.continuations=continuations;
 }
}
