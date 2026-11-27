import {GRAPH_ARROW_LENGTH,GRAPH_ARROW_HALF_WIDTH,GRAPH_ROUTE_WIDTH,GRAPH_SELECTED_ROUTE_WIDTH,GRAPH_DASH} from './graphVisuals';
import {useId} from 'react';
import type {Point} from './model';
import {graphCrossings,jumpPath} from './graphCrossings';
export function GraphRoutePaint({id,path,points,peers=[],selected=false,pending=false,arrow=true,scale=1,background='var(--graph-canvas)',className='react-flow__edge-path',color='var(--graph-route)'}:{id:string;path:string;points:Point[];peers?:{id:string;points:Point[]}[];selected?:boolean;pending?:boolean;arrow?:boolean;scale?:number;background?:string;className?:string;color?:string}){
 const marker='graph-arrow-'+useId().replace(/:/g,''),unit=1/scale,width=(selected?GRAPH_SELECTED_ROUTE_WIDTH:GRAPH_ROUTE_WIDTH)*unit;
 const normalized=(points:Point[])=>points.map(p=>({x:p.x*scale,y:p.y*scale}));
 const jumps=graphCrossings(id,normalized(points),peers.map(p=>({id:p.id,points:normalized(p.points)})));
 const style={stroke:color,strokeWidth:width,strokeDasharray:`${(pending?3:GRAPH_DASH[0])*unit} ${(pending?4:GRAPH_DASH[1])*unit}`,opacity:pending?.65:1};
 return <><defs><marker id={marker} viewBox={`0 0 ${GRAPH_ARROW_LENGTH} ${GRAPH_ARROW_HALF_WIDTH*2}`} refX={GRAPH_ARROW_LENGTH} refY={GRAPH_ARROW_HALF_WIDTH} markerWidth={GRAPH_ARROW_LENGTH*unit} markerHeight={GRAPH_ARROW_HALF_WIDTH*2*unit} markerUnits="userSpaceOnUse" orient="auto"><path d={`M${GRAPH_ARROW_LENGTH} ${GRAPH_ARROW_HALF_WIDTH} L0 0 L0 ${GRAPH_ARROW_HALF_WIDTH*2} Z`} fill={color}/></marker></defs><path data-graph-route="" id={id} className={className} d={path} fill="none" markerEnd={arrow?`url(#${marker})`:undefined} style={style}/>{jumps.map((hit,i)=>{const p={x:hit.point.x*unit,y:hit.point.y*unit},path=jumpPath(p,hit.horizontal,8*unit);return <g key={i} data-graph-jump="" pointerEvents="none"><path d={hit.horizontal?`M${p.x-9*unit} ${p.y}H${p.x+9*unit}`:`M${p.x} ${p.y-9*unit}V${p.y+9*unit}`} stroke={background} strokeWidth={7*unit}/><path d={path} fill="none" stroke={background} strokeWidth={7*unit}/><path d={path} fill="none" style={style}/></g>;})}</>;
}
