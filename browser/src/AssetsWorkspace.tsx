import {AssetTagEditor,AssetTagTools,assetMatches,type AssetTags} from './assetTags';
import {InspectorIdentity} from './InspectorIdentity';
import {WorkspaceControl,ZoomControls,ToolIcon,WorkspaceSeparator} from './WorkspaceControls';
import {AnimationCellSelection} from './AnimationCellSelection';
import {artworkCategories,artworkCategory,type ArtworkCategory} from './artworkCategories';
import {useWorkspaceState} from './workspaceMemory';
import {FontWorkspace} from "./FontWorkspace";
import type {FontAsset} from "./fontAuthoring";
import {spriteName,renameSprite} from "./spriteNames";
import {AudioWorkspace} from "./AudioWorkspace";
import {MapObjectArtwork} from "./MapObjectArtwork";
import {AnimationEditor} from "./AnimationEditor";
import {AnimationPreview} from "./AnimationPreview";
import {newAnimation,animationCommand} from "./animationAuthoring";
import {createPortal} from "react-dom";
import {fromBase64} from "./runtime";
import type {ArtworkSource} from "./artworkConversion";
import {ArtworkImport,type PreparedArtwork} from "./ArtworkImport";
import { sheetZoomStep } from "./ImportSheetViewport";
import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import type { DocumentResult,Command } from "./model";
import { frameURL } from "./VisualWorkspace";
import { rectangularFrames, type SheetSlice } from "./visualAuthoring";

