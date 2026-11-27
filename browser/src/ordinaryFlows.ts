import type {FlowDefinition,Logic,Route} from './model';
import {flowPorts,setFlowPort} from './flowGraph';

type Node=NonNullable<Route['response']>['nodes'][number];
export type OrdinaryFlowRecord={scope?:string;definition:FlowDefinition;calls:{route:string;call:Node;entry:string;index:number;nodes:string[];publishedNodes:Node[];root:boolean;incoming:{node:string;port:string}[]}[]};
export type OrdinaryFlows=Record<string,OrdinaryFlowRecord>;
const canonical=(v:any):any=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a:unknown,b:unknown)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export const isOrdinaryFlow=(d:FlowDefinition)=>(d.layout as {responseLocal?:boolean}|undefined)?.responseLocal===true;
function remap(route:Route,from:string,to:string){
 if(route.response!.root===from)route.response!.root=to;
 for(const n of route.response!.nodes)for(const p of flowPorts(n))if(p.next===from)setFlowPort(n,p.id,to);
}
/** Restore editor boxes only. Public response nodes remain the execution source. */
export function restoreOrdinaryFlows(graph:Logic,records?:OrdinaryFlows){
 for(const record of Object.values(records??{})){
  const target=record.scope?(graph.instance_behaviors as any)?.behaviors?.find((b:any)=>b.behavior_id===record.scope)?.machine_logic as Logic|undefined:graph;if(!target)continue;
  const found=record.calls.filter(c=>{const r=target.routes.find(r=>r.route_id===c.route);return r?.response&&c.publishedNodes.every(n=>same(n,r.response!.nodes.find(v=>v.node_id===n.node_id)))&&(!c.root||r.response.root===c.entry)&&c.incoming.every(e=>flowPorts(r.response!.nodes.find(n=>n.node_id===e.node)??{node_id:'missing',kind:'return'}).some(p=>p.id===e.port&&p.next===c.entry));});if(!found.length)continue;
  target.flowcharts=[...(target.flowcharts??[]).filter(d=>d.flowchart_id!==record.definition.flowchart_id),structuredClone(record.definition)];
  for(const c of found){const r=target.routes.find(r=>r.route_id===c.route)!;if(!r.response)continue;
   r.response.nodes=r.response.nodes.filter(n=>!c.nodes.includes(n.node_id));if(c.root)r.response.root=c.call.node_id;for(const edge of c.incoming){const n=r.response.nodes.find(n=>n.node_id===edge.node);if(n)setFlowPort(n,edge.port,c.call.node_id);}r.response.nodes.splice(c.index,0,structuredClone(c.call));
  }
 }
}
function resolve(value:any,args:Record<string,any>):any{
 if(Array.isArray(value))return value.map(v=>resolve(v,args));
 if(!value||typeof value!=='object')return value;
 if(typeof value.parameter_ref==='string'){
  if(!Object.hasOwn(args,value.parameter_ref))throw Error('Configure the flowchart input '+value.parameter_ref+' before making it response-local.');
  const actual=args[value.parameter_ref];return value.member?String(actual)+'.'+value.member:structuredClone(actual);
 }
 const result=Object.fromEntries(Object.entries(value).map(([k,v])=>[k,resolve(v,args)]));
 if(result.binding&&typeof result.binding==='object'){Object.assign(result,result.binding);delete result.binding;}
 return result;
}
/** Compose the public ordinary DAG. Each internal node is emitted once; shared
 * edges still name one shared identity. This does not expand paths or run logic. */
