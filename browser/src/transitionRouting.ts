import type {Point} from "./model";
import type {Side} from "./stateConnections";
import {buildStateTransitionRoute,buildOrthogonalTransitionRoute,routeRailsFromPoints,moveStateTransitionRouteSection,insertStateTransitionRouteSection,removeStateTransitionRouteSection,type StateTransitionEndpointBounds} from "./desktopTransitionRouting";
export type WireLayout={source:Point;points:Point[]};
export type WireEndpointBounds=StateTransitionEndpointBounds;
const side=(a:Point,b:Point):Side=>a.y===b.y?(a.x<b.x?'right':'left'):(a.y<b.y?'bottom':'top');
export function routePoints(source:Point,target:Point,from:Side,to:Side,saved?:WireLayout,bounds?:WireEndpointBounds):Point[]{
 const dx=saved?source.x-saved.source.x:0,dy=saved?source.y-saved.source.y:0;
 const points=saved?.points.map(p=>({x:p.x+dx,y:p.y+dy}));
 const rails=points?.length?routeRailsFromPoints([source,...points,target],to,true):undefined;
 return buildStateTransitionRoute({sourceX:source.x,sourceY:source.y,targetX:target.x,targetY:target.y,sourceSide:from,targetSide:to,rails,preserveManual:true,endpointBounds:bounds}).controlPoints;
}
export function renderedRoute(points:Point[],to:Side){return buildOrthogonalTransitionRoute(points,to,true);}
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
