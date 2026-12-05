import {DeleteLabel} from './DeleteLabel';
import type {AssetTags} from './assetTags';
import {InspectorIdentity} from './InspectorIdentity';
import {WorkspaceControl,ZoomControls,ToolIcon} from './WorkspaceControls';
import {useWorkspaceState} from './workspaceMemory';
import type {Preview} from "./preview";
import {liveMapObjects} from "./liveMap";
import {facingArtwork} from "./facingAuthoring";
import {AnimationPreview} from "./AnimationPreview";
import {MapObjectArtwork} from "./MapObjectArtwork";
import {mapSelectionLayer,mapEntryLayer} from './mapSelection';
import {CameraInspector} from "./CameraInspector";
import {MapCameraOverlay} from "./MapCameraOverlay";
import {followCamera,sceneCamera,setCamera} from "./cameraAuthoring";
import {MapTilePicker} from "./MapTilePicker";
import {duplicateEnemy} from './gameplayGroups';
import {MapObjectInspector} from "./MapObjectInspector";
import {gridEntities,setGridPosition} from "./gridAuthoring";
import {createMapObject,deleteMapObjects} from "./mapObjects";
import {mapBinding} from "./mapAuthoring";
import type {ArtworkSource} from "./artworkConversion";
import {frameQueue,prepareMapCanvas,drawNativeMap,paintMapTile} from "./mapViewport";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Map as MapIcon, Camera, Layers, Shield, Grid2X2, ChevronDown, Trash2 } from "lucide-react";
import type { Command, DocumentResult, SpriteAsset, SpriteFrame, Scene } from "./model";
import type { Layout } from "./layout";
import { frameURL } from "./VisualWorkspace";
import { fromBase64, toBase64 } from "./runtime";
import { mapArtworkKey, mapPaintingSheets, resolveMapBrush, addMapSheet, floodCells, lineCells, mapSheet, paintCommands, resizeMap, relativeResource, resourcePath, sheetColumns, sheetCompatible, type MapAsset, type TileCell } from "./mapAuthoring";

