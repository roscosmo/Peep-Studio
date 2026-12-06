import type {FlowDefinition,Point} from './model';
import {flowPorts} from './flowGraph';
export const FLOW_SCALE=.4;
// Legacy saved drawing marker; stagedActionView resolves actual Flow ownership.
export const flowActionScale=(context?:string)=>context==='typed_callable_flow'?FLOW_SCALE:1;
export const FLOW_ACTION_PREVIEW_SIZE=(28+2)*Math.SQRT2*FLOW_SCALE*54/51;
export function flowNodePosition(positions:Record<string,Point>,id:string,index:number):Point {
 return positions[id]??{x:90+(index%2)*270,y:90+Math.floor(index/2)*110};
}
export function flowMinimumSize(def:FlowDefinition,positions:Record<string,Point>){
 let width=100,height=60;
 def.nodes.filter(n=>n.kind!=='return').forEach((n,i)=>{
  const p=flowNodePosition(positions,n.node_id,i),action=n.kind==='actions'||n.kind==='send_input';
  // Include node sockets and a 12 canvas-pixel margin inside the border.
  width=Math.max(width,(p.x+(action?40:200)+8)*FLOW_SCALE+14);
  height=Math.max(height,(p.y+(action?48:Math.max(50,flowPorts(n).length*22+12))+8)*FLOW_SCALE+14);
 });
 return {width:Math.ceil(width),height:Math.ceil(height)};
}