type ImportDraft = { file: File; image: string; width: number; height: number; assetId?:string; initial?:ArtworkSource };
export function AssetsWorkspace({assetTags={},changeAssetTags=()=>{},fonts,importFont,renameFont,removeFont,placeText,readSound,importSound,animationId,selectAnimation,edit,doc, selected, select, importPNG, busy,createCellAnimation,artworkSources,inspector,selectedSheet,selectSheet,renameSheet,deleteSheet}: {
  assetTags?:AssetTags;changeAssetTags?:(changes:AssetTags)=>void;
  fonts:FontAsset[];importFont:(file:File)=>Promise<void>;renameFont:(id:string,name:string)=>void;removeFont:(id:string)=>void;placeText:(id:string)=>void;
  readSound:(path:string)=>Promise<string>;
  importSound:(name:string,wav:Uint8Array,done:()=>void)=>void;
  animationId:string;selectAnimation:(id:string)=>void;
  edit:(commands:Command[],after?:()=>void)=>void;
  inspector:HTMLElement|null; selectedSheet:string; selectSheet:(id:string)=>void; renameSheet:(id:string,name:string)=>void; deleteSheet:()=>void;
  doc: DocumentResult; selected: string; select: (id: string) => void;
  importPNG: (file: File, slice: SheetSlice, imported: () => void, prepared: PreparedArtwork, existingId?:string) => void;
  artworkSources:Record<string,ArtworkSource>;
  createCellAnimation:(ids:string[],columns:number,rows:number,after:(id:string)=>void)=>void;
  busy: boolean;
}) {
  const [tab,setTab]=useWorkspaceState('assets:'+'tab',"sprites");
  const tabs=<nav className="asset-tabs" aria-label="Asset type">{[['sprites','Artwork','artwork'],['animations','Animations','animation'],['fonts','Fonts','fonts'],['audio','Audio','audio']].map(([id,label,icon])=><button className="workspace-tool" key={id} aria-label={label} title={label} aria-pressed={tab===id} onClick={()=>setTab(id)}><img className="view-tool-icon" src={`${import.meta.env.BASE_URL}tool-icons/${icon}.png`} alt=""/></button>)}</nav>;
  const animation=doc.document.animations?.find(a=>a.animation_id===animationId);
  useEffect(()=>{if(animationId)setTab("animations");},[animationId]);
  const file = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useWorkspaceState<ImportDraft | null>('assets:draft',null);
  const [colour,setColour]=useWorkspaceState('assets:'+'colour',false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useWorkspaceState('assets:zoom',2);
  const [group, setGroup] = useWorkspaceState<string[]>('assets:group',[]);
  const anchor = useRef<string | null>(null);
  const frames = doc.document.compiled_asset_frames ?? [];
  const assets = doc.document.assets ?? [];
  const [category,setCategory]=useWorkspaceState<ArtworkCategory>('assets:category','sheets');
  const categories=useMemo(()=>{const compiled=new Map(frames.map(frame=>[frame.frame_id,frame]));return new Map(assets.map(asset=>[asset.asset_id,artworkCategory(asset,compiled)]));},[assets,frames]);
  const [tagQuery,setTagQuery]=useWorkspaceState('assets:tagQuery',''),[tagFilters,setTagFilters]=useWorkspaceState<string[]>('assets:tagFilters',[]),[tagAll,setTagAll]=useWorkspaceState('assets:tagAll',false);
  const tagItems=tab==='fonts'?fonts.map(f=>({key:'font:'+f.id,name:f.name})):tab==='audio'?(doc.document.audio_cues??[]).map(c=>({key:'audio:'+c.cue_id,name:c.display_name??c.cue_id})):tab==='animations'?(doc.document.animations??[]).map(a=>({key:'animation:'+a.animation_id,name:a.display_name??a.animation_id})):assets.filter(a=>categories.get(a.asset_id)===category).map(a=>({key:'artwork:'+a.asset_id,name:a.display_name??a.asset_id}));
  const matchesTag=(key:string,name:string)=>assetMatches({key,name},assetTags,tagQuery,tagFilters,tagAll);
  const tagEditor=(key:string)=><AssetTagEditor keys={[key]} tags={assetTags} change={changeAssetTags} busy={busy}/>;
  const visibleAssets=assets.filter(asset=>categories.get(asset.asset_id)===category&&matchesTag('artwork:'+asset.asset_id,asset.display_name??asset.asset_id));
  const browser=<><div className="asset-full-types">{tabs}</div><select className="asset-browser-compact" aria-label="Asset browser" value={tab==='sprites'?category:tab} onChange={e=>{const value=e.target.value;if(['sheets','sprites','screen'].includes(value)){setTab('sprites');setCategory(value as ArtworkCategory);}else setTab(value);}}><option value="sheets">Sprite sheets</option><option value="sprites">Sprites</option><option value="screen">Screen artwork</option><option value="animations">Animations</option><option value="fonts">Fonts</option><option value="audio">Audio</option></select>{tab==='sprites'&&!draft&&<div className={`asset-context-controls asset-subtools${category==='sheets'?' has-filter':''}`}><WorkspaceSeparator/><nav className="artwork-category-tabs asset-kind-buttons" aria-label="Artwork category">{artworkCategories.map(item=><button className="workspace-tool" key={item.id} aria-label={item.label} title={item.label} aria-pressed={category===item.id} onClick={()=>setCategory(item.id)}><ToolIcon name={item.id==='sheets'?'spritesheet':item.id==='screen'?'screen_artworks':'sprite'}/><span className="sr-only">{item.label}</span><span className="artwork-category-count">{assets.filter(asset=>categories.get(asset.asset_id)===item.id).length}</span></button>)}</nav></div>}<AssetTagTools items={tagItems} tags={assetTags} change={changeAssetTags} busy={busy} query={tagQuery} setQuery={setTagQuery} filters={tagFilters} setFilters={setTagFilters} all={tagAll} setAll={setTagAll}/></>;
  const previousAssets=useRef(new Set(assets.map(asset=>asset.asset_id)));
  useEffect(()=>{
    const added=assets.filter(asset=>!previousAssets.current.has(asset.asset_id));
    previousAssets.current=new Set(assets.map(asset=>asset.asset_id));
    const selectedAsset=selectedSheet||assets.find(asset=>asset.frames.some(frame=>frame.frame_id===selected))?.asset_id;
    const reveal=added.at(-1)?.asset_id??selectedAsset;
    if(reveal&&categories.has(reveal)){setCategory(categories.get(reveal)!);}
  },[categories,selectedSheet,selected]);
  const colourSheets=useMemo(()=>Object.fromEntries(Object.entries(artworkSources).map(([id,source])=>{
    const header=fromBase64(source.source_base64.slice(0,32));
    const view=new DataView(header.buffer,header.byteOffset,header.byteLength);
    return [id,{url:`data:image/png;base64,${source.source_base64}`,width:view.getUint32(16),height:view.getUint32(20),scale:source.settings.scale}];
  })),[artworkSources]);
  const urls = useMemo(() => Object.fromEntries(frames.map(f => [f.frame_id, frameURL(f)])), [frames]);
  useEffect(() => { if (selected && !group.includes(selected)) setGroup([selected]); else if(selectedSheet) setGroup([]); }, [selected,selectedSheet]);
  async function choose(f: File) {
    setLoading(true); setError("");
    try {
      setDraft({file:f,width:0,height:0,image:""});
    } catch(e) {setError((e as Error).message);} finally {setLoading(false);}
  }
  function editImport(id:string){
    setTab("sprites");
    const initial=artworkSources[id],asset=assets.find(a=>a.asset_id===id);
    if(!initial||!asset)return;
    selectSheet(id);
    setDraft({file:new File([new Uint8Array(fromBase64(initial.source_base64))],`${asset.display_name??id}.png`,{type:"image/png"}),initial,assetId:id,image:"",width:0,height:0});
  }
  const activeSheet=assets.find(a=>a.asset_id===selectedSheet);
  const frameSheet=assets.find(a=>a.frames.some(f=>f.frame_id===selected));
  const selectedFrames=group.flatMap(id=>frames.find(f=>f.frame_id===id)??[]);
  const createAnimation=()=>{try{const clip=newAnimation(doc,selectedFrames.map(f=>f.frame_id));const command=animationCommand(doc,clip);setError('');edit([command],()=>{selectAnimation(clip.animation_id);setTab("animations");});}catch(e){setError((e as Error).message);}};
  const inspectorContent=animation?<AnimationEditor key={animation.animation_id} clip={animation} doc={doc} sources={artworkSources} colour={colour} busy={busy} edit={edit} selectedFrames={group} onDeleted={()=>selectAnimation('')}/>:activeSheet?<SheetProperties icon={categories.get(activeSheet.asset_id)==='sheets'?'spritesheet':categories.get(activeSheet.asset_id)==='screen'?'screen_artworks':'sprite'} key={activeSheet.asset_id} heading={artworkCategories.find(item=>item.id===categories.get(activeSheet.asset_id))?.label??"Artwork"} name={activeSheet.display_name??activeSheet.asset_id} frames={activeSheet.frames.length} source={artworkSources[activeSheet.asset_id]} busy={busy} rename={name=>renameSheet(activeSheet.asset_id,name)} edit={()=>editImport(activeSheet.asset_id)} remove={deleteSheet}/> :frameSheet?<><InspectorIdentity icon="sprite" kind={selectedFrames.length===1?'Sprite':`${selectedFrames.length} frames selected`}>{selectedFrames.length===1&&<input aria-label="Sprite name" key={`${selectedFrames[0].frame_id}:${spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===selectedFrames[0].frame_id))}`} defaultValue={spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===selectedFrames[0].frame_id))} disabled={busy} onBlur={e=>{const id=selectedFrames[0].frame_id;if(e.target.value.trim()!==spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===id)))edit([{kind:"asset.upsert",asset:renameSprite(frameSheet,id,e.target.value)}]);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>}</InspectorIdentity>
    <div className="selected-frame-previews" aria-label="Selected frames">{selectedFrames.map(frame=><figure key={frame.frame_id}><div><MapObjectArtwork frame={frame} asset={frameSheet} source={artworkSources[frameSheet.asset_id]} colour={colour} ditherURL={urls[frame.frame_id]}/></div><figcaption>{spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===frame.frame_id))}</figcaption></figure>)}</div>

    <p className="field-note">Tags apply to the imported artwork and all its frames.</p><AnimationCellSelection doc={doc} ids={group} urls={urls} busy={busy} create={createAnimation} createGrouped={(ids,columns,rows)=>createCellAnimation(ids,columns,rows,id=>{selectAnimation(id);setTab("animations");})}/>
    <button onClick={()=>selectSheet(frameSheet.asset_id)}>Select artwork</button></>:<h2>Sprites</h2>;
  if(tab==="fonts")return <div className="asset-tab-workspace"><FontWorkspace navigation={browser} matches={f=>matchesTag('font:'+f.id,f.name)} tagEditor={id=>tagEditor('font:'+id)} fonts={fonts} busy={busy} inspector={inspector} read={readSound} importFont={importFont} rename={renameFont} remove={removeFont} place={placeText}/></div>;
  if(tab==="audio")return <div className="asset-tab-workspace"><AudioWorkspace navigation={browser} matches={c=>matchesTag('audio:'+c.cue_id,c.display_name??c.cue_id)} tagEditor={id=>tagEditor('audio:'+id)} doc={doc} inspector={inspector} busy={busy} edit={edit} importSound={importSound} readSound={readSound}/></div>;
  return <section className="assets-workspace sheet-workspace">
    {(tab==="animations"||!draft)&&inspector&&createPortal(<>{tab==="animations"&&!animation?<h2>Animations</h2>:inspectorContent}{animation?tagEditor('animation:'+animation.animation_id):(activeSheet||frameSheet)?tagEditor('artwork:'+(activeSheet??frameSheet)!.asset_id):null}</>,inspector)}
    <WorkspaceControl>{browser}{tab==='sprites'&&!draft&&<><WorkspaceSeparator/><button className="workspace-tool" aria-label="Import PNG" title="Import PNG" disabled={busy||loading} onClick={()=>file.current?.click()}><ToolIcon name="import_png"/></button></>}</WorkspaceControl>
    <WorkspaceControl side="zoom"><ZoomControls label="Artwork zoom" outLabel="Zoom sheet out" inLabel="Zoom sheet in" zoom={zoom} out={()=>setZoom(z=>sheetZoomStep(z,-1))} inside={()=>setZoom(z=>sheetZoomStep(z,1))} reset={()=>setZoom(1)}/></WorkspaceControl>
    {(tab==='animations'||!draft)&&<WorkspaceControl side="view"><button className="workspace-tool" aria-label="Colour artwork" title={colour?'Colour view · switch to dither':'Dither view · switch to colour'} aria-pressed={colour} disabled={!colour&&!assets.some(a=>artworkSources[a.asset_id])} onClick={()=>setColour(!colour)}><ToolIcon name={colour?'colour':'dither'}/></button></WorkspaceControl>}
    <input hidden ref={file} type="file" accept="image/png" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void choose(f);}}/>
    {error && <p role="alert" className="sheet-error">{error}</p>}
    {tab==="sprites"&&draft ? <ArtworkImport inspector={inspector} key={draft.assetId??draft.file.name} initial={draft.initial} file={draft.file} zoom={zoom} onZoom={setZoom} busy={busy} cancel={()=>setDraft(null)} commit={(slice,prepared)=>importPNG(draft.file,slice,()=>setDraft(null),prepared,draft.assetId)}/> : <div className="sheet-library">
      {tab==="animations"&&(doc.document.animations??[]).filter(a=>matchesTag('animation:'+a.animation_id,a.display_name??a.animation_id)).map(clip=><article className={`sheet-asset animation-asset ${animationId===clip.animation_id?"selected-sheet":""}`} key={clip.animation_id} tabIndex={0} aria-label={clip.display_name??clip.animation_id} onClick={e=>{if(!(e.target as HTMLElement).closest('button'))selectAnimation(clip.animation_id);}} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectAnimation(clip.animation_id);}}}><button className="sheet-heading" aria-pressed={animationId===clip.animation_id} onClick={()=>selectAnimation(clip.animation_id)}><strong>{clip.display_name??clip.animation_id}</strong><small>{clip.frame_refs.length} frames</small></button><button aria-label={`Edit ${clip.display_name??clip.animation_id}`} className="animation-preview" style={{width:64*zoom,height:64*zoom}} onClick={()=>selectAnimation(clip.animation_id)}><AnimationPreview clip={clip} doc={doc} sources={artworkSources} colour={colour}/></button></article>)}
      {tab==="sprites"&&visibleAssets.map(asset=>{
        const available=asset.frames.filter(f=>urls[f.frame_id]);
        const originX=available.length?Math.min(...available.map(frame=>frame.source_rect?.x??0)):0;
        const originY=available.length?Math.min(...available.map(frame=>frame.source_rect?.y??0)):0;
        const width=Math.max(1,...available.map(f=>(f.source_rect?.x??0)+(f.source_rect?.width??frames.find(x=>x.frame_id===f.frame_id)!.width)-originX));
        const height=Math.max(1,...available.map(f=>(f.source_rect?.y??0)+(f.source_rect?.height??frames.find(x=>x.frame_id===f.frame_id)!.height)-originY));
        const chosen=group.filter(id=>available.some(f=>f.frame_id===id));
        const chooseSheet=()=>{anchor.current=null;setGroup([]);selectSheet(asset.asset_id);};
        const chooseFrame=(id:string, extend=false)=>{const ids=extend&&anchor.current?rectangularFrames(available,anchor.current,id):[id];setGroup(ids);select(id);};
        return <article key={asset.asset_id} style={{width:Math.max(260,width*zoom+34)}} className={`sheet-asset ${selectedSheet===asset.asset_id||chosen.length?"selected-sheet":""}`} tabIndex={0} aria-label={asset.display_name??asset.asset_id} onClick={e=>{if(!(e.target as HTMLElement).closest('button,.sheet-frames'))chooseSheet();}} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();chooseSheet();}}}>
          <header><button className="sheet-heading" aria-pressed={selectedSheet===asset.asset_id} onClick={chooseSheet}><strong>{asset.display_name??asset.asset_id}</strong><small>{asset.frames.length} {asset.frames.length===1?"frame":"frames"}{chosen.length?` · ${chosen.length} selected`:""}</small></button>
            {artworkSources[asset.asset_id]?<button disabled={busy} className="asset-icon-action asset-icon-only" aria-label="Edit import" title="Edit import" onClick={()=>editImport(asset.asset_id)}><ToolIcon name="edit_import"/></button>:<small>Original colour artwork unavailable</small>}
          </header>
          {!available.length&&<p>Preview unavailable</p>}
          <div className="sheet-scroll"><div className="sheet-frames" style={{width:width*zoom,height:height*zoom}}
            onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
            onPointerCancel={()=>{anchor.current=null;}}
            onPointerMove={e=>{if(!anchor.current||!e.currentTarget.hasPointerCapture(e.pointerId))return;
              const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/zoom+originX,y=(e.clientY-r.top)/zoom+originY;
              const f=available.find(f=>{const a=f.source_rect;return a&&x>=a.x&&x<a.x+a.width&&y>=a.y&&y<a.y+a.height;});
              if(f)chooseFrame(f.frame_id,true);
            }}>
            {available.map((f,i)=>{const compiled=frames.find(x=>x.frame_id===f.frame_id)!;const r=f.source_rect??{x:0,y:0,width:compiled.width,height:compiled.height};return <button key={f.frame_id}
              className={`sheet-frame ${chosen.includes(f.frame_id)?"selected":""}`} aria-label={`${asset.display_name??asset.asset_id}, frame ${i+1}`} aria-pressed={chosen.includes(f.frame_id)} title={spriteName(asset,asset.frames.findIndex(v=>v.frame_id===f.frame_id))}
              style={{left:(r.x-originX)*zoom,top:(r.y-originY)*zoom,width:r.width*zoom,height:r.height*zoom}}
              onPointerDown={e=>{if(e.button!==0)return; e.preventDefault();if(!e.shiftKey||!anchor.current)anchor.current=f.frame_id;chooseFrame(f.frame_id,e.shiftKey);e.currentTarget.parentElement!.setPointerCapture(e.pointerId);}}
              onClick={e=>{if(e.detail===0){if(!e.shiftKey||!anchor.current)anchor.current=f.frame_id;chooseFrame(f.frame_id,e.shiftKey);}}}>
              {colour&&artworkSources[asset.asset_id]?<svg width="100%" height="100%" viewBox={`${r.x} ${r.y} ${r.width} ${r.height}`}><image href={colourSheets[asset.asset_id].url} width={colourSheets[asset.asset_id].width} height={colourSheets[asset.asset_id].height} transform={`scale(${colourSheets[asset.asset_id].scale})`} style={{imageRendering:"pixelated"}}/></svg>:<img draggable={false} src={urls[f.frame_id]} alt=""/>}
            </button>;})}
          </div></div>
        </article>;
      })}
      {tab==="animations"&&!doc.document.animations?.length&&<div className="empty-workspace"><img className="view-tool-icon" src={`${import.meta.env.BASE_URL}tool-icons/animation.png`} alt=""/><h2>Animations</h2><p>Select sprite frames to create an animation.</p></div>}
      {tab==="sprites"&&!visibleAssets.length&&<div className="empty-workspace"><ImagePlus size={40}/><h2>{artworkCategories.find(item=>item.id===category)?.label}</h2><p>No artwork in this category yet.</p></div>}
    </div>}
  </section>;
}

