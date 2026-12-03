import {nextId,type FlowDefinition,type Point} from './model';
import {flowPorts,wireFlow,validateFlowWires,setFlowPort} from './flowGraph';
import {borderPoint} from './flowBorder';

export function flowBoundaryDrop(point:Point,size:{width:number;height:number},tolerance:number):Point|null {
 if(point.x < -tolerance || point.y < -tolerance || point.x > size.width+tolerance || point.y > size.height+tolerance)return null;
 if(Math.min(Math.abs(point.x),Math.abs(point.y),Math.abs(size.width-point.x),Math.abs(size.height-point.y))>tolerance)return null;
 return borderPoint({x:point.x/size.width,y:point.y/size.height});
}
export function removeFlowExit(def:FlowDefinition,output:string):FlowDefinition {
 const copy=structuredClone(def),ids=new Set(copy.nodes.filter(n=>n.kind==='return'&&n.output_ref===output).map(n=>n.node_id));
 if(ids.has(copy.root))copy.root='unconnected';
 for(const n of copy.nodes)for(const p of flowPorts(n))if(ids.has(p.next)){setFlowPort(n,p.id,'unconnected');}
 copy.nodes=copy.nodes.filter(n=>!ids.has(n.node_id));copy.outputs=copy.outputs.filter(o=>o.output_id!==output);
 const layout=copy.layout as {removedOutputs?:string[];removedOutputNodes?:string[]}|undefined;
 copy.layout={...layout,removedOutputs:[...new Set([...(layout?.removedOutputs??[]),output])],removedOutputNodes:[...new Set([...(layout?.removedOutputNodes??[]),...ids])]};return copy;
}
export function flowWireTarget(def:FlowDefinition,source:string,port:string){return source==='entry'?def.root:source==='join'?port:flowPorts(def.nodes.find(n=>n.node_id===source)!).find(p=>p.id===port)?.next;}
export function reconnectFlowExit(def:FlowDefinition,output:string,target:string){
 const ids=new Set(def.nodes.filter(n=>n.kind==='return'&&n.output_ref===output).map(n=>n.node_id));if(ids.has(target))return def;
 let copy=structuredClone(def);if(ids.has(copy.root))copy.root=target;
 for(const n of copy.nodes)for(const p of flowPorts(n))if(ids.has(p.next)){setFlowPort(n,p.id,target);}
 copy=removeFlowExit(copy,output);validateFlowWires(copy);return copy;
}
export function reconnectFlowWire(def:FlowDefinition,source:string,port:string,target:string|null){
 const old=def.nodes.find(n=>n.node_id===flowWireTarget(def,source,port));let next=wireFlow(def,source,port,target);
 // Deleting a wire never deletes the destination or its output identity.
 if(target===null)return next;
 const remaining=next.nodes.filter(n=>n.kind==='return'&&n.output_ref===old?.output_ref);
 if(old?.kind==='return'&&!remaining.some(end=>next.root===end.node_id||next.nodes.some(n=>flowPorts(n).some(p=>p.next===end.node_id))))next=removeFlowExit(next,String(old.output_ref));
 return next;
}
export type FlowWireSource={source:string;port:string;core?:boolean;exit?:string};
/** The held-target preview and release must admit exactly the same connection. */
export function connectFlowWire(def:FlowDefinition,from:FlowWireSource,target:string):FlowDefinition {
 if(from.source==='exit')throw Error('This exit has no incoming line. Connect from Entry or a check output.');
 if(from.core&&from.exit)return reconnectFlowExit(def,from.exit,target);
 return reconnectFlowWire(def,from.source,from.port,target);
}
/** Merge a shared continuation into another. Actions after the moved junction
 * become independent prefixes so each incoming path retains its behavior. */
