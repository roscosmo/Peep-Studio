import type {Point} from "./model";
import {loopPoints,type Bounds,type Side} from "./stateConnections";
import {buildStateTransitionRoute,buildOrthogonalTransitionRoute,routeRailsFromPoints,moveStateTransitionRouteSection,insertStateTransitionRouteSection,removeStateTransitionRouteSection,type StateTransitionEndpointBounds} from "./desktopTransitionRouting";
export type WireLayout={source:Point;points:Point[];manualJunctionInput?:boolean};
export type WireEndpointBounds=StateTransitionEndpointBounds;
export function junctionDirection(dx:number,dy:number):Side{return Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'top':'bottom';}
export function junctionVector(direction:Side):Point{return direction==='left'?{x:-1,y:0}:direction==='right'?{x:1,y:0}:direction==='top'?{x:0,y:-1}:{x:0,y:1};}
const side=(a:Point,b:Point):Side=>a.y===b.y?(a.x<b.x?'right':'left'):(a.y<b.y?'bottom':'top');
export function routePoints(source:Point,target:Point,from:Side,to:Side,saved?:WireLayout,bounds?:WireEndpointBounds):Point[]{
 const dx=saved?source.x-saved.source.x:0,dy=saved?source.y-saved.source.y:0;
 const points=saved?.points.map(p=>({x:p.x+dx,y:p.y+dy}));
 const rails=points?.length?routeRailsFromPoints([source,...points,target],to,true):undefined;
 return buildStateTransitionRoute({sourceX:source.x,sourceY:source.y,targetX:target.x,targetY:target.y,sourceSide:from,targetSide:to,rails,preserveManual:true,endpointBounds:bounds}).controlPoints;
}
export function renderedRoute(points:Point[],to:Side){return buildOrthogonalTransitionRoute(points,to,true);}

/** A self-transition needs an exposed rail, not a path hidden under its own card.
 * Repair old/retargeted layouts for display without rewriting saved metadata. */
export function exposedSelfLoop(points:Point[],from:Side,to:Side,box:Bounds,clearance=60):Point[]{
 const source=points[0],target=points.at(-1);if(!source||!target)return points;
 const outward=(a:Point,b:Point,s:Side)=>{const v=junctionVector(s),dx=b.x-a.x,dy=b.y-a.y;return dx*v.x+dy*v.y>=24&&Math.abs(dx*v.y-dy*v.x)<.01;};
 const margin=24,left=box.x-margin,right=box.x+box.width+margin,top=box.y-margin,bottom=box.y+box.height+margin;
 const hidden=points.slice(1,-2).some((a,i)=>{const b=points[i+2];return a.y===b.y?a.y>top&&a.y<bottom&&Math.min(a.x,b.x)<right&&Math.max(a.x,b.x)>left:a.x>left&&a.x<right&&Math.min(a.y,b.y)<bottom&&Math.max(a.y,b.y)>top;});
 return points.length<4||!outward(source,points[1],from)||!outward(target,points.at(-2)!,to)||hidden?loopPoints(source,target,from,to,box,clearance):points;
}

/** Keep an exposed loop rail outside its own State while it follows the pointer.
 * Other nodes and manually authored crossings remain freely traversable. */
