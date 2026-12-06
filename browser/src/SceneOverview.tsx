import {WorkspaceControl,ToolIcon} from './WorkspaceControls';
import {useWorkspaceState} from './workspaceMemory';
import {useLiveCallback} from './useLiveCallback';
import type {CreateDestination} from './SceneDestinationField';
import {GoToDraftProperties} from './GoToDraftProperties';
import type {GoToDraft} from './layout';
import {useGraphWire} from './GraphConnectionLine';
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {createPortal} from 'react-dom';
import {ReactFlow,ReactFlowProvider,Background,Position,useNodesState,useReactFlow,useUpdateNodeInternals,type Node,type NodeProps,type Viewport} from '@xyflow/react';
import {GraphZoomControls} from './GraphZoomControls';
import {GraphSocket} from './GraphSocket';
import {BoundaryGrip} from './BoundaryGrip';
import {RefreshCw} from 'lucide-react';
import type {DocumentResult,Point,Scene,Command} from './model';
import {CanvasSurface} from './CanvasSurface';
import {GraphConnector} from './GraphConnector';
import {GraphRouteLayer,GraphRouteCrossings} from './GraphRouteLayer';
import {planSceneFlowRoutes} from './sceneFlowRouting';
import {borderSide} from './flowBorder';
import {scenePosition,sceneLinks,setPackageEntry,type SceneOverview as OverviewLayout} from './sceneAuthoring';
import {SceneProperties} from './SceneProperties';
import {SceneExitProperties} from './SceneExitProperties';
import {retargetSceneExit,sceneExits,exitName,type ExitNames,defaultSceneExitPoint,SCENE_CARD_WIDTH as WIDTH,SCENE_CARD_HEIGHT as HEIGHT,sceneCardHeight} from './sceneExits';
import {EntryThumbnails,type EntryFrame} from './entryThumbnails';
import {diagnostics} from './diagnostics';
const emptyPorts:Record<string,Point>={};
type Data={attachMap?:(id:string)=>void;scene?:Scene;packageEntry?:boolean;ports:Record<string,Point>;exits:{id:string;label:string;pending?:boolean}[];image?:{frame:EntryFrame;stale:boolean};height?:number;starts?:string[];open:()=>void;busy?:boolean;selectExit?:(id:string)=>void;preview?:(key:string,point:Point|null)=>void;commit?:(key:string,point:Point)=>void;[key:string]:unknown};
const at=(ports:Record<string,Point>,scene:string,key:string,index=0)=>ports[scene+':'+key]??(key==='entry'?{x:0,y:.5}:defaultSceneExitPoint(index));
const position=(q:Point)=>({left:`${q.x*100}%`,top:`${q.y*100}%`,transform:'translate(-50%,-50%)',right:'auto',bottom:'auto'});
const side=(q:Point)=>({left:Position.Left,right:Position.Right,top:Position.Top,bottom:Position.Bottom}[borderSide(q)]);
function EntryImage({frame}:{frame:EntryFrame}){
 const [canvas,setCanvas]=useState<HTMLCanvasElement|null>(null);
 useEffect(()=>{if(!canvas)return;diagnostics.measure('thumbnail.decodeAndDraw',()=>{canvas.width=frame.width;canvas.height=frame.height;const c=canvas.getContext('2d')!;const image=c.createImageData(frame.width,frame.height),bytes=Uint8Array.from(atob(frame.data_base64),v=>v.charCodeAt(0));for(let y=0;y<frame.height;y++)for(let x=0;x<frame.width;x++){const i=(y*frame.width+x)*4,value=bytes[y*frame.row_stride_bytes+(x>>3)]&(128>>(x%8))?15:245;image.data[i]=image.data[i+1]=image.data[i+2]=value;image.data[i+3]=255;}c.putImageData(image,0,0);diagnostics.count('thumbnail.canvasPaints');});},[canvas,frame]);
 return <canvas ref={setCanvas} aria-label="Scene entry appearance"/>;
}
export function SceneNode({id,data,selected}:NodeProps<Node<Data>>){
 const update=useUpdateNodeInternals(),previousPorts=useRef(data.ports),shape=data.exits.map(e=>e.id).join('|')+':'+data.height,previousShape=useRef(shape);
 useEffect(()=>{if(previousPorts.current!==data.ports||previousShape.current!==shape){previousPorts.current=data.ports;previousShape.current=shape;update(id);}},[id,data.ports,shape,update]);
 if(data.packageEntry)return <div className="scene-entry-card"><CanvasSurface radius={15}/><strong>Egg entry</strong><GraphSocket type="source" id="entry" position={Position.Right} style={position({x:1,y:.5})}/></div>;
 const scene=data.scene!,q=at(data.ports,scene.scene_id,'entry');
 return <div className={`scene-overview-card ${selected?'selected':''}`} style={{height:data.height}} onDoubleClick={e=>{e.stopPropagation();data.open();}} onDragOver={e=>{if(!data.busy&&e.dataTransfer.types.includes('application/x-peep-map')){e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='link';}}} onDrop={e=>{const mapId=e.dataTransfer.getData('application/x-peep-map');if(!data.busy&&mapId){e.preventDefault();e.stopPropagation();data.attachMap?.(mapId);}}} tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'&&e.target===e.currentTarget)data.open();}}>
  <CanvasSurface radius={14}/><strong className="scene-overview-title" title={scene.display_name}>{scene.display_name}</strong>
  <div className="scene-start-summary">{data.starts?.map((s,i)=><div key={i}>{s}</div>)}</div>
  <GraphSocket id="entry" type="target" position={side(q)} style={position(q)}/><BoundaryGrip iconOnly label="Scene start" point={q} disabled={!!data.busy} preview={point=>data.preview?.(scene.scene_id+':entry',point)} commit={point=>data.commit?.(scene.scene_id+':entry',point)}/>
  <div className="scene-entry-preview" style={{top:64+16*Math.max(0,(data.starts?.length??1)-1)}}>{data.image?<><EntryImage frame={data.image.frame}/>{data.image.stale&&<span className="thumbnail-status">Out of date</span>}</>:<span>No entry preview</span>}</div>
  {data.exits.map((exit,index)=>{const p=at(data.ports,scene.scene_id,exit.id,index);return <div key={exit.id}><GraphSocket kind="output" aria-label={`Connect ${exit.label}`} id={exit.id} type="source" isConnectable={!data.busy&&exit.id.startsWith('exit:')&&!exit.pending} position={side(p)} style={position(p)}/><BoundaryGrip select={()=>data.selectExit?.(exit.id)} label={exit.label} point={p} disabled={!!data.busy} preview={point=>data.preview?.(scene.scene_id+':'+exit.id,point)} commit={point=>data.commit?.(scene.scene_id+':'+exit.id,point)}/></div>;})}
 </div>;
}
const nodeTypes={sceneOverview:SceneNode},edgeTypes={peep:GraphConnector};
type Props={setBackground:(sceneId:string,mode:import('./sceneBackground').BackgroundMode)=>void;backgroundAllowed?:boolean;removeScene?:(id:string)=>void;createDestination:CreateDestination;drafts:Record<string,Record<string,GoToDraft>>;renameDraft:(sceneId:string,id:string,name:string)=>void;removeDraft:(sceneId:string,id:string)=>void;configureDraft:(sceneId:string,id:string,target:string)=>void;doc:DocumentResult;layout?:OverviewLayout;names?:ExitNames;mapNames?:Record<string,string>;selected:string;busy:boolean;inspector:HTMLElement|null;cache:EntryThumbnails;view:MutableRefObject<Viewport|undefined>;choose:(id:string)=>void;open:(id:string)=>void;showUse:(sceneId:string,routeId:string,nodeId?:string)=>void;selectStart:(sceneId:string,machineId:string)=>void;attachMap:(sceneId:string,mapId?:string)=>void;showNode:(sceneId:string,exitId:string)=>void;renameExit:(sceneId:string,id:string,name:string)=>void;create:(p:Point)=>void;move:(id:string,p:Point)=>void;port:(key:string,p:Point)=>void;edit:(commands:Command[])=>void;thumbnails:()=>Promise<{thumbnails:{scene_id:string;framebuffer:EntryFrame}[]}>};
// Node callbacks must not close over Overview's previous nodes array.
function overviewNodes(p:Props,ports:Record<string,Point>,links:ReturnType<typeof sceneLinks>,commitPort:(key:string,point:Point)=>void,setPreview:(value:{key:string;point:Point}|null)=>void,setSelectedExit:(value:{scene:string;id:string}|null)=>void){
 return [
  {id:'$entry',type:'sceneOverview',position:p.layout?.positions['$entry']??{x:0,y:195},data:{packageEntry:true,ports,exits:[],open:()=>{}},style:{width:150,height:50}},
  ...p.doc.document.scenes.map((scene,i)=>({id:scene.scene_id,type:'sceneOverview',position:scenePosition(p.layout,scene.scene_id,i),selected:p.selected===scene.scene_id,data:{scene,ports,attachMap:(id:string)=>p.attachMap(scene.scene_id,id),busy:p.busy,height:sceneCardHeight(scene),starts:scene.machine_logic?.machines.length?scene.machine_logic.machines.map(m=>`${m.display_name} → ${scene.states.find(s=>s.state_id===m.entry_state)?.display_name??'Not connected'}`):['No machine start'],selectExit:(id:string)=>{p.choose(scene.scene_id);setSelectedExit({scene:scene.scene_id,id});},preview:(key:string,point:Point|null)=>setPreview(point?{key,point}:null),commit:commitPort,exits:links.filter(l=>l.source===scene.scene_id).map(l=>{const e=sceneExits(scene).find(e=>l.id===`exit:${scene.scene_id}:${e.scene_exit_id}`);return {...l,pending:!!p.drafts[scene.scene_id]?.[l.id.slice(('exit:'+scene.scene_id+':').length)],label:e?exitName(scene,e,p.names):l.label};}),image:p.cache.get(scene.scene_id),open:()=>p.open(scene.scene_id)},style:{width:WIDTH,height:sceneCardHeight(scene)}})),
 ] as Node<Data>[];
}
export function SceneOverview(p:Props){return <ReactFlowProvider><Overview {...p}/></ReactFlowProvider>;}
function Overview(p:Props){
 const wire=useGraphWire(),flow=useReactFlow(),[tool,setTool]=useState<'select'|'scene'>('select'),[refreshing,setRefreshing]=useState(false),[error,setError]=useState(''),[images,setImages]=useState(0),[layoutError,setLayoutError]=useState('');
 const [storedView,setStoredView]=useWorkspaceState<Viewport|undefined>('overview:viewport',undefined);
 const [initialView]=useState(()=>p.view.current??storedView),[selectedExit,setSelectedExit]=useState<{scene:string;id:string}|null>(null),[preview,setPreview]=useState<{key:string;point:Point}|null>(null);
 useEffect(()=>setPreview(null),[p.selected]);
 const links=useMemo(()=>[...sceneLinks(p.doc),...Object.entries(p.drafts).flatMap(([source,rows])=>Object.entries(rows).map(([id,d])=>({id:'exit:'+source+':'+id,source,target:'',label:d.name})))],[p.doc.document,p.drafts]);
 const ports=useMemo(()=>preview?{...(p.layout?.ports??emptyPorts),[preview.key]:preview.point}:p.layout?.ports??emptyPorts,[p.layout?.ports,preview]);
 function commitPort(key:string,point:Point){
  const scene=p.doc.document.scenes.find(s=>key.startsWith(s.scene_id+':'));if(!scene)return;
  const exits=links.filter(l=>l.source===scene.scene_id),occupied=['entry',...exits.map(e=>e.id)].filter(id=>scene.scene_id+':'+id!==key).map(id=>at(p.layout?.ports??emptyPorts,scene.scene_id,id,exits.findIndex(e=>e.id===id)));
  if(occupied.some(q=>borderSide(q)===borderSide(point)&&Math.hypot(q.x-point.x,q.y-point.y)<.08)){setLayoutError(`${scene.display_name}: that position overlaps another socket.`);return;}
  const old=p.layout?.ports[key]??at(emptyPorts,scene.scene_id,key.slice(scene.scene_id.length+1),exits.findIndex(e=>scene.scene_id+':'+e.id===key));
  setLayoutError('');if(old.x!==point.x||old.y!==point.y)p.port(key,point);
 }
 const liveCommitPort=useLiveCallback(commitPort);
 const base=useMemo(()=>overviewNodes(p,ports,links,liveCommitPort,setPreview,setSelectedExit),[p.doc,p.layout,p.selected,p.busy,images,ports,p.names,liveCommitPort]);
 const [nodes,setNodes,onNodesChange]=useNodesState(base);useEffect(()=>setNodes(base),[base,setNodes]);
 const positionsKey=nodes.map(n=>`${n.id}:${n.position.x}:${n.position.y}:${n.style?.height}`).join('|');
 const edges=useMemo(()=>{
  const references=[...(p.doc.document.scenes.some(s=>s.scene_id===p.doc.document.project.entry_scene)?[{id:'package-entry',source:'$entry',target:p.doc.document.project.entry_scene!,label:'',sourceHandle:'entry'}]:[]),...links.filter(l=>p.doc.document.scenes.some(s=>s.scene_id===l.target)).map(l=>({...l,sourceHandle:l.id}))];
  const requests=references.flatMap(e=>{const source=nodes.find(n=>n.id===e.source),target=nodes.find(n=>n.id===e.target);if(!source||!target)return [];const index=source.data.exits.findIndex(x=>x.id===e.sourceHandle),from=e.source==='$entry'?{x:1,y:.5}:at(ports,e.source,e.sourceHandle,index),to=at(ports,e.target,'entry');return [{id:e.id,sourceNode:e.source,targetNode:e.target,source:{x:source.position.x+from.x*Number(source.style?.width??WIDTH),y:source.position.y+from.y*Number(source.style?.height??HEIGHT)},target:{x:target.position.x+to.x*WIDTH+(borderSide(to)==='left'?-12:borderSide(to)==='right'?12:0),y:target.position.y+to.y*Number(target.style?.height??HEIGHT)+(borderSide(to)==='top'?-12:borderSide(to)==='bottom'?12:0)},sourceSide:borderSide(from),targetSide:borderSide(to)}];});
  const plans=diagnostics.measure('layout.sceneRouting',()=>planSceneFlowRoutes(requests,nodes.map(n=>({id:n.id,...n.position,width:Number(n.style?.width??WIDTH),height:Number(n.style?.height??HEIGHT)}))));
  const geometry=Object.entries(plans).map(([id,plan])=>({id,points:plan.route.controlPoints}));
  return references.map(e=>({...e,label:'',type:'peep',targetHandle:'entry',data:{peers:geometry,route:plans[e.id]?.route}}));
 },[positionsKey,links,p.doc.document.project.entry_scene,ports]);
 const selected=p.doc.document.scenes.find(s=>s.scene_id===p.selected),exitSelection=selectedExit?.scene===p.selected?links.find(l=>l.id===selectedExit.id&&l.id.startsWith('exit:')):undefined;
 const draftId=selected&&exitSelection?exitSelection.id.slice(('exit:'+selected.scene_id+':').length):'',draft=selected?p.drafts[selected.scene_id]?.[draftId]:undefined;
 async function refresh(){setRefreshing(true);setError('');const ticket=p.cache.capture(p.doc.document.scenes.map(s=>s.scene_id));try{const result=await p.thumbnails();p.cache.accept(ticket,result.thumbnails);setImages(v=>v+1);}catch(cause){const e=cause as Error&{operationId?:string};setError(`${e.message}${e.operationId?' · Operation '+e.operationId:''}`);}finally{setRefreshing(false);}}
 const initialRefresh=useLiveCallback(refresh);
 useEffect(()=>{
  if(!p.busy&&!refreshing&&p.doc.document.scenes.length&&p.cache.beginInitialRefresh())void initialRefresh();
 },[p.busy,refreshing,p.cache,p.doc.document.scenes.length,initialRefresh]);
 return <GraphRouteLayer scope="scene-overview"><div className="scene-overview canvas">
 <nav className="palette" aria-label="Scene flow tools"><button className={tool==='select'?'chosen':''} aria-label="Select Scene" aria-pressed={tool==='select'} onClick={()=>setTool('select')}><img src={`${import.meta.env.BASE_URL}tool-icons/select.png`} alt=""/><span>Select</span></button><button className={tool==='scene'?'chosen':''} aria-label="New Scene" aria-pressed={tool==='scene'} disabled={p.busy} onClick={()=>setTool('scene')}><img src={`${import.meta.env.BASE_URL}tool-icons/new_scene.png`} alt=""/><span>Scene</span></button></nav>
 {!p.doc.document.scenes.length&&<section className="scene-empty-state" role="status"><strong>No Scenes</strong><p>Place a Scene to continue. Your project assets are still available.</p></section>}
 <WorkspaceControl side="view"><div className="scene-preview-controls"><button className="workspace-tool" aria-label="Refresh entry previews" title="Refresh entry previews" disabled={p.busy||refreshing||!p.doc.document.scenes.length} onClick={()=>void refresh()}><ToolIcon name="refresh"/></button>{error&&<div role="alert" className="scene-preview-error"><strong>Entry preview unavailable</strong><details><summary>Technical details</summary>{error}</details></div>}</div></WorkspaceControl>
 {layoutError&&<div className="scene-layout-error" role="alert">{layoutError}</div>}
 <ReactFlow nodes={nodes} edges={edges.map(e=>({...e,selected:e.id===exitSelection?.id}))} onEdgeClick={(_,e)=>{if(e.id.startsWith('exit:')){p.choose(e.source);setSelectedExit({scene:e.source,id:e.id});}}} connectionLineComponent={wire.line} onConnectStart={wire.start} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} nodesDraggable={!p.busy&&tool==='select'} nodesConnectable={!p.busy}
 isValidConnection={c=>!!c.target&&c.targetHandle==='entry'&&(c.source==='$entry'||!!links.find(l=>l.source===c.source&&l.id===c.sourceHandle&&l.id.startsWith('exit:')&&!!l.target)&&c.target!==c.source)}
 onConnect={c=>{if(!wire.allowed()||!c.target)return;if(c.source==='$entry')p.edit([setPackageEntry(p.doc,c.target)]);else {const exit=sceneExits(p.doc.document.scenes.find(s=>s.scene_id===c.source)!).find(e=>'exit:'+c.source+':'+e.scene_exit_id===c.sourceHandle);if(exit&&exit.target_scene!==c.target)p.edit([retargetSceneExit(p.doc,c.source!,exit.scene_exit_id,c.target)]);}}}
 onNodeDoubleClick={(_,n)=>{if(n.id!=='$entry')p.open(n.id);}} zoomOnDoubleClick={false} onNodeClick={(_,n)=>{setSelectedExit(null);if(n.id!=='$entry')p.choose(n.id);setTool('select');}} onNodeDragStop={(_,n)=>p.move(n.id,n.position)} onPaneClick={e=>{if(tool==='scene'&&!p.busy){p.create(flow.screenToFlowPosition({x:e.clientX,y:e.clientY}));setTool('select');}}} fitView={initialView===undefined} defaultViewport={initialView} fitViewOptions={{padding:.2,maxZoom:1}} minZoom={.25} maxZoom={3} onMoveEnd={(_,v)=>{p.view.current=v;setStoredView(v);}} deleteKeyCode={null}><Background/><GraphRouteCrossings avoid={nodes.map(n=>({...n.position,width:Number(n.style?.width??WIDTH),height:Number(n.style?.height??HEIGHT)}))}/><GraphZoomControls/></ReactFlow>
 {p.inspector&&createPortal(selected&&draft?<GoToDraftProperties createScene={p.createDestination} doc={p.doc} sceneId={selected.scene_id} id={draftId} draft={draft} busy={p.busy} rename={name=>p.renameDraft(selected.scene_id,draftId,name)} configure={target=>p.configureDraft(selected.scene_id,draftId,target)} remove={()=>p.removeDraft(selected.scene_id,draftId)} showNode={()=>p.showNode(selected.scene_id,draftId)}/>:selected&&exitSelection?<SceneExitProperties createScene={p.createDestination} doc={p.doc} scene={selected} id={exitSelection.id.slice(('exit:'+selected.scene_id+':').length)} names={p.names} showNode={()=>p.showNode(selected.scene_id,exitSelection.id.slice(('exit:'+selected.scene_id+':').length))} rename={(id,name)=>p.renameExit(selected.scene_id,id,name)} busy={p.busy} edit={p.edit} showUse={(id,node)=>p.showUse(selected.scene_id,id,node)}/>:selected?<SceneProperties setBackground={mode=>p.setBackground(selected.scene_id,mode)} backgroundAllowed={p.backgroundAllowed} remove={p.removeScene?()=>p.removeScene!(selected.scene_id):undefined} drafts={p.drafts[selected.scene_id]} key={selected.scene_id} scene={selected} doc={p.doc} names={p.names} mapNames={p.mapNames} busy={p.busy} edit={p.edit} attachMap={id=>p.attachMap(selected.scene_id,id)} selectStart={id=>p.selectStart(selected.scene_id,id)} selectExit={id=>setSelectedExit({scene:selected.scene_id,id:'exit:'+selected.scene_id+':'+id})}/>:<section><h2>Scene flow</h2></section>,p.inspector)}
 </div></GraphRouteLayer>;
}