export function mergeFlowJunction(def:FlowDefinition,from:string,to:string){
 if(from===to)throw Error('Choose another junction.');
 const copy=structuredClone(def),nodes=new Map(copy.nodes.map(n=>[n.node_id,n]));if(!nodes.has(from)||!nodes.has(to))throw Error('The junction no longer exists.');
 const references:{node?:typeof copy.nodes[number];port:string}[]=[];if(copy.root===from)references.push({port:'root'});for(const node of copy.nodes)for(const port of flowPorts(node))if(port.next===from)references.push({node,port:port.id});if(references.length<2)throw Error('This junction is no longer shared.');
 const counts=new Map<string,number>();for(const id of [copy.root,...copy.nodes.flatMap(n=>flowPorts(n).map(p=>p.next))])counts.set(id,(counts.get(id)??0)+1);
 const shared:typeof copy.nodes=[],visited=new Set<string>();let id=from;while(nodes.has(id)&&!visited.has(id)){const node=nodes.get(id)!;if(!['actions','send_input'].includes(node.kind)||id!==from&&(counts.get(id)??0)>1)break;visited.add(id);shared.push(node);id=String(node.next??'unconnected');}
 if(shared.some(node=>node.node_id===to))throw Error('These junctions cannot be merged into their own continuation.');
 const copies:Record<string,string>={},used=copy.nodes.map(n=>n.node_id),metadata=copy.layout as {actionDrafts?:Record<string,unknown>}|undefined;
 for(const reference of references){let next=to;for(const node of [...shared].reverse()){const newId=nextId('action',used);used.push(newId);const cloned={...structuredClone(node),node_id:newId,next};copy.nodes.push(cloned);copies[newId]=node.node_id;if(metadata?.actionDrafts?.[node.node_id]!==undefined)(metadata.actionDrafts??={})[newId]=structuredClone(metadata.actionDrafts[node.node_id]);next=newId;}if(reference.node)setFlowPort(reference.node,reference.port,next);else copy.root=next;}
 const removed=new Set(shared.map(n=>n.node_id));copy.nodes=copy.nodes.filter(n=>!removed.has(n.node_id));for(const id of removed)if(metadata?.actionDrafts)delete metadata.actionDrafts[id];
 validateFlowWires(copy);return {definition:copy,copies};
}
/** Nearest-arrow regions keep generous targets without stealing a neighbour. */
export function flowArrowHit(center:Point,peers:Point[],radius:number):Point[]{
 let polygon=[{x:center.x-radius,y:center.y-radius},{x:center.x+radius,y:center.y-radius},{x:center.x+radius,y:center.y+radius},{x:center.x-radius,y:center.y+radius}];
 for(const peer of peers){if(peer===center)continue;const normal={x:peer.x-center.x,y:peer.y-center.y};if(!normal.x&&!normal.y)continue;const limit=(peer.x*peer.x+peer.y*peer.y-center.x*center.x-center.y*center.y)/2-.01,next:Point[]=[];
  polygon.forEach((end,i)=>{const start=polygon[(i+polygon.length-1)%polygon.length],a=start.x*normal.x+start.y*normal.y-limit,b=end.x*normal.x+end.y*normal.y-limit;if((a<=0)!==(b<=0)){const t=a/(a-b);next.push({x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t});}if(b<=0)next.push(end);});polygon=next;
 }return polygon;
}
export function extendFlowExit(def:FlowDefinition,source:string,port:string){
 if(def.outputs.length>=8)throw Error('A flowchart can have at most eight exits. Move an existing exit or reconnect its arrow.');
 const layout=def.layout as {removedOutputs?:string[];removedOutputNodes?:string[]}|undefined;
 const output=!def.outputs.length&&!layout?.removedOutputs?.includes('out')?'out':nextId('output',[...def.outputs.map(o=>o.output_id),...layout?.removedOutputs??[]]),node=nextId('exit',[...def.nodes.map(n=>n.node_id),...layout?.removedOutputNodes??[]]);
 const from=def.nodes.find(n=>n.node_id===source),label=from&&flowPorts(from).find(p=>p.id===port)?.label||'Exit';
 const next={...structuredClone(def),outputs:[...def.outputs,{output_id:output,label}],nodes:[...def.nodes,{node_id:node,kind:'return',output_ref:output}]};
 return {definition:reconnectFlowWire(next,source,port,node),output};
}