export function selfLoopSectionDelta(points:Point[],index:number,delta:Point,box:Bounds):Point{
 const a=points[index],b=points[index+1];if(!a||!b||index===0||index===points.length-2)return delta;
 const gap=32;
 if(a.x===b.x&&Math.min(a.y,b.y)<box.y+box.height+gap&&Math.max(a.y,b.y)>box.y-gap){
  if(a.x<=box.x-gap)return {...delta,x:Math.min(a.x+delta.x,box.x-gap)-a.x};
  if(a.x>=box.x+box.width+gap)return {...delta,x:Math.max(a.x+delta.x,box.x+box.width+gap)-a.x};
 }
 if(a.y===b.y&&Math.min(a.x,b.x)<box.x+box.width+gap&&Math.max(a.x,b.x)>box.x-gap){
  if(a.y<=box.y-gap)return {...delta,y:Math.min(a.y+delta.y,box.y-gap)-a.y};
  if(a.y>=box.y+box.height+gap)return {...delta,y:Math.max(a.y+delta.y,box.y+box.height+gap)-a.y};
 }
 return delta;
}
function edited(points:Point[],rails:ReturnType<typeof routeRailsFromPoints>|null,from:Side,to:Side,bounds?:WireEndpointBounds){
 if(rails===null)return points;
 const a=points[0],b=points[points.length-1];
 return buildStateTransitionRoute({sourceX:a.x,sourceY:a.y,targetX:b.x,targetY:b.y,sourceSide:from,targetSide:to,rails,preserveManual:true,endpointBounds:bounds}).controlPoints;
}
function coalescingPosition(points:Point[],index:number,point:Point,tolerance:number):Point{
 if(!Number.isFinite(tolerance)||tolerance<=0)return point;
 const start=points[index],end=points[index+1];
 if(!start||!end)return point;
 const axis=start.y===end.y&&start.x!==end.x?'y':start.x===end.x&&start.y!==end.y?'x':null;
 if(!axis)return point;
 const along=axis==='x'?'y':'x';let closest:number|undefined,distance=Infinity;
 // Only adjoining parallel sections can remove the intervening angle. A remote
 // crossing must never shortcut the path or steal the actively dragged rail.
 for(const neighbour of [index-2,index+2]){
  const a=points[neighbour],b=points[neighbour+1];
  if(!a||!b||a[axis]!==b[axis]||a[along]===b[along])continue;
  const delta=Math.abs(point[axis]-a[axis]);
  if(delta<=tolerance&&delta<distance){closest=a[axis];distance=delta;}
 }
 return closest===undefined?point:{...point,[axis]:closest};
}
export function moveSection(points:Point[],index:number,point:Point,from=side(points[0],points[1]),to=side(points[points.length-1],points[points.length-2]),bounds?:WireEndpointBounds,snapTolerance=0):Point[]{
 // Callers pass their original gesture snapshot each time. Entering alignment
 // previews a collapse; continuing beyond it restores free movement immediately.
 const at=coalescingPosition(points,index,point,snapTolerance);
 return edited(points,moveStateTransitionRouteSection(points,index,at,from,to,128,true),from,to,bounds);
}
export function insertBend(points:Point[],index:number,from=side(points[0],points[1]),to=side(points[points.length-1],points[points.length-2]),bounds?:WireEndpointBounds):Point[]{
 const a=points[index],b=points[index+1];
 return edited(points,insertStateTransitionRouteSection(points,index,{x:(a.x+b.x)/2,y:(a.y+b.y)/2},to,128,true),from,to,bounds);
}
export function removeBend(points:Point[],index:number,from=side(points[0],points[1]),to=side(points[points.length-1],points[points.length-2]),bounds?:WireEndpointBounds):Point[]{
 return edited(points,removeStateTransitionRouteSection(points,index,to,128,true),from,to,bounds);
}
export function compactPoints(points:Point[]):Point[]{return points.map(p=>({...p}));}

/** Detect a self-crossing or retraced orthogonal route without changing its saved bends. */
export function hasRouteLoop(points:Point[]):boolean{
 const between=(v:number,a:number,b:number)=>v>=Math.min(a,b)-.01&&v<=Math.max(a,b)+.01;
 for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],abx=b.x-a.x,aby=b.y-a.y,bcx=c.x-b.x,bcy=c.y-b.y;if(Math.abs(abx*bcy-aby*bcx)<.01&&abx*bcx+aby*bcy<-.01)return true;}
 for(let i=0;i<points.length-1;i++)for(let j=i+2;j<points.length-1;j++){
  const a=points[i],b=points[i+1],c=points[j],d=points[j+1],ah=Math.abs(a.y-b.y)<.01,ch=Math.abs(c.y-d.y)<.01,av=Math.abs(a.x-b.x)<.01,cv=Math.abs(c.x-d.x)<.01;
  if(ah&&cv&&between(c.x,a.x,b.x)&&between(a.y,c.y,d.y))return true;
  if(av&&ch&&between(a.x,c.x,d.x)&&between(c.y,a.y,b.y))return true;
  if(ah&&ch&&Math.abs(a.y-c.y)<.01&&Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))-Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))>.01)return true;
  if(av&&cv&&Math.abs(a.x-c.x)<.01&&Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))-Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))>.01)return true;
 }return false;
}

