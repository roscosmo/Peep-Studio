import {createContext,useContext,useLayoutEffect,useMemo,useSyncExternalStore,type ReactNode} from 'react';
import {EdgeLabelRenderer} from '@xyflow/react';
import {GraphJumpPaint} from './GraphRoutePaint';
import type {GraphRouteGeometry} from './graphCrossings';
import {diagnostics} from './diagnostics';
import type {Point} from './model';

type Rect={x:number;y:number;width:number;height:number};
type PaintedRoute=GraphRouteGeometry&{color:string;selected:boolean;pending?:boolean;avoid?:Rect[]};
function routeStore(){
 let snapshot:Record<string,PaintedRoute>={};const listeners=new Set<()=>void>();
 const publish=()=>{for(const listener of listeners)listener();};
 return {
  subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};},
  snapshot:()=>snapshot,
  set:(route:PaintedRoute)=>{if(JSON.stringify(snapshot[route.id])===JSON.stringify(route))return;snapshot={...snapshot,[route.id]:route};diagnostics.count('graph.geometryChanges');publish();},
  remove:(id:string)=>{if(!snapshot[id])return;const next={...snapshot};delete next[id];snapshot=next;publish();},
 };
}
const Routes=createContext<ReturnType<typeof routeStore>|null>(null);
/** Geometry lives only for this mounted canvas, never in project/history data. */
export function GraphRouteLayer({scope,children}:{scope:string;children:ReactNode}){
 const store=useMemo(routeStore,[scope]);
 return <Routes.Provider value={store}>{children}</Routes.Provider>;
}
export function usePaintedGraphRoute(route:PaintedRoute){
 const store=useContext(Routes),key=JSON.stringify(route);
 useLayoutEffect(()=>{store?.set(route);},[store,key]);
 useLayoutEffect(()=>()=>store?.remove(route.id),[store,route.id]);
}
/** One decorative layer paints above every base route, regardless of selection
 * elevation. Actions and labels remain above it; it never receives pointer input. */
export function GraphRouteCrossings({avoid=[],regions=[]}:{avoid?:Rect[];regions?:Rect[]}){
 const store=useContext(Routes);
 if(!store)throw Error('Graph route overlay requires its canvas route layer.');
 const snapshot=useSyncExternalStore(store.subscribe,store.snapshot,store.snapshot);
 const routes=Object.values(snapshot).sort((a,b)=>a.id.localeCompare(b.id));
 const background=(p:Point)=>regions.some(r=>p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height)?'var(--graph-machine-canvas)':'var(--graph-canvas)';
 const exclusions=[...avoid,...routes.flatMap(r=>r.avoid??[])];
 diagnostics.count('graph.crossingPaints');
 return <EdgeLabelRenderer><svg data-graph-crossing-overlay="" data-graph-route-count={routes.length} width="1" height="1" aria-hidden="true" style={{position:'absolute',left:0,top:0,overflow:'visible',pointerEvents:'none',zIndex:-1}}>
  {routes.map(route=><GraphJumpPaint key={route.id} {...route} peers={routes} background={background} avoid={exclusions}/>)}
 </svg></EdgeLabelRenderer>;
}