export type MapCommit = (build:(doc:DocumentResult)=>Command[]|Promise<Command[]>, layout?:(l:Layout,d:DocumentResult)=>Layout)=>Promise<boolean>;
export type MapView = {x:number;y:number;zoom:number};
export type MapMemory = Record<string,{view?:MapView;sheet?:string;tile?:number;paletteColour?:boolean;gridColour?:string;gridThickness?:number;cameraVisible?:boolean;cameraColour?:string;cameraThickness?:number}>;
const icon=(name:string)=>`${import.meta.env.BASE_URL}tool-icons/${name}.png`;
const image=(url:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Could not read map artwork.'));im.src=url;});
export async function prepareTileSheet(doc:DocumentResult,map:MapAsset,asset:SpriteAsset){
  if(!sheetCompatible(map,asset))throw Error('Sheet frames do not match the map tile size.');
  const columns=sheetColumns(asset),tw=map.snapshot.tilewidth,th=map.snapshot.tileheight;
  const canvas=document.createElement('canvas');canvas.width=columns*tw;canvas.height=Math.ceil(asset.frames.length/columns)*th;
  if(canvas.width*canvas.height>16777216)throw Error('This sheet is too large for map painting.');
  const ctx=canvas.getContext('2d')!;
  for(let i=0;i<asset.frames.length;i++){
    const frame=doc.document.compiled_asset_frames?.find(f=>f.frame_id===asset.frames[i].frame_id);
    if(!frame)throw Error('The sheet has an unavailable frame.');
    ctx.drawImage(await image(frameURL(frame)),i%columns*tw,Math.floor(i/columns)*th);
  }
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not prepare map tiles.')),'image/png'));
  return toBase64(new Uint8Array(await blob.arrayBuffer()));
}

export function MapWorkspace({assetTags={},liveMap,toggleLiveMap,propertyPreview,livePreview,openBehavior,focusCamera,selectCamera,focusToken,focusObject,selectObject,chooseScene,openScene,showInspector,sceneId,doc,names,chosen,choose,inspector,commit,rename,readImage,writeImage,memory,busy,artworkSources}: {
  assetTags?:AssetTags;
  liveMap?:boolean;toggleLiveMap?:()=>void;
  propertyPreview?:Preview|null;
  livePreview?:Preview|null;
  openBehavior?:(id:string,sceneId:string)=>void;focusCamera?:boolean;selectCamera:(sceneId:string)=>void;focusToken?:unknown;focusObject?:string;selectObject?:(id:string,sceneId?:string)=>void;chooseScene:(id:string)=>void;openScene:()=>void;showInspector:()=>void;sceneId?:string;doc:DocumentResult;names:Record<string,string>;chosen:string;choose:(id:string)=>void;inspector:HTMLElement|null;
  commit:MapCommit;rename:(id:string,name:string)=>void;readImage:(path:string)=>Promise<string>;writeImage:(data:string)=>Promise<string>;
  memory:MapMemory;busy:boolean;artworkSources:Record<string,ArtworkSource>;
}){
  const live=!!livePreview;
  const runtimeScene=livePreview?doc.document.scenes.find(s=>s.scene_id===livePreview.scene?.scene_id):undefined;
  const maps=doc.document.map_assets??[],map=live?maps.find(m=>m.asset_id===mapBinding(runtimeScene)?.asset_ref):maps.find(m=>m.asset_id===chosen)??maps[0];
  const mapKey='map:'+(map?.asset_id??chosen)+':';
  const [initialized,setInitialized]=useWorkspaceState(mapKey+'initialized',false);
  const [lastFocus]=useWorkspaceState<{camera?:unknown;object?:unknown}>(mapKey+'focus',()=>({}));
  const [creating,setCreating]=useWorkspaceState(mapKey+'creating',false),[tool,setTool]=useWorkspaceState<'map'|'select'|'paint'|'fill'|'erase'|'object'|'camera'>(mapKey+'tool','select');
  const [pickingCamera,setPickingCamera]=useState(false),[cameraVisible,setCameraVisible]=useWorkspaceState(mapKey+'cameraVisible',true);
  const [cameraColour,setCameraColour]=useWorkspaceState(mapKey+'cameraColour','#24c7db'),[cameraThickness,setCameraThickness]=useWorkspaceState(mapKey+'cameraThickness',2);
  function changeCameraStyle(colour:string,thickness:number){
    setCameraColour(colour);setCameraThickness(thickness);
    if(map)Object.assign(memory[map.asset_id]??={}, {cameraColour:colour,cameraThickness:thickness});
  }
  function showCamera(value:boolean){setCameraVisible(value);if(map)(memory[map.asset_id]??={}).cameraVisible=value;}
  useEffect(()=>{if(lastFocus.camera===focusToken)return;lastFocus.camera=focusToken;if(focusCamera){showCamera(true);setTool('camera');setCreating(false);setSelectedObjects([]);}else if(tool==='camera'){setTool('select');}setPickingCamera(false);},[focusCamera,focusToken]);
  const [layer,setLayer]=useWorkspaceState(mapKey+'layer',1),[hidden,setHidden]=useWorkspaceState<number[]>(mapKey+'hidden',[]),[grid,setGrid]=useWorkspaceState(mapKey+'grid',true);
  useEffect(()=>{if(layer===3&&(tool==='select'||tool==='object'))setTool('paint');else if(layer===4&&['paint','fill','erase'].includes(tool))setTool('select');},[layer,tool]);
  const [objectArtwork,setObjectArtwork]=useWorkspaceState(mapKey+'objectArtwork',true),[objectBoxes,setObjectBoxes]=useWorkspaceState(mapKey+'objectBoxes',true),[objectLabels,setObjectLabels]=useWorkspaceState(mapKey+'objectLabels',true);
  const [objectColour,setObjectColour]=useWorkspaceState(mapKey+'objectColour','#00cfff'),[objectThickness,setObjectThickness]=useWorkspaceState(mapKey+'objectThickness',2);
  const objectOverlay=(name:string,empty=false)=><>{objectBoxes&&<span className={`map-object-bounds ${empty?'empty':''}`} style={{borderColor:objectColour,borderWidth:objectThickness}}/>}{objectBoxes&&objectLabels&&<span className="map-object-label">{name}</span>}</>;
  const [gridColour,setGridColour]=useWorkspaceState(mapKey+'gridColour','#688998'),[gridThickness,setGridThickness]=useWorkspaceState(mapKey+'gridThickness',1);
  function changeGridStyle(colour:string,thickness:number){
    setGridColour(colour);setGridThickness(thickness);
    if(map)Object.assign(memory[map.asset_id]??={}, {gridColour:colour,gridThickness:thickness});
  }
  const attachedScenes=doc.document.scenes.filter(s=>map&&mapBinding(s)?.asset_ref===map.asset_id);
  const objectScene=live?runtimeScene:attachedScenes.find(s=>s.scene_id===sceneId)??(attachedScenes.length===1?attachedScenes[0]:undefined);
  const objects=objectScene?gridEntities(objectScene):[];
  const [duplicateSource,setDuplicateSource]=useState<string|null>(null);
  const [selectedObjects,setSelectedObjects]=useState<string[]>([]);
  const selectedObject=objects.find(o=>o.entity_id===selectedObjects[0]);
  const objectDrag=useRef<{start:{x:number;y:number};positions:{id:string;x:number;y:number}[]}|null>(null);
  const [pendingObjects,setPendingObjects]=useState<{id:string;x:number;y:number}[]|null>(null);
  useEffect(()=>{if(pendingObjects&&pendingObjects.every(p=>objects.some(o=>o.entity_id===p.id&&o.position.x===p.x&&o.position.y===p.y)))setPendingObjects(null);},[objects,pendingObjects]);
  const [objectDelta,setObjectDelta]=useState({x:0,y:0});
  useEffect(()=>{setDuplicateSource(null);setPendingObjects(null);setSelectedObjects([]);objectDrag.current=null;setObjectDelta({x:0,y:0});},[objectScene?.scene_id,map?.asset_id]);
  useEffect(()=>{if(lastFocus.object===focusToken)return;lastFocus.object=focusToken;if(focusObject&&objects.some(o=>o.entity_id===focusObject)){setSelectedObjects([focusObject]);setLayer(4);setTool('select');setHidden(h=>h.filter(n=>n!==4));}},[focusObject,focusToken,sceneId]);
  async function editObjects(make:(s:Scene,d:DocumentResult)=>Command[]){
    if(live)return false;
    return commit(d=>{const scene=d.document.scenes.find(s=>s.scene_id===objectScene?.scene_id&&mapBinding(s)?.asset_ref===map?.asset_id);if(!scene)throw Error("Select the map attached to a Scene to edit its objects.");return make(scene,d);});
  }
  function deleteObjects(){if(!busy&&selectedObjects.length)void editObjects(s=>deleteMapObjects(s,selectedObjects)).then(ok=>{if(ok)setSelectedObjects([]);});}

  const [error,setError]=useState(''),[newName,setNewName]=useWorkspaceState(mapKey+'newName','New map');
  const [size,setSize]=useWorkspaceState(mapKey+'size',{width:32,height:24,tile_width:16,tile_height:16}),[colour,setColour]=useWorkspaceState<'white'|'black'>(mapKey+'colour','white');
  const [sheet,setSheet]=useWorkspaceState(mapKey+'sheet',''),[tile,setTile]=useWorkspaceState(mapKey+'tile',0),[endTile,setEndTile]=useWorkspaceState(mapKey+'endTile',0),[tileZoom,setTileZoom]=useWorkspaceState(mapKey+'tileZoom',2);
  const [sheetFilter,setSheetFilter]=useWorkspaceState(mapKey+'terrainFilter','Terrain');
  const hasTerrain=(doc.document.assets??[]).some(a=>assetTags['artwork:'+a.asset_id]?.includes('Terrain'));
  const mapTagMatches=(id:string)=>sheetFilter==='*'||!hasTerrain||!!assetTags['artwork:'+id]?.includes('Terrain');
  const [paletteColour,setPaletteColour]=useWorkspaceState(mapKey+'paletteColour',false);
  const [view,setView]=useWorkspaceState<MapView>(mapKey+'view',{x:0,y:0,zoom:1}),[images,setImages]=useState<Record<string,HTMLImageElement>>({});
  const liveView=useRef(view);
  const viewQueue=useMemo(()=>frameQueue(requestAnimationFrame,cancelAnimationFrame),[]);
  const mapRaster=useRef<{canvas:HTMLCanvasElement;scratch:HTMLCanvasElement;key:unknown[]}|null>(null);
  const drawQueue=useMemo(()=>frameQueue(requestAnimationFrame,cancelAnimationFrame),[]);
  useEffect(()=>()=>{viewQueue.cancel();drawQueue.cancel();},[viewQueue,drawQueue]);
  const [hover,setHover]=useState<{x:number;y:number}|null>(null),[selection,setSelection]=useWorkspaceState<{x:number;y:number;x2:number;y2:number}|null>(mapKey+'selection',null);
  const [pending,setPending]=useState<{id:number;layer:number;cells:TileCell[]}[]>([]),[draft,setDraft]=useState<TileCell[]>([]);
  const viewport=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),serial=useRef(0);
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  const pinch=useRef<{distance:number;center:{x:number;y:number};view:MapView}|null>(null);
  const gesture=useRef<{kind:'pan'|'paint'|'select';pointer:number;x:number;y:number;origin:MapView;last:{x:number;y:number};cells:Map<string,TileCell>;layer:number}|null>(null);
  useEffect(()=>{if(live){objectDrag.current=null;gesture.current=null;pointers.current.clear();pinch.current=null;setObjectDelta({x:0,y:0});setDraft([]);setHover(null);setSelection(null);setPickingCamera(false);}},[live]);
  const box=useRef({width:800,height:600}),[boundsVersion,resize]=useState(0);
  const basic=sheet.startsWith('@basic:')?sheet.slice(7):null;
  const {asset,tileset}=resolveMapBrush(map,doc.document.assets??[],sheet);
  const [artworkKeys,setArtworkKeys]=useState<{assets:typeof doc.document.assets;frames:typeof doc.document.compiled_asset_frames;keys:Record<string,string>}|null>(null);
  const keys=artworkKeys&&artworkKeys.assets===doc.document.assets&&artworkKeys.frames===doc.document.compiled_asset_frames?artworkKeys.keys:{};
  useEffect(()=>{
    let live=true;
    void Promise.all((doc.document.assets??[]).map(async a=>[a.asset_id,await mapArtworkKey(a,doc.document.compiled_asset_frames??[])] as const))
      .then(entries=>{if(live)setArtworkKeys({assets:doc.document.assets,frames:doc.document.compiled_asset_frames,keys:Object.fromEntries(entries)});})
      .catch(e=>{if(live)setError(String(e.message??e));});
    return()=>{live=false;};
  },[doc.document.assets,doc.document.compiled_asset_frames]);
  const paletteAsset=asset;
  const original=paletteAsset?artworkSources[paletteAsset.asset_id]:undefined;
  const colourCache=useRef(new WeakMap<ArtworkSource,Promise<HTMLImageElement>>());
  const [colourImages,setColourImages]=useState<Record<string,{source:ArtworkSource;asset:SpriteAsset;image:HTMLImageElement}>>({});
  const colourAssets=useMemo(()=>{
    const names=new Set(map?.snapshot.tilesets.map(t=>t.name));
    return (doc.document.assets??[]).filter(a=>a===asset||!!keys[a.asset_id]&&names.has(keys[a.asset_id]));
  },[map?.snapshot.tilesets,doc.document.assets,asset,artworkKeys]);
  useEffect(()=>{
    let live=true;
    if(!paletteColour)return;
    void Promise.all(colourAssets.map(async a=>{
      const source=artworkSources[a.asset_id];if(!source)return null;
      let decoded=colourCache.current.get(source);
      if(!decoded){decoded=image(`data:image/png;base64,${source.source_base64}`);colourCache.current.set(source,decoded);}
      try{return [a.asset_id,{source,asset:a,image:await decoded}] as const;}
      catch{return null;}
    })).then(entries=>{if(live)setColourImages(Object.fromEntries(entries.filter(entry=>entry!==null)));});
    return()=>{live=false;};
  },[paletteColour,colourAssets,artworkSources]);
  const colourSheet=useMemo(()=>{
    if(!original)return null;
    const bytes=fromBase64(original.source_base64.slice(0,32));
    if(bytes.length<24)return null;
    const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    return {url:`data:image/png;base64,${original.source_base64}`,width:header.getUint32(16),height:header.getUint32(20),scale:original.settings.scale};
  },[original]);
  const showColour=paletteColour&&!!colourSheet;
  function displayColour(value:boolean){setPaletteColour(value);if(map)(memory[map.asset_id]??={}).paletteColour=value;}
  const columns=asset?sheetColumns(asset):tileset?.columns??2;
  const frames=doc.document.compiled_asset_frames??[];
  const frameCache=useRef(new Map<string,{frame:SpriteFrame;url:string}>());
  const cachedURLs=useRef<Record<string,string>>({});
  const frameImages=useMemo(()=>{
    let changed=false;const ids=new Set(frames.map(f=>f.frame_id));
    for(const id of frameCache.current.keys())if(!ids.has(id)){frameCache.current.delete(id);changed=true;}
    for(const f of frames){const old=frameCache.current.get(f.frame_id)?.frame;
      if(!old||old.width!==f.width||old.height!==f.height||old.row_stride_bytes!==f.row_stride_bytes||old.opaque!==f.opaque||old.pixels_base64!==f.pixels_base64||old.mask_base64!==f.mask_base64){frameCache.current.set(f.frame_id,{frame:f,url:frameURL(f)});changed=true;}
    }
    if(changed)cachedURLs.current=Object.fromEntries([...frameCache.current].map(([id,v])=>[id,v.url]));
    return cachedURLs.current;
  },[frames]);
  const sheetCount=asset?.frames.length??tileset?.tilecount??0;
  useEffect(()=>{if(tile>=sheetCount||endTile>=sheetCount){setTile(0);setEndTile(0);}},[sheetCount]);
  const stamp=useMemo(()=>{
    const x=Math.min(tile%columns,endTile%columns),y=Math.min(Math.floor(tile/columns),Math.floor(endTile/columns));
    const width=Math.abs(tile%columns-endTile%columns)+1,height=Math.abs(Math.floor(tile/columns)-Math.floor(endTile/columns))+1;
    return {x,y,width,height};
  },[tile,endTile,columns]);
  const creatingNow=creating||!map;
  function rememberView(v:MapView){
    const old=liveView.current;if(old.x===v.x&&old.y===v.y&&old.zoom===v.zoom)return;
    liveView.current=v;
    if(map)(memory[map.asset_id]??={}).view=v;
    viewQueue.schedule(()=>setView(liveView.current));
  }
  function fit(){if(!map)return;if(viewport.current)box.current={width:viewport.current.clientWidth,height:viewport.current.clientHeight};const s=map.snapshot,w=s.width*s.tilewidth,h=s.height*s.tileheight,availableWidth=Math.max(1,box.current.width-124),availableHeight=Math.max(1,box.current.height-104),z=Math.max(.05,Math.min(4,availableWidth/w,availableHeight/h));rememberView({x:100+(availableWidth-w*z)/2,y:80+(availableHeight-h*z)/2,zoom:z});}
  useEffect(()=>{if(!viewport.current)return;const observer=new ResizeObserver(([entry])=>{if(box.current.width===entry.contentRect.width&&box.current.height===entry.contentRect.height)return;box.current={width:entry.contentRect.width,height:entry.contentRect.height};resize(n=>n+1);});observer.observe(viewport.current);return()=>observer.disconnect();},[creatingNow]);
  useEffect(()=>{
    if(!sheet||basic||asset||tileset)return;
    setSheet('');setTile(0);setEndTile(0);setHover(null);setDraft([]);
    if(gesture.current?.kind==='paint')gesture.current=null;
    if(map)Object.assign(memory[map.asset_id]??={}, {sheet:'',tile:0});
  },[sheet,basic,asset,tileset,map?.asset_id]);
  useEffect(()=>{
    if(!map)return;const saved=memory[map.asset_id];if(!initialized)setLayer(mapEntryLayer(Object.fromEntries(map.snapshot.layers.filter(l=>l.type==='tilelayer').map(l=>[l.id,l.data??[]])),objects.length>0));setSheet(saved?.sheet??doc.document.assets?.find(a=>sheetCompatible(map,a))?.asset_id??'@basic:black');setTile(saved?.tile??0);if(!initialized)setEndTile(saved?.tile??0);setInitialized(true);setDraft([]);setPending([]);gesture.current=null;
    viewQueue.cancel();drawQueue.cancel();if(saved?.view){liveView.current=saved.view;setView(saved.view);}else if(initialized){liveView.current=view;(memory[map.asset_id]??={}).view=view;}else fit();
  },[map?.asset_id]);
  useEffect(()=>{if(map&&!memory[map.asset_id]?.view)fit();},[boundsVersion]);
  useEffect(()=>{
    if(!map)return;let live=true;setImages({});
    void Promise.all(map.snapshot.tilesets.map(async t=>{const path=resourcePath(map.source_path,t.image);return [t.image,await image(await readImage(path))] as const;}))
      .then(entries=>{if(live)setImages(Object.fromEntries(entries));}).catch(e=>{if(live)setError(String(e.message??e));});
    return()=>{live=false;};
  },[map?.asset_id,JSON.stringify(map?.snapshot.tilesets)]);
  function zoom(direction:number,at={x:box.current.width/2,y:box.current.height/2}){
    const current=liveView.current;
    const levels=[.0625,.125,...Array.from({length:32},(_,i)=>(i+1)/4)];const z=direction>0?levels.find(z=>z>current.zoom+.001)??8:[...levels].reverse().find(z=>z<current.zoom-.001)??.0625;
    rememberView({x:at.x-(at.x-current.x)*z/current.zoom,y:at.y-(at.y-current.y)*z/current.zoom,zoom:z});
  }
  const zoomHandler=useRef(zoom);zoomHandler.current=zoom;
  useEffect(()=>{
    const el=viewport.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();if(!e.deltaY||creatingNow)return;const r=el.getBoundingClientRect();zoomHandler.current(e.deltaY<0?1:-1,{x:e.clientX-r.left,y:e.clientY-r.top});};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
  },[creatingNow]);
  const layerData=useMemo(()=>{
    const layers=Object.fromEntries((map?.snapshot.layers??[]).filter(l=>l.type==='tilelayer').map(l=>[l.id,[...(l.data??[])]]));
    if(map){for(const p of pending)for(const c of p.cells)if(layers[p.layer])layers[p.layer][c.y*map.snapshot.width+c.x]=c.tile;for(const c of draft)if(layers[layer])layers[layer][c.y*map.snapshot.width+c.x]=c.tile;}return layers;
  },[map,pending,draft,layer]);
  function gid(index:number){
    if(tool==='erase')return 0;
    if(layer===3)return 1;
    if(basic==='transparent')return 0;
    if(basic){const first=map!.snapshot.tilesets.find(t=>t.name==='studio.basic:solid')?.firstgid;const offset=basic==='black'?0:1;return first===undefined?-1-offset:first+offset;}
    return ((asset?mapSheet(map!,asset,keys[asset.asset_id])?.firstgid:tileset?.firstgid)??1000000)+index;
  }
  function paintTile(ctx:CanvasRenderingContext2D,tile:number,x:number,y:number){
    if(!map||!tile)return;if(tile===-1||tile===-2){ctx.fillStyle=tile===-1?'black':'white';ctx.fillRect(x,y,map.snapshot.tilewidth,map.snapshot.tileheight);return;}const s=map.snapshot,t=s.tilesets.find(t=>tile>=t.firstgid&&tile<t.firstgid+t.tilecount);
    if(paletteColour){
      const id=t?Object.keys(keys).find(id=>keys[id]===t.name):tile>=1000000?asset?.asset_id:undefined;
      const entry=id?colourImages[id]:undefined,index=t?tile-t.firstgid:tile-1000000;
      const rect=entry?.asset.frames[index]?.source_rect,scale=entry?.source.settings.scale??1;
      // Source rectangles describe converted pixels; the preserved PNG is unscaled.
      if(entry&&entry.source===artworkSources[id!]&&rect&&scale>0&&rect.width===s.tilewidth&&rect.height===s.tileheight){
        ctx.drawImage(entry.image,rect.x/scale,rect.y/scale,rect.width/scale,rect.height/scale,x,y,s.tilewidth,s.tileheight);return;
      }
    }
    if(!t){if(tile>=1000000&&asset){const url=frameImages[asset.frames[tile-1000000]?.frame_id];const im=brushImages.current[url];if(im)ctx.drawImage(im,x,y,s.tilewidth,s.tileheight);}return;}
    paintMapTile(ctx,s,images,tile,x,y);
  }
  const brushImages=useRef<Record<string,HTMLImageElement>>({});
  useEffect(()=>{let live=true;if(asset)void Promise.all(asset.frames.map(f=>image(frameImages[f.frame_id]).then(im=>{brushImages.current[frameImages[f.frame_id]]=im;}))).then(()=>{if(live)resize(n=>n+1);});return()=>{live=false;};},[asset?.asset_id,frameImages]);
  useEffect(()=>{
    drawQueue.schedule(()=>{
    const c=canvas.current;if(!c||!map||creatingNow)return;const dpr=devicePixelRatio||1;let ctx:CanvasRenderingContext2D;
    const key=[map,layerData,view,images,hidden,grid,gridColour,gridThickness,boundsVersion,dpr,asset,tileset,frameImages,paletteColour,colourImages,artworkSources,artworkKeys];
    if(!mapRaster.current)mapRaster.current={canvas:document.createElement('canvas'),scratch:document.createElement('canvas'),key:[]};
    const raster=mapRaster.current;
    const s=map.snapshot;
    if(key.some((value,i)=>value!==raster.key[i])){
    ctx=prepareMapCanvas(raster.canvas,box.current.width,box.current.height,dpr);ctx.setTransform(dpr*view.zoom,0,0,dpr*view.zoom,dpr*view.x,dpr*view.y);ctx.imageSmoothingEnabled=view.zoom<1;
    const w=s.width*s.tilewidth,h=s.height*s.tileheight;ctx.fillStyle=map.base_colour??'white';ctx.fillRect(0,0,w,h);
    const left=Math.max(0,Math.floor(-view.x/view.zoom/s.tilewidth)),top=Math.max(0,Math.floor(-view.y/view.zoom/s.tileheight));
    const right=Math.min(s.width,Math.ceil((box.current.width-view.x)/view.zoom/s.tilewidth)),bottom=Math.min(s.height,Math.ceil((box.current.height-view.y)/view.zoom/s.tileheight));
    drawNativeMap(ctx,raster.scratch,view,dpr,{left,top,right,bottom},s.tilewidth,s.tileheight,(native,l,t,r,b)=>{
      native.fillStyle=map.base_colour??'white';native.fillRect(l*s.tilewidth,t*s.tileheight,(r-l)*s.tilewidth,(b-t)*s.tileheight);
      for(const layer of s.layers){
        if(layer.type!=='tilelayer'||hidden.includes(layer.id))continue;
        for(let y=t;y<b;y++)for(let x=l;x<r;x++){
          const tile=layerData[layer.id]?.[y*s.width+x]??0;
          if(layer.id===3){if(tile){native.fillStyle='#f2494b66';native.fillRect(x*s.tilewidth,y*s.tileheight,s.tilewidth,s.tileheight);}}
          else paintTile(native,tile,x*s.tilewidth,y*s.tileheight);
        }
      }
    });
    if(grid){ctx.strokeStyle=gridColour;ctx.lineWidth=gridThickness/view.zoom;ctx.beginPath();for(let x=left;x<=right;x++){ctx.moveTo(x*s.tilewidth,top*s.tileheight);ctx.lineTo(x*s.tilewidth,bottom*s.tileheight);}for(let y=top;y<=bottom;y++){ctx.moveTo(left*s.tilewidth,y*s.tileheight);ctx.lineTo(right*s.tilewidth,y*s.tileheight);}ctx.stroke();}
    raster.key=key;
    }
    ctx=prepareMapCanvas(c,box.current.width,box.current.height,dpr);
    ctx.drawImage(raster.canvas,0,0);
    ctx.setTransform(dpr*view.zoom,0,0,dpr*view.zoom,dpr*view.x,dpr*view.y);ctx.imageSmoothingEnabled=view.zoom<1;
    if(hover&&['paint','erase','fill'].includes(tool)&&!hidden.includes(layer)&&(layer===3||tool==='erase'||!!basic||sheetCount>0)){ctx.save();ctx.globalAlpha=.6;const sw=tool==='paint'&&layer!==3?stamp.width:1,sh=tool==='paint'&&layer!==3?stamp.height:1;for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const px=(hover.x+x)*s.tilewidth,py=(hover.y+y)*s.tileheight;if(layer===3){ctx.fillStyle='#f2494b';ctx.fillRect(px,py,s.tilewidth,s.tileheight);}else if(tool!=='erase')paintTile(ctx,gid((stamp.y+y)*columns+stamp.x+x),px,py);}ctx.globalAlpha=1;ctx.strokeStyle=tool==='erase'?'#d33':'#1689bd';ctx.lineWidth=2/view.zoom;ctx.strokeRect(hover.x*s.tilewidth,hover.y*s.tileheight,sw*s.tilewidth,sh*s.tileheight);ctx.restore();}
    if(selection){const x=Math.min(selection.x,selection.x2)*s.tilewidth,y=Math.min(selection.y,selection.y2)*s.tileheight,w=(Math.abs(selection.x-selection.x2)+1)*s.tilewidth,h=(Math.abs(selection.y-selection.y2)+1)*s.tileheight;ctx.save();ctx.fillStyle='rgba(19,139,202,.25)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#14211b';ctx.lineWidth=5/view.zoom;ctx.strokeRect(x,y,w,h);ctx.strokeStyle='#42c7ff';ctx.lineWidth=2.5/view.zoom;ctx.strokeRect(x,y,w,h);ctx.restore();}
    });
  },[map,layerData,view,images,hidden,grid,gridColour,gridThickness,hover,tool,selection,stamp,boundsVersion,creatingNow,layer,asset,tileset,frameImages,drawQueue,paletteColour,colourImages,artworkSources,basic,artworkKeys]);
  async function submit(cells:TileCell[],targetLayer=layer){
    if(!map||!cells.length)return;const id=++serial.current,mapId=map.asset_id,sourceAsset=asset,sourceSheet=tileset;
    setPending(p=>[...p,{id,layer:targetLayer,cells}]);setError('');
    const ok=await commit(async d=>{
      const current=d.document.map_assets?.find(m=>m.asset_id===mapId);if(!current)throw Error('This map is no longer available.');let first=sourceSheet?.firstgid??0;const commands:Command[]=[];
      if(sourceAsset&&cells.some(c=>c.tile>=1000000)){
        const latest=d.document.assets?.find(a=>a.asset_id===sourceAsset.asset_id);
        if(!latest||latest.source_path!==sourceAsset.source_path||JSON.stringify(latest.frames)!==JSON.stringify(sourceAsset.frames))throw Error('The selected sheet changed before this stroke was stored. Select it again.');
        const key=await mapArtworkKey(latest,d.document.compiled_asset_frames??[]);
        let t=mapSheet(current,latest,key);
        if(!t){const path=await writeImage(await prepareTileSheet(d,current,latest));t=addMapSheet(current,latest,path,key);commands.push({kind:'map.tilesets.set',asset_id:mapId,tilesets:[...current.snapshot.tilesets,t]});}first=t.firstgid;
      }
      let solidFirst=current.snapshot.tilesets.find(t=>t.name==='studio.basic:solid')?.firstgid;
      if(cells.some(c=>c.tile===-1||c.tile===-2)&&solidFirst===undefined){
        const w=current.snapshot.tilewidth,h=current.snapshot.tileheight,canvas=document.createElement('canvas');canvas.width=w*2;canvas.height=h;
        const ctx=canvas.getContext('2d')!;ctx.fillStyle='black';ctx.fillRect(0,0,w,h);ctx.fillStyle='white';ctx.fillRect(w,0,w,h);
        const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not prepare solid tiles.')),'image/png'));
        const path=await writeImage(toBase64(new Uint8Array(await blob.arrayBuffer())));
        solidFirst=Math.max(1,...current.snapshot.tilesets.map(t=>t.firstgid+t.tilecount));
        commands.push({kind:'map.tilesets.set',asset_id:mapId,tilesets:[...current.snapshot.tilesets,{name:'studio.basic:solid',firstgid:solidFirst,image:relativeResource(current.source_path,path),imagewidth:w*2,imageheight:h,tilewidth:w,tileheight:h,columns:2,tilecount:2}]});
      }
      commands.push(...paintCommands(mapId,targetLayer,cells.map(c=>({...c,tile:c.tile===-1?solidFirst!:c.tile===-2?solidFirst!+1:c.tile>=1000000?first+c.tile-1000000:c.tile}))));return commands;
    });
    setPending(p=>p.filter(p=>p.id!==id));if(!ok)setError('Stroke was not stored. Your previous map is unchanged.');
  }
  const point=(e:React.PointerEvent)=>{const r=viewport.current!.getBoundingClientRect(),s=map!.snapshot,view=liveView.current;return {x:Math.floor((e.clientX-r.left-view.x)/view.zoom/s.tilewidth),y:Math.floor((e.clientY-r.top-view.y)/view.zoom/s.tileheight)};};
  const inside=(p:{x:number;y:number})=>!!map&&p.x>=0&&p.y>=0&&p.x<map.snapshot.width&&p.y<map.snapshot.height;
  function stroke(p:{x:number;y:number}){const g=gesture.current;if(!g||!map)return;for(const q of lineCells(g.last,p)){const sw=tool==='erase'||layer===3?1:stamp.width,sh=tool==='erase'||layer===3?1:stamp.height;for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const cell={x:q.x+x,y:q.y+y,tile:tool==='erase'?0:gid((stamp.y+y)*columns+stamp.x+x)};if(inside(cell))g.cells.set(`${cell.x},${cell.y}`,cell);}}g.last=p;setDraft([...g.cells.values()]);}
  function eraseSelection(){if(!selection||!map)return;const cells:TileCell[]=[];for(let y=Math.min(selection.y,selection.y2);y<=Math.max(selection.y,selection.y2);y++)for(let x=Math.min(selection.x,selection.x2);x<=Math.max(selection.x,selection.x2);x++)if(inside({x,y}))cells.push({x,y,tile:0});void submit(cells);setSelection(null);}
  function selectSheet(id:string){setSheet(id);setTile(0);setEndTile(0);if(map)Object.assign(memory[map.asset_id]??={}, {sheet:id,tile:0});}
  const inspectorContent=useMemo(()=>creatingNow?<><h2>New map</h2><form onSubmit={e=>{e.preventDefault();let id='';void commit(d=>{let n=1;const used=[...(d.document.map_assets??[]),...(d.document.assets??[])].map(a=>a.asset_id);while(used.includes(`map_${n}`))n++;id=`map_${n}`;if(size.width*size.height*3>1048576)throw Error('Map exceeds the cell limit.');return [{kind:'map.create',asset_id:id,...size,base_colour:colour}];},l=>({...l,mapNames:{...l.mapNames,[id]:newName.trim()}})).then(ok=>{if(ok){choose(id);setCreating(false);setTool('map');}});}}>
    <label>Name<input required maxLength={512} value={newName} onChange={e=>setNewName(e.target.value)}/></label>
    {([['width','Columns'],['height','Rows'],['tile_width','Tile width'],['tile_height','Tile height']] as const).map(([key,label])=><label key={key}>{label}<input type="number" required min={1} max={key.startsWith('tile')?256:65535} value={size[key]} onChange={e=>setSize(s=>({...s,[key]:e.target.valueAsNumber}))}/></label>)}
    <label>Base colour<select value={colour} onChange={e=>setColour(e.target.value as 'white'|'black')}><option>white</option><option>black</option></select></label>
    <button className="primary" disabled={busy||!newName.trim()}>Create map</button></form></>:tool==='map'?<><MapProperties key={map.asset_id} map={map} name={names[map.asset_id]??map.asset_id} rename={name=>rename(map.asset_id,name)} commit={commit}/><button onClick={()=>{setCreating(true);setTool('map');}}>New map</button></>:tool==='paint'||tool==='fill'?<>
    <h2>{layer===3?'Collision':'Map tiles'}</h2>{layer!==3&&<><div className="map-basic-brushes" role="group" aria-label="Basic tiles">{(['black','white','transparent'] as const).map(value=><button type="button" key={value} aria-pressed={basic===value} onClick={()=>selectSheet(`@basic:${value}`)}><span className={`basic-tile-${value}`}/>{value[0].toUpperCase()+value.slice(1)}</button>)}</div><div className="variable-tag-chips" role="group" aria-label="Map artwork filter"><button className="asset-icon-action" aria-pressed={sheetFilter==='Terrain'} onClick={()=>setSheetFilter('Terrain')}><ToolIcon name="terrain"/>Terrain</button><button aria-pressed={sheetFilter==='*'} onClick={()=>setSheetFilter('*')}>All artwork</button></div>{sheetFilter==='Terrain'&&!hasTerrain&&<p className="field-note">Showing all artwork. Tag map artwork Terrain in Assets to narrow this list.</p>}<label>Spritesheet<select value={asset?.asset_id??String(tileset?.firstgid??'')} onChange={e=>selectSheet(e.target.value)}><option value="" disabled>Choose a compatible sheet…</option>
      {doc.document.assets?.filter(a=>a.asset_id===asset?.asset_id||mapTagMatches(a.asset_id)).map(a=><option key={a.asset_id} value={a.asset_id} disabled={!sheetCompatible(map,a)}>{a.display_name??a.asset_id}{!mapTagMatches(a.asset_id)?' · current':''}{sheetCompatible(map,a)?'':` · needs ${map.snapshot.tilewidth} × ${map.snapshot.tileheight}`}</option>)}
      {mapPaintingSheets(map).map(t=><option key={t.firstgid} value={String(t.firstgid)}>{t.name??'White / black'}</option>)}
    </select></label><ZoomControls label="Tile picker zoom" outLabel="Zoom tiles out" inLabel="Zoom tiles in" zoom={tileZoom} out={()=>setTileZoom(z=>Math.max(1,z-1))} inside={()=>setTileZoom(z=>Math.min(8,z+1))} reset={()=>setTileZoom(1)}/>
    {asset&&!colourSheet&&<small>Original colour artwork unavailable</small>}
    <MapTilePicker columns={columns} count={sheetCount} tw={map.snapshot.tilewidth} th={map.snapshot.tileheight} zoom={tileZoom} stamp={stamp} single={tool==='fill'}
      sources={Array.from({length:sheetCount},(_,i)=>{
        const rect=paletteAsset?.frames[i]?.source_rect;
        if(showColour&&colourSheet&&rect)return {url:colourSheet.url,x:rect.x/colourSheet.scale,y:rect.y/colourSheet.scale,width:rect.width/colourSheet.scale,height:rect.height/colourSheet.scale};
        if(asset)return {url:frameImages[asset.frames[i].frame_id]};
        if(tileset&&images[tileset.image])return {url:images[tileset.image].src,x:(tileset.margin??0)+i%columns*(tileset.tilewidth+(tileset.spacing??0)),y:(tileset.margin??0)+Math.floor(i/columns)*(tileset.tileheight+(tileset.spacing??0)),width:tileset.tilewidth,height:tileset.tileheight};
        return {url:''};
      })}
      select={(i,extend)=>{if(!extend)setTile(i);setEndTile(i);if(!extend)(memory[map.asset_id]??={}).tile=i;}}/>
    </>}
  </>:<><h2>{tool==='erase'?'Erase tiles':'Selection'}</h2>{tool==='select'&&<button disabled={!selection} onClick={eraseSelection}><DeleteLabel icon="terrain">Delete selected tiles</DeleteLabel></button>}</>,[creatingNow,map,names,doc,tool,layer,newName,size,colour,busy,commit,choose,rename,asset,tileset,sheetCount,columns,frameImages,images,tileZoom,stamp,tile,selection,memory,showColour,colourSheet,paletteAsset,basic,sheetFilter,assetTags]);
  return <section className={`map-workspace ${pickingCamera?"picking-camera":""}`}>
    {inspector&&createPortal(live?<><h2>Live map</h2><p>{runtimeScene?.display_name}</p></>:tool==='camera'?objectScene?<CameraInspector scene={objectScene} busy={busy} picking={pickingCamera} pick={()=>{setPickingCamera(v=>!v);setHidden(h=>h.filter(n=>n!==4));}} edit={make=>{void editObjects(make);}}/>:<><h2>Camera</h2><p>Select a Scene with an attached map.</p><select aria-label="Camera Scene" value="" onChange={e=>selectCamera(e.target.value)}><option value="">Choose Scene…</option>{attachedScenes.map(s=><option key={s.scene_id} value={s.scene_id}>{s.display_name}</option>)}</select></>:layer===4&&tool!=='map'?<>
      <label>Scene<select aria-label="Object Scene" value={objectScene?.scene_id??''} onChange={e=>chooseScene(e.target.value)}><option value="" disabled>Choose Scene…</option>{attachedScenes.map(s=><option key={s.scene_id} value={s.scene_id}>{s.display_name}</option>)}</select></label>
      {!attachedScenes.length?<><p>This map is not attached to a Scene.</p><button onClick={openScene}>Open Scene properties</button></>:!objectScene?<p>Choose which Scene's objects to edit.</p>:selectedObject?<><MapObjectInspector preview={propertyPreview} duplicate={()=>{setDuplicateSource(selectedObject.entity_id);setTool('object');}} doc={doc} scene={objectScene} object={selectedObject} busy={busy} openBehavior={id=>openBehavior?.(id,objectScene.scene_id)} edit={make=>{void editObjects(make);}}/>{selectedObjects.length>1&&<button onClick={deleteObjects}><DeleteLabel icon="object">Delete {selectedObjects.length} selected objects</DeleteLabel></button>}</>:<h2>Objects</h2>}{duplicateSource&&<div role="status"><p>Place duplicate on the map.</p><button onClick={()=>{setDuplicateSource(null);setTool('select');}}>Cancel duplicate</button></div>}
    </>:inspectorContent,inspector)}
    {live&&!map&&<div role="status">No map in the current Scene.</div>}
    {error&&<div role="alert" className="map-error">{error}<button onClick={()=>setError('')}>Dismiss</button></div>}
    <div className="map-stage" ref={viewport} tabIndex={0} onKeyDown={e=>{if(live)return;if(e.key==='Delete'&&tool==='select'){e.preventDefault();e.stopPropagation();if(layer===4)deleteObjects();else eraseSelection();}if(e.key==='Escape'){setDuplicateSource(null);setPickingCamera(false);e.stopPropagation();objectDrag.current=null;setObjectDelta({x:0,y:0});gesture.current=null;setDraft([]);setSelection(null);}}}
      onPointerDown={e=>{if(!map||creatingNow||!(e.target instanceof HTMLCanvasElement)&&!(e.button===1&&(e.target as Element).closest(".map-object, .map-camera")))return;e.currentTarget.focus({preventScroll:true});
        if(e.pointerType==='touch'){
          pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
          if(pointers.current.size===2){const [a,b]=[...pointers.current.values()],r=e.currentTarget.getBoundingClientRect();pinch.current={distance:Math.hypot(a.x-b.x,a.y-b.y),center:{x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top},view:liveView.current};gesture.current=null;setDraft([]);e.currentTarget.setPointerCapture(e.pointerId);return;}
        }
        const p=point(e);if(e.button===1||(e.button===0&&(live||tool==='select'&&!inside(p)))){e.preventDefault();gesture.current={kind:'pan',pointer:e.pointerId,x:e.clientX,y:e.clientY,origin:liveView.current,last:p,cells:new Map(),layer};}else if(e.button===0&&inside(p)){
        if(tool==='object'){
          if(duplicateSource&&objectScene&&!busy){void editObjects(s=>duplicateEnemy(s,duplicateSource,p)).then(ok=>{if(ok){setDuplicateSource(null);setTool('select');}});return;}
          if(!busy&&objectScene){let id='';void editObjects(s=>{const made=createMapObject(s,p);id=made.id;return made.commands;}).then(ok=>{if(ok){setSelectedObjects([id]);selectObject?.(id,objectScene?.scene_id);setLayer(4);setTool('select');}});}return;
        }
        if(tool!=='select'&&(hidden.includes(layer)||(layer!==3&&layer!==4&&tool!=='erase'&&!basic&&!sheetCount)))return;
        if(layer===4&&tool!=='select')return;
        if(tool==='fill'){void submit(floodCells(layerData[layer],map.snapshot.width,map.snapshot.height,p.x,p.y,layer===3?1:gid(tile)));return;}
        if(tool==='paint'||tool==='erase'){gesture.current={kind:'paint',pointer:e.pointerId,x:e.clientX,y:e.clientY,origin:liveView.current,last:p,cells:new Map(),layer};stroke(p);}else if(tool==='select'){const selectedLayer=mapSelectionLayer(layerData,hidden,p.y*map.snapshot.width+p.x,layer);setLayer(selectedLayer);setSelectedObjects([]);setSelection({x:p.x,y:p.y,x2:p.x,y2:p.y});gesture.current={kind:'select',pointer:e.pointerId,x:e.clientX,y:e.clientY,origin:liveView.current,last:p,cells:new Map(),layer:selectedLayer};}else return;
      }else return;e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={e=>{if(!map||creatingNow)return;
        if(objectDrag.current){const p=point(e),start=objectDrag.current.start;setObjectDelta({x:p.x-start.x,y:p.y-start.y});return;}
        if(pointers.current.has(e.pointerId))pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(pinch.current&&pointers.current.size===2){const [a,b]=[...pointers.current.values()],r=e.currentTarget.getBoundingClientRect(),start=pinch.current;const raw=Math.max(.0625,Math.min(8,start.view.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,start.distance))),z=raw;rememberView({x:(a.x+b.x)/2-r.left-(start.center.x-start.view.x)*z/start.view.zoom,y:(a.y+b.y)/2-r.top-(start.center.y-start.view.y)*z/start.view.zoom,zoom:z});return;}
        const p=point(e);const nextHover=!live&&inside(p)&&["paint","erase","fill"].includes(tool)?p:null;setHover(old=>old?.x===nextHover?.x&&old?.y===nextHover?.y?old:nextHover);const g=gesture.current;if(!g)return;if(g.kind==='pan')rememberView({...liveView.current,x:g.origin.x+e.clientX-g.x,y:g.origin.y+e.clientY-g.y});else if(g.kind==='paint'&&inside(p))stroke(p);else if(g.kind==='select'&&inside(p))setSelection(s=>s?{...s,x2:p.x,y2:p.y}:s);}}
      onPointerUp={e=>{
        if(objectDrag.current){const drag=objectDrag.current,p=point(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;objectDrag.current=null;setObjectDelta({x:0,y:0});if(dx||dy){const positions=drag.positions.map(o=>({id:o.id,x:o.x+dx,y:o.y+dy}));setPendingObjects(positions);void editObjects(s=>positions.map(o=>setGridPosition(s,o.id,{x:o.x,y:o.y}))).then(ok=>{if(!ok)setPendingObjects(current=>current===positions?null:current);},()=>setPendingObjects(current=>current===positions?null:current));}if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);return;}
        if(gesture.current?.layer===4&&gesture.current?.kind==='select'&&selection){const end=point(e);setSelectedObjects(objects.filter(o=>o.position.x>=Math.min(selection.x,end.x)&&o.position.x<=Math.max(selection.x,end.x)&&o.position.y>=Math.min(selection.y,end.y)&&o.position.y<=Math.max(selection.y,end.y)).map(o=>o.entity_id));setSelection(null);}
        pointers.current.delete(e.pointerId);if(pinch.current){if(pointers.current.size<2)pinch.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);return;}const g=gesture.current;gesture.current=null;if(g?.kind==='paint'){const cells=[...g.cells.values()];setDraft([]);void submit(cells,g.layer);}if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
      onPointerCancel={()=>{objectDrag.current=null;setObjectDelta({x:0,y:0});gesture.current=null;pointers.current.clear();pinch.current=null;setDraft([]);}} onPointerLeave={()=>setHover(null)}>
      {!creatingNow&&<canvas ref={canvas} aria-label="Map painting canvas"/>}
      {!creatingNow&&<>
        <WorkspaceControl side="zoom"><ZoomControls zoom={view.zoom} out={()=>zoom(-1)} inside={()=>zoom(1)} reset={()=>{const x=box.current.width/2,y=box.current.height/2;rememberView({x:x-(x-view.x)/view.zoom,y:y-(y-view.y)/view.zoom,zoom:1});}} fit={fit}/></WorkspaceControl>
        {!live&&objectScene&&!hidden.includes(4)&&objects.map(o=>{
          const visual=objectScene.objects.find(v=>v.object_id===(o.visual_ref??o.visual_bindings?.[0]?.object_ref)),directional=facingArtwork(objectScene,o),animationId=directional?directional.animation_ref:visual?.animation_ref,frame=frames.find(f=>f.frame_id===(directional?.visual_ref??visual?.defaults.visual_ref));
          const position=pendingObjects?.find(p=>p.id===o.entity_id)??o.position;
          const delta=objectDrag.current?.positions.some(p=>p.id===o.entity_id)?objectDelta:{x:0,y:0};
          return <button key={o.entity_id} className={`map-object ${selectedObjects.includes(o.entity_id)?'selected':''}`} aria-label={o.display_name}
            style={{left:view.x+(position.x+delta.x)*map.snapshot.tilewidth*view.zoom,top:view.y+(position.y+delta.y)*map.snapshot.tileheight*view.zoom,width:(frame?.width??visual?.width??map.snapshot.tilewidth)*view.zoom,height:(frame?.height??visual?.height??map.snapshot.tileheight)*view.zoom,pointerEvents:tool==='select'||pickingCamera?'auto':'none'}}
            onPointerDown={e=>{if(e.button!==0||busy||pendingObjects)return;e.preventDefault();e.stopPropagation();if(pickingCamera){void editObjects(s=>[setCamera(s,followCamera(s,o.entity_id))]).then(ok=>{if(ok)setPickingCamera(false);});return;}setLayer(4);setSelection(null);showInspector();viewport.current?.focus({preventScroll:true});const ids=selectedObjects.includes(o.entity_id)?selectedObjects:e.shiftKey?[...selectedObjects,o.entity_id]:[o.entity_id];setSelectedObjects(ids);if(ids.length===1)selectObject?.(o.entity_id,objectScene?.scene_id);objectDrag.current={start:point(e),positions:objects.filter(o=>ids.includes(o.entity_id)).map(o=>({id:o.entity_id,...o.position}))};viewport.current?.setPointerCapture(e.pointerId);}}>
            {objectArtwork&&(animationId&&doc.document.animations?.some(a=>a.animation_id===animationId)?<AnimationPreview clip={doc.document.animations.find(a=>a.animation_id===animationId)!} doc={doc} sources={artworkSources} colour={paletteColour}/>:frame?<MapObjectArtwork frame={frame} asset={doc.document.assets?.find(a=>a.asset_id===frame.asset_id)} source={artworkSources[frame.asset_id]} colour={paletteColour} ditherURL={frameImages[frame.frame_id]}/>:null)}
            {objectOverlay(o.display_name,!frame&&!animationId)}
          </button>;
        })}
        {livePreview&&objectScene&&!hidden.includes(4)&&liveMapObjects(objectScene,livePreview).map(o=>{
          const frame=frames.find(f=>f.frame_id===o.frameId);if(!frame)return null;
          return <div key={o.id} className="map-object" aria-label={o.name} style={{position:"absolute",left:view.x+o.x*view.zoom,top:view.y+o.y*view.zoom,width:o.width*view.zoom,height:o.height*view.zoom,pointerEvents:"none",filter:o.inverted?"invert(1)":undefined}}>{objectArtwork&&<MapObjectArtwork frame={frame} asset={doc.document.assets?.find(a=>a.asset_id===frame.asset_id)} source={artworkSources[frame.asset_id]} colour={paletteColour} ditherURL={frameImages[frame.frame_id]}/>}{objectOverlay(o.name)}</div>;
        })}
        {cameraVisible&&objectScene&&<MapCameraOverlay colour={cameraColour} thickness={cameraThickness} select={live?undefined:()=>{setTool("camera");setPickingCamera(false);setSelectedObjects([]);showInspector();selectCamera(objectScene.scene_id);}} runtimeFrame={livePreview?.world?.camera?{...livePreview.world.camera,width:168,height:144}:undefined} editable={!live&&tool==='camera'} scene={objectScene} map={map} view={view} busy={busy} picking={pickingCamera} move={position=>editObjects(s=>[setCamera(s,{mode:"manual",position,clamp:sceneCamera(s)?.clamp!==false})])}/>}
        <WorkspaceControl side="view"><div className="canvas-options map-options">
          {toggleLiveMap&&<button className="workspace-tool" aria-label="Live map" title="Show live emulator positions" aria-pressed={!!liveMap} disabled={!propertyPreview} onClick={toggleLiveMap}><img className="view-tool-icon" src={icon("map_live")} alt=""/></button>}
          <div className="map-display-controls" role="group" aria-label="Map artwork display"><button className="workspace-tool" aria-label="Colour artwork" title={paletteColour?'Colour view · switch to dither':'Dither view · switch to colour'} aria-pressed={paletteColour} onClick={()=>displayColour(!paletteColour)}><img className="view-tool-icon" src={icon(paletteColour?'colour':'dither')} alt=""/></button></div>
          <div className="map-grid-controls workspace-tool-group" onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>
            <button className="workspace-tool" aria-label="Camera" aria-pressed={tool==='camera'} disabled={!objectScene} title="Camera properties" onClick={()=>{setTool('camera');showCamera(true);setPickingCamera(false);setSelectedObjects([]);showInspector();if(objectScene)selectCamera(objectScene.scene_id);}}><img className="view-tool-icon view-tool-camera" src={icon("camera")} alt=""/></button><button className="workspace-tool workspace-visibility map-visibility" aria-label={cameraVisible?'Hide camera':'Show camera'} title={cameraVisible?'Hide camera':'Show camera'} aria-pressed={cameraVisible} onClick={()=>showCamera(!cameraVisible)}><img className="map-layer-visibility-icon" src={icon(cameraVisible?'visible':'visible-not')} alt=""/></button>
            <details className="map-grid-settings" onKeyDown={e=>{if(e.key==='Escape'){setDuplicateSource(null);setPickingCamera(false);e.stopPropagation();e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))e.currentTarget.open=false;}}>
              <summary className="workspace-tool workspace-chevron" aria-label="Camera appearance" title="Camera appearance"><ChevronDown size={16}/></summary>
              <div className="map-grid-dropdown">
                <div className="grid-colour-swatches" role="group" aria-label="Camera colour presets">
                    {([['Black','#000000'],['White','#ffffff'],['Grey','#688998'],['Yellow','#ffd83d'],['Cyan','#00cfff'],['Magenta','#ff4dc4'],['Red','#ff4545'],['Green','#36d66b']] as const).map(([name,value])=><button type="button" key={value} aria-label={`${name} camera`} title={name} aria-pressed={cameraColour.toLowerCase()===value} onClick={()=>changeCameraStyle(value,cameraThickness)}><span style={{backgroundColor:value}}/></button>)}
                  </div>
                  <label>Custom colour<input aria-label="Custom camera colour" type="color" value={cameraColour} onChange={e=>changeCameraStyle(e.target.value,cameraThickness)}/></label>
                <label className="grid-thickness-slider"><span>Thickness <output>{cameraThickness} px</output></span><input aria-label="Camera thickness" aria-valuetext={`${cameraThickness} pixels`} type="range" min="1" max="4" step="1" value={cameraThickness} onChange={e=>changeCameraStyle(cameraColour,Number(e.target.value))}/></label>
              </div>
            </details>
          </div>
          <div className="map-grid-controls workspace-tool-group object-box-controls" role="group" aria-label="Object box controls">
        <details className="map-grid-settings object-display-settings" onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.stopPropagation();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))e.currentTarget.open=false;}}>
          <summary className="workspace-tool" aria-label="Object boxes" title="Object box settings"><ToolIcon name="object_boxes"/></summary>
          <div className="map-grid-dropdown object-view-settings">
            <label><input type="checkbox" checked={objectArtwork} onChange={e=>setObjectArtwork(e.target.checked)}/>Artwork</label>
            <label><input type="checkbox" checked={objectLabels} onChange={e=>setObjectLabels(e.target.checked)}/>Labels</label>
            <label>Box colour<input aria-label="Object box colour" type="color" value={objectColour} onChange={e=>setObjectColour(e.target.value)}/></label>
            <label className="grid-thickness-slider"><span>Thickness <output>{objectThickness} px</output></span><input aria-label="Object box thickness" type="range" min="1" max="4" step="1" value={objectThickness} onChange={e=>setObjectThickness(Number(e.target.value))}/></label>
          </div>
        </details>
            <button className="workspace-tool workspace-visibility map-visibility" aria-label={objectBoxes?'Hide object boxes':'Show object boxes'} title={objectBoxes?'Hide object boxes':'Show object boxes'} aria-pressed={objectBoxes} onClick={()=>setObjectBoxes(v=>!v)}><img className="map-layer-visibility-icon" src={icon(objectBoxes?'visible':'visible-not')} alt=""/></button>
          </div>
          <div className="map-grid-controls workspace-tool-group" onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>
            <button className="workspace-tool" aria-label="Grid" aria-pressed={grid} title="Grid" onClick={()=>setGrid(v=>!v)}><img className="view-tool-icon view-tool-grid" src={icon("grid")} alt=""/></button>
            <details className="map-grid-settings" onKeyDown={e=>{if(e.key==='Escape'){setDuplicateSource(null);setPickingCamera(false);e.stopPropagation();e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))e.currentTarget.open=false;}}>
              <summary className="workspace-tool workspace-chevron" aria-label="Grid appearance" title="Grid appearance"><ChevronDown size={16}/></summary>
              <div className="map-grid-dropdown">
                <div className="grid-colour-swatches" role="group" aria-label="Grid colour presets">
                    {([['Black','#000000'],['White','#ffffff'],['Grey','#688998'],['Yellow','#ffd83d'],['Cyan','#00cfff'],['Magenta','#ff4dc4'],['Red','#ff4545'],['Green','#36d66b']] as const).map(([name,value])=><button type="button" key={value} aria-label={`${name} grid`} title={name} aria-pressed={gridColour.toLowerCase()===value} onClick={()=>changeGridStyle(value,gridThickness)}><span style={{backgroundColor:value}}/></button>)}
                  </div>
                  <label>Custom colour<input aria-label="Custom grid colour" type="color" value={gridColour} onChange={e=>changeGridStyle(e.target.value,gridThickness)}/></label>
                <label className="grid-thickness-slider"><span>Thickness <output>{gridThickness} px</output></span><input aria-label="Grid thickness" aria-valuetext={`${gridThickness} pixels`} type="range" min="1" max="4" step="1" value={gridThickness} onChange={e=>changeGridStyle(gridColour,Number(e.target.value))}/></label>
              </div>
            </details>
          </div>

        </div></WorkspaceControl>
      </>}

      <WorkspaceControl><button className="workspace-tool" aria-label="Map properties" title="Map properties" aria-pressed={tool==='map'} onClick={()=>{showInspector();setTool('map');}}><ToolIcon name="map"/></button><select className="map-layer-compact" aria-label="Map editing layer" value={layer} onChange={e=>{const id=Number(e.target.value);setLayer(id);setSelection(null);setTool(id===3?'paint':'select');}}><option value={1}>BG1</option><option value={2}>BG2</option><option value={3}>Collision</option><option value={4}>Objects</option></select>
      <div className="map-layer-controls">{[[1,'BG1'],[2,'BG2'],[3,'Collision'],[4,'Objects']].map(([id,label])=><div key={id} className={`workspace-tool-group${layer===id?' active':''}`}>
        <button className="workspace-tool" title={String(label)} aria-label={String(label)} aria-pressed={layer===id} onClick={()=>{setLayer(Number(id));setSelection(null);setTool(Number(id)===3?'paint':'select');}}><img className="view-tool-icon" src={icon(id===3?'collisions':id===4?'object':`layer_${id}`)} alt=""/><span className="sr-only">{label}</span></button>
        <button className="workspace-tool workspace-visibility map-visibility" aria-pressed={!hidden.includes(Number(id))} title={`${hidden.includes(Number(id))?'Show':'Hide'} ${label}`} aria-label={`${hidden.includes(Number(id))?'Show':'Hide'} ${label}`} onClick={()=>setHidden(h=>h.includes(Number(id))?h.filter(n=>n!==id):[...h,Number(id)])}><img className="map-layer-visibility-icon" src={icon(hidden.includes(Number(id))?'visible-not':'visible')} alt=""/></button>

      </div>)}</div></WorkspaceControl>
      <nav className="palette map-palette" aria-label="Map tools">{(layer===4?(['select','object'] as const):layer===3?(['paint','fill','erase'] as const):(['select','paint','fill','erase'] as const)).map(t=><button key={t} aria-label={t==='select'?'Select':t==='paint'?'Paint tile':t==='fill'?'Paint bucket':t==='object'?'Objects':'Erase tile'} aria-pressed={tool===t} className={tool===t?'active':''} disabled={live||creatingNow} onClick={()=>{showInspector();setDuplicateSource(null);setTool(t);setPickingCamera(false);setSelection(null);if(t==='object'){setLayer(4);setSelectedObjects([]);}else if(['paint','fill','erase'].includes(t)&&layer===4)setLayer(1);}}><img src={icon(t==='select'?'map-select':t)} alt=""/></button>)}</nav>
    </div>
  </section>;
}
function MapProperties({map,name,rename,commit}:{map:MapAsset;name:string;rename:(v:string)=>void;commit:MapCommit}){
  const [label,setLabel]=useState(name),[width,setWidth]=useState(map.snapshot.width),[height,setHeight]=useState(map.snapshot.height);
  useEffect(()=>setLabel(name),[name]);useEffect(()=>{setWidth(map.snapshot.width);setHeight(map.snapshot.height);},[map.snapshot.width,map.snapshot.height]);
  return <><InspectorIdentity icon="map" kind="Map"><input aria-label="Map name" value={label} maxLength={512} onChange={e=>setLabel(e.target.value)} onBlur={()=>label.trim()&&label.trim()!==name&&rename(label.trim())} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></InspectorIdentity>
    <label>Base colour<select value={map.base_colour??'white'} onChange={e=>{const base_colour=e.target.value;void commit(()=>[{kind:'map.base_colour.set',asset_id:map.asset_id,base_colour}]);}}><option>white</option><option>black</option></select></label>
    <form onSubmit={e=>{e.preventDefault();void commit(d=>[resizeMap(d.document.map_assets!.find(m=>m.asset_id===map.asset_id)!,width,height)]);}}>
      <div className="field-pair"><label>Columns<input type="number" min={1} max={65535} required value={width} onChange={e=>setWidth(e.target.valueAsNumber)}/></label><label>Rows<input type="number" min={1} max={65535} required value={height} onChange={e=>setHeight(e.target.valueAsNumber)}/></label></div>
      <button disabled={width===map.snapshot.width&&height===map.snapshot.height}>Resize map</button>
    </form><p className="muted">{map.snapshot.tilewidth} × {map.snapshot.tileheight} pixel tiles · shared map asset</p></>;
}
