import {nextId,type Scene,type Route,type Command} from './model';
import {behaviorSelection,behaviors} from './behaviorAuthoring';
import {gridDestinations} from './gridAuthoring';
export type MoveSetup={destination:string;duration:number;moving:string;stateName:string;eventName:string;returnTo:string;animation:string;visual:string};
export function moveContext(scene:Scene,route:Route,action:any){
 const selected=behaviorSelection(scene,route.route_id),b=selected?.behavior;
 const graph=b?.machine_logic??scene.machine_logic,states=b?.states??scene.states,owner=graph.machines.find(m=>m.machine_id===(b?'self':route.machine_ref))!;
 const descriptor=((b as any)?.animated_moves??graph.animated_moves as any)?.moves?.find((m:any)=>m.move_id===action.move_ref);
 const receiver=descriptor&&graph.routes.find(r=>r.machine_ref===owner.machine_id&&r.event_ref===descriptor.completion?.event_ref);
 return {b,graph,states,owner,descriptor,receiver};
}
export function configureAnimatedMove(scene:Scene,routeId:string,nodeId:string,index:number,setup:MoveSetup):Command[]{
 const route=scene.machine_logic.routes.find(r=>r.route_id===routeId);if(!route)throw Error('The transition no longer exists.');
 const action=(route.response?.nodes.find(n=>n.node_id===nodeId)?.actions as any[])?.[index];if(!action)throw Error('The action no longer exists.');
 const c=moveContext(scene,route,action),graph=structuredClone(c.graph),states=structuredClone(c.states),owner=graph.machines.find(m=>m.machine_id===c.owner.machine_id)!;
 if(!setup.destination||!Number.isInteger(setup.duration)||setup.duration<1||setup.duration>2147483647)throw Error('Choose a checked cell and a positive duration.');
 if(!owner.states.includes(setup.returnTo))throw Error('Choose the State to return to when movement finishes.');
 const commands:Command[]=[];
 let moving=setup.moving;
 if(moving==='@new'){
  if(!setup.stateName.trim())throw Error('Name the Moving State.');
  moving=nextId('state',states.map(s=>s.state_id));const state={state_id:moving,display_name:setup.stateName.trim(),object_overrides:[]};states.push(state);owner.states.push(moving);
  if(!c.b)commands.push({kind:'state.add',scene_id:scene.scene_id,state});
 }else if(!owner.states.includes(moving))throw Error('Choose a Moving State in this machine.');
 const events=graph.events as {event_id:string;display_name?:string}[];
 if(!setup.eventName.trim())throw Error('Name the movement-finished trigger.');
 const existing=c.descriptor?.completion?.event_ref;
 const event=existing??events.find(e=>!e.event_id.startsWith('behavior.')&&e.display_name===setup.eventName.trim())?.event_id??nextId('event',events.map(e=>e.event_id));
 if(!events.some(e=>e.event_id===event))events.push({event_id:event,display_name:setup.eventName.trim()});
 const localRoute=graph.routes.find(r=>r.route_id===(c.b?behaviorSelection(scene,routeId)!.id:routeId))!;
 const response=localRoute.response!,node=response.nodes.find(n=>n.node_id===nodeId)!;
 // Clone only this action's linear continuation: other branches keep their destinations.
 let cursor=String(node.next),previous=node;const visited=new Set<string>();
 while(true){
  if(visited.has(cursor))throw Error('This transition contains a loop. Choose a linear outgoing transition for Animated Move.');visited.add(cursor);
  const original=response.nodes.find(n=>n.node_id===cursor);
  if(!original||!['actions','return'].includes(original.kind))throw Error('Animated Move setup needs a State destination after this action. Connect this transition to a State first.');
  const copy=structuredClone(original);copy.node_id=nextId('move_tail',response.nodes.map(n=>n.node_id));response.nodes.push(copy);previous.next=copy.node_id;
  if(copy.kind==='return'){delete copy.target_scene;delete copy.scene_exit_ref;copy.target_state=moving;break;}
  previous=copy;cursor=String(copy.next);
 }
 // Remove only nodes made unreachable by replacing this continuation.
 const reached=new Set<string>();const visit=(id:unknown)=>{if(typeof id!=='string'||reached.has(id))return;reached.add(id);const n=response.nodes.find(n=>n.node_id===id);if(!n)return;const scan=(v:unknown):void=>{if(typeof v==='string'){if(response.nodes.some(n=>n.node_id===v))visit(v);}else if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')Object.values(v).forEach(scan);};for(const [key,value] of Object.entries(n))if(key!=='node_id')scan(value);};visit(response.root);response.nodes=response.nodes.filter(n=>reached.has(n.node_id));
 let receiver=graph.routes.find(r=>r.machine_ref===owner.machine_id&&r.event_ref===event&&r.from_states.includes(moving));
 if(!receiver){receiver={route_id:nextId('response',graph.routes.map(r=>r.route_id)),machine_ref:owner.machine_id,event_ref:event,from_states:[moving],response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:setup.returnTo}]}};graph.routes.push(receiver);}
 const catalog=(c.b as any)?.animated_moves??graph.animated_moves as any;const moveId=c.descriptor?.move_id??nextId('move',catalog?.moves?.map((m:any)=>m.move_id)??[]);
 const destination=c.b?.destinations?.find(d=>d.destination_id===setup.destination)??gridDestinations(scene).find(d=>d.destination_id===setup.destination);
 if(!destination)throw Error('The checked destination no longer exists.');
 const move:any={move_id:moveId,destination_ref:setup.destination,duration_ms:setup.duration,completion:c.b?{event_ref:event}:{machine_ref:owner.machine_id,event_ref:event}};
 if(!c.b){move.owner_ref=owner.machine_id;move.entity_ref=(destination as any).entity_ref;}
 if(setup.animation){if(!setup.visual)throw Error('Choose which artwork plays the movement animation.');move.clip={object_ref:setup.visual,animation_ref:setup.animation,timing:'preserve',repeat:{mode:'until_arrival'}};}
 (node.actions as any[])[index]={kind:'movement.start',move_ref:moveId};
 if(c.b){const all=structuredClone(behaviors(scene)),b=all.behaviors.find(b=>b.behavior_id===c.b!.behavior_id)!;b.states=states;b.machine_logic=graph;if(!b.interface.inputs.includes(event))b.interface.inputs.push(event);commands.push({kind:'scene.machines.set',scene_id:scene.scene_id,machine_logic:{...scene.machine_logic,instance_behaviors:all}});}
 else commands.push({kind:'scene.machines.set',scene_id:scene.scene_id,machine_logic:graph});
 commands.push({kind:'scene.animated_move.set',scene_id:scene.scene_id,...(c.b?{behavior_ref:c.b.behavior_id}:{}),move});
 return commands;
}
/** Reverse the generated waiting-State setup without deleting any authored State
 * or completion response. Complex completion logic must stay explicit. */
