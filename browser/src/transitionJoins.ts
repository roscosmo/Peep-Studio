import type {Scene,Route,Command,Point} from './model';
import {nextId} from './model';
import {flowPorts,setFlowPort} from './flowGraph';
import {responsePath,stateTransition} from './stateTransitions';
import type {Layout} from './layout';

type Response=NonNullable<Route['response']>;
type JoinLocations=Record<string,{routeId:string;nodeId:string;actionOffset?:number}>;
export type JunctionDirection='left'|'right'|'top'|'bottom';
export type TransitionJoins={locations?:Record<string,JoinLocations>;joins:Record<string,{route:Route;position:Point;orientation?:JunctionDirection;stationaryEdge?:string;stationaryAxis?:'x'|'y';anchoredEdges?:string[]}>;sources:Record<string,{source:Response;published:Response}>};
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const empty=():TransitionJoins=>({joins:{},sources:{}});
export function readTransitionJoins(value:unknown):Record<string,TransitionJoins>{
 const all=value as Record<string,TransitionJoins>;if(!all||typeof all!=='object'||Array.isArray(all)||JSON.stringify(all).length>8_388_608)throw Error('Invalid saved transition joins.');
 const valid=(s:string)=>/^[a-z][a-z0-9_.-]{0,127}$/.test(s);
 const response=(r:Response)=>r&&typeof r.root==='string'&&Array.isArray(r.nodes)&&r.nodes.length<=4096&&r.nodes.every(n=>valid(n.node_id)&&typeof n.kind==='string');
 for(const [scene,w]of Object.entries(all)){
  if(!valid(scene)||!w?.joins||typeof w.joins!=='object'||Array.isArray(w.joins)||!w.sources||typeof w.sources!=='object'||Array.isArray(w.sources)||Object.keys(w.joins).length>512)throw Error('Invalid saved transition joins.');
  for(const [id,j]of Object.entries(w.joins))if(!valid(id)||j.route?.route_id!==id||!valid(j.route.machine_ref)||!response(j.route.response!)||![j.position?.x,j.position?.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=100000)||(j.orientation!==undefined&&!['left','right','top','bottom'].includes(j.orientation)))throw Error('Invalid saved transition junction.');
  if(w.locations)for(const [route,locations]of Object.entries(w.locations)){if(!valid(route)||!locations||typeof locations!=='object'||Array.isArray(locations))throw Error('Invalid shared transition locations.');for(const [node,location]of Object.entries(locations))if(!valid(node)||!location||!valid(location.routeId)||!valid(location.nodeId)||(location.actionOffset!==undefined&&!Number.isInteger(location.actionOffset)))throw Error('Invalid shared transition location.');}
  for(const [id,r]of Object.entries(w.sources))if(!valid(id)||!response(r.source)||!response(r.published))throw Error('Invalid saved shared transition.');
 }
 return structuredClone(all);
}
/** Restore only editor representations whose published source still matches. */
export function withTransitionJoins(scene:Scene,layout:Layout):Scene{
 const w=layout.transitionJoins?.[scene.scene_id];if(!w)return scene;
 return {...scene,machine_logic:{...scene.machine_logic,routes:[...scene.machine_logic.routes.map(r=>{const saved=w.sources[r.route_id];return saved&&same(r.response,saved.published)?{...r,response:structuredClone(saved.source)}:r;}),...Object.values(w.joins).map(j=>structuredClone(j.route))]}};
}
function redirect(response:Response,old:string,next:string){if(response.root===old)response.root=next;for(const node of response.nodes)for(const port of flowPorts(node))if(port.next===old)setFlowPort(node,port.id,next);}
function reachable(response:Response,start=response.root){const found=new Set<string>(),pending=[start];while(pending.length){const id=pending.pop()!;if(found.has(id))continue;const n=response.nodes.find(n=>n.node_id===id);if(!n)continue;found.add(id);pending.push(...flowPorts(n).map(p=>p.next));}return found;}
function split(scene:Scene,edgeId:string,count:number){
 const edge=stateTransition(scene,edgeId);if(!edge||edge.kind!=='ending')throw Error('Join a transition leading to a State or Scene.');
 const route=structuredClone(edge.route),path=edge.path;let remaining=count,root=edge.target.node_id;
 for(const original of path){if(original.kind!=='actions')break;const node=route.response!.nodes.find(n=>n.node_id===original.node_id)!,actions=node.actions as unknown[];
  if(remaining<actions.length){if(remaining===0)root=node.node_id;else{const id=nextId('join_tail',route.response!.nodes.map(n=>n.node_id));route.response!.nodes.push({...structuredClone(node),node_id:id,actions:actions.slice(remaining)});node.actions=actions.slice(0,remaining);node.next=id;root=id;}break;}remaining-=actions.length;
 }
 return {edge,route,root};
}
function sourceTransition(scene:Scene,edgeId:string){
 let edge=stateTransition(scene,edgeId);if(edge)return edge;
 const [kind,id,...parts]=edgeId.split(':'),route=scene.machine_logic.routes.find(r=>r.route_id===id);if(!route?.response)return null;
 const call=route.response.nodes.find(n=>n.kind==='call'),decision=route.response.nodes.find(n=>n.kind==='decision'||n.kind==='target');
 const node=kind==='when_true'||kind==='when_false'?decision:['route','blocked','output'].includes(kind)?call:undefined;
 const port=node?.kind==='call'?'continuation:'+(kind==='blocked'?'blocked':kind==='output'?parts.join(':'):'out'):node?node.kind==='target'?(kind==='when_true'?'when_found':'when_missing'):kind:undefined;
 const next=node&&port?flowPorts(node).find(p=>p.id===port)?.next:route.response.root;
 if(next&&next!=='unconnected')return null;
 const terminal=nextId('join_end',route.response.nodes.map(n=>n.node_id));route.response.nodes.push({node_id:terminal,kind:'return'});
 if(node&&port)setFlowPort(node,port,terminal);else route.response.root=terminal;
 return stateTransition(scene,edgeId);
}
function connectEndpoint(scene:Scene,edgeId:string,id:string){
 const edge=sourceTransition(scene,edgeId);if(!edge||edge.kind!=='ending')throw Error('Choose a transition output to join.');
 const route=edge.route,last=edge.path.filter(n=>n.kind==='actions').at(-1),fresh=nextId('join_end',route.response!.nodes.map(n=>n.node_id));
 route.response!.nodes.push({node_id:fresh,kind:'return',target_state:id});
 if(last)route.response!.nodes.find(n=>n.node_id===last.node_id)!.next=fresh;
 else if(edge.slot.node)setFlowPort(route.response!.nodes.find(n=>n.node_id===edge.slot.node)!,edge.slot.port,fresh);else route.response!.root=fresh;
 const used=reachable(route.response!);route.response!.nodes=route.response!.nodes.filter(n=>used.has(n.node_id)||n.node_id!==edge.target.node_id);
}
/** Compare reachable continuations independent of their local node IDs. */
function responseSignature(response:Response){
 const ids=new Map<string,string>(),nodes:Record<string,unknown>[]=[];
 const visit=(id:string):string=>{if(id==='unconnected')return id;if(ids.has(id))return ids.get(id)!;const n=response.nodes.find(v=>v.node_id===id);if(!n)throw Error('The shared continuation has a missing node.');const key='n'+ids.size;ids.set(id,key);const copy=structuredClone(n);copy.node_id=key;nodes.push(copy);for(const p of flowPorts(copy))setFlowPort(copy,p.id,visit(p.next));return key;};
 const sort=(v:unknown):unknown=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.entries(v as Record<string,unknown>).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,sort(x)])):v;
 return JSON.stringify(sort({root:visit(response.root),nodes}));
}
function directJoin(response:Response,id:string){const root=response.nodes.find(n=>n.node_id===response.root);return root?.kind==='return'&&root.target_state===id;}
export function junctionMergeMode(scene:Scene,layout:Layout,from:string,to:string):'source_passthrough'|'target_passthrough'|'target_reaches_source'|'same'|'different'|null{
 const joins=layout.transitionJoins?.[scene.scene_id]?.joins,a=joins?.[from],b=joins?.[to];if(!a||!b||from===to||a.route.machine_ref!==b.route.machine_ref||!a.route.response||!b.route.response)return null;
 if(directJoin(a.route.response,to))return 'source_passthrough';if(directJoin(b.route.response,from))return 'target_passthrough';
 if(responsePath(b.route,b.route.response.root)?.at(-1)?.target_state===from)return 'target_reaches_source';
 if(responseSignature(a.route.response)===responseSignature(b.route.response))return 'same';
 return responsePath(a.route,a.route.response.root)?'different':null;
}
/** Copy the dragged junction's actions onto one incoming path. The old
 * destination is replaced by the dropped-on junction's shared continuation. */
