import {BaseEdge,type EdgeProps} from '@xyflow/react';
import {routePoints,renderedRoute} from './transitionRouting';
import type {Side} from './stateConnections';
import {graphCrossings,jumpPath} from './graphCrossings';
import {useId} from 'react';
import type {StateTransitionRoute} from './desktopTransitionRouting';
/** Shared PeepShow connector treatment. Geometry uses the existing routed paths. */
export function GraphConnector(p:EdgeProps){
 const planned=p.data?.route as StateTransitionRoute|undefined;
 const points=planned?.controlPoints??routePoints({x:p.sourceX,y:p.sourceY},{x:p.targetX,y:p.targetY},p.sourcePosition as Side,p.targetPosition as Side);
 const path=planned?.path??renderedRoute(points,p.targetPosition as Side).path;
 const id='graph-arrow-'+useId().replace(/:/g,'');
 const jumps=graphCrossings(p.id,points,(p.data?.peers??[]) as {id:string;points:typeof points}[]);
 return <><defs><marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="var(--graph-route)" strokeWidth="2"/></marker></defs><BaseEdge id={p.id} path={path} markerEnd={`url(#${id})`} style={{stroke:'var(--graph-route)',strokeWidth:p.selected?3.5:2.5,strokeDasharray:'var(--graph-route-dash)'}}/>{jumps.map((jump,i)=><g key={i} pointerEvents="none"><path d={jump.horizontal?`M${jump.point.x-9} ${jump.point.y}H${jump.point.x+9}`:`M${jump.point.x} ${jump.point.y-9}V${jump.point.y+9}`} stroke="var(--graph-canvas)" strokeWidth={7}/><path d={jumpPath(jump.point,jump.horizontal)} fill="none" stroke="var(--graph-canvas)" strokeWidth={7}/><path d={jumpPath(jump.point,jump.horizontal)} fill="none" stroke="var(--graph-route)" strokeWidth={p.selected?3.5:2.5} strokeDasharray="var(--graph-route-dash)"/></g>)}{p.label&&<text className="graph-link-label" x={points[Math.floor(points.length/2)].x+10} y={points[Math.floor(points.length/2)].y-10}>{p.label}</text>}</>;
}
