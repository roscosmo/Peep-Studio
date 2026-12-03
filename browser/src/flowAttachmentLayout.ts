import {cloneLayout,type Layout} from './layout';

/** An input attachment changes response ownership, not the existing output drawing. */
export function attachedOutputKey(edge:string,route:string,state:string){
 const [kind,,...parts]=edge.split(':');
 if(['route','blocked','scene-ending'].includes(kind))return `${kind}:${route}:${state}`;
 if(kind==='pending-scene')return `${kind}:${route}:${parts.slice(0,-1).join(':')}:${state}`;
 return `${kind}:${route}:${parts.join(':')}`;
}
export function retainFlowOutputs(layout:Layout,sceneId:string,edges:string[],route:string,state:string){
 const next=cloneLayout(layout),settings=next.scenes[sceneId];if(!settings)return next;
 const keys=new Map(edges.map(edge=>[edge,attachedOutputKey(edge,route,state)]));
 for(const field of ['wireRoutes','actionPositions','connections','dataLabelOffsets'] as const){
  const rows=settings[field] as Record<string,unknown>|undefined;if(!rows)continue;
  for(const [old,key] of keys)if(rows[old]!==undefined)rows[key]=structuredClone(rows[old]);
 }
 for(const order of Object.values(settings.arrowOrders??{}))for(let i=0;i<order.length;i++)order[i]=keys.get(order[i])??order[i];
 return next;
}