function prependJoinActions(response:Response,end:Response['nodes'][number],tail:Response){
 const path=responsePath({response:tail} as Route,tail.root);if(!path)throw Error('This junction continuation cannot be merged safely.');
 const actions=path.filter(node=>node.kind==='actions');if(!actions.length)return;
 const names=new Map<string,string>();for(const node of actions)names.set(node.node_id,nextId('join_node',[...response.nodes.map(n=>n.node_id),...names.values()]));
 for(let i=0;i<actions.length;i++){const copy=structuredClone(actions[i]);copy.node_id=names.get(copy.node_id)!;copy.next=i+1<actions.length?names.get(actions[i+1].node_id)!:end.node_id;response.nodes.push(copy);}
 redirect(response,end.node_id,names.get(actions[0].node_id)!);
 // redirect also sees the newly copied last action; restore its endpoint.
 response.nodes.find(n=>n.node_id===names.get(actions.at(-1)!.node_id))!.next=end.node_id;
}
/** Keep a target continuation that already leads through the dragged junction,
 * without creating a cycle when the two dots become one. */
function inlineJoinContinuation(response:Response,end:Response['nodes'][number],tail:Response){
 const names=new Map<string,string>();for(const node of tail.nodes)names.set(node.node_id,nextId('join_node',[...response.nodes.map(n=>n.node_id),...names.values()]));
 for(const node of tail.nodes){const copy=structuredClone(node);copy.node_id=names.get(node.node_id)!;for(const port of flowPorts(copy))if(names.has(port.next))setFlowPort(copy,port.id,names.get(port.next)!);response.nodes.push(copy);}
 redirect(response,end.node_id,names.get(tail.root)??'unconnected');response.nodes=response.nodes.filter(n=>n.node_id!==end.node_id);
}
/** Joining is an explicit editor operation. No private fields reach PeepOS. */
export function joinTransitionCommand(sourceEdge:string,targetEdge:string,afterActions:number,position:Point,stationaryAxis?:'x'|'y'):Command{return {stationary_axis:stationaryAxis,kind:'studio.join_transitions',source_edge:sourceEdge,target_edge:targetEdge,after_actions:afterActions,position};}
export function prepareTransitionJoins(scene:Scene,layout:Layout,commands:Command[]):{commands:Command[];layout:Layout}{
 if(!layout.transitionJoins?.[scene.scene_id]&&!commands.some(c=>c.kind==='studio.join_transitions'||c.kind==='studio.connect_join'))return {commands,layout};
 const w=structuredClone(layout.transitionJoins?.[scene.scene_id]??empty()),view=structuredClone(scene),forward:Command[]=[];let changed=false;
 for(const c of commands){
  if(c.scene_id&&c.scene_id!==scene.scene_id){forward.push(c);continue;}
  if(c.kind==='studio.merge_joins'){
   const from=String(c.from_join),to=String(c.to_join),current={...layout,transitionJoins:{...layout.transitionJoins,[scene.scene_id]:w}},mode=junctionMergeMode(view,current,from,to);
   if(!mode)throw Error('These junctions cannot be merged safely.');
   const removed=w.joins[from],kept=w.joins[to];if(mode==='target_passthrough'){kept.route.response=structuredClone(removed.route.response);const targetRoute=view.machine_logic.routes.find(r=>r.route_id===to);if(targetRoute)targetRoute.response=structuredClone(removed.route.response);}
   for(const route of view.machine_logic.routes){if(route.route_id===from||!route.response)continue;const live=reachable(route.response);for(const node of [...route.response.nodes])if(live.has(node.node_id)&&node.kind==='return'&&node.target_state===from){
    if(route.route_id===to&&mode==='target_reaches_source'){inlineJoinContinuation(route.response,node,removed.route.response!);continue;}
    node.target_state=to;if(mode==='different')prependJoinActions(route.response,node,removed.route.response!);
   }}
   // A merged-through junction inherits the original incoming geometry. The
   // disappearing connector is not itself a useful stationary branch.
   if(kept.stationaryEdge?.split(':')[1]===from){
    if(removed.stationaryEdge){kept.stationaryEdge=removed.stationaryEdge;kept.stationaryAxis=removed.stationaryAxis;}
    else delete kept.stationaryEdge;
   }
   kept.anchoredEdges=[...new Set([...(kept.anchoredEdges??[]),...(removed.anchoredEdges??[])])].filter(edge=>edge.split(':')[1]!==from);
   view.machine_logic.routes=view.machine_logic.routes.filter(r=>r.route_id!==from);delete w.joins[from];changed=true;
  }else if(c.kind==='studio.connect_join'){
   const id=String(c.join_id),j=w.joins[id],source=sourceTransition(view,String(c.source_edge));if(!j||!source||source.route.machine_ref!==j.route.machine_ref)throw Error('Join transitions within the same machine.');connectEndpoint(view,String(c.source_edge),id);changed=true;
  }else if(c.kind==='studio.join_transitions'){
   const source=sourceTransition(view,String(c.source_edge)),target=split(view,String(c.target_edge),Number(c.after_actions));
   if(!source||source.kind!=='ending')throw Error('Choose a connected transition to join.');
   if(source.edgeId===target.edge.edgeId)throw Error('A transition cannot join itself.');
   if(source.route.machine_ref!==target.route.machine_ref)throw Error('Join transitions within the same machine.');
   if(!Number.isInteger(c.after_actions)||Number(c.after_actions)<0)throw Error('Invalid join position.');
   const scope=source.route.route_id.startsWith('behavior.')?source.route.route_id.split('.').slice(0,2).join('.')+'.':'';
   const id=scope+nextId('studio_join',[...view.machine_logic.routes.map(r=>r.route_id.slice(scope.length)),...view.states.map(s=>s.state_id.slice(scope.length))]);
   const tailIds=reachable(target.route.response!,target.root),tail=target.route.response!.nodes.filter(n=>tailIds.has(n.node_id));
   const route:Route={...target.route,route_id:id,from_states:[id],response:{root:target.root,nodes:structuredClone(tail)}};
   w.joins[id]={route,position:structuredClone(c.position as Point),stationaryEdge:String(c.target_edge),...(c.stationary_axis==='x'||c.stationary_axis==='y'?{stationaryAxis:c.stationary_axis}:{})};
   // Replace the chosen suffix with an editor junction endpoint. Other existing
   // approaches to that same suffix intentionally join it as well.
   const retained=new Set<string>();for(const n of target.route.response!.nodes.filter(n=>!tailIds.has(n.node_id)))for(const p of flowPorts(n))if(p.next!==target.root&&tailIds.has(p.next))for(const key of reachable(target.route.response!,p.next))retained.add(key);
   target.route.response!.nodes=target.route.response!.nodes.filter(n=>!tailIds.has(n.node_id)||retained.has(n.node_id));target.route.response!.nodes.push({node_id:target.root,kind:'return',target_state:id});
   view.machine_logic.routes=view.machine_logic.routes.map(r=>r.route_id===target.route.route_id?target.route:r);
   connectEndpoint(view,String(c.source_edge),id);
   view.machine_logic.routes.push(route);changed=true;
  }else if(c.kind==='scene.machines.set'){view.machine_logic=structuredClone(c.machine_logic as Scene['machine_logic']);changed=true;}
  else if(c.kind==='scene.machine.set'){const machine=structuredClone(c.machine as Scene['machine_logic']['machines'][number]),i=view.machine_logic.machines.findIndex(m=>m.machine_id===machine.machine_id);if(i<0)view.machine_logic.machines.push(machine);else view.machine_logic.machines[i]=machine;changed=true;}
  else if(c.kind==='scene.machine.set_entry'){view.machine_logic.machines=view.machine_logic.machines.map(m=>m.machine_id===c.machine_id?{...m,entry_state:c.state_id as string|null}:m);changed=true;}
  else if(c.kind==='scene.flowchart.link'){view.machine_logic.flowchart_links=[...(view.machine_logic.flowchart_links??[]).filter(l=>l.flowchart_id!==c.flowchart_id),{flowchart_id:String(c.flowchart_id),definition_ref:String(c.definition_ref)}];forward.push(c);changed=true;}
  else if(c.kind==='scene.flowchart.unlink'){view.machine_logic.flowchart_links=view.machine_logic.flowchart_links?.filter(l=>l.flowchart_id!==c.flowchart_id);forward.push(c);changed=true;}
  else if(c.kind==='scene.response.set'){const r=structuredClone(c.route as Route),index=view.machine_logic.routes.findIndex(v=>v.route_id===r.route_id);if(index<0)view.machine_logic.routes.push(r);else view.machine_logic.routes[index]=r;changed=true;}
  else if(c.kind==='scene.response.remove'){view.machine_logic.routes=view.machine_logic.routes.filter(r=>r.route_id!==c.route_id);changed=true;}
  else forward.push(c);
 }
 if(!changed)return {commands,layout};
 for(const [id,j]of Object.entries(w.joins)){const edited=view.machine_logic.routes.find(r=>r.route_id===id);if(edited)j.route=structuredClone(edited);}
 // A junction is meaningful only while at least two paths enter it. Fold a
 // single surviving continuation back into its response without losing nodes.
 let folded=true;
 while(folded){folded=false;for(const [id,j]of Object.entries(w.joins)){
  const incoming=view.machine_logic.routes.flatMap(r=>{if(!r.response||r.route_id===id)return [];const live=reachable(r.response);return r.response.nodes.filter(n=>live.has(n.node_id)&&n.kind==='return'&&n.target_state===id).map(n=>({r,n}));});
  if(incoming.length!==1)continue;
  const {r,n}=incoming[0];if(r.from_states.length>1&&!Object.hasOwn(w.joins,r.route_id))continue;
  const response=r.response!,count=Number(response.root===n.node_id)+response.nodes.reduce((sum,node)=>sum+flowPorts(node).filter(p=>p.next===n.node_id).length,0);
  if(count!==1)continue;
  const tail=structuredClone(j.route.response!),names=new Map<string,string>();for(const item of tail.nodes)names.set(item.node_id,nextId('join_node',[...response.nodes.map(v=>v.node_id),...names.values()]));
  for(const item of tail.nodes){const copy=structuredClone(item);copy.node_id=names.get(item.node_id)!;for(const port of flowPorts(copy))if(names.has(port.next))setFlowPort(copy,port.id,names.get(port.next)!);response.nodes.push(copy);}
  redirect(response,n.node_id,names.get(tail.root)??'unconnected');response.nodes=response.nodes.filter(item=>item.node_id!==n.node_id);
  delete w.joins[id];view.machine_logic.routes=view.machine_logic.routes.filter(route=>route.route_id!==id);folded=true;break;
 }}

 const expand=(response:Response,stack:string[]=[],locations:JoinLocations={})=>{
  const result=structuredClone(response),expanded=new Map<string,string>();
  for(const node of [...result.nodes]){const id=String(node.target_state??''),join=Object.hasOwn(w.joins,id)?w.joins[id]:undefined;if(node.kind!=='return'||!join)continue;
   if(stack.includes(id))throw Error('This connection would create a transition loop.');
   let root=expanded.get(id);
   if(!root){const nestedLocations:JoinLocations={};const nested=expand(join.route.response!,[...stack,id],nestedLocations);const names=new Map<string,string>();for(const n of nested.nodes)names.set(n.node_id,nextId('join_node',[...result.nodes.map(v=>v.node_id),...names.values()]));root=names.get(nested.root)??'unconnected';
    for(const n of nested.nodes){const copy=structuredClone(n);copy.node_id=names.get(n.node_id)!;locations[copy.node_id]=nestedLocations[n.node_id]??{routeId:id,nodeId:n.node_id};for(const p of flowPorts(copy))if(names.has(p.next))setFlowPort(copy,p.id,names.get(p.next)!);result.nodes.push(copy);}expanded.set(id,root);
   }
   redirect(result,node.node_id,root);result.nodes=result.nodes.filter(n=>n.node_id!==node.node_id);
  }
  return result;
 };
 w.sources={};w.locations={};
 const routes=view.machine_logic.routes.filter(r=>!Object.hasOwn(w.joins,r.route_id)).map(r=>{if(!r.response)return r;const locations:JoinLocations={};const published=expand(r.response,[],locations);w.locations![r.route_id]=locations;if(!same(published,r.response))w.sources[r.route_id]={source:structuredClone(r.response),published:structuredClone(published)};return {...r,response:published};});
 // Validate isolated/detached common sections too, including cycles.
 for(const [id,j]of Object.entries(w.joins))expand(j.route.response!,[id]);
 const next={...layout,transitionJoins:{...layout.transitionJoins,[scene.scene_id]:w}};
 return {commands:[...forward,{kind:'scene.machines.set',scene_id:scene.scene_id,machine_logic:{...view.machine_logic,routes}},...routes.filter(r=>r.route_id.startsWith('behavior.')).map(route=>({kind:'scene.response.set',scene_id:scene.scene_id,route}))],layout:next};
}

/** Remember the successful public pipeline's projected form, including action
 * splitting and checked-movement publication. Never called on load. */
export function recordTransitionJoinPublication(scene:Scene,layout:Layout,remap:Record<string,{nodeId:string;index:number}>={}):Layout{
 const saved=layout.transitionJoins?.[scene.scene_id];if(!saved)return layout;
 const next=structuredClone(layout),w=next.transitionJoins![scene.scene_id];
 for(const [id,value]of Object.entries(w.sources)){const response=scene.machine_logic.routes.find(r=>r.route_id===id)?.response;if(response)value.published=structuredClone(response);}
 const original=structuredClone(w.locations??{});
 for(const [key,target]of Object.entries(remap)){const [route,node,index]=key.split(':'),source=original[route]?.[node];if(source)(w.locations![route]??={})[target.nodeId]={...source,actionOffset:Number(index)-target.index};}
 return next;
}