export function publishOrdinaryFlows(input:Logic):{graph:Logic;records:OrdinaryFlows}{
 const graph=structuredClone(input),records:OrdinaryFlows={};
 for(const d of graph.flowcharts??[]){if(!isOrdinaryFlow(d))continue;
  const calls=graph.routes.flatMap(r=>(r.response?.nodes??[]).filter(n=>n.kind==='call'&&n.flowchart_ref===d.flowchart_id).map(call=>({r,call})));
  if(calls.length>1)throw Error('A response-local flowchart belongs to one response. Choose reusable authoring explicitly before sharing it.');
  if(!calls.length)continue;
  const record:OrdinaryFlowRecord={definition:structuredClone(d),calls:[]};records[d.flowchart_id]=record;
  for(const {r,call}of calls){
   const used=new Set(r.response!.nodes.map(n=>n.node_id)),ids=new Map<string,string>();
   for(const n of d.nodes){if(n.kind==='return'&&n.output_ref)continue;const base=(d.flowchart_id+'.'+n.node_id).slice(0,56);let id=base,i=1;while(used.has(id))id=base+'_'+i++;used.add(id);ids.set(n.node_id,id);}
   const continuations=call.continuations as Record<string,string>??{};
   for(const n of d.nodes)if(n.kind==='return'&&n.output_ref)ids.set(n.node_id,continuations[String(n.output_ref)]??'unconnected');
   const captures=new Map(d.nodes.filter(n=>n.kind==='target').map(n=>[String(n.target_id),ids.get(n.node_id)+'.target']));
   const args={...(d.layout as any)?.actionBindings,...call.arguments as object};
   const nodes=d.nodes.filter(n=>!(n.kind==='return'&&n.output_ref)).map(source=>{
    const n=resolve(source,args) as Node;n.node_id=ids.get(source.node_id)!;
    for(const p of flowPorts(n))setFlowPort(n,p.id,ids.get(p.next)??p.next);
    if(n.kind==='target'){n.target_id=captures.get(String(n.target_id));delete n.label;if((n.search as any)?.direction==='facing'&&!n.facing_ref)n.facing_ref='unconfigured';}
    if(n.kind==='decision'&&!n.label)n.label='Condition';
    for(const p of ['when_true','when_false','when_found','when_missing'])if(n[p]&&!(n[p] as any).label)(n[p] as any).label=({when_true:'True',when_false:'False',when_found:'Found',when_missing:'Nothing found'} as any)[p];
    if(n.kind==='call'){const called=graph.flowcharts?.find(f=>f.flowchart_id===n.flowchart_ref),args=n.arguments as Record<string,unknown>??{};for(const p of called?.parameters??[])if(p.type==='selected_target'&&captures.has(String(args[p.parameter_id])))args[p.parameter_id]=captures.get(String(args[p.parameter_id]));}
    if(n.target_ref&&captures.has(String(n.target_ref)))n.target_ref=captures.get(String(n.target_ref));
    for(const action of n.actions as any[]??[])if(captures.has(action.target_ref))action.target_ref=captures.get(action.target_ref);
    return n;
   });
   const index=r.response!.nodes.findIndex(n=>n.node_id===call.node_id),entry=ids.get(d.root)??d.root,root=r.response!.root===call.node_id,incoming=r.response!.nodes.flatMap(n=>flowPorts(n).filter(p=>p.next===call.node_id).map(p=>({node:n.node_id,port:p.id})));
   r.response!.nodes=r.response!.nodes.filter(n=>n.node_id!==call.node_id);remap(r,call.node_id,entry);r.response!.nodes.push(...nodes);
   record.calls.push({route:r.route_id,call:structuredClone(call),entry,index,root,incoming,publishedNodes:structuredClone(nodes),nodes:nodes.map(n=>n.node_id)});
  }
 }
 graph.flowcharts=graph.flowcharts?.filter(d=>!records[d.flowchart_id]);
 for(const b of (graph.instance_behaviors as any)?.behaviors??[]){const nested=publishOrdinaryFlows(b.machine_logic);b.machine_logic=nested.graph;for(const [key,r]of Object.entries(nested.records))records['behavior.'+b.behavior_id+'.'+key]={...r,scope:b.behavior_id};}
 return {graph,records};
}
