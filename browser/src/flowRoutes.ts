import type {Point,FlowDefinition} from './model';
import {flowPorts} from './flowGraph';
import {routePoints,renderedRoute,junctionApproach,junctionDirection,manualRoutePoints,orientJunctionOutput,type WireLayout} from './transitionRouting';
import {flowNodePosition,FLOW_SCALE} from './flowGeometry';
import {flowSocket,borderSide} from './flowBorder';
import {planSceneFlowRoutes} from './sceneFlowRouting';
import type {Side} from './stateConnections';
export type FlowRoute={id:string;source:string;port:string;target:string;wireTarget:string;wireSource:string;wirePort:string;points:Point[];path:string;arrow:boolean;join?:boolean;actions:{nodeId:string;fraction:number;point:Point}[]};
export const isLineAction=(n?:FlowDefinition['nodes'][number])=>n?.kind==='actions'||n?.kind==='send_input';
/** Resolve one displayed transition without running layout or changing source. */
export function flowTransition(def:FlowDefinition,id:string){
 const split=id.indexOf(':');if(split<0)return null;
 const source=id.slice(0,split),port=id.slice(split+1),nodes=new Map(def.nodes.map(n=>[n.node_id,n]));
 const incoming=new Map<string,number>();for(const next of [def.root,...def.nodes.flatMap(n=>flowPorts(n).map(p=>p.next))])incoming.set(next,(incoming.get(next)??0)+1);
 const from=nodes.get(source);
 const head=source==='entry'&&port==='next'?def.root:source==='join'&&(incoming.get(port)??0)>1?port:from&&!isLineAction(from)?flowPorts(from).find(p=>p.id===port)?.next:undefined;
 if(!head||!nodes.has(head))return null;
 let target=head;const actions:string[]=[],seen=new Set<string>();
 while(isLineAction(nodes.get(target))&&((incoming.get(target)??0)<=1||source==='join'&&target===port)){
  if(seen.has(target))return null;seen.add(target);actions.push(target);target=String(nodes.get(target)!.next??'unconnected');
 }
 return nodes.has(target)?{id,source,port,target,actions}:null;
}
const opposite:Record<Side,Side>={left:'right',right:'left',top:'bottom',bottom:'top'};
function pointOn(points:Point[],fraction:number){const lengths=points.slice(1).map((b,i)=>Math.hypot(b.x-points[i].x,b.y-points[i].y)),total=lengths.reduce((a,b)=>a+b,0);let distance=total*fraction;for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]||i===lengths.length-1){const a=points[i],b=points[i+1],t=lengths[i]?distance/lengths[i]:0;return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}distance-=lengths[i];}return points[0];}
/** Split a stationary orthogonal route at the nearest point without moving its
 * existing corners. The shared continuation starts at that exact point. */
export function splitFlowRoute(points:Point[],at:Point){
 let nearest=Infinity,index=0,point=points[0];for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((at.x-a.x)*dx+(at.y-a.y)*dy)/(dx*dx+dy*dy||1))),q={x:a.x+dx*t,y:a.y+dy*t},distance=Math.hypot(q.x-at.x,q.y-at.y);if(distance<nearest){nearest=distance;index=i;point=q;}}
 const unique=(list:Point[])=>list.filter((item,i)=>!i||Math.hypot(item.x-list[i-1].x,item.y-list[i-1].y)>.001);
 return {point,before:unique([...points.slice(0,index+1),point]),after:unique([point,...points.slice(index+1)])};
}
export function flowRouteFraction(points:Point[],p:Point){let best=Infinity,fraction=.5,walked=0;const total=points.slice(1).reduce((s,b,i)=>s+Math.hypot(b.x-points[i].x,b.y-points[i].y),0);for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(length*length||1))),distance=Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);if(distance<best){best=distance;fraction=(walked+t*length)/(total||1);}walked+=length;}return fraction;}
/** Runtime action records stay in the DAG. Visually, a maximal action sequence
 * belongs to one routed line; diamonds have no independent graph sockets. */
