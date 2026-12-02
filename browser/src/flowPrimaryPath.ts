import {continuationNext,retargetContinuation} from './continuations';
// Read-only view of the traditional Out/Blocked paths. Additional exits remain
// authored in the original response and are rendered separately.
export function flowPrimaryPath(route: import("./model").Route): import("./model").Route {
 if(!route.response)return route;
 const response=structuredClone(route.response);
 const call=response.nodes.find(n=>n.kind==='call');
 if(!call)return route;
 const exits=call.continuations as Record<string,string>;
 call.continuations=Object.fromEntries(Object.entries(exits).filter(([key])=>key==='out'||key==='blocked'));
 const seen=new Set<string>(),visit=(id:string)=>{if(seen.has(id))return;seen.add(id);const n=response.nodes.find(n=>n.node_id===id);if(!n)return;if(typeof n.next==='string')visit(n.next);if(n.kind==='call')Object.values(n.continuations as Record<string,unknown>).map(continuationNext).forEach(visit);};
 visit(response.root);response.nodes=response.nodes.filter(n=>seen.has(n.node_id));
 return {...route,response};
}
