import {continuationNext,retargetContinuation} from './continuations';
import type {FlowDefinition} from './model';
export type FlowNode = FlowDefinition['nodes'][number];
export type FlowPort = {id:string;label:string;next:string};
/** Presentation of incomplete operands; never changes stored ports or wiring. */
export function isUnconfiguredCheck(node:FlowNode,definition?:FlowDefinition):boolean {
 const missing=(value:unknown):boolean=>value==='unconfigured'||!!(value&&typeof value==='object'&&Object.values(value).some(missing));
 const layout=definition?.layout as {conditionBindings?:Record<string,unknown>}|undefined;
 if(missing(layout?.conditionBindings?.[node.node_id]))return true;
 if(node.kind==='decision')return !node.condition||missing(node.condition);
 if(node.kind==='destination.check')return !node.destination_ref||missing(node.destination_ref);
 return node.kind==='target'&&(!node.actor_ref||!node.group_ref||missing(node.actor_ref)||missing(node.group_ref));
}
export function flowPorts(node:FlowNode):FlowPort[] {
 const ports:FlowPort[]=[];
 if(typeof node.next==='string')ports.push({id:'next',label:'',next:node.next});
 for(const key of ['when_true','when_false','when_found','when_missing','when_clear','when_blocked']){
  const edge=node[key] as {next?:string;label?:string}|undefined;
  if(edge)ports.push({id:key,label:edge.label??key.replace('when_',''),next:edge.next??''});
 }
 if(node.kind==='call')for(const [id,next]of Object.entries(node.continuations as Record<string,string>??{}))ports.push({id:'continuation:'+id,label:id,next:continuationNext(next)});
 return ports;
}
export function setFlowPort(node:FlowNode,port:string,next:string){
 if(port==='next')node.next=next;
 else if(port.startsWith('continuation:'))node.continuations={...node.continuations as object,[port.slice(13)]:retargetContinuation((node.continuations as Record<string,unknown>)?.[port.slice(13)],next)};
 else (node[port] as {next:string}).next=next;
}
export function validateFlowWires(def:FlowDefinition){
 const nodes=new Map(def.nodes.map(n=>[n.node_id,n])),visiting=new Set<string>(),done=new Map<string,{paths:number;decisions:number;actions:number}>();
 const walk=(id:string):{paths:number;decisions:number;actions:number}=>{if(visiting.has(id))throw Error('This connection would create a flowchart loop.');const cached=done.get(id);if(cached)return cached;const n=nodes.get(id);if(!n)return {paths:1,decisions:0,actions:0};visiting.add(id);const branches=flowPorts(n).map(p=>walk(p.next));visiting.delete(id);const result={paths:Math.min(33,branches.reduce((sum,p)=>sum+p.paths,0)||1),decisions:(['decision','destination.check','target','input.compare','probability','group.aggregate'].includes(n.kind)?1:0)+Math.max(0,...branches.map(p=>p.decisions)),actions:(n.kind==='actions'?(n.actions as unknown[]??[]).length:n.kind==='send_input'?1:0)+Math.max(0,...branches.map(p=>p.actions))};done.set(id,result);return result;};
 for(const node of def.nodes)walk(node.node_id);
 const root=done.get(def.root);if(!root)return;
 const reached=new Set<string>(),pending=[def.root];while(pending.length){const id=pending.pop()!;if(reached.has(id)||!nodes.has(id))continue;reached.add(id);pending.push(...flowPorts(nodes.get(id)!).map(p=>p.next));}
 if(reached.size>32)throw Error('This connected flow exceeds 32 nodes. Keep the extra work staged or split the flow.');
 if(root.paths>32)throw Error('This connection exceeds 32 expanded paths. The existing graph is preserved.');
 if(root.decisions>8||root.actions>8)throw Error('A selected path may contain at most eight decisions and eight actions. The existing graph is preserved.');
}
export function wireFlow(def:FlowDefinition,source:string,port:string,destination:string|null):FlowDefinition {
 const copy=structuredClone(def);
 if(destination!==null&&!copy.nodes.some(n=>n.node_id===destination))throw Error('The destination no longer exists.');
 const next=destination??'unconnected';
 if(source==='entry')copy.root=next;
 else if(source==='join'){
  if(!copy.nodes.some(n=>n.node_id===port))throw Error('This shared input no longer exists.');
  if(copy.root===port)copy.root=next;
  for(const n of copy.nodes)if(n.node_id!==destination)for(const p of flowPorts(n))if(p.next===port)setFlowPort(n,p.id,next);
 }else{
  const node=copy.nodes.find(n=>n.node_id===source);
  if(!node||!flowPorts(node).some(p=>p.id===port))throw Error('The output no longer exists.');
  setFlowPort(node,port,next);
 }
 validateFlowWires(copy);return copy;
}
export function removeFlowNode(def:FlowDefinition,id:string):FlowDefinition {
 const copy=structuredClone(def),node=copy.nodes.find(n=>n.node_id===id);
 if(!node)return copy;
 // Actions are removed from their line; branching nodes leave disconnected ends.
 const replacement=node.kind==='actions'||node.kind==='send_input'?String(node.next??'unconnected'):'unconnected';
 if(copy.root===id)copy.root=replacement;
 for(const n of copy.nodes)for(const p of flowPorts(n))if(p.next===id)setFlowPort(n,p.id,replacement);
 copy.nodes=copy.nodes.filter(n=>n.node_id!==id);
 const metadata=copy.layout as {actionDrafts?:Record<string,unknown>;actionBindings?:Record<string,unknown>}|undefined;
 if(metadata){delete metadata.actionDrafts?.[id];const source=JSON.stringify(copy.nodes);for(const name of Object.keys(metadata.actionBindings??{}))if(!source.includes('"parameter_ref":"'+name+'"')){delete metadata.actionBindings![name];copy.parameters=copy.parameters.filter(p=>p.parameter_id!==name);}}
 // Output identities remain authored: removing a node must not destroy caller wiring.
 return copy;
}
export function renameFlowOutput(def:FlowDefinition,id:string,label:string):FlowDefinition {
 const copy=structuredClone(def),output=copy.outputs.find(o=>o.output_id===id);
 if(!output)throw Error('The output no longer exists.');output.label=label;return copy;
}
