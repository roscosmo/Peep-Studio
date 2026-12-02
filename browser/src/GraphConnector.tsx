import type {EdgeProps} from '@xyflow/react';
import {routePoints,renderedRoute} from './transitionRouting';
import type {Side} from './stateConnections';
import type {StateTransitionRoute} from './desktopTransitionRouting';
import {GraphRoutePaint} from './GraphRoutePaint';
import {usePaintedGraphRoute} from './GraphRouteLayer';
export function GraphConnector(p:EdgeProps){
 const planned=p.data?.route as StateTransitionRoute|undefined;
 const points=planned?.controlPoints??routePoints({x:p.sourceX,y:p.sourceY},{x:p.targetX,y:p.targetY},p.sourcePosition as Side,p.targetPosition as Side);
 const path=planned?.path??renderedRoute(points,p.targetPosition as Side).path;
 usePaintedGraphRoute({id:p.id,path,points,arrow:true,color:'var(--graph-route)',selected:!!p.selected});
 return <><GraphRoutePaint id={p.id} path={path} points={points} selected={p.selected} jumps={false}/><path className="react-flow__edge-interaction" d={path} fill="none" stroke="transparent" strokeWidth={20}/>{p.label&&<text className="graph-link-label" x={points[Math.floor(points.length/2)].x+10} y={points[Math.floor(points.length/2)].y-10}>{p.label}</text>}</>;
}