/** Approach a junction without reversing or leaving diagonal segments. */
export function junctionApproach(source:Point,target:Point,index:number,count:number,from:Side='right',stationaryAxis:'x'|'y'='x'):Point[]{
 const dx=target.x-source.x,dy=target.y-source.y;
 if(Math.abs(dx)<.01||Math.abs(dy)<.01){
  if(count<2||Math.abs(dx)<.01&&stationaryAxis==='x'||Math.abs(dy)<.01&&stationaryAxis==='y')return [source,target];
 }
 const horizontal=from==='left'||from==='right';
 const lane=index===0?0:Math.ceil(index/2)*22*(index%2?1:-1);
 if(stationaryAxis==='x'){
  if(horizontal&&Math.abs(dy)>1){if(!lane)return [source,{x:target.x,y:source.y},target];const x=source.x+(from==='right'?24:-24),y=source.y+lane;return [source,{x,y:source.y},{x,y},{x:target.x,y},target];}
  const y=Math.abs(dy)>1?(source.y+target.y)/2+lane:target.y+(index%2===0?-28:28);
  return [source,{x:source.x,y},{x:target.x,y},target];
 }
 if(!horizontal&&Math.abs(dx)>1){if(!lane)return [source,{x:source.x,y:target.y},target];const y=source.y+(from==='bottom'?24:-24),x=source.x+lane;return [source,{x:source.x,y},{x,y},{x,y:target.y},target];}
 const x=Math.abs(dx)>1?(source.x+target.x)/2+lane:target.x+(index%2===0?-28:28);
 return [source,{x,y:source.y},{x,y:target.y},target];
}

/** Move just one visible rail, retaining every other authored corner. */
export function moveSectionDirect(points:Point[],index:number,delta:Point,snapTolerance=0):Point[]{
 if(index<0||index>=points.length-1)return points.map(p=>({...p}));
 const result=points.map(p=>({...p})),a=result[index],b=result[index+1],horizontal=Math.abs(a.y-b.y)<.001,vertical=Math.abs(a.x-b.x)<.001;
 if(!horizontal&&!vertical)return result;
 const axis=horizontal?'y':'x',value=a[axis]+delta[axis];let position={...a,[axis]:value};position=coalescingPosition(points,index,position,snapTolerance);
 if(index===0){const len=Math.abs(horizontal?b.x-a.x:b.y-a.y),lead=Math.min(24,len/3),sign=horizontal?Math.sign(b.x-a.x):Math.sign(b.y-a.y);const corner=horizontal?{x:a.x+sign*lead,y:a.y}:{x:a.x,y:a.y+sign*lead};result.splice(1,1,corner,{...corner,[axis]:position[axis]},{...b,[axis]:position[axis]});}
 else if(index===points.length-2){const len=Math.abs(horizontal?b.x-a.x:b.y-a.y),lead=Math.min(24,len/3),sign=horizontal?Math.sign(a.x-b.x):Math.sign(a.y-b.y);const corner=horizontal?{x:b.x+sign*lead,y:b.y}:{x:b.x,y:b.y+sign*lead};result.splice(index,1,{...a,[axis]:position[axis]},{...corner,[axis]:position[axis]},corner);}
 else{result[index][axis]=position[axis];result[index+1][axis]=position[axis];}
 return result.filter((p,i)=>!i||p.x!==result[i-1].x||p.y!==result[i-1].y);
}
/** Restore the stored corners exactly when endpoints are unchanged. */
export function manualRoutePoints(source:Point,target:Point,wire:WireLayout):Point[]{
 const dx=source.x-wire.source.x,dy=source.y-wire.source.y,points=[source,...wire.points.map(p=>({x:p.x+dx,y:p.y+dy}))];
 // A snapped endpoint can land just before the preview's final corner. Drop
 // that overshoot rather than drawing a short reversal over the same rail.
 if(points.length>2){const a=points[points.length-2],b=points[points.length-1],between=(v:number,x:number,y:number)=>v>=Math.min(x,y)&&v<=Math.max(x,y);if(Math.abs(a.y-b.y)<.001&&Math.abs(b.y-target.y)<.001&&between(target.x,a.x,b.x)||Math.abs(a.x-b.x)<.001&&Math.abs(b.x-target.x)<.001&&between(target.y,a.y,b.y))points.pop();}
 const last=points.at(-1)!;
 if(Math.abs(last.x-target.x)>.001&&Math.abs(last.y-target.y)>.001){const previous=points.at(-2),horizontal=previous?Math.abs(previous.y-last.y)<.001:true;points.push(horizontal?{x:target.x,y:last.y}:{x:last.x,y:target.y});}
 points.push(target);return points;
}

