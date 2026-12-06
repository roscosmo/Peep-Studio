import {flowWorkspaceFrames,stagedActionView,positionStagedAction} from './stagedActionPlacement';
import {stateEntryDrop,entryInsertionOrder,stateEntryGroups,snapEntryPort,entryGroupKey,freeEntryPort,entrySocket,portPoint,type CardRoute} from './stateConnections';
import {eightWay} from './inputPolicy';
import {assignEditorState,editorOwnedScene,placeOnLogicLayer,machineLayersFor,stateMachine} from './logicLayers';
import {GraphZoomControls} from './GraphZoomControls';
import {useWorkspaceState} from './workspaceMemory';
import {joinTransitionCommand,junctionMergeMode} from './transitionJoins';
import {continuationNext,retargetContinuation} from './continuations';
import {unusedLayerMachines} from './layerMachines';
import {stateInputRoutes,inputRouteVisible} from './inputVisibility';
import type {TriggerPick} from './triggerSelection';
import {useLogicLayerTransition} from './useLogicLayerTransition';
import {layersFor,routeLayer,controlLayer} from './logicLayers';
import {useLiveCallback} from './useLiveCallback';
import {cloneLayout,setArrowPlacement} from './layout';
import {ExecutionMarker} from './ExecutionMarker';
import {disconnectStateTransition,flowOutputPath,pathRoute,responsePath,stateTransition} from './stateTransitions';
import {diagnostics} from './diagnostics';
import {flowDataEdges,flowReceivedData,routeAvailableData,dataCueText,dataCueDescription,type FlowDatum} from './flowData';
import {GRAPH_DASH,GRAPH_ROUTE_WIDTH,GRAPH_STRAIGHTEN_SNAP_PX} from './graphVisuals';
import {ActionDiamond} from './ActionDiamond';
import {GraphRoutePaint} from './GraphRoutePaint';
import {GraphRouteLayer,GraphRouteCrossings,usePaintedGraphRoute} from './GraphRouteLayer';
import {nearestActionPath,type ActionPathHit} from './actionDropGeometry';
import type {ActionOrigin,ActionTarget} from './stagedActions';
import {actionPhaseForEdge} from './visualAuthoring';
import {connectPendingGoTo,unfinishGoToSource,pendingGoToEdge,pendingGoToActive} from './pendingGoTo';
import type {PendingGoToWire} from './layout';
import {SceneExitNode} from './SceneExitNode';
import {useGraphWire} from './GraphConnectionLine';
import {sceneExits,bindSceneExit,bindFlowSceneExit,exitName} from './sceneExits';
import {planSceneFlowRoutes,type SceneFlowObstacle} from './sceneFlowRouting';
import type {NewExitDraft} from './NewSceneExitProperties';
import {flowNodeLabel} from './flowNodeLabels';
import {flowMinimumSize,FLOW_ACTION_PREVIEW_SIZE} from "./flowGeometry";
import {flowPrimaryPath} from "./flowPrimaryPath";
import {FlowSocket,type SocketRender} from './FlowSocket';
import {flowSocket,borderSide} from './flowBorder';
import {connectFlowOutput} from "./flowAuthoring";
import {retainFlowOutputs} from './flowAttachmentLayout';
import {PanelResizer} from './PanelResizer';
import {FlowCanvas,type FlowCanvasProps} from './FlowCanvas';
import {wireFlow,flowPorts} from './flowGraph';
import {updateFlowDefinition,checkFlow,gridCheckFlow,propertyCheckFlow,blankFlow} from './flowAuthoring';
import {nextId} from './model';
import {targetCheck,connectTarget} from './targetAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {flowPlacements} from "./flowPlacements";
import {gridEntities} from "./gridAuthoring";
import {activeBehaviorState,behaviorSelection,connectBehaviorBranch,addBehaviorCheck,setBehaviorMove} from './behaviorAuthoring';
import {flowHierarchy} from "./hierarchy";
import {incomingArrow,type EntrySocket} from "./graphArrowGeometry";
import {endpointAfterActions,prefixThroughAction,exposedSelfLoop,selfLoopSectionDelta,manualRoutePoints,moveSectionDirect,junctionApproach,junctionDirection,junctionVector,orientJunctionOutput,positionJunctionInput,hasRouteLoop,renderedRoute,compactPoints,routePoints,moveSection,insertBend,type WireLayout,type WireEndpointBounds} from "./transitionRouting";
import {machineNodeDimensions} from "./machineBounds";
import {actionFractions,actionDrag,actionDragDrop} from "./layout";
import {TransitionActionIcon} from "./TransitionActionIcon";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useNodesInitialized,
  useReactFlow,
  useViewport,
  useUpdateNodeInternals,
  type Node,
  type NodeProps,
  type Connection,
  type Edge,
} from "@xyflow/react";
import { FlowCardView } from "./FlowCardView";
import { StateCard, type StateCardData } from "./StateCard";
import {
  connectedEntryCorners,
  controllerRoutes,
  cardHeight,
  cardRoutes,
  STATE_WIDTH,
  nearestPort,
  statePorts,
  outputPoint,
  isStatePort,
  canConnectState,
  loopPoints,
  roundedPath,
  type StatePort,
  type Bounds,
  type Side,
} from "./stateConnections";
import { triggerLabel, unfinishedConnection } from "./authoringFeedback";
import { moveActions, moveLabel } from "./visualAuthoring";
import {
  blockedDestination,
  connectBlockedOutput,
  isGridFlow,
  addCondition,
  attachFlow,
  conditionLabel,
  definitionFor,
  editableFlow,
  placeFlow,
  uses,
} from "./flowAuthoring";
import { containsMachineContent } from "./machineBounds";
import { CanvasSurface } from "./CanvasSurface";
import type { DocumentResult, Scene, Point, Command } from "./model";
import {
  createMachine,
  addTrigger as createTrigger,
  routeDestination,
  connectRoute,
  isSimpleRoute,
  linearResponse,
} from "./model";
import type { Preview } from "./preview";
import {
  statePositions,
  machineFrame,
  placeMachine,
  moveItem,
  setConnectionPort,
  type Layout,
} from "./layout";
export type Selection = {
  kind:
    | "group"
    | "variable"
    | "newVariable"
    | "scene"
    | "map"
    | "mapObject"
    | "camera"
    | "machine"
    | "state"
    | "route"
    | "inputControl"
    | "triggers"
    | "sceneExit"
    | "entry"
    | "animation"
    | "asset"
    | "sheet"
    | "object"
    | "flow"
    | "action"
    | "stagedAction";
  triggers?: TriggerPick[];
  stateId?: string;
  nodeId?: string;
  edgeId?: string;
  index?: number;
  id: string;
};
export type Tool =
  | "select"
  | "machine"
  | "state"
  | "action"
  | "flow"
  | "exit"
  | "variable" | "grid" | "property" | "target" | "output";
type Data = {
  label: string;
  routes?: {
    id: string;
    label: string;
    source: string;
    status: string;
    unfinished: boolean;
  }[];
  active?: boolean;
  paused?: boolean;
  selectedRoute?: string;
  add?: () => void;
  selectRoute?: (id: string, additive?: boolean) => void;
  tool?: Tool;
  [key: string]: unknown;
};
type CanvasNode = Node<Data>;
function MachineNode({ data, selected }: NodeProps<CanvasNode>) {
  return (
    <div className={`machine-frame ${(data.layerRows as unknown[]|undefined)?.length!>1?"machine-multilayer":""} ${data.canResize ? "machine-movable" : ""}`}>
      <PanelResizer
        isVisible={!!data.canResize&&!!selected}
        minWidth={240}
        minHeight={160}
        shouldResize={(_, frame) =>
          containsMachineContent(
            frame,
            data.contentBounds as Bounds | undefined,
          )
        }
        onResizeStart={() => (data.resizeStart as () => void)()}
        onResizeEnd={(_, frame) =>
          (data.resizeEnd as (frame: Bounds) => void)(frame)
        }
      />
      <header className="machine-handle">
        <img className="machine-header-icon" src={`${import.meta.env.BASE_URL}tool-icons/machine.png`} alt="Machine"/>
        <strong>{data.label}</strong>
        <nav className="nodrag nopan machine-header-layers" aria-label={data.label+' layers'}>{(data.layerRows as {id:string;name:string}[]|undefined)?.map(layer=><button key={layer.id} title={layer.name} aria-pressed={layer.id===data.currentLayer} onClick={e=>{e.stopPropagation();(data.selectLayer as (id:string)=>void)?.(layer.id);}}>{layer.name}</button>)}</nav>
      </header>
    </div>
  );
}
function StateNode({ id, data, selected }: NodeProps<CanvasNode>) {
  return (
    <StateCard
      id={id}
      data={data as unknown as StateCardData}
      selected={selected}
    />
  );
}
function EntryNode({ data }: NodeProps<CanvasNode>) {
  return (
    <div
      className={`entry-node ${data.connected ? "connected" : ""}`}
      title={`Start of ${data.label}`}
      aria-label={`Machine entry: ${data.label}`}
    >
      <CanvasSurface radius={18} />
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path d="M5 3 L15 9 L5 15 Z" fill="#2c312e" />
      </svg>
      <span>Start</span>
      <Handle
        type="source"
        position={Position.Right}
        id="entry"
        aria-label={`${data.label} initial State output`}
      />
    </div>
  );
}
export function FlowNode({ id, data, selected }: NodeProps<CanvasNode>) {
  const {zoom}=useViewport(),update=useUpdateNodeInternals();
  const detailed=(!!selected||!!data.actionDropContext)&&zoom>=2;
  const graph=data.graph as FlowCanvasProps|undefined;
  const saved=data.frame as {width:number;height:number}|undefined;
  const [resizing,setResizing]=useState<{width:number;height:number}|null>(null);
  const minimum=graph?flowMinimumSize(graph.definition,graph.positions):{width:100,height:60};
  const desired=resizing??saved??{width:300,height:180};
  const frame={width:Math.max(minimum.width,desired.width),height:Math.max(minimum.height,desired.height)};
  const detail=Math.max(0,Math.min(1,(zoom-1.5)/.5));
  useEffect(()=>setResizing(null),[saved?.width,saved?.height]);
  const resizer=<PanelResizer isVisible={!!selected} minWidth={minimum.width} minHeight={minimum.height} onResize={(_,p)=>setResizing({width:p.width,height:p.height})} onResizeEnd={(_,p)=>(data.resizeFrame as (p:Bounds)=>void)(p)}/>;
  const renderSocket=useCallback<SocketRender>((socket,q,internal,state)=><Handle key={socket} data-flow-socket={socket} data-flow-socket-kind={state?.kind} data-flow-connected={state?.connected?'true':'false'} type={socket==='in'?'target':'source'} position={Position[borderSide(q)==='left'?'Left':borderSide(q)==='right'?'Right':borderSide(q)==='top'?'Top':'Bottom']} id={socket} title={socket==='in'?'Input':graph?.definition.outputs.find(o=>o.output_id===socket)?.label??socket} isConnectable={!detailed} isConnectableStart={!detailed} isConnectableEnd={!detailed} className="nodrag nopan" style={{left:`${q.x*100}%`,top:`${q.y*100}%`,right:'auto',bottom:'auto',pointerEvents:'all',transform:'translate(-50%,-50%)'}} {...(detailed?internal:{})} onMouseDown={detailed?e=>e.stopPropagation():undefined}/>,[detailed,graph?.definition]);
  useEffect(()=>{update(id);},[detailed,data.label,data.outputs,graph?.sockets,frame.width,frame.height,id,update]);
  const viewport=useMemo(()=>({width:frame.width-4,height:frame.height-4}),[frame.width,frame.height]);
  const socketChanged=useCallback(()=>{requestAnimationFrame(()=>update(id));},[id,update]);
  return <div className={`flow-expanded flow-stable ${selected?"flow-edit-selected":""}`} style={{width:frame.width,height:frame.height,"--flow-detail":detail} as React.CSSProperties}>{resizer}<div className="flow-name-overview" style={{opacity:1-detail}}>{String(data.label)}</div>{graph&&<FlowCanvas {...graph} feedback={data.flowFeedback as FlowCanvasProps['feedback']} boundaryConnections={data.boundaryConnections as FlowCanvasProps['boundaryConnections']} selectedEdge={data.selectedEdge as string|undefined} selectEdge={data.selectEdge as ((id?:string)=>void)|undefined} interactive={detailed} viewport={viewport} renderSocket={renderSocket} socketChanged={socketChanged}/>}</div>;
}

export function BehaviorDecisionNode({id,data,selected}:NodeProps<CanvasNode>){
 const {zoom}=useViewport(),update=useUpdateNodeInternals(),detailed=!!selected&&zoom>=1.5;
 const connected=data.boundaryConnections as FlowCanvasProps['boundaryConnections'];
 const socket=(name:'in'|'clear'|'blocked')=>({'data-flow-socket':name,'data-flow-socket-kind':name==='in'?'entry':'exit','data-flow-connected':(name==='in'?connected?.input:connected?.outputs[name])?'true':'false'});
 useEffect(()=>{update(id);},[id,detailed,data.blockedConnected,update]);
 if(data.foundLabel)return <FlowCardView label="Check group in range" expression={String(data.checkLabel)} hasCheck detailed={detailed} selected={selected} editCheck={()=> (data.editCheck as ()=>void)()}>
  <Handle type="target" position={Position.Left} id="in" aria-label="Check group in range input" {...socket('in')}/>
  <Handle type="source" position={Position.Right} id="clear" aria-label="Found object output" title="Found" {...socket('clear')}/>
  {(detailed||!!data.blockedConnected)&&<Handle type="source" position={Position.Bottom} id="blocked" aria-label="Nothing found output" title="Nothing found" {...socket('blocked')}/>}
 </FlowCardView>;
 return <div className={`flow-card behavior-decision ${selected?'selected':''}`}><CanvasSurface/><strong>{String(data.label)}</strong><button className="behavior-check nodrag nopan" onClick={()=> (data.editCheck as ()=>void)()}><CanvasSurface radius={8}/><span>{String(data.checkLabel)}</span></button><Handle type="target" position={Position.Left} id="in" {...socket('in')}/><Handle type="source" position={Position.Right} id="clear" style={{top:'40%'}} {...socket('clear')}/><Handle type="source" position={Position.Right} id="blocked" style={{top:'80%'}} {...socket('blocked')}/><span style={{position:'absolute',right:12,top:'34%'}}>{String(data.foundLabel??"Clear")}</span><span style={{position:'absolute',right:12,top:'74%'}}>{String(data.missingLabel??"Blocked")}</span></div>;}

function TransitionJoinNode({id,data,selected}:NodeProps<CanvasNode>){
 const update=useUpdateNodeInternals(),{zoom}=useViewport(),direction=(data.direction??'right') as Side,scale=Math.max(1,Math.min(3,.8/zoom)),vector=junctionVector(direction),angle={right:0,bottom:90,left:180,top:-90}[direction],side=direction==='right'?Position.Right:direction==='left'?Position.Left:direction==='top'?Position.Top:Position.Bottom;useEffect(()=>update(id),[id,update,direction]);
 return <div className="transition-junction" data-transition-join={id.slice(2)} data-junction-direction={direction} data-junction-selected={selected||undefined} data-junction-merge={data.mergeTarget||undefined}>
  <div className="junction-move-ring nodrag nopan" data-junction-move={id.slice(2)} title="Drag to move junction" style={{width:32*scale,height:32*scale}} onPointerDown={data.startDrag as React.PointerEventHandler<HTMLDivElement>}/>
  <Handle type="target" position={Position.Left} id="in" aria-label="Join transitions here"/>
  <Handle type="source" position={side} id={String(data.routeId)} aria-label="Shared continuation"/>
  <Handle type="source" position={side} id={'junction-output:'+String(data.routeId)} className="transition-junction-output" data-junction-output={id.slice(2)} title="Drag from the centre to connect" aria-label="Drag from the centre to connect" style={{left:'50%',top:'50%',right:'auto',bottom:'auto','--junction-center-size':`${16*scale}px`,transform:'translate(-50%, -50%)'} as React.CSSProperties} isConnectable={!!data.connectable}/>
  <button type="button" className="junction-direction nodrag nopan" data-junction-outgoing-arrow={id.slice(2)} data-junction-direction-handle={id.slice(2)} title="Drag to change outgoing direction" aria-label="Drag to change outgoing direction" style={{transform:`translate(-50%, -50%) translate(${vector.x*29*scale}px, ${vector.y*29*scale}px) rotate(${angle}deg) scale(${scale})`}} onPointerDown={data.startDirection as React.PointerEventHandler<HTMLButtonElement>}>▶</button>
 </div>;
}

