import {InspectorIdentity} from './InspectorIdentity';
import {sceneArtworkIdentity} from './sceneArtworkIdentity';
import {WorkspaceControl,ZoomControls,ToolIcon} from './WorkspaceControls';
import {useWorkspaceState} from './workspaceMemory';
import {usePlacementMoves,type PlacementMove} from "./usePlacementMoves";
import {Artwork} from "./SceneArtwork";
import {sceneArtwork} from "./sceneLayers";
import {ArtworkPaint} from "./ArtworkPaint";
import {useFrameURLs} from "./useFrameURLs";
import {TextFields} from "./TextFields";
import {type FontAsset,type TextSpec} from "./fontAuthoring";
import {MapPlacementBackground} from './MapPlacementBackground';
import {mapBinding} from './mapAuthoring';
import {sceneBackground,type BackgroundMode} from './sceneBackground';
import {PlacementArtworkPicker} from "./PlacementArtworkPicker";
import {Grid2X2} from "lucide-react";
import {bindPlacementNavigation,fitPlacement,placementZoom,placementZoomStep,type PlacementView} from "./placementViewport";
import {useEffect,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {objectEntity} from "./gridAuthoring";
import {type DocumentResult,type Scene,type SceneObject,type Point} from "./model";
import {drawingBounds,type PlacementTool,type PlacementRequest} from "./placementAuthoring";

const icon=(name:string)=>`${import.meta.env.BASE_URL}tool-icons/${name}.png`;
const tools=[['select','Select'],['sprite','Sprite'],['text','Text'],['rectangle','Rectangle'],['circle','Oval'],['line','Line']] as const;
export function PlacementWorkspace({fonts,textSpec,setTextSpec,projectKey,readImage,viewBackground,changeViewBackground,focusObject,doc,scene,selected,select,tool,setTool,snap,setSnap,frameId,setFrame,place,move,remove,busy,inspector,openAssets}:{
 fonts:FontAsset[];textSpec:TextSpec;setTextSpec:(value:TextSpec)=>void;
 projectKey:string;readImage:(path:string)=>Promise<string>;viewBackground?:BackgroundMode;changeViewBackground:(mode:BackgroundMode)=>void;focusObject?:{id:string;token:number}|null;doc:DocumentResult;scene:Scene;selected:string;select:(id:string)=>void;tool:PlacementTool;setTool:(t:PlacementTool)=>void;
 snap:boolean;setSnap:(value:boolean)=>void;
 frameId:string;setFrame:(id:string)=>void;place:(request:PlacementRequest)=>void;move:PlacementMove;remove:()=>void;busy:boolean;inspector:HTMLElement|null;openAssets:()=>void;
}){
 const [view,setView]=useWorkspaceState<PlacementView>('placement:'+scene.scene_id+':view',{x:0,y:0,zoom:3}),[panning,setPanning]=useState(false);
 const zoom=view.zoom,liveView=useRef(view);
 const [grid,setGrid]=useWorkspaceState('placement:'+scene.scene_id+':grid',true),[filled,setFilled]=useWorkspaceState('placement:'+scene.scene_id+':filled',false),[white,setWhite]=useWorkspaceState('placement:'+scene.scene_id+':white',false),[animationId,setAnimation]=useWorkspaceState('placement:'+scene.scene_id+':animationId','');
 const background=viewBackground??sceneBackground(scene);
 const seenMap=useRef({sceneId:scene.scene_id,seen:false});if(seenMap.current.sceneId!==scene.scene_id)seenMap.current={sceneId:scene.scene_id,seen:false};if(background==='map')seenMap.current.seen=true;
 const [mapStatus,setMapStatus]=useState('');
 const spacing=snap?8:1;
 const sceneGridPath=useMemo(()=>[...Array.from({length:168/spacing-1},(_,i)=>`M${(i+1)*spacing} 0V144`),...Array.from({length:144/spacing-1},(_,i)=>`M0 ${(i+1)*spacing}H168`)].join(' '),[spacing]);
 const [clock,setClock]=useState(0);
 const [draw,setDraw]=useState<{start:Point;end:Point}|null>(null);
 const [drag,setDrag]=useState<{scope:string;id:string;pointer:number;client:Point;start:Point;origin:Point;point:Point}|null>(null);
 const svg=useRef<SVGSVGElement>(null),area=useRef<HTMLDivElement>(null),dragIntent=useRef(false);
 const frames=doc.document.compiled_asset_frames??[],clips=doc.document.animations??[];
 const objects=sceneArtwork(scene);
 const scope=projectKey+'\0'+scene.scene_id,pendingMoves=usePlacementMoves(scope,doc.project_revision,scene.objects,move);
 const animated=objects.some(o=>o.animation_ref);
 useEffect(()=>{if(!animated)return;const start=performance.now(),timer=window.setInterval(()=>setClock(performance.now()-start),50);return()=>clearInterval(timer);},[animated,scene.scene_id]);
 useEffect(()=>{dragIntent.current=false;setDrag(null);setDraw(null);},[scene.scene_id,projectKey,snap]);
 const urls=useFrameURLs(frames);
 const navigatingEdit=useRef(false);navigatingEdit.current=!!draw||!!drag;
 const changeView=(next:PlacementView)=>{liveView.current=next;setView(next);};
 const fit=()=>{if(area.current)changeView(fitPlacement(area.current.clientWidth,area.current.clientHeight));};
 const zoomTo=(value:number)=>{if(area.current)changeView(placementZoom(liveView.current,value,{x:area.current.clientWidth/2,y:area.current.clientHeight/2}));};
 const [viewReady,setViewReady]=useWorkspaceState('placement:'+scene.scene_id+':viewReady',false);
 useEffect(()=>{liveView.current=view;if(!viewReady){fit();setViewReady(true);}},[scene.scene_id]);
 const [lastFocus]=useWorkspaceState<{value?:typeof focusObject}>('placement:'+scene.scene_id+':focus',()=>({}));
 useEffect(()=>{
  if(lastFocus.value===focusObject)return;lastFocus.value=focusObject;
  const o=objects.find(o=>o.object_id===focusObject?.id);
  if(!o||!area.current)return;
  const z=liveView.current.zoom;
  changeView({zoom:z,x:area.current.clientWidth/2-(o.defaults.x+o.width/2)*z,y:area.current.clientHeight/2-(o.defaults.y+o.height/2)*z});
 },[focusObject]);
 useEffect(()=>bindPlacementNavigation(area.current!,()=>liveView.current,changeView,()=>navigatingEdit.current,setPanning),[scene.scene_id]);
 const point=(e:React.PointerEvent)=>{const b=svg.current!.getBoundingClientRect();return{x:(e.clientX-b.left)*168/b.width,y:(e.clientY-b.top)*144/b.height};};
 const rounded=(p:Point)=>({x:Math.round(p.x/spacing)*spacing,y:Math.round(p.y/spacing)*spacing});
 // Snapping applies to deliberate edits, never to a click or an untouched axis.
 const draggedPoint=(event:React.PointerEvent,start:NonNullable<typeof drag>):Point=>{
  if(Math.hypot(event.clientX-start.client.x,event.clientY-start.client.y)>=4)dragIntent.current=true;
  if(!dragIntent.current)return start.origin;
  const p=point(event),dx=Math.round(p.x-start.start.x),dy=Math.round(p.y-start.start.y);
  return {x:dx?Math.round((start.origin.x+dx)/spacing)*spacing:start.origin.x,y:dy?Math.round((start.origin.y+dy)/spacing)*spacing:start.origin.y};
 };
 const bounded=(p:Point)=>({x:Math.max(0,Math.min(167,p.x)),y:Math.max(0,Math.min(143,p.y))});
 const identity=sceneArtworkIdentity(tool);
 const inspectorContent=<fieldset disabled={busy} className="placement-tool-properties"><InspectorIdentity icon={identity.icon} kind={identity.label}/>
  {tool==='text'&&<TextFields value={textSpec} fonts={fonts} change={setTextSpec}/>}
  {tool!=='select'&&<ArtworkPaint white={white} changeWhite={setWhite} filled={tool==='rectangle'||tool==='circle'?filled:undefined} changeFilled={setFilled}/>}
  {(tool==='sprite'||tool==='animation')&&<PlacementArtworkPicker doc={doc} urls={urls} frameId={frameId} animationId={animationId} chooseFrame={id=>{setAnimation('');setFrame(id);}} chooseAnimation={id=>{setAnimation(id);setFrame('');}} openAssets={openAssets}/>}
 </fieldset>;
 return <div className="placement-workspace">
  {tool!=='select'&&inspector&&createPortal(inspectorContent,inspector)}
  <WorkspaceControl side="view"><div className="placement-view-controls"><details className="workspace-settings"><summary className="workspace-tool" aria-label="View background" title="View background"><ToolIcon name="view_background"/></summary><div className="workspace-settings-content"><label>View background<select aria-label="Scene canvas background" disabled={busy} value={background} onChange={e=>changeViewBackground(e.target.value as BackgroundMode)}><option value="white">White</option><option value="black">Black</option>{(mapBinding(scene)||background==='map')&&<option value="map" disabled={!mapBinding(scene)}>Map</option>}</select></label></div></details>{background==='map'&&mapStatus&&<span role="status">{mapStatus}</span>}<button className="workspace-tool" aria-label="Grid" title="Grid" aria-pressed={grid} onClick={()=>setGrid(v=>!v)}><ToolIcon name="grid"/></button><button className="workspace-tool" aria-label="Snap 8 px" title="Snap 8 px" aria-pressed={snap} onClick={()=>setSnap(!snap)}><ToolIcon name="snap_to_grid"/></button></div></WorkspaceControl>
  <WorkspaceControl side="zoom"><ZoomControls zoom={zoom} out={()=>zoomTo(placementZoomStep(liveView.current.zoom,-1))} inside={()=>zoomTo(placementZoomStep(liveView.current.zoom,1))} reset={()=>zoomTo(1)} fit={fit}/></WorkspaceControl>

  <div className={`placement-scroll${panning?' panning':''}`} ref={area}>
   <nav className="palette" aria-label="Placement tools">{tools.map(([t,label])=><button key={t} disabled={busy} title={label} aria-label={label} aria-pressed={tool===t} className={tool===t?'chosen':''} onClick={()=>{setDrag(null);setDraw(null);setTool(t);}}><img src={icon(t)} alt=""/><span>{label}</span></button>)}</nav>
   <svg ref={svg} tabIndex={0} className="device-canvas" data-background={background} aria-label="Scene placement canvas" viewBox="0 0 168 144" style={{width:168*zoom,height:144*zoom,left:view.x,top:view.y,touchAction:'none',background:background==='black'?'#000':'#fff'}} onKeyDown={e=>{if(e.key==='Delete'&&selected){e.preventDefault();e.stopPropagation();remove();}if(e.key==='Escape'){dragIntent.current=false;setDraw(null);setDrag(null);}}}
    onPointerDown={e=>{if(busy||e.button!==0)return;e.currentTarget.focus();if(tool==='select'){select('');return;}const start=bounded(rounded(point(e)));if(tool==='sprite'||tool==='animation'){if(!frameId&&!animationId)return;place({tool:animationId?'animation':'sprite',start,end:start,frameId,animationId,white});return;}e.currentTarget.setPointerCapture(e.pointerId);setDraw({start,end:start});}}
    onPointerMove={e=>{if(draw)setDraw({...draw,end:bounded(rounded(point(e)))});if(drag?.scope===scope&&drag.pointer===e.pointerId)setDrag({...drag,point:draggedPoint(e,drag)});}}
    onPointerUp={e=>{if(draw&&tool!=='select'){const end=bounded(rounded(point(e)));if(end.x!==draw.start.x||end.y!==draw.start.y)place({tool,start:draw.start,end,filled,white,textSpec});setDraw(null);}if(drag?.scope===scope&&drag.pointer===e.pointerId){const end=draggedPoint(e,drag);if(end.x!==drag.origin.x||end.y!==drag.origin.y)pendingMoves.submit(drag.id,end);setDrag(null);}}}
    onPointerCancel={()=>{dragIntent.current=false;setDrag(null);setDraw(null);}} onLostPointerCapture={()=>{dragIntent.current=false;setDrag(null);setDraw(null);}}>
    {background!=='map'&&<rect className="scene-background" width={168} height={144} fill={background==='black'?'#000':'#fff'} pointerEvents="none"/>}
    {seenMap.current.seen&&<svg className="placement-map-layer" key="map-background" width={168} height={144} style={{display:background==='map'?undefined:'none'}}><MapPlacementBackground projectKey={projectKey} readImage={readImage} doc={doc} scene={scene} status={setMapStatus}/></svg>}
    {objects.map(o=>{const p=drag?.scope===scope&&drag.id===o.object_id?drag.point:pendingMoves.position(o);const clip=clips.find(c=>c.animation_id===o.animation_ref);let frameId=o.defaults.visual_ref;
     if(clip){const total=clip.frame_duration_ms.reduce((a,b)=>a+b,0);let time=total?clock%total:0;if(clip.loop_policy==='once')time=Math.min(clock,total-1);for(let i=0;i<clip.frame_refs.length;i++){frameId=clip.frame_refs[i];time-=clip.frame_duration_ms[i];if(time<0)break;}}
     return <g key={o.object_id} data-object-id={o.object_id} transform={`translate(${p.x} ${p.y})`} opacity={o.defaults.visible?1:0} pointerEvents={o.defaults.visible?undefined:'none'} onPointerDown={e=>{if(busy||e.button!==0||tool!=='select')return;e.stopPropagation();dragIntent.current=false;svg.current!.focus();select(o.object_id);svg.current!.setPointerCapture(e.pointerId);setDrag({scope,id:o.object_id,pointer:e.pointerId,client:{x:e.clientX,y:e.clientY},start:point(e),origin:{x:p.x,y:p.y},point:{x:p.x,y:p.y}});}}><Artwork object={o} urls={urls} frameId={frameId}/><rect width={o.width} height={o.height} fill="transparent" stroke={selected===o.object_id?'#2685c0':'transparent'} strokeWidth={1/zoom} style={{cursor:tool==='select'?'move':'crosshair'}}/></g>;
    })}
    {grid&&<path d={sceneGridPath} fill="none" stroke="#407da0" strokeOpacity={.28} strokeWidth={1/zoom} pointerEvents="none" aria-hidden="true"/>}
    {draw&&<g pointerEvents="none" opacity={.6}>{tool==='line'?<line x1={draw.start.x} y1={draw.start.y} x2={draw.end.x} y2={draw.end.y} stroke="#2685c0"/>:tool==='circle'?<ellipse cx={(draw.start.x+draw.end.x)/2} cy={(draw.start.y+draw.end.y)/2} rx={Math.abs(draw.end.x-draw.start.x)/2} ry={Math.abs(draw.end.y-draw.start.y)/2} fill={filled?'#2685c0':'none'} stroke="#2685c0"/>:<rect {...drawingBounds(draw.start,draw.end)} fill={filled?'#2685c0':'none'} stroke="#2685c0"/>}</g>}
   </svg>
  </div>
 </div>;
}