function SheetProperties({icon,heading,name,frames,source,busy,rename,edit,remove}:{icon:string;heading:string;name:string;frames:number;source?:ArtworkSource;busy:boolean;rename:(name:string)=>void;edit:()=>void;remove:()=>void}){
 const [draft,setDraft]=useState(name);
 useEffect(()=>setDraft(name),[name]);
 return <><InspectorIdentity icon={icon} kind={heading==='Sprite sheets'?'Sprite sheet':heading==='Sprites'?'Sprite':heading}><input aria-label="Artwork name" value={draft} maxLength={96} disabled={busy} onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft.trim()&&draft.trim()!==name)rename(draft.trim());else if(!draft.trim())setDraft(name);}} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();}}/></InspectorIdentity><p>{frames} frames</p>
 {source?<><p>{source.slice.width} × {source.slice.height} source pixels per frame · {source.settings.scale}× output</p><button disabled={busy} className="asset-icon-action asset-icon-only" aria-label="Edit import" title="Edit import" onClick={edit}><ToolIcon name="edit_import"/></button></>:<p>Original colour artwork unavailable</p>}
 <button className="asset-icon-action asset-icon-only" aria-label="Delete artwork" title="Delete artwork" disabled={busy} onClick={remove}><ToolIcon name="delete"/></button></>;
}