export function configureInstantMove(scene:Scene,routeId:string,nodeId:string,index:number,destination:string):Command[]{
 const route=scene.machine_logic.routes.find(r=>r.route_id===routeId);if(!route?.response)throw Error('The transition no longer exists.');
 const action=(route.response.nodes.find(n=>n.node_id===nodeId)?.actions as any[])?.[index];
 const c=moveContext(scene,route,action),response=structuredClone(route.response),node=response.nodes.find(n=>n.node_id===nodeId)!;
 const receiver=c.receiver?.response,finish=receiver?.nodes.find((n:any)=>n.node_id===receiver.root);
 if(c.receiver&&(!finish||finish.kind!=='return'||receiver!.nodes.length!==1))throw Error('The Move finished trigger has authored logic. Keep Animated Move or reconnect its completion logic explicitly before switching to instant movement.');
 (node.actions as any[])[index]={kind:'destination.move',destination_ref:destination};
 let end=node,seen=new Set<string>();while(end.kind==='actions'&&typeof end.next==='string'&&!seen.has(end.node_id)){seen.add(end.node_id);const next=response.nodes.find(n=>n.node_id===end.next);if(!next)break;end=next;}
 const localState=typeof end.target_state==='string'&&c.b?end.target_state.split('.').slice(2).join('.'):end.target_state;
 if(end.kind==='return'&&c.receiver?.from_states.includes(String(localState))&&typeof finish?.target_state==='string')end.target_state=c.b?'behavior.'+c.b.behavior_id+'.'+finish.target_state:finish.target_state;
 return [{kind:'scene.response.set',scene_id:scene.scene_id,route:{...route,response}}];
}