function StagedActionNode({data,selected}:NodeProps<CanvasNode>){
 const scale=Number(data.scale??1),cleanup=useRef<()=>void>(()=>{}),flow=useReactFlow();useEffect(()=>()=>cleanup.current(),[]);
 const select=()=> (data.selectAction as ()=>void)();
 const preview=(p:Point)=>(data.previewAction as (p:Point)=>ActionPathHit|null)(p);
 const move=(p:Point)=>(data.moveDraft as (p:Point)=>void)(p);
 const reset=()=>{preview({x:-100000,y:-100000});(data.resetDraft as ()=>void)();};
 const begin=(event:React.PointerEvent<HTMLButtonElement>)=>{if(event.button!==0)return;event.preventDefault();event.stopPropagation();select();cleanup.current();
  const original={...data.position as Point},start=flow.screenToFlowPosition({x:event.clientX,y:event.clientY}),pointer=event.pointerId;let next=original,moved=false,target:ActionPathHit|null=null;
  const update=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;e.preventDefault();if(!moved&&Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)<3)return;moved=true;const p=flow.screenToFlowPosition({x:e.clientX,y:e.clientY});next={x:original.x+p.x-start.x,y:original.y+p.y-start.y};move(next);target=preview({x:e.clientX,y:e.clientY});};
  const cancel=()=>{cleanup.current();move(original);reset();};
  const finish=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;cleanup.current();if(e.type==='pointercancel'){move(original);reset();return;}preview({x:-100000,y:-100000});if(moved)void (data.dropDraft as (p:Point,target?:ActionTarget)=>void)(next,target??undefined);else reset();};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}};
  window.addEventListener('pointermove',update,{passive:false});window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);
  cleanup.current=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);};
 };
 return <div data-action-context={scale===1?'state':'flow'} style={scale!==1?{transform:`scale(${scale})`,transformOrigin:'0 0'}:undefined} className={`wire-action workspace-action ${data.kind==='studio.unconfigured'?'unconfigured-action':''} ${selected?'selected-action':''}`}><button className={`nodrag nopan ${selected?'chosen':''}`} aria-label={`Staged action: ${data.label}`} onPointerDown={begin} onClick={e=>{e.stopPropagation();select();}} onKeyDown={e=>{const delta:Record<string,Point>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};if(delta[e.key]){e.preventDefault();e.stopPropagation();const p=data.position as Point,d=delta[e.key],next={x:p.x+d.x*(e.shiftKey?10:1),y:p.y+d.y*(e.shiftKey?10:1)};void (data.dropDraft as (p:Point)=>void)(next);}else if(e.key==='Enter'){e.preventDefault();const r=e.currentTarget.getBoundingClientRect(),target=preview({x:r.x+r.width/2,y:r.y+r.height/2});if(target)void (data.dropDraft as (p:Point,t:ActionTarget)=>void)(data.position as Point,target);}}}><ActionDiamond kind={String(data.kind)}/></button><small>{data.label}</small></div>;
}
const nodeTypes = {
  stagedAction:StagedActionNode,
  transitionJoin: TransitionJoinNode,
  machine: MachineNode,
  state: StateNode,
  entry: EntryNode,
  flow: FlowNode,
  behaviorDecision: BehaviorDecisionNode,
  sceneExit: SceneExitNode,
};
type EndpointPlacement={wire:WireLayout;fractions:number[]};
type ArrowEndpoint=Point&{side?:Side;bounds?:Bounds;node?:string};
type JunctionOutputSnapshot={edgeId:string;controls:Point[];actions:Point[]};
type ActionEdgeData = {
  dataValues?:FlowDatum[];
  hovered?:boolean;hoverLabel?:(inside:boolean)=>void;labelOffset?:Point;commitLabel?:(offset:Point)=>void;
  actions: { kind: string; label: string; selected: boolean; select: () => void;routeId?:string;nodeId?:string;index?:number }[];
  fractions?: number[];
  dropAction?:(index:number,point:Point,target?:ActionTarget)=>void|Promise<void>;
  previewAction?:(point:Point)=>ActionPathHit|null;
  commitPositions: (fractions: number[], draggedIndex?: number) => void | Promise<void>;
  wire?:WireLayout;
  commitWire:(wire:WireLayout|null,fractions?:number[])=>void;
  editable:boolean;
  active:boolean;
  peers:string[];
  socket?:EntrySocket;
  entryPreviewSide?:Side;
  otherTips?:Point[];
  selectWire:()=>void;
  moveArrow?:(point:Point,placement?:EndpointPlacement)=>void;
  cancelArrow?:()=>void;
  previewArrow?:(point:Point)=>ArrowEndpoint;
  self: boolean;
  bounds?: Bounds;
  lane?: number;
  machineId?: string;
  obstacles?:SceneFlowObstacle[];
  endpointBounds?:WireEndpointBounds;
  junctionTarget?:boolean;junctionSource?:boolean;junctionStationary?:boolean;junctionAxis?:'x'|'y';junctionAnchored?:boolean;junctionIndex?:number;junctionCount?:number;junctionReserved?:Point;junctionSourceDirection?:Side;junctionTargetDirection?:Side;junctionAssignedSide?:Side;junctionLane?:number;junctionSourceAnchors?:JunctionOutputSnapshot;joinPreviewPoint?:Point;
};
export function ActionEdge(props: EdgeProps<Edge<ActionEdgeData>>) {
  if(props.data?.entryPreviewSide)props={...props,targetPosition:props.data.entryPreviewSide as Position};
  const { sourceX: sx, sourceY: sy, targetX: tx, targetY: ty, data } = props;
  const [wireDraft,setWireDraft]=useState<Point[]|null>(null);
  const [wireDraftFractions,setWireDraftFractions]=useState<number[]|null>(null);
  const [arrowDrag,setArrowDrag]=useState<ArrowEndpoint|null>(null);
  const [arrowHover,setArrowHover]=useState(false);
  const [arrowAnchors,setArrowAnchors]=useState<{controls:Point[];actions:Point[]}|null>(null);
  const arrow=incomingArrow(data?.socket??{center:{x:tx,y:ty},width:8,height:8},props.targetPosition as Side,data?.peers??[props.id],props.id,data?.otherTips);
  const source={x:sx,y:sy},target=data?.junctionTarget?{x:tx+8,y:ty}:arrow.routeTarget;
  const obstacleKey=JSON.stringify(data?.obstacles);
  const planned=useMemo(()=>data?.obstacles?planSceneFlowRoutes([{id:props.id,sourceNode:props.source,targetNode:props.target,source,target,sourceSide:props.sourcePosition as Side,targetSide:props.targetPosition as Side}],data.obstacles)[props.id]?.route.controlPoints:undefined,[sx,sy,target.x,target.y,props.sourcePosition,props.targetPosition,obstacleKey]);
  const preserved=data?.junctionStationary&&data?.wire&&!data.wire.manualJunctionInput?(()=>{const dx=source.x-data.wire!.source.x,dy=source.y-data.wire!.source.y;const prefix=[source,...data.wire!.points.map(p=>({x:p.x+dx,y:p.y+dy}))],last=prefix.at(-1)!;const end={x:tx+8,y:ty};if(Math.abs(last.x-end.x)>.01&&Math.abs(last.y-end.y)>.01)prefix.push(data.junctionAxis==='y'?{x:last.x,y:end.y}:{x:end.x,y:last.y});return [...prefix,end];})():undefined;
  const baseControls=wireDraft??preserved??(data?.wire?(data.junctionSource||data.junctionTarget?manualRoutePoints(source,target,data.junctionSource?{...data.wire,source}:data.wire):routePoints(source,target,props.sourcePosition as Side,props.targetPosition as Side,data.wire,data.endpointBounds)):data?.self&&data.bounds?loopPoints(source,target,props.sourcePosition as Side,props.targetPosition as Side,data.bounds,60+(data.lane??0)*24):planned??routePoints(source,target,props.sourcePosition as Side,props.targetPosition as Side));
  const rawControls=data?.self&&data.bounds?exposedSelfLoop(baseControls,props.sourcePosition as Side,props.targetPosition as Side,data.bounds,60+(data.lane??0)*24):baseControls;
  const joinControls=(data?.junctionTarget||data?.junctionSource)&&!wireDraft&&(!data?.wire||!data.wire.manualJunctionInput&&!data?.junctionStationary&&!data?.junctionAnchored&&hasRouteLoop(rawControls))?(()=>{const a=source,b=data.junctionTarget?{x:tx+8,y:ty}:target;if(data.junctionTarget)return junctionApproach(a,b,data.junctionIndex??0,data.junctionCount??1,props.sourcePosition as Side,data.junctionAxis);if(Math.abs(a.y-b.y)<1||Math.abs(a.x-b.x)<1)return [a,b];const x=(a.x+b.x)/2;return [a,{x,y:a.y},{x,y:b.y},b];})():undefined;
  const orientationKey=JSON.stringify([data?.junctionSource,data?.junctionSourceDirection,data?.junctionSourceAnchors,joinControls,rawControls,source,data?.fractions,data?.actions.length,props.targetPosition,!!wireDraft,!!arrowDrag]);
  const oriented=useMemo(()=>{if(!data?.junctionSource||!data.junctionSourceDirection||wireDraft||arrowDrag)return null;const base=data.junctionSourceAnchors?.controls??joinControls??rawControls,a=source,b=base[1],vector=junctionVector(data.junctionSourceDirection);if(!a||!b)return null;const dx=b.x-a.x,dy=b.y-a.y;if(!data.junctionSourceAnchors&&Math.abs(dx*vector.y-dy*vector.x)<.01&&dx*vector.x+dy*vector.y>0)return null;
    const oldPath=globalThis.document.createElementNS('http://www.w3.org/2000/svg','path');oldPath.setAttribute('d',renderedRoute(base,props.targetPosition as Side).path);const oldLength=oldPath.getTotalLength(),actions=data.junctionSourceAnchors?.actions??actionFractions(data.fractions,data.actions.length).map(f=>{const p=oldPath.getPointAtLength(oldLength*f);return {x:p.x,y:p.y};}),route=orientJunctionOutput(base,actions,a,data.junctionSourceDirection);if(!route)return null;
    const nextPath=globalThis.document.createElementNS('http://www.w3.org/2000/svg','path');nextPath.setAttribute('d',renderedRoute(route,props.targetPosition as Side).path);const length=nextPath.getTotalLength(),fractions=actions.map(p=>{let best=Infinity,at=0;for(let i=0;i<=400;i++){const q=nextPath.getPointAtLength(length*i/400),d=Math.hypot(q.x-p.x,q.y-p.y);if(d<best){best=d;at=i/400;}}return at;});return {route,fractions};},[orientationKey]);
  const separationKey=JSON.stringify([data?.junctionTarget,data?.wire?.manualJunctionInput,data?.junctionAssignedSide,data?.junctionLane,data?.junctionSource,oriented,joinControls,rawControls,data?.fractions,data?.actions.length,props.targetPosition,!!wireDraft,!!arrowDrag]);
  const separated=useMemo(()=>{if(!data?.junctionTarget||data.wire?.manualJunctionInput||!data.junctionAssignedSide||wireDraft||arrowDrag)return null;const base=oriented?.route??joinControls??rawControls,end=base.at(-1),prior=base.at(-2),lane=data.junctionLane??0;if(!end||!prior||!lane&&junctionDirection(prior.x-end.x,prior.y-end.y)===data.junctionAssignedSide)return null;
    const oldPath=globalThis.document.createElementNS('http://www.w3.org/2000/svg','path');oldPath.setAttribute('d',renderedRoute(base,props.targetPosition as Side).path);const oldLength=oldPath.getTotalLength(),oldFractions=oriented?.fractions??actionFractions(data.fractions,data.actions.length),actions=oldFractions.map(f=>{const p=oldPath.getPointAtLength(oldLength*f);return {x:p.x,y:p.y};}),anchors=actions.length?[...actions].reverse():data.junctionSource?[base[1]]:[],reverse=orientJunctionOutput([...base].reverse(),anchors,end,data.junctionAssignedSide,lane);if(!reverse)return null;
    const route=reverse.reverse();
    const nextPath=globalThis.document.createElementNS('http://www.w3.org/2000/svg','path');nextPath.setAttribute('d',renderedRoute(route,props.targetPosition as Side).path);const length=nextPath.getTotalLength(),fractions=actions.map(a=>{let best=Infinity,at=0;for(let i=0;i<=400;i++){const p=nextPath.getPointAtLength(length*i/400),d=Math.hypot(p.x-a.x,p.y-a.y);if(d<best){best=d;at=i/400;}}return at;});return {route,fractions};},[separationKey]);
  function arrowRoute(endpoint:ArrowEndpoint,anchors=arrowAnchors){
    const from=props.sourcePosition as Side,to=endpoint.side??props.targetPosition as Side,bounds={source:data?.endpointBounds?.source,target:endpoint.bounds??data?.endpointBounds?.target},self=endpoint.node===props.source,targetNode=endpoint.node??props.target;
    const obstacles=[...(data?.obstacles??[]).filter(o=>o.id!==props.source&&o.id!==targetNode),...(bounds.source?[{id:props.source,...bounds.source}]:[]),...(bounds.target&&targetNode!==props.source?[{id:targetNode,...bounds.target}]:[])];
    let points:Point[];
    if(anchors?.actions.length){const prefix=prefixThroughAction(anchors.controls,anchors.actions.at(-1)!),anchor=prefix.points.at(-1)!,tail=planSceneFlowRoutes([{id:props.id,sourceNode:'action:'+props.id,targetNode,source:anchor,target:endpoint,sourceSide:prefix.side,targetSide:to}],obstacles)[props.id]?.route.controlPoints??routePoints(anchor,endpoint,prefix.side,to);points=[...prefix.points,...tail.slice(1)];}
    else points=planSceneFlowRoutes([{id:props.id,sourceNode:props.source,targetNode,source,target:endpoint,sourceSide:from,targetSide:to}],obstacles)[props.id]?.route.controlPoints??routePoints(source,endpoint,from,to,undefined,bounds);
    return self&&bounds.source?exposedSelfLoop(points,from,to,bounds.source,60+(data?.lane??0)*24):points;
  }
  const previewControls=arrowDrag?arrowRoute(arrowDrag):undefined;
  const rendered=renderedRoute(previewControls??separated?.route??oriented?.route??joinControls??rawControls,props.targetPosition as Side);
  const controls=rendered.controlPoints;
  const path=rendered.path+(data?.junctionTarget||arrowDrag?"":arrow.leadPath);
  const saveWire=(points:Point[],fractions?:number[])=>data?.commitWire({source,points:compactPoints(points.slice(1,-1)),...(data.junctionTarget?{manualJunctionInput:true}:{})},fractions);
  const ref = useRef<SVGPathElement>(null);
  const {screenToFlowPosition,getZoom} = useReactFlow();
  const [draft, setDraft] = useState<number[] | null>(null);
  const [freeDrag,setFreeDrag]=useState<{index:number;x:number;y:number}|null>(null);
  const [dropHint,setDropHint]=useState<{index:number;order:number;x:number;y:number}|null>(null);
  const [pendingActions, setPendingActions] = useState<ActionEdgeData["actions"] | null>(null);
  const actions = pendingActions ?? data?.actions ?? [];
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);
  const fractions = draft ?? wireDraftFractions ?? separated?.fractions ?? oriented?.fractions ?? actionFractions(data?.fractions, data?.actions.length ?? 0);
  const fractionKey = fractions.join(",");
  const orderNumber=(index:number)=>dropHint?.index===index?dropHint.order:index+1;
  function beginDrag(event: React.PointerEvent<HTMLButtonElement>, index: number) {
    if (event.button !== 0 || pendingActions || !data?.editable || !ref.current) return;
    event.preventDefault(); event.stopPropagation(); data.actions[index].select();
    cleanup.current?.();
    const pointerId = event.pointerId, start = {x:pointerClient(event).x,y:pointerClient(event).y};
    const original = [...fractions];
    const geometry = ref.current, length = geometry.getTotalLength();
    let moved = false, next = original, committed = original, external=false,lastPoint={x:0,y:0},target:ActionPathHit|null=null;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      e.preventDefault();
      if (!moved && Math.hypot(e.clientX-start.x,e.clientY-start.y)<3) return;
      moved = true;
      const point = screenToFlowPosition({x:e.clientX,y:e.clientY});lastPoint=point;
      target=data.previewAction?.({x:e.clientX,y:e.clientY})??null;external=!!data.dropAction&&target?.edgeId!==props.id;
      if(external){setFreeDrag({index,x:point.x,y:point.y});setDropHint(null);return;}setFreeDrag(null);
      let best = original[index], distance = Infinity;
      // Sample the actual rendered path, including rounded corners and self loops.
      for(let i=0;i<=400;i++) {
        const f=i/400, p=geometry.getPointAtLength(length*f);
        const d=(p.x-point.x)**2+(p.y-point.y)**2;
        if(d<distance){distance=d;best=f;}
      }
      next=actionDrag(original,index,best);
      committed=actionDragDrop(original,index,best,length,getZoom());
      const order=next.map((fraction,i)=>({fraction,i})).sort((a,b)=>a.fraction-b.fraction||a.i-b.i).findIndex(a=>a.i===index)+1;
      const hint=geometry.getPointAtLength(length*committed[index]);
      setDropHint({index,order,x:hint.x,y:hint.y});
      setDraft(next);
    };
    const finish = (e: PointerEvent) => {
      if(e.pointerId!==pointerId)return;
      cleanup.current?.(); cleanup.current=null;
      setDropHint(null);setFreeDrag(null);data.previewAction?.({x:-100000,y:-100000});
      if(e.type!=="pointercancel"&&moved&&external){void data.dropAction?.(index,lastPoint,target??undefined);setDraft(null);return;}
      if(e.type!=="pointercancel" && moved) {
        setDraft(committed);
        // Keep the old action identities paired with their dropped positions until
        // the source and layout transaction has finished (including failure).
        setPendingActions(data.actions);
        void (async () => {
          try { await data.commitPositions(committed,index); }
          finally { setPendingActions(null); setDraft(null); }
        })();
      } else setDraft(null);
    };
    const cancel=()=>{cleanup.current?.();cleanup.current=null;setDraft(null);setFreeDrag(null);setDropHint(null);data.previewAction?.({x:-100000,y:-100000});};
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}};
    window.addEventListener("pointermove",move,{passive:false});window.addEventListener("pointerup",finish);window.addEventListener("pointercancel",finish);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);
    cleanup.current=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",finish);window.removeEventListener("pointercancel",finish);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);};
  }
  function dragSection(event:React.PointerEvent,index:number){
    if(event.button!==0||!data?.editable)return;
    event.preventDefault();event.stopPropagation();data.selectWire();
    cleanup.current?.();
    // A rail keeps the gesture while it and its actions cross other nodes.
    // Capture on the stable canvas, since the original SVG section may change.
    const surface=event.currentTarget.closest<HTMLElement>('.react-flow');
    const pointerId=event.pointerId;
    const start={x:pointerClient(event).x,y:pointerClient(event).y},startFlow=screenToFlowPosition(start),original=controls.map(p=>({...p}));
    const geometry=ref.current,length=geometry?.getTotalLength()??0,originalActions=geometry?fractions.map(f=>{const p=geometry.getPointAtLength(length*f);return {x:p.x,y:p.y};}):[],endPoint=original.at(-1),previous=original.at(-2),originalSide=endPoint&&previous?junctionDirection(previous.x-endPoint.x,previous.y-endPoint.y):undefined;
    let next=original,moved=false,nextFractions:number[]|undefined;
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==pointerId)return;
      e.preventDefault();e.stopPropagation();
      if(!moved&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<3)return;
      if(!moved)try{surface?.setPointerCapture(pointerId);}catch{/* Capture-phase listeners also cover browsers that decline pointer capture. */}
      moved=true;
      const current=screenToFlowPosition({x:e.clientX,y:e.clientY}),nearJunction=!!data.junctionTarget&&!!endPoint&&Math.hypot(current.x-endPoint.x,current.y-endPoint.y)<70/getZoom()&&Math.hypot(current.x-endPoint.x,current.y-endPoint.y)>5/getZoom(),side=nearJunction?junctionDirection(current.x-endPoint!.x,current.y-endPoint!.y):undefined;
      const adjusted=nearJunction&&side!==originalSide?positionJunctionInput(original,originalActions.length?originalActions:data.junctionSource?[original[1]]:[],current):null;
      const delta={x:current.x-startFlow.x,y:current.y-startFlow.y};next=adjusted??moveSectionDirect(original,index,data.self&&data.bounds?selfLoopSectionDelta(original,index,delta,data.bounds):delta,GRAPH_STRAIGHTEN_SNAP_PX/getZoom());nextFractions=undefined;
      if(adjusted&&originalActions.length){const path=globalThis.document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',renderedRoute(next,props.targetPosition as Side).path);const total=path.getTotalLength();nextFractions=originalActions.map(action=>{let best=Infinity,at=0;for(let i=0;i<=600;i++){const p=path.getPointAtLength(total*i/600),distance=Math.hypot(p.x-action.x,p.y-action.y);if(distance<best){best=distance;at=i/600;}}return at;});}
      setWireDraftFractions(nextFractions??null);
      setWireDraft(next);
    };
    const cancel=()=>{cleanup.current?.();cleanup.current=null;setWireDraft(null);setWireDraftFractions(null);};
    const end=(e:PointerEvent)=>{
      if(e.pointerId!==pointerId)return;
      e.preventDefault();e.stopPropagation();
      cleanup.current?.();cleanup.current=null;
      if(moved&&e.type!=="pointercancel")saveWire(next,nextFractions);
      setWireDraft(null);setWireDraftFractions(null);
    };
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}};
    const lost=(e:PointerEvent)=>{if(e.pointerId===pointerId&&e.target===surface)cancel();};
    surface?.setAttribute('data-route-drag',props.id);
    window.addEventListener('pointermove',move,{capture:true,passive:false});
    window.addEventListener('pointerup',end,true);
    window.addEventListener('pointercancel',end,true);
    window.addEventListener('keydown',key,true);
    window.addEventListener('blur',cancel);
    surface?.addEventListener('lostpointercapture',lost);
    cleanup.current=()=>{
      window.removeEventListener('pointermove',move,true);
      window.removeEventListener('pointerup',end,true);
      window.removeEventListener('pointercancel',end,true);
      window.removeEventListener('keydown',key,true);
      window.removeEventListener('blur',cancel);
      surface?.removeEventListener('lostpointercapture',lost);
      surface?.removeAttribute('data-route-drag');
      if(surface?.hasPointerCapture(pointerId))surface.releasePointerCapture(pointerId);
    };
  }
  function dragArrow(event:React.PointerEvent){
    if(event.button!==0||!data?.editable||!data.moveArrow)return;
    event.preventDefault();event.stopPropagation();data.selectWire();const start={x:pointerClient(event).x,y:pointerClient(event).y};
    const originalControls=controls.map(p=>({...p})),geometry=ref.current,originalActions=geometry?fractions.map(f=>{const p=geometry.getPointAtLength(geometry.getTotalLength()*f);return {x:p.x,y:p.y};}):[];setArrowAnchors({controls:originalControls,actions:originalActions});
    let moved=false;
    const move=(e:PointerEvent)=>{if(e.pointerId!==event.pointerId)return;e.preventDefault();if(!moved&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<3)return;moved=true;const p=screenToFlowPosition({x:e.clientX,y:e.clientY});setArrowDrag(data.previewArrow?.(p)??p);};
    const end=(e:PointerEvent)=>{if(e.pointerId!==event.pointerId)return;cleanup.current?.();cleanup.current=null;if(e.type!=="pointercancel"&&moved){const finalPoint=screenToFlowPosition({x:e.clientX,y:e.clientY}),endpoint=data.previewArrow?.(finalPoint)??finalPoint,route=arrowRoute(endpoint,{controls:originalControls,actions:originalActions});let adjusted=fractions;if(originalActions.length){const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',renderedRoute(route,props.targetPosition as Side).path);const length=path.getTotalLength();adjusted=originalActions.map(a=>{let closest=Infinity,at=0;for(let i=0;i<=1000;i++){const q=path.getPointAtLength(length*i/1000),d=Math.hypot(q.x-a.x,q.y-a.y);if(d<closest){closest=d;at=i/1000;}}return at;});}data.moveArrow?.(finalPoint,{wire:{source,points:route.slice(1,-1)},fractions:adjusted});}setArrowDrag(null);setArrowAnchors(null);data.cancelArrow?.();};
    const cancel=()=>{cleanup.current?.();cleanup.current=null;setArrowDrag(null);setArrowAnchors(null);data.cancelArrow?.();};const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();cancel();}};
    cleanup.current?.();window.addEventListener("keydown",key,true);window.addEventListener("blur",cancel);window.addEventListener("pointermove",move,{passive:false});window.addEventListener("pointerup",end);window.addEventListener("pointercancel",end);cleanup.current=()=>{window.removeEventListener("keydown",key,true);window.removeEventListener("blur",cancel);window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",end);window.removeEventListener("pointercancel",end);};
  }
  const [points, setPoints] = useNodesState<Node>([]);
  const [labelDrag,setLabelDrag]=useState<Point|null>(null);
  const [cuePosition,setCuePosition]=useState<Point>({x:sx,y:sy});
  useLayoutEffect(() => {
    if (!ref.current) return;
    const length = ref.current.getTotalLength();
    const cue=ref.current.getPointAtLength(length*.5);setCuePosition({x:cue.x,y:cue.y});
    setPoints(
      actions.map((_, i) => {
        const fixed=arrowDrag&&arrowAnchors?.actions[i];if(fixed)return {id:String(i),position:fixed,data:{}};
        const p = ref.current!.getPointAtLength(
          length * fractions[i],
        );
        return { id: String(i), position: { x: p.x, y: p.y }, data: {} };
      }),
    );
  }, [path, actions.length, fractionKey,arrowDrag,arrowAnchors]);
  // Transient action labels paint above the decorative layer. Including their
  // hover/selection bounds here would move a bridge merely by selecting an action.
  const offset=labelDrag??data?.labelOffset??{x:0,y:0},labelPoint={x:cuePosition.x+offset.x,y:cuePosition.y+offset.y};
  const dragLabel=(e:React.PointerEvent<HTMLSpanElement>)=>{if(e.button!==0||!data?.editable)return;e.preventDefault();e.stopPropagation();data.selectWire();const pointer=e.pointerId,start=screenToFlowPosition({x:e.clientX,y:e.clientY}),initial=offset;let last=initial;
   const clear=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key);};
   const move=(v:PointerEvent)=>{if(v.pointerId!==pointer)return;const p=screenToFlowPosition({x:v.clientX,y:v.clientY});last={x:initial.x+p.x-start.x,y:initial.y+p.y-start.y};setLabelDrag(last);};
   const end=(v:PointerEvent)=>{if(v.pointerId!==pointer)return;clear();setLabelDrag(null);data.commitLabel?.(last);};const cancel=()=>{clear();setLabelDrag(null);};const key=(v:KeyboardEvent)=>{if(v.key==='Escape')cancel();};
   cleanup.current?.();cleanup.current=clear;window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key);
  };
  const crossingAvoid=points.map(p=>({x:p.position.x-25,y:p.position.y-25,width:50,height:50}));
  if(data?.dataValues?.length&&(props.selected||arrowHover||data.hovered)){const width=dataCueText(data.dataValues).length*6.5+36;crossingAvoid.push({x:labelPoint.x-width/2,y:labelPoint.y-33,width,height:25});}
  usePaintedGraphRoute({id:props.id,path,points:controls,arrow:true,color:String(props.style?.stroke??'var(--graph-route)'),selected:!!props.selected,avoid:crossingAvoid});
  return (
    <>
      <GraphRoutePaint id={props.id} path={path} points={controls} color={String(props.style?.stroke??'var(--graph-route)')} selected={!!props.selected} arrow={false} jumps={false}/>
      <path className="react-flow__edge-interaction" d={path} fill="none" stroke="transparent" strokeWidth={20}/>
      {!data?.junctionTarget&&!arrowDrag&&<path data-transition-tip="" d={arrow.arrowPath} fill={String(props.style?.stroke??"#4c9ce5")} stroke={arrowHover?"#fff":undefined} strokeWidth={arrowHover?2:0} pointerEvents="none" />}
      {data?.editable&&controls.slice(0,-1).map((a,index)=>{const b=controls[index+1];if(a.x===b.x&&a.y===b.y)return null;return <path key={index} d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} fill="none" stroke="transparent" strokeWidth={14} data-wire-section={props.id} data-wire-section-index={index} className="nodrag nopan wire-section-hit" style={{cursor:a.y===b.y?'ns-resize':'ew-resize'}} onPointerDown={e=>dragSection(e,index)} onDoubleClick={e=>{e.stopPropagation();saveWire(insertBend(controls,index,props.sourcePosition as Side,props.targetPosition as Side,data.endpointBounds));}}/>;})}
      {/* Geometry only: inherited SVG hit testing would cover the rail grips. */}
      <path d={path} ref={ref} fill="none" stroke="none" pointerEvents="none" />
      {data?.joinPreviewPoint&&<circle data-join-preview="" cx={data.joinPreviewPoint.x} cy={data.joinPreviewPoint.y} r={7} fill="var(--graph-route)" stroke="var(--graph-machine-canvas)" strokeWidth={2} pointerEvents="none"/>}
      {dropHint&&<circle cx={dropHint.x} cy={dropHint.y} r={25} fill="none" stroke="#248fce" strokeWidth={3} strokeDasharray="4 3" pointerEvents="none"/>}
      <EdgeLabelRenderer>
        {!!data?.dataValues?.length&&(props.selected||arrowHover||data.hovered)&&<span data-route-data-cue={props.id} className="graph-data-label nodrag nopan" onPointerEnter={()=>data.hoverLabel?.(true)} onPointerLeave={()=>data.hoverLabel?.(false)} onPointerDown={dragLabel} title={dataCueDescription(data.dataValues)} style={{transform:`translate(-50%,-135%) translate(${labelPoint.x}px,${labelPoint.y}px)`}}>{dataCueText(data.dataValues)}</span>}
        {data?.editable&&data.moveArrow&&<button className="wire-arrow-hit nodrag nopan" data-transition-arrow={props.id} aria-label="Move transition arrow or join another line" style={arrow.hitStyle} onPointerEnter={()=>setArrowHover(true)} onPointerLeave={()=>setArrowHover(false)} onPointerDown={dragArrow}/>}
        {actions.map((a, i) => (
          <div
            key={i}
            data-action-edge={props.id}
            data-execution-route={a.routeId}
            data-execution-node={a.nodeId}
            data-execution-action={a.index}
            data-machine-id={freeDrag?.index===i?undefined:data?.machineId}
            className={`wire-action nodrag nopan ${a.kind==="studio.unconfigured"?"unconfigured-action":""} ${a.selected ? "selected-action" : ""} ${data?.bounds && (points[i]?.position.x ?? sx) < data.bounds.x ? "label-left" : ""}`}
            style={{
              transform: `translate(-50%,-50%) translate(${freeDrag?.index===i?freeDrag.x:points[i]?.position.x ?? sx}px,${freeDrag?.index===i?freeDrag.y:points[i]?.position.y ?? sy}px)`,
            }}
          >
            <button
              onPointerDown={(e) => beginDrag(e, i)}
              aria-label={`Action ${orderNumber(i)}: ${a.label}`}
              className={a.selected ? "chosen" : ""}
              onClick={(e) => {
                e.stopPropagation();
                a.select();
              }}
            >
              <ActionDiamond kind={a.kind}/>
            </button>
            <span className="wire-action-order" aria-hidden="true">{orderNumber(i)}</span>
            <small>{a.label}</small>
          </div>
        ))}
      </EdgeLabelRenderer>
    </>
  );
}
const pointerClient=(event:{clientX:number;clientY:number}|TouchEvent):Point=>{const p='touches' in event?(event.touches[0]??event.changedTouches[0]):event;return {x:p?.clientX??-100000,y:p?.clientY??-100000};};
const edgeTypes = { actions: ActionEdge };
// Persisted node callbacks are built in a scope containing inputs only, never
// the previous React node state or this render's edge callbacks. Otherwise each
// rebuilt node links its rendering context to the preceding node generation.
type NodeBuildInputs=Pick<Parameters<typeof LogicCanvas>[0],'document'|'scene'|'tool'|'selection'|'preview'|'paused'|'setTool'|'select'|'addTrigger'|'placeWorkspaceAction'|'dropWorkspaceAction'|'dropFlowAction'|'apply'|'layout'|'move'|'busy'|'positionWire'|'resize'|'openDestination'> & {
 positions:ReturnType<typeof statePositions>;contentBounds:Record<string,Bounds>;editable:boolean;
 flow:ReturnType<typeof useReactFlow>;
 movingAction:{current:{id:string;position:Point;scale?:number}|null};latestCanvas:{current:{layout:Layout;sceneId:string}};resizing:{current:boolean};
 setNodes:React.Dispatch<React.SetStateAction<CanvasNode[]>>;
 setDropFlow:React.Dispatch<React.SetStateAction<string|null>>;
 setActionPreview:React.Dispatch<React.SetStateAction<{point:Point;order:number;flow:boolean}|null>>;
 previewAction:(client:Point,ignore?:{alias:string;nodeId:string},suppressEdge?:string,flowOrigin?:boolean)=>ActionPathHit|null;
};
function buildLogicCanvasNodes({document,scene,tool,selection,preview,paused,setTool,select,addTrigger,placeWorkspaceAction,dropWorkspaceAction,dropFlowAction,apply,layout,move,busy,positionWire,resize,openDestination,positions,contentBounds,editable,flow,movingAction,latestCanvas,resizing,setNodes,setDropFlow,setActionPreview,previewAction}:NodeBuildInputs):CanvasNode[]{
    scene=editorOwnedScene(scene,layout);
    const next: CanvasNode[] = [];
    for(const [id,j]of Object.entries(layout.transitionJoins?.[scene.scene_id]?.joins??{}))next.push({id:"s:"+id,type:"transitionJoin",position:j.position,draggable:false,selected:selection.kind==='route'&&selection.id===id,data:{routeId:id,label:"Shared transition"},style:{width:16,height:16},zIndex:11000});
    const addStateNode=(id:string,machineId?:string,left=0,top=0)=>{
        const state = scene.states.find((s) => s.state_id === id);
        if (!state) return;
        const routes = scene.machine_logic.routes
          .filter((r) => r.from_states.includes(id))
          .map((r) => {
            const destination = routeDestination(r);
            return {
              id: r.route_id,
              event:scene.input_actions.find(a=>a.action_id===r.event_ref)?.event_kind??'press',
              label: triggerLabel(scene, r),
              source:
                scene.input_actions.find((a) => a.action_id === r.event_ref)
                  ?.logical_source ?? "",
              unfinished: !!unfinishedConnection(scene, r),
              status: behaviorSelection(scene,r.route_id) ? "" : !isSimpleRoute(r)
                ? "Response graph"
                : destination === undefined
                  ? "Connect output →"
                  : destination === null
                    ? ""
                    : "",
            };
          });
        const displayedRoutes=stateInputRoutes(scene,layout,id,routes);
        next.push({
          id: `s:${id}`,
          type: "state",
          ...(machineId?{parentId: `m:${machineId}`} : {}),
          position: { x: positions[id].x - left, y: positions[id].y - top },
          data: {
            label: state.display_name,
            eightWay: eightWay(scene),
            routes: displayedRoutes,
            selectedRouteIds:selection.kind==='triggers'?selection.triggers?.filter(p=>p.stateId===id||!p.routeId.startsWith('draft:')).map(p=>p.routeId):undefined,
            selectedRoute:
              selection.kind === "route" && !selection.edgeId ? selection.id : selection.kind==='inputControl'&&selection.id===id?selection.nodeId:undefined,
            active: activeBehaviorState(scene,id,preview?.instances) || preview?.machines?.some(
              (m) => m.machine_id === machineId && m.state_id === id,
            ),
            paused,
            add: (source?: string) => addTrigger(id, source),
            editable,
            selectRoute: (routeId, additive) => {
              if (routeId.startsWith("draft:"))
                select({kind:"inputControl",id,nodeId:routeId},additive);
              else select({ kind: "route", id: routeId,stateId:id },additive);
            },
          },
          selected: selection.kind === "state" && selection.id === id,
        });
    };
    scene.machine_logic.machines.forEach((machine, index) => {
      const originalFrame = machineFrame(
        document,
        scene,
        layout,
        machine.machine_id,
      );
      const frame = machineFrame(
        document,
        scene,
        layout,
        machine.machine_id,
        contentBounds[machine.machine_id],
      );
      const left = frame.x,
        top = frame.y,
        right = left + frame.width,
        bottom = top + frame.height;
      next.push({
        id: `m:${machine.machine_id}`,
        type: "machine",
        position: { x: left, y: top },
        ...machineNodeDimensions({x:left,y:top,width:right-left,height:bottom-top}),
        data: {
          label: machine.display_name,
          tool,
          canResize: editable && !busy && tool === "select",
          contentBounds: contentBounds[machine.machine_id],
          resizeStart: () => {
            resizing.current = true;
          },
          resizeEnd: (frame: Bounds) => {
            resizing.current = false;
            resize(machine.machine_id, frame);
          },
        },
        dragHandle: ".machine-frame",
        selected:
          selection.kind === "machine" && selection.id === machine.machine_id,
      });
      next.push({
        id: `e:${machine.machine_id}`,
        type: "entry",
        parentId: `m:${machine.machine_id}`,
        position: layout.scenes[scene.scene_id]?.entries?.[machine.machine_id]
          ? {
              x:
                layout.scenes[scene.scene_id].entries![machine.machine_id].x -
                left,
              y:
                layout.scenes[scene.scene_id].entries![machine.machine_id].y -
                top,
            }
          : { x: originalFrame.x + 25 - left, y: originalFrame.y + 75 - top },
        data: { label: machine.display_name, connected: !!machine.entry_state },
        selected:
          selection.kind === "entry" && selection.id === machine.machine_id,
      });
      for(const id of machine.states)addStateNode(id,machine.machine_id,left,top);
    });
    for(const state of scene.states)if(!scene.machine_logic.machines.some(m=>m.states.includes(state.state_id)))addStateNode(state.state_id);
    flowPlacements(scene).forEach((link, i) => {
      const def = definitionFor(document, scene, link.flowchart_id);
      const instance = uses(scene, link.flowchart_id)[0];
      next.push({
        id: "f:" + link.flowchart_id,
        type: "flow",
        position: layout.scenes[scene.scene_id]?.flows?.[link.flowchart_id] ?? {
          x: 760 + i * 380,
          y: 240,
        },
        data: {
          label: def?.display_name ?? "Missing flowchart",
          selectedEdge: selection.kind === 'flow' && selection.id === link.flowchart_id ? selection.edgeId : undefined,
          selectEdge: (edgeId?:string)=>select({kind:'flow',id:link.flowchart_id,edgeId}),
          hasCheck: !!def?.nodes.some(n=>n.kind==='decision'||n.kind==='target'),
          outputs:def?.outputs??[],
          frame: (()=>{const p=layout.scenes[scene.scene_id]?.flows?.[link.flowchart_id+".size"];return p?{width:p.x,height:p.y}:undefined;})(),resizeFrame:(p:Bounds)=>apply(()=>[],undefined,l=>{const next=moveItem(l,document,scene,'flow',link.flowchart_id,{x:p.x,y:p.y}),settings=next.scenes[scene.scene_id]??={machines:{},states:{}},flows=settings.flows??={};flows[link.flowchart_id+".size"]={x:p.width,y:p.height};return next;}),
          graph: def ? {labelPositions:Object.fromEntries(Object.keys(flowDataEdges(def,flowReceivedData(scene,def))).flatMap(id=>{const q=layout.scenes[scene.scene_id]?.flows?.[link.flowchart_id+'.label.'+id.replaceAll(':','.')];return q?[[id,q]]:[];})),commitLabel:(id:string,q:Point)=>move('flow',link.flowchart_id+'.label.'+id.replaceAll(':','.'),q),routes:Object.fromEntries(Object.entries(layout.scenes[scene.scene_id]?.wireRoutes??{}).filter(([id])=>id.startsWith('flow-in:'+link.flowchart_id+':internal:')).map(([id,wire])=>[id.slice(('flow-in:'+link.flowchart_id+':internal:').length),wire])),commitRoute:(id:string,wire:WireLayout)=>positionWire('flow-in:'+link.flowchart_id+':internal:'+id,wire),dataValues:flowDataEdges(def,flowReceivedData(scene,def),id=>gameplayGroups(scene).find(g=>g.group_id===id)?.display_name??id),placeWorkspaceAction:(client:Point)=>placeWorkspaceAction(flow.screenToFlowPosition(client),'typed_callable_flow',undefined,link.flowchart_id),previewAction:(nodeId:string,client:Point)=>previewAction(client,{alias:link.flowchart_id,nodeId}),dropAction:(nodeId:string,client:Point,target?:ActionTarget)=>{setDropFlow(null);setActionPreview(null);void dropFlowAction(link.flowchart_id,nodeId,flow.screenToFlowPosition(client),target);},definition:def,labels:Object.fromEntries(def.nodes.map(n=>[n.node_id,flowNodeLabel(n,def,scene,instance?.call.arguments as Record<string,unknown>|undefined)])),tool,setTool,selected:selection.nodeId,sockets:Object.fromEntries(["in",...def.outputs.map(o=>o.output_id)].flatMap(id=>{const p=layout.scenes[scene.scene_id]?.flows?.[link.flowchart_id+".socket."+id];return p?[[id,p]]:[];})),moveSocket:(id:string,p:Point)=>move("flow",link.flowchart_id+".socket."+id,p),positions:Object.fromEntries([...def.nodes.map(n=>[n.node_id,layout.scenes[scene.scene_id]?.flows?.[link.flowchart_id+".node."+n.node_id]] as const),...Object.entries(layout.scenes[scene.scene_id]?.flows??{}).filter(([id])=>id.startsWith(link.flowchart_id+".node.join.")||id.startsWith(link.flowchart_id+".node.join-direction.")).map(([id,p])=>[id.slice((link.flowchart_id+".node.").length).replace(/^join-direction\./,"join-direction:").replace(/^join\./,"join:"),p] as const)].filter(([,p])=>p)),select:(nodeId:string)=>select({kind:"flow",id:link.flowchart_id,nodeId}),change:(value:import("./model").FlowDefinition,sockets?:Record<string,Point>,positions?:Record<string,Point>,wires?:Record<string,WireLayout>)=>apply(s=>updateFlowDefinition(s,link.flowchart_id,value),undefined,sockets||positions||wires?previous=>({...previous,scenes:{...previous.scenes,[scene.scene_id]:{...previous.scenes[scene.scene_id],flows:{...previous.scenes[scene.scene_id]?.flows,...Object.fromEntries(Object.entries(sockets??{}).map(([id,p])=>[link.flowchart_id+".socket."+id,p])),...Object.fromEntries(Object.entries(positions??{}).map(([id,p])=>[link.flowchart_id+".node."+id,p]))},wireRoutes:{...previous.scenes[scene.scene_id]?.wireRoutes,...Object.fromEntries(Object.entries(wires??{}).map(([id,w])=>["flow-in:"+link.flowchart_id+":internal:"+id,w]))}}}}):undefined),move:(id:string,p:Point)=>move("flow",link.flowchart_id+".node."+id,p),moveJunction:(id:string,point:Point,wires:Record<string,WireLayout>,positions:Record<string,Point>,direction?:Point)=>apply(()=>[],undefined,previous=>{const copy=cloneLayout(previous),local=copy.scenes[scene.scene_id]??={machines:{},states:{}},flows=local.flows??={},routes=local.wireRoutes??={};flows[link.flowchart_id+".node.join."+id]=point;if(direction)flows[link.flowchart_id+".node.join-direction."+id]=direction;for(const [key,value] of Object.entries(positions))flows[link.flowchart_id+".node."+key]=value;for(const [key,value] of Object.entries(wires))routes["flow-in:"+link.flowchart_id+":internal:"+key]=value;return copy;}),place:(kind:string,p:Point)=>{let added="",newOutput="";apply((s,d)=>{const value=structuredClone(definitionFor(d,s,link.flowchart_id)!);added=nextId("node",value.nodes.map(n=>n.node_id));if(["variable","grid","property"].includes(kind)){const preset=(kind==="grid"?gridCheckFlow:kind==="property"?propertyCheckFlow:checkFlow)(blankFlow(value.flowchart_id));const condition=kind==="grid"?{kind:"destination.clear",destination_ref:"unconfigured"}:kind==="property"?{kind:"property.compare",property_ref:"unconfigured",operator:"eq",value:0}:{binding:{variable_scope:"package",variable_ref:"unconfigured"},operator:"eq",value:0};value.nodes.push({...preset.nodes[0],condition,node_id:added,when_true:{label:"True",next:"unconnected"},when_false:{label:"False",next:"unconnected"}});}else if(kind==="target")value.nodes.push({node_id:added,kind:"target",target_id:added,actor_ref:"unconfigured",group_ref:"unconfigured",search:{direction:"right",range:1,stop_on_terrain:true},when_found:{label:"Found",next:"unconnected"},when_missing:{label:"Nothing found",next:"unconnected"}});else if(kind==="output"){const output=nextId("output",value.outputs.map(o=>o.output_id));newOutput=output;value.outputs.push({output_id:output,label:"Output"});value.nodes.push({node_id:added,kind:"return",output_ref:output});}else{value.nodes.push({node_id:added,kind:"actions",actions:[],next:"unconnected"});if(kind.startsWith("action:")){const [,source,...parts]=kind.split(":");const port=parts.join(":");const next=source==="entry"?value.root:source==="join"?port:flowPorts(value.nodes.find(n=>n.node_id===source)!).find(p=>p.id===port)?.next;value.nodes.at(-1)!.next=next??"unconnected";Object.assign(value,wireFlow(value,source,port,added));}}return updateFlowDefinition(s,link.flowchart_id,value);},()=>{select({kind:"flow",id:link.flowchart_id,nodeId:added});},previous=>({...previous,scenes:{...previous.scenes,[scene.scene_id]:{...previous.scenes[scene.scene_id],flows:{...previous.scenes[scene.scene_id]?.flows,[link.flowchart_id+(newOutput?".socket.":".node.")+(newOutput||added)]:p}}}}));}} : undefined,
          checkLabel: !instance && isGridFlow(def) && layout.scenes[scene.scene_id]?.flowChecks?.[link.flowchart_id]?.entityId
            ? (()=>{const draft=layout.scenes[scene.scene_id].flowChecks![link.flowchart_id];return `${gridEntities(scene).find(o=>o.entity_id===draft.entityId)?.display_name??draft.entityId} \u00b7 ${draft.direction} \u00b7 clear`;})()
            : conditionLabel(def, instance?.call, scene),
          wired: !!instance,
          blockedConnected: !!instance && !!blockedDestination(instance.route, link.flowchart_id),
          editCheck: () => {
            select({ kind: "flow", id: link.flowchart_id });

          },
        },
        selected:
          selection.kind === "flow" && selection.id === link.flowchart_id,
      });
    });
    scene.machine_logic.routes.filter(r=>behaviorSelection(scene,r.route_id)&&r.response?.nodes.some(n=>n.kind==='decision')).forEach(r=>{
      const choice=behaviorSelection(scene,r.route_id)!,check=r.response!.nodes.find(n=>n.kind==='decision')!;
      const dest=choice.behavior.destinations?.find(d=>d.destination_id===(check.condition as {destination_ref:string}).destination_ref);
      const source=next.find(n=>n.id==='s:'+r.from_states[0]),parent=next.find(n=>n.id===source?.parentId);
      next.push({id:'b:'+r.route_id,type:'behaviorDecision',zIndex:2,position:layout.scenes[scene.scene_id]?.flows?.[r.route_id]??{x:Math.max(...next.filter(n=>n.type==='state'&&n.parentId===source?.parentId).map(n=>n.position.x+(parent?.position.x??0)+STATE_WIDTH))+70,y:(source?.position.y??0)+(parent?.position.y??0)+20},data:{label:'Cell clear',checkLabel:`Self · ${dest?.cell.direction??'Choose cell'}`,editCheck:()=>select({kind:'route',id:r.route_id})},selected:selection.id===r.route_id});
    });
    scene.machine_logic.routes.filter(r=>targetCheck(r)).forEach(r=>{
      const check=targetCheck(r)!,source=next.find(n=>n.id==='s:'+r.from_states[0]),parent=next.find(n=>n.id===source?.parentId);
      const object=gridEntities(scene).find(e=>e.entity_id===check.actor_ref),group=gameplayGroups(scene).find(g=>g.group_id===check.group_ref),search=check.search as {direction:string;range:number};
      next.push({id:'b:'+r.route_id,type:'behaviorDecision',zIndex:2,position:layout.scenes[scene.scene_id]?.flows?.[r.route_id]??{x:(source?.position.x??0)+(parent?.position.x??0)+STATE_WIDTH+90,y:(source?.position.y??0)+(parent?.position.y??0)+20},data:{label:'Check group in range',blockedConnected:!!linearResponse(r)?.blockedConnected,foundLabel:'Found',missingLabel:'Nothing found',checkLabel:`${object?.display_name??'Choose object'} · ${search.direction} · ${group?.display_name??'Choose group'}`,editCheck:()=>select({kind:'route',id:r.route_id})},selected:selection.kind==='route'&&selection.id===r.route_id});
    });
    const exitX=Math.max(500,...next.filter(n=>n.type==='machine').map(n=>n.position.x+Number(n.style?.width??500)))+160;
    sceneExits(scene).forEach((exit,i)=>next.push({id:'x:'+exit.scene_exit_id,type:'sceneExit',position:layout.scenes[scene.scene_id]?.exitNodes?.[exit.scene_exit_id]??{x:exitX,y:100+i*120},data:{missingDestination:!document.document.scenes.some(s=>s.scene_id===exit.target_scene),chooseDestination:()=>select({kind:'sceneExit',id:exit.scene_exit_id}),openDestination:openDestination&&document.document.scenes.some(s=>s.scene_id===exit.target_scene)?()=>openDestination(exit.scene_exit_id):undefined,label:exitName(scene,exit,layout.sceneExitNames),destination:document.document.scenes.find(s=>s.scene_id===exit.target_scene)?.display_name??'Choose destination…'},selected:selection.kind==='sceneExit'&&selection.id===exit.scene_exit_id,style:{width:220,height:76}}));
    for(const [id,draft]of Object.entries(layout.goToDrafts?.[scene.scene_id]??{}))next.push({id:'x:'+id,type:'sceneExit',position:draft.position,data:{label:draft.name,destination:document.document.scenes.find(s=>s.scene_id===draft.target)?.display_name??'Choose destination…',pending:!draft.target,chooseDestination:()=>select({kind:'sceneExit',id})},selected:selection.kind==='sceneExit'&&selection.id===id,style:{width:220,height:76}});
    const actionFrames=flowWorkspaceFrames(document,scene,layout);
    for(const [id,draft]of Object.entries(layout.logicWorkspaces?.[scene.scene_id]?.actions??{})){
      const view=stagedActionView(draft,actionFrames),live=movingAction.current?.id===id?movingAction.current:undefined,scale=live?.scale??view.scale;
      const show=(position:Point,scale:number)=>setNodes(nodes=>nodes.map(n=>n.id==='a:'+id?{...n,position,zIndex:scale!==1?5000:undefined,style:{width:30*scale,height:30*scale},data:{...n.data,scale}}:n));
      const reset=()=>{movingAction.current=null;show(view.position,view.scale);};
      next.push({id:'a:'+id,type:'stagedAction',draggable:false,zIndex:scale!==1?5000:undefined,position:live?.position??view.position,data:{scale,position:view.position,selectAction:()=>select({kind:'stagedAction',id}),
        previewAction:(p:Point)=>previewAction(p),
        moveDraft:(p:Point)=>{const moved=positionStagedAction(draft,{x:p.x+15*view.scale,y:p.y+15*view.scale},actionFrames),display=stagedActionView(moved,actionFrames);movingAction.current={id,position:display.position,scale:display.scale};show(display.position,display.scale);},
        resetDraft:reset,
        dropDraft:async(p:Point,target?:ActionTarget)=>{try{await dropWorkspaceAction(id,p,target);}finally{movingAction.current=null;requestAnimationFrame(()=>{if(latestCanvas.current.sceneId!==scene.scene_id)return;const live=latestCanvas.current.layout.logicWorkspaces?.[scene.scene_id]?.actions?.[id];if(live){const display=stagedActionView(live,actionFrames);show(display.position,display.scale);}else setNodes(nodes=>nodes.filter(n=>n.id!=='a:'+id));});}},
        label:['unconfigured','studio.unconfigured'].includes(String(draft.value.kind))?'Unconfigured action':moveLabel(draft.value,scene),kind:draft.value._studioDraft||draft.value.kind==='unconfigured'?'studio.unconfigured':String(draft.value.kind)},selected:selection.kind==='stagedAction'&&selection.id===id,style:{width:30*scale,height:30*scale}});
    }
    for(const node of next.filter(n=>n.type==='sceneExit')){
      const id=node.id.slice(2),owner=layout.goToDrafts?.[scene.scene_id]?.[id]?.machineId??layout.goToOwners?.[scene.scene_id]?.[id],parent=next.find(n=>n.id==='m:'+owner);
      if(parent){node.parentId=parent.id;node.position={x:node.position.x-parent.position.x,y:node.position.y-parent.position.y};}
    }
    return next;
}

