import type {FlowDefinition} from './model';
export type FlowNode = FlowDefinition['nodes'][number];
export type FlowPort = {id:string;label:string;next:string};
export function flowPorts(node:FlowNode):FlowPort[] {
 const ports:FlowPort[]=[];
 if(typeof node.next==='string')ports.push({id:'next',label:'',next:node.next});
 for(const key of ['when_true','when_false','when_found','when_missing']){
  const edge=node[key] as {next?:string;label?:string}|undefined;
  if(edge)ports.push({id:key,label:edge.label??key.replace('when_',''),next:edge.next??''});
 }
 return ports;
}
export function wireFlow(def:FlowDefinition,source:string,port:string,destination:string|null):FlowDefinition {
 const copy=structuredClone(def);
 if(destination!==null&&!copy.nodes.some(n=>n.node_id===destination))throw Error('The destination no longer exists.');
 const next=destination??'unconnected';
 if(source==='entry'){copy.root=next;return copy;}
 const node=copy.nodes.find(n=>n.node_id===source);
 if(!node||!flowPorts(node).some(p=>p.id===port))throw Error('The output no longer exists.');
 if(port==='next')node.next=next;else (node[port] as {next:string}).next=next;
 // Reject cycles without modifying the original definition.
 const visiting=new Set<string>(),done=new Set<string>();
 const walk=(id:string)=>{if(visiting.has(id))throw Error('This connection would create a flowchart loop.');if(done.has(id))return;const n=copy.nodes.find(n=>n.node_id===id);if(!n)return;visiting.add(id);for(const p of flowPorts(n))walk(p.next);visiting.delete(id);done.add(id);};
 for(const n of copy.nodes)walk(n.node_id);
 return copy;
}
export function removeFlowNode(def:FlowDefinition,id:string):FlowDefinition {
 const copy=structuredClone(def),node=copy.nodes.find(n=>n.node_id===id);
 if(!node)return copy;
 // Actions are removed from their line; branching nodes leave disconnected ends.
 const replacement=node.kind==='actions'||node.kind==='send_input'?String(node.next??'unconnected'):'unconnected';
 if(copy.root===id)copy.root=replacement;
 for(const n of copy.nodes)for(const p of flowPorts(n))if(p.next===id){if(p.id==='next')n.next=replacement;else(n[p.id] as {next:string}).next=replacement;}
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
