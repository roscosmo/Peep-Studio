import {TextFields,InkPicker} from "./TextFields";
import {systemTextPath,type FontAsset,type TextSpec} from "./fontAuthoring";
import {MapPlacementBackground} from './MapPlacementBackground';
import {mapBinding} from './mapAuthoring';
import {sceneBackground,type BackgroundMode} from './sceneBackground';
import {PlacementArtworkPicker} from "./PlacementArtworkPicker";
import {Grid2X2} from "lucide-react";
import {bindPlacementNavigation,fitPlacement,placementZoom,placementZoomStep,type PlacementView} from "./placementViewport";
import {useEffect,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {frameURL} from "./VisualWorkspace";
import {objectEntity} from "./gridAuthoring";
import {type DocumentResult,type Scene,type SceneObject,type Point} from "./model";
import {drawingBounds,type PlacementTool,type PlacementRequest} from "./placementAuthoring";

const icon=(name:string)=>`${import.meta.env.BASE_URL}tool-icons/${name}.png`;
const tools=[['select','Select'],['sprite','Sprite'],['text','Text'],['rectangle','Rectangle'],['circle','Oval'],['line','Line']] as const;
export function Artwork({object,urls,frameId}:{object:SceneObject;urls:Record<string,string>;frameId?:string}){
 const {width:w,height:h,kind}=object;
 const textPath=useMemo(()=>kind==='text'?systemTextPath(typeof object.text==='string'?object.text:'{text}',object.scale??1,w,object.alignment):'',[kind,object.text,object.scale,w,object.alignment]);
 const ink=object.defaults.inverted?'white':'black',filled=kind.startsWith('filled_');
 if(kind==='sprite')return urls[frameId??object.defaults.visual_ref??'']?<image href={urls[frameId??object.defaults.visual_ref??'']} width={w} height={h} style={object.defaults.inverted?{filter:"invert(1)"}:undefined}/>:<rect width={w} height={h} fill="#e6eaf0" stroke="#80948b" strokeDasharray="2 1"/>;
 if(kind==='line')return <line x1={.5} x2={w-.5} y1={object.line_direction==='up_right'?h-.5:.5} y2={object.line_direction==='up_right'?.5:h-.5} stroke={ink}/>;
 if(kind.includes('circle')||kind.includes('ellipse'))return <ellipse cx={w/2} cy={h/2} rx={Math.max(.5,(w-1)/2)} ry={Math.max(.5,(h-1)/2)} fill={filled?ink:'none'} stroke={ink}/>;
 if(kind.includes('rect'))return <rect x={.5} y={.5} width={Math.max(0,w-1)} height={Math.max(0,h-1)} fill={filled?ink:'none'} stroke={ink}/>;
 if(kind==='text'){
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges"><path fill={ink} d={textPath}/></svg>;
 }
 return null;
}
export function PlacementWorkspace({fonts,textSpec,setTextSpec,projectKey,readImage,viewBackground,changeViewBackground,focusObject,doc,scene,selected,select,tool,setTool,frameId,setFrame,place,move,remove,busy,inspector,openAssets}:{
 fonts:FontAsset[];textSpec:TextSpec;setTextSpec:(value:TextSpec)=>void;
 projectKey:string;readImage:(path:string)=>Promise<string>;viewBackground?:BackgroundMode;changeViewBackground:(mode:BackgroundMode)=>void;focusObject?:{id:string;token:number}|null;doc:DocumentResult;scene:Scene;selected:string;select:(id:string)=>void;tool:PlacementTool;setTool:(t:PlacementTool)=>void;
 frameId:string;setFrame:(id:string)=>void;place:(request:PlacementRequest)=>void;move:(id:string,p:Point)=>void;remove:()=>void;busy:boolean;inspector:HTMLElement|null;openAssets:()=>void;
}){
 const [view,setView]=useState<PlacementView>({x:0,y:0,zoom:3}),[panning,setPanning]=useState(false);
 const zoom=view.zoom,liveView=useRef(view);
 const [grid,setGrid]=useState(true),[snap,setSnap]=useState(true),[filled,setFilled]=useState(false),[white,setWhite]=useState(false),[animationId,setAnimation]=useState('');
 const background=viewBackground??sceneBackground(scene);
 const seenMap=useRef({sceneId:scene.scene_id,seen:false});if(seenMap.current.sceneId!==scene.scene_id)seenMap.current={sceneId:scene.scene_id,seen:false};if(background==='map')seenMap.current.seen=true;
 const [mapStatus,setMapStatus]=useState('');
 const spacing=snap?8:1;
 const sceneGridPath=useMemo(()=>[...Array.from({length:168/spacing-1},(_,i)=>`M${(i+1)*spacing} 0V144`),...Array.from({length:144/spacing-1},(_,i)=>`M0 ${(i+1)*spacing}H168`)].join(' '),[spacing]);
 const [clock,setClock]=useState(0);
 const [draw,setDraw]=useState<{start:Point;end:Point}|null>(null);
 const [drag,setDrag]=useState<{id:string;start:Point;origin:Point;point:Point}|null>(null);
 const svg=useRef<SVGSVGElement>(null),area=useRef<HTMLDivElement>(null);
 const frames=doc.document.compiled_asset_frames??[],clips=doc.document.animations??[];
 const objects=(scene.objects??[]).filter(o=>!objectEntity(scene,o.object_id));
 const animated=objects.some(o=>o.animation_ref);
 useEffect(()=>{if(!animated)return;const start=performance.now(),timer=window.setInterval(()=>setClock(performance.now()-start),50);return()=>clearInterval(timer);},[animated,scene.scene_id]);
 useEffect(()=>{setDrag(null);setDraw(null);},[scene.scene_id]);
 const urls=useMemo(()=>Object.fromEntries(frames.map(f=>[f.frame_id,frameURL(f)])),[frames]);
 const navigatingEdit=useRef(false);navigatingEdit.current=!!draw||!!drag;
 const changeView=(next:PlacementView)=>{liveView.current=next;setView(next);};
 const fit=()=>{if(area.current)changeView(fitPlacement(area.current.clientWidth,area.current.clientHeight));};
 const zoomTo=(value:number)=>{if(area.current)changeView(placementZoom(liveView.current,value,{x:area.current.clientWidth/2,y:area.current.clientHeight/2}));};
 useEffect(fit,[scene.scene_id]);
 useEffect(()=>{
  const o=objects.find(o=>o.object_id===focusObject?.id);
  if(!o||!area.current)return;
  const z=liveView.current.zoom;
  changeView({zoom:z,x:area.current.clientWidth/2-(o.defaults.x+o.width/2)*z,y:area.current.clientHeight/2-(o.defaults.y+o.height/2)*z});
 },[focusObject]);
 useEffect(()=>bindPlacementNavigation(area.current!,()=>liveView.current,changeView,()=>navigatingEdit.current,setPanning),[scene.scene_id]);
 const point=(e:React.PointerEvent)=>{const b=svg.current!.getBoundingClientRect();return{x:(e.clientX-b.left)*168/b.width,y:(e.clientY-b.top)*144/b.height};};
 const rounded=(p:Point)=>({x:Math.round(p.x/spacing)*spacing,y:Math.round(p.y/spacing)*spacing});
 const bounded=(p:Point)=>({x:Math.max(0,Math.min(167,p.x)),y:Math.max(0,Math.min(143,p.y))});
 const inspectorContent=<fieldset disabled={busy} className="placement-tool-properties"><h2>{tool==='animation'?'Sprite':tools.find(t=>t[0]===tool)?.[1]}</h2>
  {(tool==='sprite'||tool==='animation')&&<PlacementArtworkPicker doc={doc} urls={urls} frameId={frameId} animationId={animationId} chooseFrame={id=>{setAnimation('');setFrame(id);}} chooseAnimation={id=>{setAnimation(id);setFrame('');}} openAssets={openAssets}/>}
  {tool==='text'&&<TextFields value={textSpec} fonts={fonts} change={setTextSpec}/>}
  {tool!=='select'&&<InkPicker white={white} change={setWhite}/>}
  {(tool==='rectangle'||tool==='circle')&&<label className="check-field"><input type="checkbox" checked={filled} onChange={e=>setFilled(e.target.checked)}/>Filled</label>}
 </fieldset>;
 return <div className="placement-workspace">
  {tool!=='select'&&inspector&&createPortal(inspectorContent,inspector)}
  <div className="canvas-options placement-options"><label className="scene-background-control">View background<select aria-label="Scene canvas background" disabled={busy} value={background} onChange={e=>changeViewBackground(e.target.value as BackgroundMode)}><option value="white">White</option><option value="black">Black</option>{(mapBinding(scene)||background==='map')&&<option value="map" disabled={!mapBinding(scene)}>{mapBinding(scene)?'Map':'Map (not attached)'}</option>}</select></label>{background==='map'&&mapStatus&&<span className="placement-background-note" role="status">{mapStatus}</span>}<button aria-label="Grid" title="Grid" aria-pressed={grid} onClick={()=>setGrid(v=>!v)}><Grid2X2 size={17}/></button><label className="check-field"><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/>Snap 8 px</label></div>
  <div className="canvas-zoom" role="group" aria-label="Canvas zoom"><button aria-label="Zoom out" onClick={()=>zoomTo(placementZoomStep(liveView.current.zoom,-1))}>−</button><button title="Reset to 100%" onClick={()=>zoomTo(1)}>{Math.round(zoom*100)}%</button><button aria-label="Zoom in" onClick={()=>zoomTo(placementZoomStep(liveView.current.zoom,1))}>+</button><button onClick={fit}>Fit</button></div>
  <div className={`placement-scroll${panning?' panning':''}`} ref={area}>
   <nav className="palette" aria-label="Placement tools">{tools.map(([t,label])=><button key={t} disabled={busy} title={label} aria-label={label} aria-pressed={tool===t} className={tool===t?'chosen':''} onClick={()=>{setDrag(null);setDraw(null);setTool(t);}}><img src={icon(t)} alt=""/><span>{label}</span></button>)}</nav>
   <svg ref={svg} tabIndex={0} className="device-canvas" data-background={background} aria-label="Scene placement canvas" viewBox="0 0 168 144" style={{width:168*zoom,height:144*zoom,left:view.x,top:view.y,touchAction:'none',background:background==='black'?'#000':'#fff'}} onKeyDown={e=>{if(e.key==='Delete'&&selected){e.preventDefault();e.stopPropagation();remove();}if(e.key==='Escape'){setDraw(null);setDrag(null);}}}
    onPointerDown={e=>{if(busy||e.button!==0)return;e.currentTarget.focus();if(tool==='select'){select('');return;}const start=bounded(rounded(point(e)));if(tool==='sprite'||tool==='animation'){if(!frameId&&!animationId)return;place({tool:animationId?'animation':'sprite',start,end:start,frameId,animationId,white});return;}e.currentTarget.setPointerCapture(e.pointerId);setDraw({start,end:start});}}
    onPointerMove={e=>{if(draw)setDraw({...draw,end:bounded(rounded(point(e)))});if(drag){const p=point(e);setDrag({...drag,point:rounded({x:drag.origin.x+p.x-drag.start.x,y:drag.origin.y+p.y-drag.start.y})});}}}
    onPointerUp={e=>{if(draw&&tool!=='select'){const end=bounded(rounded(point(e)));if(end.x!==draw.start.x||end.y!==draw.start.y)place({tool,start:draw.start,end,filled,white,textSpec});setDraw(null);}if(drag){const p=point(e),end=rounded({x:drag.origin.x+p.x-drag.start.x,y:drag.origin.y+p.y-drag.start.y});if(end.x!==drag.origin.x||end.y!==drag.origin.y)move(drag.id,end);setDrag(null);}}}
    onPointerCancel={()=>{setDrag(null);setDraw(null);}}>
    {background!=='map'&&<rect className="scene-background" width={168} height={144} fill={background==='black'?'#000':'#fff'} pointerEvents="none"/>}
    {seenMap.current.seen&&<svg className="placement-map-layer" key="map-background" width={168} height={144} style={{display:background==='map'?undefined:'none'}}><MapPlacementBackground projectKey={projectKey} readImage={readImage} doc={doc} scene={scene} status={setMapStatus}/></svg>}
    {[...objects].sort((a,b)=>a.z_order-b.z_order).map(o=>{const p=drag?.id===o.object_id?drag.point:o.defaults;const clip=clips.find(c=>c.animation_id===o.animation_ref);let frameId=o.defaults.visual_ref;
     if(clip){const total=clip.frame_duration_ms.reduce((a,b)=>a+b,0);let time=total?clock%total:0;if(clip.loop_policy==='once')time=Math.min(clock,total-1);for(let i=0;i<clip.frame_refs.length;i++){frameId=clip.frame_refs[i];time-=clip.frame_duration_ms[i];if(time<0)break;}}
     return <g key={o.object_id} transform={`translate(${p.x} ${p.y})`} opacity={o.defaults.visible?1:.4} onPointerDown={e=>{if(busy||e.button!==0||!['select','sprite','animation'].includes(tool))return;e.stopPropagation();svg.current!.focus();select(o.object_id);svg.current!.setPointerCapture(e.pointerId);setDrag({id:o.object_id,start:point(e),origin:{x:o.defaults.x,y:o.defaults.y},point:{x:o.defaults.x,y:o.defaults.y}});}}><Artwork object={o} urls={urls} frameId={frameId}/><rect width={o.width} height={o.height} fill="transparent" stroke={selected===o.object_id?'#2685c0':'transparent'} strokeWidth={1/zoom} style={{cursor:tool==='select'?'move':'crosshair'}}/></g>;
    })}
    {grid&&<path d={sceneGridPath} fill="none" stroke="#407da0" strokeOpacity={.28} strokeWidth={1/zoom} pointerEvents="none" aria-hidden="true"/>}
    {draw&&<g pointerEvents="none" opacity={.6}>{tool==='line'?<line x1={draw.start.x} y1={draw.start.y} x2={draw.end.x} y2={draw.end.y} stroke="#2685c0"/>:tool==='circle'?<ellipse cx={(draw.start.x+draw.end.x)/2} cy={(draw.start.y+draw.end.y)/2} rx={Math.abs(draw.end.x-draw.start.x)/2} ry={Math.abs(draw.end.y-draw.start.y)/2} fill={filled?'#2685c0':'none'} stroke="#2685c0"/>:<rect {...drawingBounds(draw.start,draw.end)} fill={filled?'#2685c0':'none'} stroke="#2685c0"/>}</g>}
   </svg>
  </div>
 </div>;
}
