import type {ConnectionLineComponentProps} from '@xyflow/react';
import {useStoreApi} from '@xyflow/react';
import {useCallback,useEffect,useRef,useState} from 'react';
import {routePoints,renderedRoute} from './transitionRouting';
import type {Side} from './stateConnections';
import {GraphRoutePaint} from './GraphRoutePaint';
import {usePaintedGraphRoute} from './GraphRouteLayer';
export function GraphConnectionLine(p:ConnectionLineComponentProps){
 const points=routePoints({x:p.fromX,y:p.fromY},{x:p.toX,y:p.toY},p.fromPosition as Side,p.toPosition as Side);
 const path=renderedRoute(points,p.toPosition as Side).path;
 usePaintedGraphRoute({id:'~pending',points,path,arrow:false,color:'var(--graph-route)',selected:false,pending:true});
 return <GraphRoutePaint id="~pending" path={path} points={points} pending arrow={false} jumps={false}/>;
}
/** Escape cancels both the visible wire and admission of its pending drop. */
export function useGraphWire(){
 const store=useStoreApi(),cancelled=useRef(false),[hidden,setHidden]=useState(false);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&store.getState().connection.inProgress){cancelled.current=true;setHidden(true);store.getState().cancelConnection();e.preventDefault();e.stopPropagation();}};window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true);},[store]);
 const line=useCallback((p:ConnectionLineComponentProps)=>hidden?null:<GraphConnectionLine {...p}/>,[hidden]);
 return {line,start:()=>{cancelled.current=false;setHidden(false);},allowed:()=>!cancelled.current};
}