/** Keep the route through the last action and extend only its remaining end. */
export function prefixThroughAction(points:Point[],action:Point):{points:Point[];side:Side}{
 let best=Infinity,index=0,anchor=points[0];
 for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((action.x-a.x)*dx+(action.y-a.y)*dy)/(dx*dx+dy*dy||1))),q={x:a.x+t*dx,y:a.y+t*dy},distance=Math.hypot(action.x-q.x,action.y-q.y);if(distance<best){best=distance;index=i;anchor=q;}}
 return {points:[...points.slice(0,index+1),anchor].filter((p,i,all)=>!i||Math.hypot(p.x-all[i-1].x,p.y-all[i-1].y)>.001),side:side(points[index],points[index+1])};
}

export function endpointAfterActions(points:Point[],lastAction:Point,end:Point):Point[]{
 let best=Infinity,index=0,anchor=lastAction;for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((lastAction.x-a.x)*dx+(lastAction.y-a.y)*dy)/(dx*dx+dy*dy||1))),q={x:a.x+t*dx,y:a.y+t*dy},d=Math.hypot(lastAction.x-q.x,lastAction.y-q.y);if(d<best){best=d;index=i;anchor=q;}}
 const prefix=[...points.slice(0,index+1).map(p=>({...p})),anchor],a=points[index],b=points[index+1],horizontal=Math.abs(a.y-b.y)<.01,forward=horizontal?Math.sign(b.x-a.x)*(end.x-anchor.x):Math.sign(b.y-a.y)*(end.y-anchor.y);
 if(horizontal){if(Math.abs(anchor.y-end.y)<.01&&forward>=0)return [...prefix,end];if(forward>=0)return [...prefix,{x:end.x,y:anchor.y},end];const y=anchor.y+(end.y>=anchor.y?24:-24);return [...prefix,{x:anchor.x,y},{x:end.x,y},end];}
 if(Math.abs(anchor.x-end.x)<.01&&forward>=0)return [...prefix,end];if(forward>=0)return [...prefix,{x:anchor.x,y:end.y},end];const x=anchor.x+(end.x>=anchor.x?24:-24);return [...prefix,{x,y:anchor.y},{x,y:end.y},end];
}

/** Turn only the start of a shared path, keeping its first action and suffix. */
export function orientJunctionOutput(points:Point[],actions:Point[],start:Point,direction:Side,lane=0):Point[]|null{
 if(points.length<2)return null;const vector=junctionVector(direction),lead={x:start.x+vector.x*24,y:start.y+vector.y*24},action=actions[0]??points.at(-1)!;
 let best=Infinity,index=0,anchor=action;for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((action.x-a.x)*dx+(action.y-a.y)*dy)/(dx*dx+dy*dy||1))),q={x:a.x+dx*t,y:a.y+dy*t},distance=Math.hypot(action.x-q.x,action.y-q.y);if(distance<best){best=distance;index=i;anchor=q;}}
 const suffix=[anchor,...points.slice(index+1)],horizontal=vector.x!==0,make=(offset:number)=>{const prefix=offset===0?[start,lead,horizontal?{x:lead.x,y:anchor.y}:{x:anchor.x,y:lead.y}]:horizontal?[start,lead,{x:lead.x,y:start.y+offset},{x:anchor.x,y:start.y+offset}]:[start,lead,{x:start.x+offset,y:lead.y},{x:start.x+offset,y:anchor.y}];return [...prefix,...suffix].filter((p,i,all)=>!i||Math.hypot(p.x-all[i-1].x,p.y-all[i-1].y)>.001);};
 if(lane){const near={x:start.x+vector.x*6,y:start.y+vector.y*6},distance=14*Math.ceil(lane/2);for(const extra of [0,28,56])for(const sign of [lane%2?1:-1,lane%2?-1:1]){const offset=(distance+extra)*sign,a={x:near.x-vector.y*offset,y:near.y+vector.x*offset},corner=horizontal?{x:anchor.x,y:a.y}:{x:a.x,y:anchor.y},route=[start,near,a,corner,...suffix].filter((p,i,all)=>!i||Math.hypot(p.x-all[i-1].x,p.y-all[i-1].y)>.001);if(!hasRouteLoop(route))return route;}return null;}
 for(const offset of [0,28,-28,56,-56,96,-96]){const route=make(offset);if(!hasRouteLoop(route))return route;}return null;
}

/** Move an incoming line around a junction without changing its preceding actions. */
export function positionJunctionInput(points:Point[],actions:Point[],pointer:Point):Point[]|null{
 const end=points.at(-1);if(!end||points.length<2||Math.hypot(pointer.x-end.x,pointer.y-end.y)<.01)return null;
 const route=orientJunctionOutput([...points].reverse(),[...actions].reverse(),end,junctionDirection(pointer.x-end.x,pointer.y-end.y));return route?.reverse()??null;
}