export function internalFlowRoutes(def:FlowDefinition,positions:Record<string,Point>,sockets:Record<string,Point>,size:{width:number;height:number},wires:Record<string,WireLayout>={}){
 const visible=def.nodes.filter(n=>n.kind!=='return'),nodes=new Map(def.nodes.map(n=>[n.node_id,n])),at=(id:string)=>flowNodePosition(positions,id,visible.findIndex(n=>n.node_id===id));
 const incoming=new Map<string,number>();for(const id of [def.root,...visible.flatMap(n=>flowPorts(n).map(p=>p.next))])incoming.set(id,(incoming.get(id)??0)+1);
 const shared=new Set(visible.filter(n=>isLineAction(n)&&(incoming.get(n.node_id)??0)>1).map(n=>n.node_id));
 const boundary=(id:string)=>{const p=flowSocket(def,id,sockets);return {x:p.x*size.width,y:p.y*size.height,side:opposite[borderSide(p)]};};
 const source=(id:string,port:string)=>{if(id==='entry')return boundary('in');if(id==='join'){const origins:Point[]=[],seen=new Set<string>();const visit=(target:string)=>{if(seen.has(target))return;seen.add(target);if(def.root===target)origins.push(boundary('in'));for(const n of visible)for(const [i,p]of flowPorts(n).entries())if(p.next===target){if(isLineAction(n))visit(n.node_id);else{const q=at(n.node_id);origins.push({x:q.x+200,y:q.y+24+i*22});}}};visit(port);const count=origins.length||1,p=positions['join:'+port],v=positions['join-direction:'+port];return {x:p?.x??Math.max(24,Math.min(size.width-24,origins.reduce((s,q)=>s+q.x,0)/count+60)),y:p?.y??Math.max(44,Math.min(size.height-24,origins.reduce((s,q)=>s+q.y,0)/count)),side:v?junctionDirection(v.x,v.y):'right' as Side};}const n=nodes.get(id)!,p=at(id);return {x:p.x+200,y:p.y+24+flowPorts(n).findIndex(p=>p.id===port)*22,side:'right' as Side};};
 const destination=(id:string)=>{const n=nodes.get(id);if(!n)return null;if(n.kind==='return'){const p=boundary(String(n.output_ref)),v={left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}}[p.side],gap=6/FLOW_SCALE+4;return {...p,x:p.x+v.x*gap,y:p.y+v.y*gap};}if(shared.has(id)){const p=source('join',id);return {...p,side:'left' as Side};}const p=at(id);return {...p,x:p.x-9,y:p.y+24,side:'left' as Side};};
 const starts=[{source:'entry',port:'next',target:def.root},...visible.filter(n=>!isLineAction(n)).flatMap(n=>flowPorts(n).map(p=>({source:n.node_id,port:p.id,target:p.next}))),...[...shared].map(id=>({source:'join',port:id,target:id}))];
 const links=starts.map(l=>{let target=l.target;const actions:string[]=[],seen=new Set<string>();while(isLineAction(nodes.get(target))&&(!shared.has(target)||l.source==='join'&&target===l.port)){if(seen.has(target))break;seen.add(target);actions.push(target);target=String(nodes.get(target)!.next??'unconnected');}return {...l,wireTarget:l.target,target,chain:actions};}).filter(l=>!!destination(l.target));
 const counts=new Map<string,number>();for(const l of links)counts.set(l.target,(counts.get(l.target)??0)+1);
 const joins=new Map<string,{point:Point;tip:ReturnType<typeof boundary>}>();
 for(const [id,count]of counts)if(count>1){const tip=destination(id)!,v={left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}}[tip.side];joins.set(id,{point:positions['join:'+id]??(shared.has(id)?{x:tip.x,y:tip.y}:{x:tip.x+v.x*40,y:tip.y+v.y*40}),tip});}
 const approaches=new Map<string,Side[]>();
 const routes:FlowRoute[]=links.map(l=>{const a=source(l.source,l.port),b=destination(l.target)!,join=joins.get(l.target),tip=join?{...join.point,side:b.side}:b;let index=0,total=0;if(join){const taken=approaches.get(l.target)??[],allowed=(['left','top','bottom','right'] as Side[]).filter(side=>side!==opposite[b.side]),preferred=a.y<tip.y?'top':a.y>tip.y?'bottom':a.x<tip.x?'left':'right';tip.side=allowed.includes(preferred)&&!taken.includes(preferred)?preferred:allowed.find(side=>!taken.includes(side))??allowed[taken.length%allowed.length];index=taken.length;total=counts.get(l.target)??1;approaches.set(l.target,[...taken,tip.side]);}const saved=wires[l.source+':'+l.port],automatic=join&&!saved?junctionApproach(a,tip,index,total,a.side):null,spread=automatic?orientJunctionOutput([...automatic].reverse(),[],tip,tip.side,Math.floor(index/3))?.reverse():null,points=saved?manualRoutePoints({x:a.x,y:a.y},{x:tip.x,y:tip.y},saved):automatic?(spread??automatic):routePoints(a,tip,a.side,tip.side),previous=points.at(-2),end=points.at(-1),targetSide=saved?.manualJunctionInput&&previous&&end?junctionDirection(previous.x-end.x,previous.y-end.y):tip.side;return {...l,id:l.source+':'+l.port,wireSource:l.chain.at(-1)??l.source,wirePort:l.chain.length?'next':l.port,points,path:renderedRoute(points,targetSide).path,arrow:!join,join:l.source==='join',actions:l.chain.map(nodeId=>({nodeId,fraction:0,point:{x:0,y:0}}))};});
 for(const [target,{point,tip}]of joins)if(!shared.has(target)){const dir=source('join',target).side,saved=wires['join:'+target],points=saved?manualRoutePoints(point,{x:tip.x,y:tip.y},saved):routePoints(point,tip,dir,tip.side);routes.push({id:'join:'+target,source:'join',port:target,target,wireTarget:target,wireSource:'join',wirePort:target,points,path:renderedRoute(points,tip.side).path,arrow:true,join:true,actions:[]});}
 const obstacles=visible.filter(n=>!isLineAction(n)).map(n=>({...at(n.node_id),id:n.node_id,width:200,height:Math.max(50,flowPorts(n).length*22+12)}));
 const planned=planSceneFlowRoutes(routes.filter(r=>!wires[r.id]&&!joins.has(r.target)&&r.source!=='join').map(r=>({id:r.id,sourceNode:r.source,targetNode:r.target,source:r.points[0],target:r.points.at(-1)!,sourceSide:source(r.source,r.port).side,targetSide:(()=>{const a=r.points.at(-2)!,b=r.points.at(-1)!;return a.x===b.x?a.y<b.y?'top':'bottom':a.x<b.x?'left':'right';})()})),obstacles);
 const actionPositions:Record<string,Point>={};
 for(const line of routes){if(planned[line.id]){line.points=planned[line.id].route.controlPoints;line.path=planned[line.id].route.path;}const count=line.actions.length,gap=Math.min(.16,.7/Math.max(1,count)),fractions=line.actions.map((a,i)=>positions[a.nodeId]?flowRouteFraction(line.points,{x:at(a.nodeId).x+20,y:at(a.nodeId).y+24}):(i+1)/(count+1));let previous=.08-gap;line.actions.forEach((a,i)=>{a.fraction=Math.max(previous+gap,Math.min(1-.08-(count-i-1)*gap,fractions[i]));previous=a.fraction;a.point=pointOn(line.points,a.fraction);actionPositions[a.nodeId]={x:a.point.x-20,y:a.point.y-24};});}
 return {routes,joins,source,destination,obstacles,actionPositions};
}