export function LogicCanvas({
  activeLayer="base",
  machineFocus="*",machineLayer,selectMachineLayer,authoringMachine,requireMachine,
  document,
  scene,
  tool,
  selection,
  preview,
  paused,
  setTool,
  select,
  addTrigger,
  addAction,
  placeWorkspaceAction,dropWorkspaceAction,dropAttachedAction,dropFlowAction,deleteTransition,
  apply,
  layout,
  move,
  busy,
  focusConnection,
  pinEntry,
  positionActions,
  positionWire,
  resize,
  exitDraft,
  invalidExit,
  placeGoToDraft,
  openDestination,
  flowFeedback,
}: {
  activeLayer?:string;
  authoringMachine?:string;requireMachine?:()=>void;machineFocus?:string;machineLayer?:(id:string)=>string;selectMachineLayer?:(machine:string,layer:string)=>void;
  document: DocumentResult;
  scene: Scene;
  tool: Tool;
  selection: Selection;
  preview: Preview | null;
  paused: boolean;
  setTool: (tool: Tool) => void;
  select: (s: Selection, additive?: boolean) => void;
  addTrigger: (state: string, source?: string, event?: string) => void;
  placeWorkspaceAction:(point:Point,context?:'typed_callable_flow',machine?:string,flowId?:string)=>void;
  dropWorkspaceAction:(id:string,point:Point,target?:ActionTarget)=>void|Promise<void>;
  dropAttachedAction:(origin:ActionOrigin,point:Point,target?:ActionTarget)=>void|Promise<void>;
  dropFlowAction:(alias:string,nodeId:string,point:Point,target?:ActionTarget)=>void|Promise<void>;
  deleteTransition:()=>void;
  addAction: (routeId: string, placement?:{edgeId:string;fraction:number}) => void;
  layout: Layout;
  positionActions: (edgeId: string, fractions: number[], draggedIndex?: number, routeId?: string) => void | Promise<void>;
  positionWire:(edgeId:string,wire:WireLayout|null,fractions?:number[])=>void;
  resize: (id: string, frame: Bounds) => void;
  exitDraft?:NewExitDraft;
  openDestination?:(id:string)=>void;
  flowFeedback?:(message:string)=>void;
  placeGoToDraft:(point:Point,machineId?:string)=>void;
  invalidExit?:(message:string)=>void;
  pinEntry: (edgeId: string, target: string, port: StatePort, order?:string[],placement?:EndpointPlacement) => void;
  busy: boolean;
  focusConnection: { routeId: string; flowId?: string; exitId?:string; nodeId?:string; token: number } | null;
  move: (
    kind: "state" | "machine" | "flow" | "entry" | "sceneExit",
    id: string,
    point: Point,
    origin?: Point,
  ) => void;
  apply: (
    build: (scene: Scene, document: DocumentResult) => Command[],
    after?: () => void,
    layoutChange?: (layout: Layout, result: DocumentResult) => Layout,
  ) => void;
}) {
  const layerView=useLogicLayerTransition(scene.scene_id,activeLayer,!!preview?.debugger?.next);
  const liveSelect=useLiveCallback(select);
  const wire=useGraphWire();
  const canvasRoot = useRef<HTMLDivElement>(null);
  const resizing = useRef(false);
  const measureContent = useRef<() => void>(() => {});
  const [contentBounds, setContentBounds] = useState<Record<string, Bounds>>(
    {},
  );
  const flow = useReactFlow();
  const viewport = useViewport();
  const [nodes, setNodes, onNodesChange] = useNodesState<CanvasNode>([]);
  const dragStart = useRef<Point | null>(null);
  const [dropFlow,setDropFlow]=useState<string|null>(null);
  const [actionPreview,setActionPreview]=useState<{point:Point;order:number;flow:boolean}|null>(null);
  const latestCanvas=useRef({layout,sceneId:scene.scene_id});latestCanvas.current={layout,sceneId:scene.scene_id};
  const movingAction=useRef<{id:string;position:Point;scale?:number}|null>(null);
  const draggedFlows=useRef<{id:string;position:Point}[]>([]);
  const reconnectTarget = useRef<string | null>(null);
  const joinStart=useRef<{source:string;sourceHandle:string}|null>(null);
  const junctionOutputSnapshot=useRef<JunctionOutputSnapshot|null>(null);
  const [joinPreview,setJoinPreview]=useState<{edgeId:string;point:Point}|null>(null);
  const [mergeTarget,setMergeTarget]=useState<string|null>(null);
  const [junctionDirectionDraft,setJunctionDirectionDraft]=useState<{id:string;direction:Side;snapshot:JunctionOutputSnapshot|null}|null>(null);
  const junctionDragCleanup=useRef<(()=>void)|null>(null);
  useEffect(()=>()=>junctionDragCleanup.current?.(),[]);
  const nodesInitialized = useNodesInitialized();
  const focused = useRef<number | null>(null);
  const viewKey='logic:'+scene.scene_id+(machineFocus==='*'?'':':machine:'+(machineFocus||'staged'))+':viewport';
  const [savedViewport,setSavedViewport]=useWorkspaceState<{x:number;y:number;zoom:number}|undefined>(viewKey,undefined);
  const restoringView=useRef(true),requestedView=useRef(viewKey);
  if(requestedView.current!==viewKey){requestedView.current=viewKey;restoringView.current=true;}
  const openingFit = useRef<string | null>(null);
  useEffect(() => {
    if (!nodesInitialized || !nodes.length || openingFit.current === viewKey) return;
    let second = 0;
    // Let content measurement update the machine frames before the final opening fit.
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        openingFit.current = viewKey;
        const finish=()=>{if(requestedView.current===viewKey)restoringView.current=false;};
        if(focusConnection){finish();return;}
        const visible=flow.getNodes().filter(n=>!n.hidden);
        const targets=machineFocus&&machineFocus!=='*'?visible.filter(n=>n.id==='m:'+machineFocus):visible;
        if(savedViewport)void flow.setViewport(savedViewport).finally(finish);
        else if(targets.length)void flow.fitView({nodes:targets,padding:0.18,maxZoom:1}).finally(finish);
        else void flow.setViewport({x:0,y:0,zoom:1}).finally(finish);
      });
    });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [viewKey, nodesInitialized, nodes, contentBounds, focusConnection, flow, savedViewport, machineFocus]);

  useEffect(() => {
    if (
      !focusConnection ||
      !nodesInitialized ||
      focused.current === focusConnection.token
    )
      return;
    const route = scene.machine_logic.routes.find(
      (r) => r.route_id === focusConnection.routeId,
    );
    if (!route&&!focusConnection.exitId) return;
    const targets = (
      focusConnection.exitId ? ['x:'+focusConnection.exitId] : focusConnection.flowId
        ? ["f:" + focusConnection.flowId]
        : [...route!.from_states.map((id) => "s:" + id),...route!.response?.nodes.filter(n=>n.node_id===focusConnection.nodeId&&typeof n.scene_exit_ref==="string").map(n=>"x:"+n.scene_exit_ref)??[]]
    )
      .map((id) => flow.getNode(id))
      .filter((n): n is Node => !!n);
    if (!targets.length) return;
    const frame = requestAnimationFrame(() => {
      focused.current = focusConnection.token;
      void flow.fitView({
        nodes: targets,
        padding: 0.65,
        minZoom: 0.7,
        maxZoom: 1.2,
        duration: 200,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusConnection, nodesInitialized, scene, flow]);
  const editable =
    document.document.project.execution_semantics === "terminal_order_v1";
  const positions = useMemo(
    () => statePositions(document, scene, layout),
    [document, scene, layout],
  );
  useEffect(() => {
    diagnostics.count('logic.nodeRebuilds');
    const next=buildLogicCanvasNodes({document,scene,tool,selection,preview,paused,setTool,select:liveSelect,addTrigger,placeWorkspaceAction,dropWorkspaceAction,dropFlowAction,apply,layout,move,busy,positionWire,resize,openDestination,positions,contentBounds,editable,flow,movingAction,latestCanvas,resizing,setNodes,setDropFlow,setActionPreview,previewAction:livePreviewAction});
    setNodes((previous) => next.map((node) => {
      const old = previous.find((item) => item.id === node.id);
      // Rebuilding data/selection must not make a measured node disappear.
      // Machines carry explicit geometry; content-sized nodes retain their
      // last measurement until ResizeObserver reports a real size change.
      return !node.measured && old?.type === node.type && old?.measured
        ? { ...node, measured: old.measured }
        : node;
    }));
  }, [document, tool, layout, contentBounds, busy]);
  useEffect(() => {
    setNodes((previous) =>
      previous.map((node) =>
        node.type === "state"
          ? {
              ...node,
              data: {
                ...node.data,
                active: activeBehaviorState(scene,node.id.slice(2),preview?.instances) || preview?.machines?.some(
                  (m) =>
                    m.machine_id === node.parentId?.slice(2) &&
                    m.state_id === node.id.slice(2),
                ),
                paused,
              },
            }
          : node,
      ),
    );
  }, [preview, paused, document, setNodes]);
  useEffect(() => {
    setNodes((previous) =>
      previous.map((node) => ({
        ...node,
        data: {
          ...node.data,
          selectedRouteIds:selection.kind==='triggers'?selection.triggers?.filter(p=>node.id==='s:'+p.stateId||!p.routeId.startsWith('draft:')).map(p=>p.routeId):undefined,
          selectedRoute: selection.kind === "route" && !selection.edgeId ? selection.id : selection.kind==='inputControl'&&node.id==='s:'+selection.id?selection.nodeId:undefined,
          selectedEdge: selection.kind === "flow" && selection.id === node.id.slice(2) ? selection.edgeId : undefined,
          ...(node.type==="flow"&&node.data.graph?{graph:{...node.data.graph as FlowCanvasProps,selected:selection.kind==="flow"&&selection.id===node.id.slice(2)?selection.nodeId:undefined}}:{}),
        },
        selected:
          node.type==='transitionJoin'&&selection.kind==='route'&&node.id==='s:'+selection.id ||
          node.id ===
          `${selection.kind === "machine" ? "m" : selection.kind === "state" ? "s" : selection.kind === "entry" ? "e" : selection.kind === "flow" ? "f" : selection.kind === "sceneExit" ? "x" : selection.kind === "stagedAction" ? "a" : "?"}:${selection.id}`,
      })),
    );
  }, [selection, setNodes]);
  function bounds(id: string): Bounds {
    const n = nodes.find((n) => n.id === id),
      parent = nodes.find((p) => p.id === n?.parentId);
    const p = {
      x: (n?.position.x ?? 0) + (parent?.position.x ?? 0),
      y: (n?.position.y ?? 0) + (parent?.position.y ?? 0),
    };
    return {
      ...p,
      width: n?.measured?.width ?? (id.startsWith("s:") ? STATE_WIDTH : 300),
      height:
        n?.measured?.height ??
        (id.startsWith("s:")
          ? cardHeight(stateInputRoutes(scene,layout,id.slice(2),cardRoutes(scene,id.slice(2))))
          : 180),
    };
  }
  function sourcePoint(id: string, handle: string): Point & { side: Side } {
    const box = bounds(id);
    const join=layout.transitionJoins?.[scene.scene_id]?.joins[id.slice(2)];if(join){const side=junctionDirectionDraft?.id===id.slice(2)?junctionDirectionDraft.direction:join.orientation??'right',v=junctionVector(side);return {...box,x:box.x+8+v.x*8,y:box.y+8+v.y*8,side};}
    if (id.startsWith("s:"))
      return outputPoint(handle, stateInputRoutes(scene,layout,id.slice(2),cardRoutes(scene,id.slice(2))), box);
    if (id.startsWith("e:"))
      return { x: box.x + 104, y: box.y + 18, side: "right" };
    if(id.startsWith("f:")){
      const graph=nodes.find(n=>n.id===id)?.data.graph as FlowCanvasProps|undefined;
      if(graph){const p=flowSocket(graph.definition,handle,graph.sockets);return {x:box.x+box.width*p.x,y:box.y+box.height*p.y,side:borderSide(p)};}
    }
    return { x: box.x + box.width, y: box.y + box.height / 2, side: "right" };
  }
  const [entryPreview,setEntryPreview]=useState<{node:string;entry:string;port:StatePort;edges:string[];order:string[]}|null>(null);
  const [entrySelection,setEntrySelection]=useState<{node:string;entry:string;edges:string[]}|null>(null);
  useEffect(()=>{setEntrySelection(current=>current&&(selection.kind!=='state'||selection.id!==current.node.slice(2))?null:current);},[selection.kind,selection.id,selection.edgeId,scene.scene_id]);
  useEffect(()=>{const clear=()=>setEntryPreview(null),key=(e:KeyboardEvent)=>{if(e.key==='Escape')clear();};window.addEventListener('keydown',key,true);window.addEventListener('blur',clear);window.addEventListener('pointercancel',clear,true);return()=>{window.removeEventListener('keydown',key,true);window.removeEventListener('blur',clear);window.removeEventListener('pointercancel',clear,true);};},[]);
  const connectionEntryPreview=useRef<(client:Point)=>void>(()=>{});
  const borderPointer=useRef<Point>({x:0,y:0});
  useEffect(()=>{const track=(event:MouseEvent|TouchEvent)=>{borderPointer.current=pointerClient(event);if(joinStart.current)connectionEntryPreview.current(borderPointer.current);};window.addEventListener('mousemove',track,true);window.addEventListener('mouseup',track,true);window.addEventListener('touchmove',track,{capture:true,passive:true});window.addEventListener('touchend',track,true);return()=>{window.removeEventListener('mousemove',track,true);window.removeEventListener('mouseup',track,true);window.removeEventListener('touchmove',track,true);window.removeEventListener('touchend',track,true);};},[]);
  function resolveBorderConnection(connection:Connection):Connection{
    if(!connection.target?.startsWith('s:')||!connection.targetHandle?.startsWith('entry-border:'))return connection;
    const box=bounds(connection.target),routes=(nodes.find(n=>n.id===connection.target)?.data.routes??[]) as CardRoute[];
    return {...connection,targetHandle:borderEntryPort(connection.target,flow.screenToFlowPosition(borderPointer.current))};
  }
  function entryPort(
    edgeId: string,
    source: string,
    handle: string,
    target: string,
  ): StatePort {
    if(layout.transitionJoins?.[scene.scene_id]?.joins[target])return "in" as StatePort;
    const stored = layout.scenes[scene.scene_id]?.connections?.[edgeId];
    return stored?.target === target
      ? stored.port
      : nearestPort(
          sourcePoint(source, handle),
          bounds("s:" + target),
          source === "s:" + target,
        );
  }
  const [activeWire,setActiveWire]=useState<string|null>(null);
  const [hoveredEdge,setHoveredEdge]=useState<string|null>(null);
  const hoverTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>clearTimeout(hoverTimer.current),[]);
  const hoverEdge=(id:string|null)=>{clearTimeout(hoverTimer.current);if(id)setHoveredEdge(id);else hoverTimer.current=setTimeout(()=>setHoveredEdge(null),250);};
  // Unused controls default to Main; explicit per-State assignments move only their presentation.
  const visibleRoute=(id:string,state='',seen=new Set<string>()):boolean=>{const response=scene.machine_logic.routes.find(r=>r.route_id===id);const owner=id.startsWith('draft:')?stateMachine(scene,state,layout):response?.machine_ref==='studio.workspace'?stateMachine(scene,state||response.from_states[0],layout):response?.machine_ref??layout.transitionJoins?.[scene.scene_id]?.joins[id]?.route.machine_ref??'';if(machineLayer&&machineFocus!=='*'&&owner!==machineFocus)return false;const shownLayer=machineLayer?machineLayer(owner):layerView.layer;if(seen.has(id))return false;seen.add(id);if(layout.transitionJoins?.[scene.scene_id]?.joins[id]){const incoming=scene.machine_logic.routes.filter(r=>r.response?.nodes.some(n=>n.target_state===id));return incoming.length?incoming.some(r=>visibleRoute(r.route_id,r.from_states[0],new Set(seen))):routeLayer(layout,scene.scene_id,id)===shownLayer;}return inputRouteVisible(scene,layout,state,id,shownLayer);};
  const hiddenMachines=machineLayer?new Set(nodes.filter(n=>n.type==='machine'&&machineFocus!=='*'&&n.id.slice(2)!==machineFocus).map(n=>n.id)):unusedLayerMachines(nodes,visibleRoute);
  const hiddenPlacement=(id:string)=>{const value=layersFor(layout,scene.scene_id),owner=value.placementMachines?.[id]??'';if(machineLayer&&!owner)return machineFocus!=='*';return !!(machineLayer&&machineFocus!=='*'&&owner!==machineFocus)||(value.placements?.[id]??'base')!==(machineLayer?machineLayer(owner):layerView.layer);};
  const hiddenNodes=new Set(nodes.filter(n=>{
    if(hiddenMachines.has(n.id)||n.parentId&&hiddenMachines.has(n.parentId))return true;
    if(machineLayer&&machineFocus!== '*'&&n.id.startsWith('s:')&&!n.parentId&&machineFocus!=='')return true;
    if(n.id.startsWith('x:')&&layout.goToDrafts?.[scene.scene_id]?.[n.id.slice(2)]&&layersFor(layout,scene.scene_id).placementMachines?.[n.id])return hiddenPlacement(n.id);
    if(n.type==='transitionJoin')return !visibleRoute(n.id.slice(2));
    if(n.id.startsWith('b:'))return !visibleRoute(n.id.slice(2));
    if(n.id.startsWith('f:')){const callers=uses(scene,n.id.slice(2));return callers.length?!callers.some(c=>visibleRoute(c.route.route_id)):hiddenPlacement(n.id);}
    return n.id.startsWith('a:')&&hiddenPlacement(n.id);
  }).map(n=>n.id));
  const edges: Edge[] = [];
  scene.machine_logic.machines.forEach((m) => {
    if (m.entry_state && scene.states.some((s) => s.state_id === m.entry_state))
      edges.push({
        id: `entry:${m.machine_id}`,
        source: `e:${m.machine_id}`,
        sourceHandle: "entry",
        target: `s:${m.entry_state}`,
        targetHandle: entryPort(
          `entry:${m.machine_id}`,
          `e:${m.machine_id}`,
          "entry",
          m.entry_state,
        ),
        data: { machineId: m.machine_id },
        reconnectable: "target",
        type: "smoothstep",
        selected: selection.kind === "entry" && selection.id === m.machine_id,
        style: {
          stroke: "#62a98d",
          strokeDasharray: GRAPH_DASH.join(' '),
          strokeWidth:
            selection.kind === "entry" && selection.id === m.machine_id ? 4 : 2,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#62a98d" },
      });
  });
  const pendingByRoute=new Map<string,{id:string;wire:PendingGoToWire}[]>();
  for(const [id,draft]of Object.entries(layout.goToDrafts?.[scene.scene_id]??{}))for(const pending of draft.connections??[])if(pendingGoToActive(scene,pending))pendingByRoute.set(pending.routeId,[...(pendingByRoute.get(pending.routeId)??[]),{id,wire:pending}]);
  scene.machine_logic.routes.forEach((r) => {
    if(!visibleRoute(r.route_id))return;
    const outputSources=r.from_states.length?r.from_states:layout.logicWorkspaces?.[scene.scene_id]?.detachedSources?.[r.route_id]??[];
    const actionData=(phase:import("./visualAuthoring").ActionPhase)=>moveActions(phase.startsWith("output:")?r:flowPrimaryPath(r),phase).map(a=>({routeId:r.route_id,nodeId:a.nodeId,index:a.index,kind:a.action._studioDraft?"studio.unconfigured":a.action.kind,label:moveLabel(a.action,scene),selected:selection.kind==="action"&&selection.id===r.route_id&&selection.nodeId===a.nodeId&&selection.index===a.index,select:()=>select({kind:"action",id:r.route_id,nodeId:a.nodeId,index:a.index})}));
    const branchData=(edgeId:string,phase:import("./visualAuthoring").ActionPhase)=>({dataValues:phase.startsWith("output:")?[]:routeAvailableData(scene,r,phase as "before"|"after"|"blocked").filter(value=>phase==="before"||!value.id.startsWith("received:")),machineId:r.machine_ref,actions:actionData(phase),fractions:layout.scenes[scene.scene_id]?.actionPositions?.[edgeId],commitPositions:(fractions:number[],index?:number)=>positionActions(edgeId,fractions,index,r.route_id)});
    for(const pending of pendingByRoute.get(r.route_id)??[]){
      const alias=pending.wire.flowId??linearResponse(r)?.calls.find(c=>flowPlacements(scene).some(f=>f.flowchart_id===c.flowchart_ref))?.flowchart_ref as string|undefined;
      for(const state of alias?outputSources.slice(0,1):r.from_states){const id=pendingGoToEdge(pending.id,pending.wire,state),phase=pending.wire.output==='blocked'?'blocked':'after';
        edges.push({id,source:alias?'f:'+alias:targetCheck(r)?'b:'+r.route_id:'s:'+state,sourceHandle:alias?(pending.wire.output??'out'):targetCheck(r)?'clear':r.route_id,target:'x:'+pending.id,targetHandle:'in',type:'actions',style:{stroke:'var(--graph-route)',strokeWidth:GRAPH_ROUTE_WIDTH,strokeDasharray:'var(--graph-route-dash)'},markerEnd:{type:MarkerType.Arrow,color:'#4c9ce5'},data:{...branchData(id,phase),machineId:undefined}});
      }
    }
    if(targetCheck(r)||(behaviorSelection(scene,r.route_id)&&r.response?.nodes.some(n=>n.kind==='decision'))){
      const style={stroke:'#4c9ce5',strokeWidth:GRAPH_ROUTE_WIDTH,strokeDasharray:GRAPH_DASH.join(' ')};
      r.from_states.forEach(source=>{const id=`check:${r.route_id}:${source}`;edges.push({id,source:'s:'+source,sourceHandle:r.route_id,target:'b:'+r.route_id,targetHandle:'in',style,type:'actions',data:branchData(id,'before'),markerEnd:{type:MarkerType.ArrowClosed,color:'#4c9ce5'}});});
      const chain=linearResponse(r);
      for(const branch of ['when_true','when_false']){
        if((pendingByRoute.get(r.route_id)??[]).some(p=>(p.wire.output==='blocked')===(branch==='when_false')))continue;
        const end=branch==='when_true'?chain?.terminal:chain?.blockedTerminal;
        if(!end)continue;const source=r.from_states[0],target=end.target_state??source,exitId=typeof end.scene_exit_ref==='string'?end.scene_exit_ref:undefined,id=`${branch}:${r.route_id}:${source}`;
        edges.push({id,source:'b:'+r.route_id,sourceHandle:branch==='when_true'?'clear':'blocked',target:exitId?'x:'+exitId:'s:'+target,targetHandle:exitId?'in':entryPort(id,'b:'+r.route_id,branch==='when_true'?'clear':'blocked',target),style,type:'actions',markerEnd:{type:MarkerType.ArrowClosed,color:'#4c9ce5'},data:{...branchData(id,branch==='when_true'?'after':'blocked'),machineId:exitId?undefined:r.machine_ref}});
      }return;
    }
    const call = r.response?.nodes.find(n=>n.kind==="call" && flowPlacements(scene).some(f=>f.flowchart_id===n.flowchart_ref));
    const alias = call?.flowchart_ref as string | undefined;
    const shownFlow =
      alias &&
      flowPlacements(scene).some(
        (l) => l.flowchart_id === alias,
      );
    const passPath=shownFlow?flowOutputPath(r,alias!,'out'):null,passEnd=passPath?.at(-1);
    const target=shownFlow?(passEnd?passEnd.scene_exit_ref?'exit:'+String(passEnd.scene_exit_ref):passEnd.target_state:undefined):routeDestination(r);
    if (shownFlow&&r.from_states.length)
      r.from_states.forEach((source) =>
        edges.push({
          id: `flow-in:${r.route_id}:${source}`,
          data: { machineId: r.machine_ref,dataValues:routeAvailableData(scene,r,"before"),actions:actionData("before"),
            fractions:layout.scenes[scene.scene_id]?.actionPositions?.[`flow-in:${r.route_id}:${source}`],
            commitPositions:(fractions:number[],index?:number)=>positionActions(`flow-in:${r.route_id}:${source}`,fractions,index,r.route_id)},
          reconnectable: false,
          source: "s:" + source,
          sourceHandle: r.route_id,
          target: "f:" + alias,
          targetHandle: "in",
          type: "smoothstep",
          style: {
            stroke: "#4c9ce5",
            strokeWidth: GRAPH_ROUTE_WIDTH,
            strokeDasharray: GRAPH_DASH.join(' '),
          },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#4c9ce5" },
        }),
      );
    if(shownFlow&&call){for(const [output,next] of Object.entries(call.continuations as Record<string,string>)){if(output==='out'||output==='blocked')continue;let n=r.response!.nodes.find(n=>n.node_id===continuationNext(next));const seen=new Set<string>();while(n&&typeof n.next==='string'&&!seen.has(n.node_id)){seen.add(n.node_id);n=r.response!.nodes.find(x=>x.node_id===n!.next);}if(n?.kind!=='return'||!n.target_state)continue;const id=`output:${r.route_id}:${output}`;edges.push({id,source:'f:'+alias,sourceHandle:output,target:'s:'+n.target_state,targetHandle:entryPort(id,'f:'+alias,output,n.target_state),type:'actions',data:branchData(id,`output:${output}`),style:{stroke:'#4c9ce5',strokeWidth:GRAPH_ROUTE_WIDTH,strokeDasharray:GRAPH_DASH.join(' ')},markerEnd:{type:MarkerType.ArrowClosed,color:'#4c9ce5'}});}}
    const blockedEnd=shownFlow?flowOutputPath(r,alias!,'blocked')?.at(-1):undefined;
    if(shownFlow&&blockedEnd?.scene_exit_ref){const id=`blocked:${r.route_id}:${outputSources[0]}`;edges.push({id,source:'f:'+alias,sourceHandle:'blocked',target:'x:'+String(blockedEnd.scene_exit_ref),targetHandle:'in',type:'actions',data:{...branchData(id,'blocked'),machineId:undefined},style:{stroke:'var(--graph-route)',strokeWidth:GRAPH_ROUTE_WIDTH,strokeDasharray:'var(--graph-route-dash)'},markerEnd:{type:MarkerType.Arrow,color:'#4c9ce5'}});}
    const blocked = blockedEnd?.target_state;
    if (shownFlow && blocked && (scene.states.some(s => s.state_id === blocked)||layout.transitionJoins?.[scene.scene_id]?.joins[blocked])) {
      const edgeId = `blocked:${r.route_id}:${outputSources[0]}`;
      edges.push({id:edgeId,source:"f:"+alias,sourceHandle:"blocked",target:"s:"+blocked,
        targetHandle:entryPort(edgeId,"f:"+alias,"blocked",blocked),reconnectable:"target",type:"actions",
        data:branchData(edgeId,"blocked"),style:{stroke:"#4c9ce5",strokeWidth:GRAPH_ROUTE_WIDTH,strokeDasharray:GRAPH_DASH.join(' ')},
        markerEnd:{type:MarkerType.ArrowClosed,color:"#4c9ce5"}});
    }
    if(target?.startsWith('exit:')){
      const exitId=target.slice(5);if(!sceneExits(scene).some(e=>e.scene_exit_id===exitId)&&!layout.goToDrafts?.[scene.scene_id]?.[exitId])return;
      (shownFlow?outputSources.slice(0,1):r.from_states).forEach(source=>{
        const id=`scene-ending:${r.route_id}:${source}`;
        edges.push({id,source:shownFlow?'f:'+alias:'s:'+source,sourceHandle:shownFlow?'out':r.route_id,target:'x:'+exitId,targetHandle:'in',type:'actions',style:{stroke:'var(--graph-route)',strokeWidth:GRAPH_ROUTE_WIDTH,strokeDasharray:'var(--graph-route-dash)'},markerEnd:{type:MarkerType.Arrow,color:'#4c9ce5'},data:{...branchData(id,'after'),machineId:undefined}});
      });return;
    }
    if (
      target === undefined ||
      (target && !scene.states.some((s) => s.state_id === target)&&!layout.transitionJoins?.[scene.scene_id]?.joins[target])
    )
      return;
    (shownFlow ? outputSources.slice(0, 1) : r.from_states).forEach((source) =>
      edges.push({
        id: `route:${r.route_id}:${source}`,
        source: shownFlow ? "f:" + alias : `s:${source}`,
        sourceHandle: shownFlow ? "out" : r.route_id,
        target: `s:${target ?? source}`,
        targetHandle: entryPort(
          `route:${r.route_id}:${source}`,
          shownFlow ? "f:" + alias : "s:" + source,
          shownFlow ? "out" : r.route_id,
          target ?? source,
        ),
        reconnectable: "target",
        type: "actions",
        data: {
          fractions: layout.scenes[scene.scene_id]?.actionPositions?.[`route:${r.route_id}:${source}`],
          commitPositions: (fractions: number[], index?:number) => positionActions(`route:${r.route_id}:${source}`, fractions,index,r.route_id),
          machineId: r.machine_ref,
          dataValues:shownFlow?[]:routeAvailableData(scene,r,"before"),
          self: !shownFlow && (target === null || target === source),
          bounds: bounds("s:" + source),
          lane: scene.machine_logic.routes
            .filter((x) => x.from_states.includes(source))
            .findIndex((x) => x.route_id === r.route_id),
          actions:actionData("after"),
        },
        style: {
          stroke: "#4c9ce5",
          strokeDasharray: GRAPH_DASH.join(' '),
          strokeWidth:
            selection.kind === "route" && selection.id === r.route_id ? 4 : 2.5,
        },
        selected: selection.kind === "route" && selection.id === r.route_id,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#4c9ce5" },
      }),
    );
  });
  const effectiveHandle=(edge:Edge)=>entryPreview?.node===edge.target&&entryPreview.edges.includes(edge.id)?entryPreview.port:edge.targetHandle;
  const entryGroupsFor=(target:string)=>{
    const displayed=edges.map(e=>entryPreview?.edges.includes(e.id)?{...e,target:entryPreview.node,targetHandle:entryPreview.port}:e);
    if(entryPreview?.node===target)for(const id of entryPreview.edges)if(!displayed.some(e=>e.id===id))displayed.push({id,target,targetHandle:entryPreview.port,source:''});
    return stateEntryGroups(target,displayed);
  };
  function borderEntryPort(target:string,point:Point,except:string[]=[]):StatePort{
    const box=bounds(target),routes=(nodes.find(n=>n.id===target)?.data.routes??[]) as CardRoute[];
    return snapEntryPort(point,box,stateEntryGroups(target,edges.filter(e=>!except.includes(e.id))),routes.map(r=>outputPoint(r.id,routes,box)),18/flow.getZoom());
  }
  const storedPeers=(target:string,handle:string)=>{
    const ids=edges.filter(e=>e.target===target&&e.targetHandle===handle).map(e=>e.id).sort(),saved=layout.scenes[scene.scene_id]?.arrowOrders?.[`${target.slice(2)}:${handle}`]??[];
    return [...saved.filter(id=>ids.includes(id)),...ids.filter(id=>!saved.includes(id))];
  };
  const orderedPeers=(target:string,handle:string)=>{
    const ids=edges.filter(e=>e.target===target&&effectiveHandle(e)===handle).map(e=>e.id);
    if(entryPreview?.node===target&&entryPreview.port===handle)return entryPreview.order;
    return storedPeers(target,handle).filter(id=>ids.includes(id));
  };
  function entryPlan(target:string,moving:string[],point:Point,pin?:StatePort){
    const port=pin??borderEntryPort(target,point,moving),box=bounds(target),group=stateEntryGroups(target,edges.filter(e=>!moving.includes(e.id))).find(g=>g.id===entryGroupKey(port)),socket=entrySocket(port,box,(group?.members.length??0)+moving.length),order=entryInsertionOrder(socket,port.split(':')[1] as Side,storedPeers(target,port),moving,point);
    return {port,order,socket,tip:incomingArrow(socket,port.split(':')[1] as Side,order,moving[0]).tip};
  }
  const previewEntryOrder=(node:string,moving:string[],plan:ReturnType<typeof entryPlan>)=>setEntryPreview({node,entry:entryGroupKey(plan.port),port:plan.port,edges:moving,order:plan.order});
  function connectionEdge(c:{source:string;sourceHandle:string}){
    if(c.source.startsWith('s:')&&c.sourceHandle.startsWith('junction-output:')){const id=c.source.slice(2);return `route:${id}:${id}`;}
    const existing=edges.find(e=>e.source===c.source&&e.sourceHandle===c.sourceHandle);if(existing)return existing.id;
    if(c.source.startsWith('s:'))return `route:${c.sourceHandle}:${c.source.slice(2)}`;
    const route=c.source.startsWith('f:')?uses(scene,c.source.slice(2))[0]?.route:scene.machine_logic.routes.find(r=>r.route_id===c.source.slice(2));if(!route)return null;
    return c.source.startsWith('b:')?`${c.sourceHandle==='clear'?'when_true':'when_false'}:${route.route_id}`:c.sourceHandle==='out'?`route:${route.route_id}:${route.from_states[0]}`:c.sourceHandle==='blocked'?`blocked:${route.route_id}:${route.from_states[0]}`:`output:${route.route_id}:${c.sourceHandle}`;
  }
  function captureJunctionOutput(edgeId:string){
    const edge=edges.find(e=>e.id===edgeId),path=canvasRoot.current?.querySelector<SVGPathElement>(`.react-flow__edge[data-id=${CSS.escape(edgeId)}] .react-flow__edge-path`),sections=[...canvasRoot.current?.querySelectorAll<SVGPathElement>(`[data-wire-section=${CSS.escape(edgeId)}]`)??[]];
    if(!edge||!path||!sections.length)return null;const controls:Point[]=[];for(const section of sections){const a=section.getPointAtLength(0),b=section.getPointAtLength(section.getTotalLength());if(!controls.length)controls.push({x:a.x,y:a.y});controls.push({x:b.x,y:b.y});}
    const actionData=Array.isArray(edge.data?.actions)?edge.data.actions as ActionEdgeData['actions']:[],length=path.getTotalLength(),fractions=actionFractions(edge.data?.fractions as number[]|undefined,actionData.length),actions=actionData.map((action,index)=>{const item=action.routeId&&action.nodeId&&action.index!==undefined?canvasRoot.current?.querySelector<HTMLElement>(`[data-execution-route=${CSS.escape(action.routeId)}][data-execution-node=${CSS.escape(action.nodeId)}][data-execution-action="${action.index}"] button`):undefined;if(item){const box=item.getBoundingClientRect();return flow.screenToFlowPosition({x:box.x+box.width/2,y:box.y+box.height/2});}const p=path.getPointAtLength(length*fractions[index]);return {x:p.x,y:p.y};});return {edgeId,controls,actions};
  }
  function placementForRoute(route:Point[],actions:Point[]):EndpointPlacement{const path=globalThis.document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',renderedRoute(route,'left').path);const length=path.getTotalLength(),fractions=actions.map(action=>{let best=Infinity,at=0;for(let i=0;i<=1000;i++){const p=path.getPointAtLength(length*i/1000),d=Math.hypot(p.x-action.x,p.y-action.y);if(d<best){best=d;at=i/1000;}}return at;});return {wire:{source:route[0],points:route.slice(1,-1)},fractions};}
  function outputPlacement(snapshot:NonNullable<typeof junctionOutputSnapshot.current>|null,end:Point):EndpointPlacement|undefined{
    if(!snapshot?.actions.length)return undefined;return placementForRoute(endpointAfterActions(snapshot.controls,snapshot.actions.at(-1)!,end),snapshot.actions);
  }
  function junctionAt(client:Point,except?:string){
    const element=[...canvasRoot.current?.querySelectorAll<HTMLElement>('[data-transition-join]')??[]].find(el=>{if(el.getAttribute('data-transition-join')===except)return false;const r=el.getBoundingClientRect();return client.x>=r.left-18&&client.x<=r.right+18&&client.y>=r.top-18&&client.y<=r.bottom+18;});
    const id=element?.getAttribute('data-transition-join');return id&&layout.transitionJoins?.[scene.scene_id]?.joins[id]?id:undefined;
  }
  useEffect(()=>{const hover=(event:MouseEvent|TouchEvent)=>{const start=joinStart.current;if(start?.sourceHandle.startsWith('junction-output:'))setMergeTarget(junctionAt(pointerClient(event),start.source.slice(2))??null);};window.addEventListener('mousemove',hover,true);window.addEventListener('touchmove',hover,{capture:true,passive:true});return()=>{window.removeEventListener('mousemove',hover,true);window.removeEventListener('touchmove',hover,true);};},[scene.scene_id,layout]);
  function startJunctionDirection(id:string,event:React.PointerEvent<HTMLButtonElement>){
    if(event.button!==0||!editable||busy||tool!=='select')return;const join=layout.transitionJoins?.[scene.scene_id]?.joins[id],dot=canvasRoot.current?.querySelector<HTMLElement>(`[data-transition-join=${CSS.escape(id)}]`);if(!join||!dot)return;
    event.preventDefault();event.stopPropagation();junctionDragCleanup.current?.();select({kind:'route',id,edgeId:`route:${id}:${id}`});const pointer=event.pointerId,box=dot.getBoundingClientRect(),center={x:box.x+box.width/2,y:box.y+box.height/2},original=join.orientation??'right',snapshot=captureJunctionOutput(`route:${id}:${id}`);let next:Side=original,moved=false;
    const update=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;const dx=e.clientX-center.x,dy=e.clientY-center.y;if(Math.hypot(dx,dy)<5)return;moved=true;const direction=junctionDirection(dx,dy);if(direction!==next){next=direction;setJunctionDirectionDraft({id,direction,snapshot});}};
    const cleanup=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);junctionDragCleanup.current=null;setJunctionDirectionDraft(null);};const cancel=()=>cleanup();const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}};
    const finish=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;cleanup();if(moved&&next!==original){const v=junctionVector(next),point=flow.screenToFlowPosition(center),start={x:point.x+v.x*11,y:point.y+v.y*11},route=snapshot&&orientJunctionOutput(snapshot.controls,snapshot.actions,start,next);if(snapshot&&!route){flowFeedback?.('Move the nearby action or line to make room for this direction.');return;}const placement=route&&snapshot?placementForRoute(route,snapshot.actions):undefined;apply(()=>[],undefined,l=>{let copy=cloneLayout(l);copy.transitionJoins![scene.scene_id].joins[id].orientation=next;if(placement&&snapshot)copy=preserveEndpoint(copy,snapshot.edgeId,placement);return copy;});}};
    junctionDragCleanup.current=cleanup;window.addEventListener('pointermove',update);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);
  }
  function startJunctionDrag(id:string,event:React.PointerEvent<HTMLDivElement>){
    if(event.button!==0||!editable||busy||tool!=='select')return;
    if((event.target as Element).closest('.react-flow__handle'))return;
    const original=layout.transitionJoins?.[scene.scene_id]?.joins[id]?.position;if(!original)return;
    // Capture incoming paths before moving the dot, so a merge can retain
    // their existing actions and manually positioned bends.
    const incoming=edges.filter(edge=>edge.target==='s:'+id).flatMap(edge=>{const snapshot=captureJunctionOutput(edge.id);return snapshot?[{id:edge.id,controls:snapshot.controls,actions:snapshot.actions}]:[];});
    event.preventDefault();event.stopPropagation();junctionDragCleanup.current?.();
    select({kind:'route',id,edgeId:`route:${id}:${id}`});
    const pointer=event.pointerId,start={x:event.clientX,y:event.clientY},startFlow=flow.screenToFlowPosition(start);
    let next={...original},moved=false;
    const update=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;const point=flow.screenToFlowPosition({x:e.clientX,y:e.clientY});moved ||= Math.hypot(e.clientX-start.x,e.clientY-start.y)>3;if(!moved)return;next={x:original.x+point.x-startFlow.x,y:original.y+point.y-startFlow.y};setNodes(current=>current.map(n=>n.id==='s:'+id?{...n,position:next}:n));setMergeTarget(junctionAt({x:e.clientX,y:e.clientY},id)??null);};
    const restore=()=>setNodes(current=>current.map(n=>n.id==='s:'+id?{...n,position:{...original}}:n));
    const cleanup=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key);window.removeEventListener('blur',cancel);junctionDragCleanup.current=null;setMergeTarget(null);};
    const cancel=()=>{cleanup();restore();};
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();cancel();}};
    const finish=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;const to=moved?junctionAt({x:e.clientX,y:e.clientY},id):undefined;cleanup();if(!moved)return;if(to){const mode=junctionMergeMode(scene,layout,id,to);if(!mode){restore();flowFeedback?.('These junctions cannot be merged. They must belong to the same machine and have a usable continuation.');return;}
      const source=layout.transitionJoins![scene.scene_id].joins[id],destination=layout.transitionJoins![scene.scene_id].joins[to].position,extra=mode==='different'?(responsePath(source.route,source.route.response?.root)??[]).reduce((n,item)=>n+(item.kind==='actions'?(item.actions as unknown[]).length:0),0):0;
      const placements=mode==='different'?incoming.filter(item=>item.actions.length).map(item=>{const route=endpointAfterActions(item.controls,item.actions.at(-1)!,{x:destination.x+8,y:destination.y+8}),path=globalThis.document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',renderedRoute(route,'left').path);const length=path.getTotalLength(),fractions=item.actions.map(a=>{let best=Infinity,at=0;for(let i=0;i<=1000;i++){const p=path.getPointAtLength(length*i/1000),distance=Math.hypot(p.x-a.x,p.y-a.y);if(distance<best){best=distance;at=i/1000;}}return at;}),last=fractions.at(-1)??0;for(let i=1;i<=extra;i++)fractions.push(last+(1-last)*i/(extra+1));return {id:item.id,wire:{source:route[0],points:route.slice(1,-1)},fractions};}):[];
      apply(()=>[{kind:'studio.merge_joins',from_join:id,to_join:to}],()=>select({kind:'route',id:to,edgeId:`route:${to}:${to}`}),l=>{let copy=l;for(const placement of placements){copy=preserveEndpoint(copy,placement.id,placement);const join=copy.transitionJoins?.[scene.scene_id]?.joins[to];if(join)join.anchoredEdges=[...new Set([...(join.anchoredEdges??[]),placement.id])];}return copy;});return;}apply(()=>[],undefined,l=>{const copy=cloneLayout(l);copy.transitionJoins![scene.scene_id].joins[id].position=next;return copy;});};
    junctionDragCleanup.current=cleanup;window.addEventListener('pointermove',update);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key);window.addEventListener('blur',cancel);
  }
  function joinHit(sourceId:string,client:Point){
    const source=scene.machine_logic.routes.find(r=>r.route_id===sourceId.split(':')[1]);if(!source||!canvasRoot.current)return null;
    return nearestActionPath(canvasRoot.current,client,22,undefined,id=>{const target=stateTransition(scene,id);return id!==sourceId&&target?.kind==='ending'&&target.route.machine_ref===source.machine_ref;});
  }
  const preserveEndpoint=(l:Layout,id:string,placement?:EndpointPlacement,manualInput=false)=>{if(!placement)return l;const copy=cloneLayout(l),settings=copy.scenes[scene.scene_id]??={machines:{},states:{}},routes=settings.wireRoutes??={},manual=manualInput||routes[id]?.manualJunctionInput;routes[id]={...placement.wire,...(manual?{manualJunctionInput:true}:{})};(settings.actionPositions??={})[id]=placement.fractions;return copy;};
  function joinEdges(sourceId:string,hit:ActionPathHit,placement?:EndpointPlacement){
    const target=edges.find(e=>e.id===hit.edgeId),count=(target?.data?.actions as unknown[]|undefined)?.length??0;
    const fractions=actionFractions(layout.scenes[scene.scene_id]?.actionPositions?.[hit.edgeId],count),at=fractions.filter(f=>f<hit.fraction).length;
    const cursor=flow.screenToFlowPosition(hit.client),sections=[...canvasRoot.current?.querySelectorAll<SVGPathElement>(`[data-wire-section=${CSS.escape(hit.edgeId)}]`)??[]];
    const points:Point[]=[];for(const section of sections){const a=section.getPointAtLength(0),b=section.getPointAtLength(section.getTotalLength());if(!points.length)points.push({x:a.x,y:a.y});points.push({x:b.x,y:b.y});}
    let point=cursor,cut=0,best=Infinity;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((cursor.x-a.x)*dx+(cursor.y-a.y)*dy)/(dx*dx+dy*dy||1))),q={x:a.x+dx*t,y:a.y+dy*t},dist=Math.hypot(q.x-cursor.x,q.y-cursor.y);if(dist<best){best=dist;point=q;cut=i;}}
    const prefix=points.slice(0,cut),segmentStart=points[cut-1],segmentEnd=points[cut],axis: 'x'|'y'=segmentStart&&segmentEnd&&Math.abs(segmentStart.x-segmentEnd.x)<.01?'y':'x',previous=new Set(Object.keys(layout.transitionJoins?.[scene.scene_id]?.joins??{}));
    apply(()=>[joinTransitionCommand(sourceId,hit.edgeId,at,{x:point.x-8,y:point.y-8},axis)],undefined,l=>{
      const next=cloneLayout(l),settings=next.scenes[scene.scene_id]??={machines:{},states:{}};
      // Routes to the old destination cannot be reused for a new endpoint.
      // Keep unrelated manual bends, and place the two parts using their old
      // ordering and relative positions on either side of the join.
      if(settings.wireRoutes)delete settings.wireRoutes[sourceId];
      if(prefix.length)(settings.wireRoutes??={})[hit.edgeId]={source:prefix[0],points:prefix.slice(1),manualJunctionInput:true};
      const id=Object.keys(next.transitionJoins?.[scene.scene_id]?.joins??{}).find(key=>!previous.has(key));
      if(id){const join=next.transitionJoins![scene.scene_id].joins[id];if(segmentStart&&segmentEnd)join.orientation=junctionDirection(segmentEnd.x-segmentStart.x,segmentEnd.y-segmentStart.y);if(placement?.fractions.length)join.anchoredEdges=[sourceId];const positions=settings.actionPositions??={};const f=Math.max(.001,Math.min(.999,hit.fraction));const clamp=(n:number)=>Math.max(.02,Math.min(.98,n));positions[hit.edgeId]=fractions.slice(0,at).map(n=>clamp(n/f));positions[`route:${id}:${id}`]=fractions.slice(at).map(n=>clamp((n-f)/(1-f)));}
      return preserveEndpoint(next,sourceId,placement,true);
    });
  }
  const previewAction=(client:Point,ignore?:{alias:string;nodeId:string},suppressEdge?:string,flowOrigin=false)=>{const hovered=[...canvasRoot.current?.querySelectorAll('.react-flow__node-flow')??[]].find(element=>{const r=element.getBoundingClientRect();return client.x>=r.left&&client.x<=r.right&&client.y>=r.top&&client.y<=r.bottom;});setDropFlow(hovered?.getAttribute('data-id')??null);const hit=canvasRoot.current?nearestActionPath(canvasRoot.current,client,22,ignore):null;if(!hit){setActionPreview(null);return null;}const edge=edges.find(e=>e.id===hit.edgeId),count=(edge?.data?.actions as unknown[]|undefined)?.length??0,at=actionFractions(layout.scenes[scene.scene_id]?.actionPositions?.[hit.edgeId],count);setActionPreview(hit.edgeId===suppressEdge?null:{point:flow.screenToFlowPosition(hit.client),order:hit.order??at.filter(f=>f<hit.fraction).length+1,flow:!!hit.flow});return hit;};
  const livePreviewAction=useLiveCallback(previewAction);
  const stateAtPoint=(point:Point)=>nodes.find(n=>n.type==='state'&&!hiddenNodes.has(n.id)&&(()=>{const b=bounds(n.id),padding=18/flow.getZoom();return point.x>=b.x-padding&&point.x<=b.x+b.width+padding&&point.y>=b.y-padding&&point.y<=b.y+b.height+padding;})());
  connectionEntryPreview.current=(client:Point)=>{
    const start=joinStart.current;if(!start||!wire.allowed())return;const point=flow.screenToFlowPosition(client),node=stateAtPoint(point);
    if(!node){setEntryPreview(null);return;}const box=bounds(node.id),routes=(node.data.routes??[]) as CardRoute[],drop=stateEntryDrop(point,box,routes.map(r=>outputPoint(r.id,routes,box)),12/flow.getZoom());
    const allowed=start.source.startsWith('b:')?!!scene.machine_logic.machines.find(m=>m.machine_id===scene.machine_logic.routes.find(r=>r.route_id===start.source.slice(2))?.machine_ref)?.states.includes(node.id.slice(2)):canConnectState(scene,start.source,start.sourceHandle.replace(/^junction-output:/,''),node.id);
    if(!allowed||!drop){setEntryPreview(null);return;}
    const id=start.sourceHandle.startsWith('draft:')?'$new-entry':connectionEdge(start)??'$new-entry',plan=entryPlan(node.id,[id],point);previewEntryOrder(node.id,[id],plan);
  };
  for(const edge of edges){
    const routeForAction=scene.machine_logic.routes.find(r=>r.route_id===edge.id.split(':')[1]);
    if(routeForAction){edge.data={...edge.data,previewAction:(client:Point)=>previewAction(client,undefined,edge.id),dropAction:(index:number,point:Point,target?:ActionTarget)=>{const item=moveActions(flowPrimaryPath(routeForAction),actionPhaseForEdge(edge.id))[index];if(item)return dropAttachedAction({routeId:routeForAction.route_id,nodeId:item.nodeId,index:item.index,edgeId:edge.id},point,target);}};}
    if(edge.target.startsWith('x:')){
      edge.data={...edge.data,obstacles:nodes.filter(n=>n.type!=='machine').map(n=>({id:n.id,...bounds(n.id)}))};
      const route=scene.machine_logic.routes.find(r=>r.route_id===edge.id.split(':')[1]);
      const exitId=edge.target.slice(2),owner=layout.goToOwners?.[scene.scene_id]?.[exitId]??layout.goToDrafts?.[scene.scene_id]?.[exitId]?.machineId;
      edge.data.machineId=owner&&owner===route?.machine_ref?owner:undefined;
      const chain=route&&linearResponse(flowPrimaryPath(route));
      const ending=edge.id.startsWith('blocked:')||edge.id.startsWith('when_false:')?chain?.blockedTerminal:chain?.terminal;
      if(ending&&selection.kind==='route'&&selection.id===route?.route_id&&selection.nodeId===ending.node_id){edge.className='scene-origin-selected';edge.style={...edge.style,strokeWidth:4.5};}
    }
    const targetBox=bounds(edge.target),handle=effectiveHandle(edge)??"";
    if(!edge.data?.obstacles)edge.data={...edge.data,obstacles:[{id:edge.source,...bounds(edge.source)},...(edge.target===edge.source?[]:[{id:edge.target,...targetBox}])]};
    const sourceJoin=layout.transitionJoins?.[scene.scene_id]?.joins[edge.source.slice(2)],targetJoin=layout.transitionJoins?.[scene.scene_id]?.joins[edge.target.slice(2)],direction=(id:string,j:{orientation?:Side}|undefined)=>j?(junctionDirectionDraft?.id===id?junctionDirectionDraft.direction:j.orientation??'right'):undefined;
    edge.data={...edge.data,endpointBounds:{source:bounds(edge.source),target:targetBox},junctionTarget:!!targetJoin,junctionSource:!!sourceJoin,junctionSourceDirection:direction(edge.source.slice(2),sourceJoin),junctionTargetDirection:direction(edge.target.slice(2),targetJoin),junctionSourceAnchors:junctionDirectionDraft?.id===edge.source.slice(2)?junctionDirectionDraft.snapshot??undefined:undefined,junctionStationary:targetJoin?.stationaryEdge===edge.id,junctionAxis:targetJoin?.stationaryAxis,junctionAnchored:!!targetJoin?.anchoredEdges?.includes(edge.id)};
    const junction=!!layout.transitionJoins?.[scene.scene_id]?.joins[edge.target.slice(2)];
    if(junction){const incoming=edges.filter(other=>other.target===edge.target).map(other=>other.id).sort(),join=layout.transitionJoins![scene.scene_id].joins[edge.target.slice(2)],stationary=join.stationaryEdge?layout.scenes[scene.scene_id]?.wireRoutes?.[join.stationaryEdge]:undefined,last=stationary?.points.at(-1),end={x:targetBox.x+8,y:targetBox.y+8};let reserved=last;if(last&&Math.abs(last.x-end.x)>.01&&Math.abs(last.y-end.y)>.01)reserved=join.stationaryAxis==='y'?{x:last.x,y:end.y}:{x:end.x,y:last.y};const exit=direction(edge.target.slice(2),join)??'right',available:Record<Side,Side[]>={right:['left','top','bottom'],left:['right','top','bottom'],top:['bottom','left','right'],bottom:['top','left','right']},sides=available[exit],old=reserved?junctionDirection(reserved.x-end.x,reserved.y-end.y):undefined,stationarySide=old&&sides.includes(old)?old:sides[0],remaining=sides.filter(side=>side!==stationarySide),hasStationary=!!join.stationaryEdge&&incoming.includes(join.stationaryEdge),others=incoming.filter(id=>id!==join.stationaryEdge),otherIndex=Math.max(0,others.indexOf(edge.id)),index=Math.max(0,incoming.indexOf(edge.id)),assigned=hasStationary?(edge.id===join.stationaryEdge?stationarySide:remaining[otherIndex%remaining.length]):sides[index%sides.length],lane=hasStationary?(edge.id===join.stationaryEdge?0:Math.floor(otherIndex/remaining.length)):Math.floor(index/sides.length);edge.data={...edge.data,junctionIndex:index,junctionCount:incoming.length,junctionReserved:reserved,junctionAssignedSide:assigned,junctionLane:lane};}
    const state=edge.target.startsWith("s:")&&!junction,top=handle.startsWith("entry-top"),left=handle.includes("-left:");
    const corner=handle.split(":")[0];
    const peers=orderedPeers(edge.target,handle);
    const movingEntry=entryPreview?.node===edge.target&&entryPreview.edges.includes(edge.id)?entryPreview:null;
    const socket=state?entrySocket(movingEntry?.port??handle,targetBox,entryGroupsFor(edge.target).find(g=>g.id===entryGroupKey(handle))?.members.length??1):undefined;
    const otherTips=socket?edges.filter(e=>e.target===edge.target&&e.targetHandle!==edge.targetHandle&&e.targetHandle?.split(":")[0]===corner).map(e=>incomingArrow(socket,e.targetHandle!.split(":")[1] as Side,orderedPeers(e.target,e.targetHandle!),e.id).tip):[];
    const proposal=(point:Point)=>entryPlan(edge.target,[edge.id],point);
    if((edge.data?.dataValues as unknown[]|undefined)?.length)edge.style={...edge.style,stroke:'var(--graph-data)'};
    edge.type="actions";
    edge.data={actions:[],commitPositions:()=>{},self:false,...edge.data,hovered:hoveredEdge===edge.id,hoverLabel:(inside:boolean)=>hoverEdge(inside?edge.id:null),labelOffset:layout.scenes[scene.scene_id]?.dataLabelOffsets?.[edge.id],commitLabel:(offset:Point)=>apply(()=>[],undefined,l=>{const next=cloneLayout(l);next.scenes[scene.scene_id]??={machines:{},states:{}};(next.scenes[scene.scene_id].dataLabelOffsets??={})[edge.id]=offset;return next;}),wire:layout.scenes[scene.scene_id]?.wireRoutes?.[edge.id],commitWire:(wire:WireLayout|null,fractions?:number[])=>positionWire(edge.id,wire,fractions),editable:tool==='select'&&!busy,active:activeWire===edge.id&&selection.id===edge.id.split(':')[1]&&(selection.kind==='entry'||selection.kind==='route'),peers,socket,entryPreviewSide:movingEntry?.port.split(':')[1] as Side|undefined,otherTips,selectWire:()=>{setActiveWire(edge.id);select({kind:edge.id.startsWith('entry:')?'entry':'route',id:edge.id.split(':')[1],...(edge.id.startsWith('entry:')?{}:{edgeId:edge.id})});},
      previewArrow:state?(point:Point)=>{const p=proposal(point);previewEntryOrder(edge.target,[edge.id],p);return {...p.tip,side:p.port.split(':')[1] as Side,bounds:targetBox,node:edge.target};}:undefined,moveArrow:state?(point:Point,placement?:EndpointPlacement)=>{const p=proposal(point);setEntryPreview(null);pinEntry(edge.id,edge.target.slice(2),p.port,p.order,placement);}:undefined,cancelArrow:()=>setEntryPreview(null)};
    if(entrySelection?.edges.includes(edge.id)){edge.selected=true;edge.style={...edge.style,strokeWidth:4};edge.data.active=true;}
    const transition=stateTransition(scene,edge.id);
    if(transition){
      // The custom arrow handle owns endpoint dragging. React Flow's large
      // invisible reconnection circle otherwise steals nearby line drags.
      if(transition.kind==='ending')edge.reconnectable=false;
      if(transition.kind==='ending')edge.data={...edge.data,
        previewArrow:(point:Point)=>{
          // A drop on a State entry combines its presentation. It must not join
          // the nearby incoming line into a new executable shared continuation.
          const destination=stateAtPoint(point);
          if(destination){setJoinPreview(null);const p=entryPlan(destination.id,[edge.id],point);previewEntryOrder(destination.id,[edge.id],p);return {...p.tip,side:p.port.split(':')[1] as Side,bounds:bounds(destination.id),node:destination.id};}setEntryPreview(null);
          const id=junctionAt(flow.flowToScreenPosition(point));if(id){const box=bounds('s:'+id);setJoinPreview(null);return {x:box.x+box.width/2,y:box.y+box.height/2};}
          const hit=joinHit(edge.id,flow.flowToScreenPosition(point));setJoinPreview(hit?{edgeId:hit.edgeId,point:flow.screenToFlowPosition(hit.client)}:null);return hit?flow.screenToFlowPosition(hit.client):point;
        },
        moveArrow:(point:Point,placement?:EndpointPlacement)=>{
          setJoinPreview(null);const destination=stateAtPoint(point);
          if(destination){
            if(destination.id===edge.target&&state){const p=proposal(point);pinEntry(edge.id,edge.target.slice(2),p.port,p.order,placement);}
            else{const owner=scene.machine_logic.machines.find(m=>m.states.includes(destination.id.slice(2)));if(owner?.machine_id!==transition.route.machine_ref)return;connect({source:edge.source,sourceHandle:edge.sourceHandle??null,target:destination.id,targetHandle:borderEntryPort(destination.id,point,[edge.id])},l=>preserveEndpoint(l,edge.id,placement));}
            return;
          }
          const junction=junctionAt(flow.flowToScreenPosition(point));if(junction){apply(()=>[{kind:'studio.connect_join',source_edge:edge.id,join_id:junction}],undefined,l=>{const next=cloneLayout(l),j=next.transitionJoins?.[scene.scene_id]?.joins[junction];if(j&&placement?.fractions.length)j.anchoredEdges=[...new Set([...(j.anchoredEdges??[]),edge.id])];return preserveEndpoint(next,edge.id,placement,true);});return;}
          const hit=joinHit(edge.id,flow.flowToScreenPosition(point));if(hit)joinEdges(edge.id,hit,placement);
          // Releasing in empty space cancels; deletion is always explicit.
        },
        cancelArrow:()=>{setJoinPreview(null);setEntryPreview(null);}};
      let selectedId=selection.kind==='route'?selection.edgeId:undefined;
      const followed=new Set<string>();
      while(selectedId&&!followed.has(selectedId)&&selectedId!==edge.id){followed.add(selectedId);const selectedEdge=edges.find(item=>item.id===selectedId),join=selectedEdge?.target.startsWith('s:')?selectedEdge.target.slice(2):'';selectedId=join&&layout.transitionJoins?.[scene.scene_id]?.joins[join]?`route:${join}:${join}`:undefined;}
      const chosen=selectedId===edge.id||!!entrySelection?.edges.includes(edge.id);
      edge.selected=chosen;edge.style={...edge.style,strokeWidth:chosen?4:GRAPH_ROUTE_WIDTH};
      edge.data={...edge.data,active:chosen,selectWire:()=>{setActiveWire(edge.id);select({kind:'route',id:transition.route.route_id,edgeId:edge.id});canvasRoot.current?.focus();}};
      if(transition.kind==='ending')edge.data.actions=moveActions(pathRoute(transition.route,transition.path)).map(a=>({routeId:transition.route.route_id,nodeId:a.nodeId,index:a.index,kind:a.action._studioDraft?'studio.unconfigured':a.action.kind,label:moveLabel(a.action,scene),selected:selection.kind==='action'&&selection.id===transition.route.route_id&&selection.nodeId===a.nodeId&&selection.index===a.index,select:()=>select({kind:'action',id:transition.route.route_id,nodeId:a.nodeId,index:a.index})}));
    }
  }
  const flowBoundaryKey=JSON.stringify([nodes.filter(n=>n.type==='flow'||n.type==='behaviorDecision').map(n=>[n.id,n.type==='behaviorDecision'?['clear','blocked']:(n.data.graph as FlowCanvasProps|undefined)?.definition.outputs.map(o=>o.output_id)]),edges.map(e=>[e.source,e.sourceHandle,e.target,e.targetHandle])]);
  const flowBoundaries=useMemo(()=>Object.fromEntries(nodes.filter(n=>n.type==='flow'||n.type==='behaviorDecision').map(n=>[n.id,{input:edges.some(e=>e.target===n.id&&e.targetHandle==='in'),outputs:Object.fromEntries((n.type==='behaviorDecision'?['clear','blocked']:((n.data.graph as FlowCanvasProps|undefined)?.definition.outputs??[]).map(o=>o.output_id)).map(id=>[id,edges.some(e=>e.source===n.id&&e.sourceHandle===id)]))}])),[flowBoundaryKey]);
  measureContent.current = () => {
    diagnostics.count('logic.contentMeasurements');
    if (!canvasRoot.current || resizing.current || dragStart.current || canvasRoot.current.hasAttribute('data-route-drag')) return;
    const gathered: Record<string, Bounds> = {};
    const include = (owner: string, element: Element) => {
      const rect = element.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      const a = flow.screenToFlowPosition({ x: rect.left, y: rect.top });
      const b = flow.screenToFlowPosition({ x: rect.right, y: rect.bottom });
      const old = gathered[owner];
      const x = Math.min(old?.x ?? Infinity, a.x - 24),
        y = Math.min(old?.y ?? Infinity, a.y - 54);
      gathered[owner] = {
        x,
        y,
        width: Math.max(old ? old.x + old.width : -Infinity, b.x + 24) - x,
        height: Math.max(old ? old.y + old.height : -Infinity, b.y + 24) - y,
      };
    };
    canvasRoot.current
      .querySelectorAll(".react-flow__node")
      .forEach((element) => {
        const node = nodes.find(
          (n) => n.id === element.getAttribute("data-id"),
        );
        if (node?.parentId?.startsWith("m:"))
          include(node.parentId.slice(2), element);
        else if(node?.type === "behaviorDecision"){const r=scene.machine_logic.routes.find(r=>r.route_id===node.id.slice(2));if(r)include(r.machine_ref,element);}
        else if(node?.type==='stagedAction'){const owner=layout.logicLayers?.[scene.scene_id]?.placementMachines?.[node.id];if(owner)include(owner,element);}
        else if (node?.type === "flow") {
          const owners=flowHierarchy(document,scene,layout).find(f=>f.id===node.id.slice(2))?.machineIds??[];
          if (owners.length === 1) include(owners[0], element);
        }
      });
    canvasRoot.current
      .querySelectorAll(".react-flow__edge")
      .forEach((element) => {
        const edge = edges.find(
          (e) => e.id === element.getAttribute("data-id"),
        );
        const owner = edge?.data?.machineId as string | undefined;
        const path = element.querySelector(".react-flow__edge-path");
        if (owner && path) include(owner, path);
      });
    canvasRoot.current
      .querySelectorAll(".wire-action[data-machine-id]")
      .forEach((element) => {
        const owner = element.getAttribute("data-machine-id")!;
        element
          .querySelectorAll("button, .wire-action-order")
          .forEach((child) => include(owner, child));
      });
    setContentBounds((previous) => {
      const same =
        Object.keys(previous).length === Object.keys(gathered).length &&
        Object.entries(gathered).every(([id, b]) => {
          const a = previous[id];
          return (
            a &&
            Math.abs(a.x - b.x) < 0.5 &&
            Math.abs(a.y - b.y) < 0.5 &&
            Math.abs(a.width - b.width) < 0.5 &&
            Math.abs(a.height - b.height) < 0.5
          );
        });
      if(!same)diagnostics.count('logic.contentBoundsChanges');
      return same ? previous : gathered;
    });
  };
  useEffect(() => {
    const frame = requestAnimationFrame(() => measureContent.current());
    return () => cancelAnimationFrame(frame);
  });
  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      if(canvasRoot.current?.hasAttribute('data-route-drag'))return;
      frame = requestAnimationFrame(() => measureContent.current());
    };
    const observer = new MutationObserver(schedule);
    if (canvasRoot.current)
      observer.observe(canvasRoot.current, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    schedule();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scene.scene_id]);
  function place(event: React.MouseEvent, machine?: string) {
    const point = flow.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    const owner=machine??authoringMachine;
    if(['action','flow','state','exit'].includes(tool)&&machineLayer&&!owner){requireMachine?.();return;}
    if(tool==='action'){placeWorkspaceAction(point,selection.kind==='flow'?'typed_callable_flow':undefined,owner);setTool('select');return;}
    if(tool==='exit'){placeGoToDraft(point,owner);return;}
    if (tool === "flow") {
      placeNewFlow(point,undefined,owner);
    } else if (tool === "machine") {
      setTool("select");
      let id = "";
      apply(
        (s) => {
          const added = createMachine(s);
          id = added.id;
          return added.commands;
        },
        () => select({ kind: "machine", id }),
        (current) => placeMachine(current, scene.scene_id, id, point),
      );
    } else if (tool === "state") {
      setTool("select");let id='';
      apply(s=>{id=nextId('state',s.states.map(state=>state.state_id));return [{kind:'state.add',scene_id:s.scene_id,state:{state_id:id,display_name:'New State',object_overrides:[]}}];},()=>select({kind:'state',id}),l=>{const next=cloneLayout(l);next.scenes[scene.scene_id]??={machines:{},states:{}};next.scenes[scene.scene_id].states[id]=point;return owner?assignEditorState(next,scene.scene_id,id,owner):next;});
    } else select({ kind: "scene", id: scene.scene_id });
  }
  function placeNewFlow(point: Point, routeId?: string, machine?:string) {
    const owner=routeId?scene.machine_logic.routes.find(r=>r.route_id===routeId)?.machine_ref:machine??authoringMachine;
    if(machineLayer&&!owner){requireMachine?.();return;}
    const behavior=routeId?behaviorSelection(scene,routeId):null;
    if(behavior){setTool('select');apply(s=>addBehaviorCheck(s,behavior.behavior.behavior_id,behavior.id),()=>select({kind:'route',id:routeId!}),(l)=>{const next=cloneLayout(l);next.scenes[scene.scene_id]??={machines:{},states:{}};(next.scenes[scene.scene_id].flows??={})[routeId!]=point;return next;});return;}

    setTool("select");
    let id = "";
    apply(
      (s, d) => {
        const added = placeFlow(d, s, true);
        id = added.id;
        return [
          ...added.commands,
          ...(routeId ? attachFlow(s, id, added.definition, routeId) : []),
        ];
      },
      () => select({ kind: "flow", id }),
      (l, d) =>
        moveItem(
          owner?placeOnLogicLayer(l,scene.scene_id,'f:'+id,machineLayer?.(owner)??activeLayer,owner):l,
          d,
          d.document.scenes.find((s) => s.scene_id === scene.scene_id)!,
          "flow",
          id,
          point,
        ),
    );
  }
  function connect(connection: Connection,layoutAdjust?:(layout:Layout)=>Layout) {
    if(!wire.allowed())return;
    const dropPoint=flow.screenToFlowPosition({...borderPointer.current});
    const pinConnectedEntry=(l:Layout,id:string,target:string,port:StatePort)=>{const plan=entryPlan('s:'+target,[id],dropPoint,port);return setArrowPlacement(l,scene.scene_id,id,target,port,plan.order);};
    // Capture before changing the caller: output edge IDs contain the old
    // response/State, and automatic geometry must not be recalculated either.
    const outputEdges=connection.target?.startsWith('f:')?edges.filter(e=>e.source===connection.target):[];
    const outputSnapshots=outputEdges.flatMap(e=>{const snapshot=captureJunctionOutput(e.id);return snapshot?[{edge:e,placement:placementForRoute(snapshot.controls,snapshot.actions)}]:[];});
    const retainOutputs=(l:Layout,routeId:string)=>{
      let next=l;
      for(const {edge,placement} of outputSnapshots){next=preserveEndpoint(next,edge.id,placement);if(edge.target.startsWith('s:')&&isStatePort(edge.targetHandle))next=setConnectionPort(next,scene.scene_id,edge.id,edge.target.slice(2),edge.targetHandle);}
      return retainFlowOutputs(next,scene.scene_id,outputEdges.map(e=>e.id),routeId,connection.source!.slice(2));
    };
    if(connection.sourceHandle?.startsWith('junction-output:'))connection={...connection,sourceHandle:connection.sourceHandle.slice('junction-output:'.length)};
    const joined=connection.target?.startsWith('s:')?layout.transitionJoins?.[scene.scene_id]?.joins[connection.target.slice(2)]:undefined;
    if(joined&&connection.source&&connection.sourceHandle){const origin=connection.source,handle=connection.sourceHandle;if(handle.startsWith('draft:')){apply(s=>{const [,input,event]=handle.split(':'),added=createTrigger(s,origin.slice(2),input,event);return [...added.commands,{kind:'studio.connect_join',source_edge:`route:${added.id}:${origin.slice(2)}`,join_id:joined.route.route_id}];},undefined,layoutAdjust);}else{const source=connectionEdge({source:origin,sourceHandle:handle});if(source)apply(()=>[{kind:'studio.connect_join',source_edge:source,join_id:joined.route.route_id}],undefined,layoutAdjust);}return;}

    if (
      connection.source?.startsWith("s:") &&
      connection.sourceHandle?.startsWith("draft:") &&
      connection.target
    ) {
      const state = connection.source.slice(2),
        [, input, event] = connection.sourceHandle.split(":");
      let routeId = "";
      apply(
        (s, d) => {
          const added = createTrigger(s, state, input, event);
          routeId = added.id;
          const staged = structuredClone(s);
          staged.machine_logic = added.commands.at(-1)!
            .machine_logic as Scene["machine_logic"];
          return [
            ...added.commands,
            ...(connection.target!.startsWith('x:')&&layout.goToDrafts?.[s.scene_id]?.[connection.target!.slice(2)]?[]:connection.target!.startsWith("f:")
              ? attachFlow(
                  staged,
                  connection.target!.slice(2),
                  definitionFor(d, s, connection.target!.slice(2))!,
                  added.id,
                  layout.scenes[s.scene_id]?.flowChecks?.[connection.target!.slice(2)],
                )
              : [connection.target!.startsWith('x:')?bindSceneExit(staged,added.id,connection.target!.slice(2)):connectRoute(staged, added.id, connection.target!.slice(2))]),
          ];
        },
        undefined,
        (l) => {
          const next = connection.target!.startsWith('x:')&&l.goToDrafts?.[scene.scene_id]?.[connection.target!.slice(2)]?connectPendingGoTo(l,scene.scene_id,connection.target!.slice(2),{routeId}):retainOutputs(l,routeId);
          const exposed = next.scenes[scene.scene_id]?.exposed;
          if (exposed?.[state])
            exposed[state] = exposed[state].filter(
              (v) => v !== `${input}:${event}`,
            );
          return connection.target!.startsWith("s:") &&
            isStatePort(connection.targetHandle)
            ? pinConnectedEntry(
                next,
                `route:${routeId}:${state}`,
                connection.target!.slice(2),
                connection.targetHandle,
              )
            : next;
        },
      );
      return;
    }

    const pendingId=connection.target?.startsWith('x:')?connection.target.slice(2):undefined;
    if(pendingId&&layout.goToDrafts?.[scene.scene_id]?.[pendingId]){
      const flowId=connection.source?.startsWith('f:')?connection.source.slice(2):undefined;
      const routeId=flowId?uses(scene,flowId)[0]?.route.route_id:connection.sourceHandle;
      if(!routeId)return;const pending:PendingGoToWire={routeId,...(flowId?{flowId,output:connection.sourceHandle==='blocked'?'blocked':'out'}:{})};
      apply(s=>unfinishGoToSource(s,pending),undefined,l=>connectPendingGoTo(l,scene.scene_id,pendingId,pending));return;
    }

    if (
      connection.target?.startsWith("f:") &&
      connection.source?.startsWith("s:") &&
      connection.sourceHandle
    ) {
      const alias = connection.target.slice(2);
      apply((s, d) =>
        attachFlow(
          s,
          alias,
          definitionFor(d, s, alias)!,
          connection.sourceHandle!,
          layout.scenes[s.scene_id]?.flowChecks?.[alias],
        ),
        undefined,l=>retainOutputs(l,connection.sourceHandle!),
      );
      return;
    }
    if(connection.target?.startsWith('x:')&&connection.source?.startsWith('s:')&&connection.sourceHandle){apply(s=>[bindSceneExit(s,connection.sourceHandle!,connection.target!.slice(2))]);return;}
    if(connection.target?.startsWith('x:')&&connection.source?.startsWith('f:')){const route=uses(scene,connection.source.slice(2))[0]?.route;if(route&&['out','blocked'].includes(connection.sourceHandle??''))apply(s=>[bindFlowSceneExit(s,route.route_id,connection.source!.slice(2),connection.sourceHandle!,connection.target!.slice(2))]);return;}
    if (!connection.target?.startsWith("s:")) return;
    const target = connection.target.slice(2);
    if(connection.source?.startsWith('b:')){
      const routeId=connection.source.slice(2),route=scene.machine_logic.routes.find(r=>r.route_id===routeId);
      if(route&&targetCheck(route)){apply(s=>connectTarget(s,routeId,connection.sourceHandle==='clear',target),undefined,layoutAdjust);return;}
      const info=behaviorSelection(scene,connection.source.slice(2)),to=behaviorSelection(scene,target);
      if(!info||!to||info.behavior.behavior_id!==to.behavior.behavior_id)return;
      apply(s=>connectBehaviorBranch(s,info.behavior.behavior_id,info.id,connection.sourceHandle==='clear'?'when_true':'when_false',to.id),undefined,layoutAdjust);return;
    }
    if (
      !isStatePort(connection.targetHandle) ||
      !canConnectState(
        scene,
        connection.source!,
        connection.sourceHandle,
        target ? "s:" + target : "",
      )
    )
      return;
    const port = connection.targetHandle;
    if (connection.source?.startsWith("e:")) {
      const machine = connection.source.slice(2);
      apply(
        (s) => [
          {
            kind: "scene.machine.set_entry",
            scene_id: s.scene_id,
            machine_id: machine,
            state_id: target,
          },
        ],
        undefined,
        (l) =>
          pinConnectedEntry(
            l,
            `entry:${machine}`,
            target,
            port,
          ),
      );
    } else {
      const route = connection.source?.startsWith("f:")
        ? uses(scene, connection.source.slice(2))[0]?.route
        : scene.machine_logic.routes.find(
            (r) => r.route_id === connection.sourceHandle,
          );
      if (!route) return;
      const from = connection.source?.startsWith("s:")
        ? connection.source.slice(2)
        : route.from_states[0];
      apply(
        (s) => connection.source?.startsWith("f:") ? connectFlowOutput(s,connection.source.slice(2),connection.sourceHandle??"out",target) : [connectRoute(s,route.route_id,target)],
        undefined,
        (l) =>
          (layoutAdjust??(x=>x))(pinConnectedEntry(
            l,
            connectionEdge({source:connection.source!,sourceHandle:connection.sourceHandle??""})??`${connection.sourceHandle === "blocked" ? "blocked" : "route"}:${route.route_id}:${from}`,
            target,
            port,
          )),
      );
    }
  }

  return (
    <GraphRouteLayer scope={scene.scene_id}><ReactFlow
      data-logic-layer={layerView.layer} data-layer-phase={layerView.phase} inert={layerView.phase==='out'}
      ref={canvasRoot}
      tabIndex={0}
      onKeyDown={event=>{if((event.key==='Delete'||event.key==='Backspace')&&selection.kind==='route'&&selection.edgeId&&!(event.target as HTMLElement).closest('input,textarea,select,button,[contenteditable=true]')){event.preventDefault();event.stopPropagation();deleteTransition();}}}
      nodes={nodes.map(original => {const node={...original,hidden:hiddenNodes.has(original.id)};return (
        node.type === "machine"&&machineLayer
          ? {...node,data:{...node.data,layerRows:machineLayersFor(layout,scene,node.id.slice(2)),currentLayer:machineLayer(node.id.slice(2)),selectLayer:(layer:string)=>selectMachineLayer?.(node.id.slice(2),layer)}}
          : node.type === "state"
          ? {
              ...node,
              selected:node.selected&&entrySelection?.node!==node.id,
              data: {
                ...node.data,
                visibleRouteIds:(node.data.routes as {id:string}[]).filter(r=>visibleRoute(r.id,node.id.slice(2))).map(r=>r.id),
                connectedEntries: connectedEntryCorners(node.id, edges),
                freeEntries:stateEntryGroups(node.id,edges).filter(g=>g.port.startsWith('entry-free-')).map(g=>g.port),
                entryGroups:stateEntryGroups(node.id,edges).map(g=>({...g,members:g.members.sort((a,b)=>a.port===b.port?orderedPeers(node.id,a.port).indexOf(a.id)-orderedPeers(node.id,b.port).indexOf(b.id):a.port.localeCompare(b.port))})),
                selectedEntry:entrySelection?.node===node.id?entrySelection.entry:undefined,
                clearEntrySelection:()=>setEntrySelection(null),
                selectedEntryEdge:selection.kind==='route'?selection.edgeId:selection.kind==='entry'?'entry:'+selection.id:undefined,
                selectEntry:(entry:string)=>{const attached=edges.filter(e=>e.target===node.id&&isStatePort(e.targetHandle)&&entryGroupKey(e.targetHandle)===entry);if(!attached.length)return;select({kind:'state',id:node.id.slice(2)});setEntrySelection({node:node.id,entry,edges:attached.map(e=>e.id)});},
                entryDropPreview:entryPreview?.node===node.id?{port:entryPreview.port,order:entryPreview.order,moving:entryPreview.edges}:undefined,
                previewEntry:(entry:string,client:Point|null)=>{
                  if(!client){setEntryPreview(null);return;}
                  const group=stateEntryGroups(node.id,edges).find(g=>g.id===entry),moving=group?.members.slice().sort((a,b)=>a.port===b.port?storedPeers(node.id,a.port).indexOf(a.id)-storedPeers(node.id,b.port).indexOf(b.id):a.port.localeCompare(b.port)).map(m=>m.id)??[];
                  if(!moving.length)return;
                  const plan=entryPlan(node.id,moving,flow.screenToFlowPosition(client));previewEntryOrder(node.id,moving,plan);return plan.port;
                },
                moveEntry:(entry:string,client:Point)=>{
                  setEntryPreview(null);
                  const group=stateEntryGroups(node.id,edges).find(g=>g.id===entry),moving=group?.members.slice().sort((a,b)=>a.port===b.port?storedPeers(node.id,a.port).indexOf(a.id)-storedPeers(node.id,b.port).indexOf(b.id):a.port.localeCompare(b.port)).map(m=>m.id)??[];
                  if(!moving.length)return;const plan=entryPlan(node.id,moving,flow.screenToFlowPosition(client));
                  setEntrySelection({node:node.id,entry:entryGroupKey(plan.port),edges:plan.order});
                  const samePin=group?.members.every(e=>e.port===plan.port),oldOrder=storedPeers(node.id,plan.port);if(samePin&&oldOrder.join('|')===plan.order.join('|'))return;
                  apply(()=>[],undefined,l=>moving.reduce((next,id)=>setArrowPlacement(next,scene.scene_id,id,node.id.slice(2),plan.port,plan.order),l));
                },

              },
            }
          : node.type==='transitionJoin'?{...node,data:{...node.data,direction:junctionDirectionDraft?.id===node.id.slice(2)?junctionDirectionDraft.direction:layout.transitionJoins?.[scene.scene_id]?.joins[node.id.slice(2)]?.orientation??'right',connectable:editable&&!busy&&tool==='select',mergeTarget:mergeTarget===node.id.slice(2),startDrag:(event:React.PointerEvent<HTMLDivElement>)=>startJunctionDrag(node.id.slice(2),event),startDirection:(event:React.PointerEvent<HTMLButtonElement>)=>startJunctionDirection(node.id.slice(2),event)}}:node.type==='flow'||node.type==='behaviorDecision'?{...node,data:{...node.data,...(node.type==='flow'?{actionDropContext:dropFlow===node.id,flowFeedback}:{}),boundaryConnections:flowBoundaries[node.id]}}:node
      );})}
      edges={edges.filter(edge=>!hiddenNodes.has(edge.source)&&!hiddenNodes.has(edge.target)).map(edge=>joinPreview?.edgeId===edge.id?{...edge,selected:true,data:{...edge.data,joinPreviewPoint:joinPreview.point}}:edge)}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={onNodesChange}
      onConnect={rawConnection=>{const connection=resolveBorderConnection(rawConnection);const snapshot=junctionOutputSnapshot.current;if(!snapshot||!connection.target)return connect(connection);const target=layout.transitionJoins?.[scene.scene_id]?.joins[connection.target.slice(2)],box=bounds(connection.target);let end:Point|undefined=target?{x:target.position.x+8,y:target.position.y+8}:undefined;if(!end&&connection.target.startsWith('s:')&&isStatePort(connection.targetHandle)){end=entryPlan(connection.target,[snapshot.edgeId],flow.screenToFlowPosition(borderPointer.current),connection.targetHandle).tip;}const placement=end?outputPlacement(snapshot,end):undefined;connect(connection,placement?l=>{const next=preserveEndpoint(l,snapshot.edgeId,placement,!!target),j=target&&next.transitionJoins?.[scene.scene_id]?.joins[connection.target!.slice(2)];if(j)j.anchoredEdges=[...new Set([...(j.anchoredEdges??[]),snapshot.edgeId])];return next;}:undefined);}}
      connectionLineComponent={wire.line} onConnectStart={(_,params)=>{wire.start();joinStart.current=params.nodeId&&params.handleId?{source:params.nodeId,sourceHandle:params.handleId}:null;junctionOutputSnapshot.current=params.nodeId&&params.handleId?.startsWith('junction-output:')?captureJunctionOutput(`route:${params.nodeId.slice(2)}:${params.nodeId.slice(2)}`):null;}}
      onConnectEnd={(event,state)=>{const start=joinStart.current,snapshot=junctionOutputSnapshot.current;joinStart.current=null;junctionOutputSnapshot.current=null;setMergeTarget(null);setEntryPreview(null);if(state.isValid||!start||!wire.allowed())return;
        const drop=flow.screenToFlowPosition(pointerClient(event)),tolerance=12/flow.getZoom();
        const borderTargets=nodes.filter(n=>n.type==='state'&&!hiddenNodes.has(n.id)).flatMap(n=>{
          const box=bounds(n.id),routes=(n.data.routes??[]) as CardRoute[],hit=stateEntryDrop(drop,box,routes.map(r=>outputPoint(r.id,routes,box)),tolerance);if(!hit)return [];const port=borderEntryPort(n.id,drop),point=portPoint(port,box),distance=hit.distance;
          const allowed=start.source.startsWith('b:')?!!scene.machine_logic.machines.find(m=>m.machine_id===scene.machine_logic.routes.find(r=>r.route_id===start.source.slice(2))?.machine_ref)?.states.includes(n.id.slice(2)):canConnectState(scene,start.source,start.sourceHandle.replace(/^junction-output:/,''),n.id);
          return allowed&&distance<=tolerance&&(!reconnectTarget.current||reconnectTarget.current===n.id)?[{node:n,port,point,distance}]:[];
        }).sort((a,b)=>a.distance-b.distance);
        if(borderTargets.length){const hit=borderTargets[0],placement=outputPlacement(snapshot,hit.point);connect({...start,target:hit.node.id,targetHandle:hit.port},placement&&snapshot?l=>preserveEndpoint(l,snapshot.edgeId,placement,false):undefined);return;}
        const existing=junctionAt(pointerClient(event));if(existing){if(start.sourceHandle.startsWith('junction-output:')&&existing===start.source.slice(2))return;if(start.sourceHandle.startsWith('draft:')){apply(s=>{const [,input,event]=start.sourceHandle.split(':'),added=createTrigger(s,start.source.slice(2),input,event);return [...added.commands,{kind:'studio.connect_join',source_edge:`route:${added.id}:${start.source.slice(2)}`,join_id:existing}];});}else{const source=connectionEdge(start),target=layout.transitionJoins?.[scene.scene_id]?.joins[existing],placement=target?outputPlacement(snapshot,{x:target.position.x+8,y:target.position.y+8}):undefined;if(source)apply(()=>[{kind:'studio.connect_join',source_edge:source,join_id:existing}],undefined,placement?l=>{const next=preserveEndpoint(l,source,placement,true),j=next.transitionJoins?.[scene.scene_id]?.joins[existing];if(j)j.anchoredEdges=[...new Set([...(j.anchoredEdges??[]),source])];return next;}:undefined);}return;}const source=connectionEdge(start);if(!source)return;
        if(start.sourceHandle.startsWith('draft:')){const hit=canvasRoot.current?nearestActionPath(canvasRoot.current,pointerClient(event),22,undefined,id=>stateTransition(scene,id)?.kind==='ending'):null;if(hit){const target=edges.find(e=>e.id===hit.edgeId),count=(target?.data?.actions as unknown[]|undefined)?.length??0,at=actionFractions(layout.scenes[scene.scene_id]?.actionPositions?.[hit.edgeId],count).filter(f=>f<hit.fraction).length;apply(s=>{const [,input,event]=start.sourceHandle.split(':'),added=createTrigger(s,start.source.slice(2),input,event);return [...added.commands,joinTransitionCommand(`route:${added.id}:${start.source.slice(2)}`,hit.edgeId,at,flow.screenToFlowPosition(hit.client))];});}return;}
        const hit=joinHit(source,pointerClient(event));setJoinPreview(null);if(hit)joinEdges(source,hit,outputPlacement(snapshot,flow.screenToFlowPosition(hit.client)));}}
      isValidConnection={(c) =>
        !!c.source &&
        !!c.target &&
        (!reconnectTarget.current || c.target === reconnectTarget.current) &&
        (layout.transitionJoins?.[scene.scene_id]?.joins[c.target.slice(2)] ? !!scene.machine_logic.routes.find(r=>r.route_id===connectionEdge({source:c.source!,sourceHandle:c.sourceHandle??''})?.split(':')[1]&&r.machine_ref===layout.transitionJoins![scene.scene_id].joins[c.target!.slice(2)].route.machine_ref) : c.target.startsWith('x:') ? (!!sceneExits(scene).find(e=>e.scene_exit_id===c.target!.slice(2))||!!layout.goToDrafts?.[scene.scene_id]?.[c.target!.slice(2)])&&((c.source.startsWith('s:')&&!c.source.startsWith('s:behavior.')&&!c.sourceHandle?.startsWith('behavior.'))||(c.source.startsWith('f:')&&!c.source.startsWith('f:behavior.')&&['out','blocked'].includes(c.sourceHandle??''))) : c.target.startsWith("s:")
          ? (isStatePort(c.targetHandle)||!!c.targetHandle?.startsWith('entry-border:')) &&
            (c.source.startsWith("b:") ? !!scene.machine_logic.machines.find(m=>m.machine_id===scene.machine_logic.routes.find(r=>r.route_id===c.source.slice(2))?.machine_ref)?.states.includes(c.target.slice(2)) : canConnectState(scene, c.source, c.sourceHandle?.replace(/^junction-output:/,''), c.target))
          : c.target.startsWith("f:") &&
            c.source.startsWith("s:") &&
            (uses(scene, c.target.slice(2)).length === 0||uses(scene,c.target.slice(2)).every(u=>!u.route.from_states.length)))
      }
      connectionRadius={24}
      reconnectRadius={18}
      onReconnectStart={(_, edge) => {
        reconnectTarget.current = edge.target;
      }}
      onReconnectEnd={() => {
        reconnectTarget.current = null;
      }}
      edgesReconnectable={editable}
      onReconnect={(edge, rawConnection) => {
        const connection=resolveBorderConnection(rawConnection);
        if (
          connection.target === edge.target &&
          isStatePort(connection.targetHandle)
        )
          pinEntry(edge.id, edge.target.slice(2), connection.targetHandle);
      }}
      zoomOnDoubleClick={false}
      deleteKeyCode={null}
      minZoom={0.25}
      maxZoom={8}
      fitView={false}
      defaultViewport={savedViewport}
      onMoveEnd={(_,view)=>{if(!restoringView.current&&openingFit.current===viewKey)setSavedViewport(view);}}
      fitViewOptions={{ padding: 0.18, maxZoom: 1 }}
      panOnDrag={tool === "select" ? [0, 1, 2] : [1, 2]}
      nodesDraggable={editable && !busy && tool === "select"}
      nodesConnectable={editable}
      onPaneClick={(event) => place(event)}
      onNodeClick={(event, node) => {
        if(node.type==='transitionJoin'){const id=node.id.slice(2);select({kind:'route',id,edgeId:`route:${id}:${id}`});return;}
        if(node.type==='stagedAction'){select({kind:'stagedAction',id:node.id.slice(2)});return;}
        if(node.type==="sceneExit"){select({kind:"sceneExit",id:node.id.slice(2)});return;}
        if(node.type==="behaviorDecision"){select({kind:"route",id:node.id.slice(2)});return;}
        if (
          node.type === "machine" &&
          (tool === "state" || tool === "flow" || tool === "exit" || tool === "action") &&
          !(event.target as Element).closest(".machine-handle")
        )
          place(event, node.id.slice(2));
        else
          select({
            kind:
              node.type === "state"
                ? "state"
                : node.type === "entry"
                  ? "entry"
                  : node.type === "flow"
                    ? "flow"
                    : "machine",
            id: node.id.slice(2),
          });
      }}
      onEdgeMouseEnter={(_,edge)=>hoverEdge(edge.id)}
      onEdgeMouseLeave={()=>hoverEdge(null)}
      onEdgeClick={(event, edge) => {
        const id = edge.id.split(":")[1];
        if (tool === "flow" && edge.id.startsWith("route:")) {
          placeNewFlow(
            flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }),
            id,
          );
        } else if (tool === "action" && /^(output|route|scene-ending|pending-scene|flow-in|blocked|check|when_true|when_false):/.test(edge.id)) {
          const element=(event.target as Element).closest('.react-flow__edge')?.querySelector<SVGPathElement>('.react-flow__edge-path');
          if(!element)return;
          const point=flow.screenToFlowPosition({x:pointerClient(event).x,y:pointerClient(event).y});
          const length=element.getTotalLength();
          let fraction=.5,distance=Infinity;
          const samples=Math.max(400,Math.min(4000,Math.ceil(length)));
          for(let i=0;i<=samples;i++){const p=element.getPointAtLength(length*i/samples),d=(p.x-point.x)**2+(p.y-point.y)**2;if(d<distance){distance=d;fraction=i/samples;}}
          setTool("select");
          addAction(id,{edgeId:edge.id,fraction});
        } else
          select({
            kind: edge.id.startsWith("entry:") ? "entry" : "route",
            id,
            ...(edge.id.startsWith('entry:')?{}:{edgeId:edge.id}),
          });
        canvasRoot.current?.focus();
      }}
      onNodeDragStart={(_, node) => {
        dragStart.current = { ...node.position };
        draggedFlows.current=node.type==='machine'?flowHierarchy(document,scene,layout).filter(f=>f.machineIds.length===1&&f.machineIds[0]===node.id.slice(2)).flatMap(f=>{const n=flow.getNode(`f:${f.id}`);return n?[{id:n.id,position:{...n.position}}]:[];}).concat(scene.machine_logic.routes.filter(r=>r.machine_ref===node.id.slice(2)).flatMap(r=>{const n=flow.getNode(`b:${r.route_id}`);return n?[{id:n.id,position:{...n.position}}]:[];})):[];
        if(node.type==='flow'){
          const frames=flowWorkspaceFrames(document,scene,layout);
          draggedFlows.current=nodes.filter(n=>n.type==='stagedAction'&&(()=>{const draft=layout.logicWorkspaces?.[scene.scene_id]?.actions?.[n.id.slice(2)];return draft&&stagedActionView(draft,frames).flowId===node.id.slice(2);})()).map(n=>({id:n.id,position:{...n.position}}));
        }
        if(node.type==='machine')draggedFlows.current.push(...nodes.filter(n=>n.type==='stagedAction'&&layout.logicLayers?.[scene.scene_id]?.placementMachines?.[n.id]===node.id.slice(2)).map(n=>({id:n.id,position:{...n.position}})));
        if(node.type==='machine')draggedFlows.current.push(...nodes.filter(n=>n.type==='transitionJoin'&&layout.transitionJoins?.[scene.scene_id]?.joins[n.id.slice(2)]?.route.machine_ref===node.id.slice(2)).map(n=>({id:n.id,position:{...n.position}})));
        select({
          kind:
            node.type === "machine"
              ? "machine"
              : node.type === 'stagedAction' ? 'stagedAction' : node.type === "sceneExit" ? "sceneExit" : node.type === "behaviorDecision" ? "route" : node.type === "flow"
                ? "flow"
                : node.type === "entry"
                  ? "entry"
                  : "state",
          id: node.id.slice(2),
        });
      }}
      onNodeDrag={(event,node)=>{
        if(!['machine','flow'].includes(node.type??'')||!dragStart.current)return;
        const dx=node.position.x-dragStart.current.x,dy=node.position.y-dragStart.current.y;
        setNodes(current=>current.map(n=>{const original=draggedFlows.current.find(f=>f.id===n.id);return original?{...n,position:{x:original.position.x+dx,y:original.position.y+dy}}:n;}));
      }}
      onNodeDragStop={(event, node) => {
        if (
          dragStart.current &&
          node.position.x === dragStart.current.x &&
          node.position.y === dragStart.current.y
        ) {
          dragStart.current = null;
          return;
        }
        if (node.type === "state" || node.type === "entry") {
          const parent = flow.getNode(node.parentId!);
          move(node.type === "entry" ? "entry" : "state", node.id.slice(2), {
            x: node.position.x + (parent?.position.x ?? 0),
            y: node.position.y + (parent?.position.y ?? 0),
          });
        } else if (node.type === "machine") {
          const id = node.id.slice(2),
            origin = dragStart.current;
          if (origin)
            setContentBounds((previous) => {
              const b = previous[id];
              return b
                ? {
                    ...previous,
                    [id]: {
                      ...b,
                      x: b.x + node.position.x - origin.x,
                      y: b.y + node.position.y - origin.y,
                    },
                  }
                : previous;
            });
          move("machine", id, node.position, origin ?? undefined);
        } else if(node.type==="sceneExit"){const parent=flow.getNode(node.parentId??'');move("sceneExit",node.id.slice(2),{x:node.position.x+(parent?.position.x??0),y:node.position.y+(parent?.position.y??0)});}
        else if (node.type === "behaviorDecision" || node.type === "flow")
          move("flow", node.id.slice(2), node.position,dragStart.current??undefined);
        dragStart.current = null;
      }}
      onPaneContextMenu={(event) => event.preventDefault()}
    >
      <Background color="#c8d5cc" gap={22} />
      <GraphRouteCrossings avoid={nodes.filter(n=>n.type!=='machine').map(n=>bounds(n.id))} regions={nodes.filter(n=>n.type==='machine').map(n=>({x:n.position.x,y:n.position.y,width:n.measured?.width??Number(n.style?.width??0),height:n.measured?.height??Number(n.style?.height??0)}))}/>
      {actionPreview&&<EdgeLabelRenderer><svg className={`action-drop-preview ${actionPreview.flow?'flow-action-drop-preview':''}`} data-action-context={actionPreview.flow?'flow':'state'} style={{...(actionPreview.flow?{width:FLOW_ACTION_PREVIEW_SIZE,height:FLOW_ACTION_PREVIEW_SIZE}:{}),transform:`translate(-50%,-50%) translate(${actionPreview.point.x}px,${actionPreview.point.y}px)`}} width="54" height="54" viewBox="0 0 54 54" role="status" aria-label={`Insert action ${actionPreview.order}`}><circle cx="27" cy="27" r="24" fill="var(--panel,#f5faf7)" stroke="#248fce" strokeWidth="3" strokeDasharray="4 3"/><text x="27" y="32" textAnchor="middle" fill="var(--text,#263a34)" fontSize="15">{actionPreview.order}</text></svg></EdgeLabelRenderer>}

      <GraphZoomControls/>
      <ExecutionMarker transitionJoins={layout.transitionJoins?.[scene.scene_id]} document={document} scene={scene} preview={preview?.debugger?.next?.route_id&&!visibleRoute(preview.debugger.next.behavior_id?'behavior.'+preview.debugger.next.behavior_id+'.'+preview.debugger.next.route_id:preview.debugger.next.route_id)?null:preview} ordinaryFlows={layout.logicWorkspaces?.[scene.scene_id]?.ordinaryFlows}/>
    </ReactFlow></GraphRouteLayer>
  );
}
