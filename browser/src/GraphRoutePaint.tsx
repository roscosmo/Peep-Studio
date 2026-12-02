import {GRAPH_ARROW_LENGTH,GRAPH_ARROW_HALF_WIDTH,GRAPH_ROUTE_WIDTH,GRAPH_SELECTED_ROUTE_WIDTH,GRAPH_DASH} from './graphVisuals';
import {useId,useMemo} from 'react';
import type {Point} from './model';
import {graphJumps,type GraphRouteGeometry,type GraphJumpObstacle} from './graphCrossings';
export type {GraphRouteGeometry,GraphJumpObstacle} from './graphCrossings';
export type GraphRoutePaintProps=GraphRouteGeometry&{peers?:GraphRouteGeometry[];selected?:boolean;pending?:boolean;scale?:number;background?:string|((point:Point)=>string);className?:string;color?:string;avoid?:GraphJumpObstacle[];jumps?:boolean};
function lineStyle({selected=false,pending=false,scale=1,color='var(--graph-route)'}:GraphRoutePaintProps){const unit=1/scale;return {stroke:color,strokeWidth:(selected?GRAPH_SELECTED_ROUTE_WIDTH:GRAPH_ROUTE_WIDTH)*unit,strokeDasharray:`${(pending?3:GRAPH_DASH[0])*unit} ${(pending?4:GRAPH_DASH[1])*unit}`,opacity:pending?.65:1};}

/** Place after every route body so edge selection cannot paint over a bridge. */
export function GraphJumpPaint(p:GraphRoutePaintProps){
 const {id,points,path,peers=[],scale=1,background='var(--graph-canvas)',arrow=true,avoid}=p,unit=1/scale,style=lineStyle(p),width=style.strokeWidth+4*unit;
 // Reserve the largest selection stroke even while unselected. Selection may
 // change paint width, but must not change bridge ownership or obstacle fitting.
 const route=useMemo(()=>({id,points,path,arrow}),[id,path,path?undefined:points,arrow]),jumps=graphJumps(route,peers,{radius:8*unit,clearance:(GRAPH_SELECTED_ROUTE_WIDTH+4)*unit/2,avoid});
 return <>{jumps.map((hit,i)=>{const fill=typeof background==='function'?background(hit.point):background;return <g key={i} data-graph-jump="" data-graph-jump-owner={id} data-graph-jump-crossings={hit.crossings.length} pointerEvents="none" aria-hidden="true"><path d={hit.clearPath} fill="none" stroke={fill} strokeWidth={width} strokeLinecap="butt" pointerEvents="none"/><path d={hit.path} fill="none" stroke={fill} strokeWidth={width} pointerEvents="none"/><path d={hit.path} fill="none" style={style} pointerEvents="none"/></g>;})}</>;
}
export function GraphRoutePaint(p:GraphRoutePaintProps){
 const {id,path,arrow=true,scale=1,className='react-flow__edge-path',color='var(--graph-route)',jumps=true}=p,marker='graph-arrow-'+useId().replace(/:/g,''),unit=1/scale;
 return <><defs><marker id={marker} viewBox={`0 0 ${GRAPH_ARROW_LENGTH} ${GRAPH_ARROW_HALF_WIDTH*2}`} refX={GRAPH_ARROW_LENGTH} refY={GRAPH_ARROW_HALF_WIDTH} markerWidth={GRAPH_ARROW_LENGTH*unit} markerHeight={GRAPH_ARROW_HALF_WIDTH*2*unit} markerUnits="userSpaceOnUse" orient="auto"><path d={`M${GRAPH_ARROW_LENGTH} ${GRAPH_ARROW_HALF_WIDTH} L0 0 L0 ${GRAPH_ARROW_HALF_WIDTH*2} Z`} fill={color}/></marker></defs><path data-graph-route="" id={id} className={className} d={path} fill="none" markerEnd={arrow?`url(#${marker})`:undefined} style={lineStyle(p)}/>{jumps&&<GraphJumpPaint {...p}/>}</>;
}
