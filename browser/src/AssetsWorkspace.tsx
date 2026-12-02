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
import { ImagePlus, Minus, Plus } from "lucide-react";
import type { DocumentResult,Command } from "./model";
import { frameURL } from "./VisualWorkspace";
import { rectangularFrames, type SheetSlice } from "./visualAuthoring";

type ImportDraft = { file: File; image: string; width: number; height: number; assetId?:string; initial?:ArtworkSource };
export function AssetsWorkspace({fonts,importFont,renameFont,removeFont,placeText,readSound,importSound,animationId,selectAnimation,edit,doc, selected, select, importPNG, busy, place,artworkSources,inspector,selectedSheet,selectSheet,renameSheet,deleteSheet}: {
  fonts:FontAsset[];importFont:(file:File)=>Promise<void>;renameFont:(id:string,name:string)=>void;removeFont:(id:string)=>void;placeText:(id:string)=>void;
  readSound:(path:string)=>Promise<string>;
  importSound:(name:string,wav:Uint8Array,done:()=>void)=>void;
  animationId:string;selectAnimation:(id:string)=>void;
  edit:(commands:Command[],after?:()=>void)=>void;
  inspector:HTMLElement|null; selectedSheet:string; selectSheet:(id:string)=>void; renameSheet:(id:string,name:string)=>void; deleteSheet:()=>void;
  doc: DocumentResult; selected: string; select: (id: string) => void;
  importPNG: (file: File, slice: SheetSlice, imported: () => void, prepared: PreparedArtwork, existingId?:string) => void;
  artworkSources:Record<string,ArtworkSource>;
  busy: boolean; place: (frame: string) => void;
}) {
  const [tab,setTab]=useWorkspaceState('assets:'+'tab',"sprites");
  const tabs=<nav className="asset-tabs" aria-label="Asset type"><button aria-pressed={tab==="sprites"} onClick={()=>setTab("sprites")}>Sprites</button><button aria-pressed={tab==="fonts"} onClick={()=>setTab("fonts")}>Fonts</button><button aria-pressed={tab==="audio"} onClick={()=>setTab("audio")}>Audio</button></nav>;
  const animation=doc.document.animations?.find(a=>a.animation_id===animationId);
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
    const initial=artworkSources[id],asset=assets.find(a=>a.asset_id===id);
    if(!initial||!asset)return;
    selectSheet(id);
    setDraft({file:new File([new Uint8Array(fromBase64(initial.source_base64))],`${asset.display_name??id}.png`,{type:"image/png"}),initial,assetId:id,image:"",width:0,height:0});
  }
  const activeSheet=assets.find(a=>a.asset_id===selectedSheet);
  const frameSheet=assets.find(a=>a.frames.some(f=>f.frame_id===selected));
  const selectedFrames=group.flatMap(id=>frames.find(f=>f.frame_id===id)??[]);
  const createAnimation=()=>{try{const clip=newAnimation(doc,selectedFrames.map(f=>f.frame_id));const command=animationCommand(doc,clip);setError('');edit([command],()=>selectAnimation(clip.animation_id));}catch(e){setError((e as Error).message);}};
  const inspectorContent=animation?<AnimationEditor key={animation.animation_id} clip={animation} doc={doc} sources={artworkSources} colour={colour} busy={busy} edit={edit} selectedFrames={group} onDeleted={()=>selectAnimation('')}/>:activeSheet?<SheetProperties key={activeSheet.asset_id} name={activeSheet.display_name??activeSheet.asset_id} frames={activeSheet.frames.length} source={artworkSources[activeSheet.asset_id]} busy={busy} rename={name=>renameSheet(activeSheet.asset_id,name)} edit={()=>editImport(activeSheet.asset_id)} remove={deleteSheet}/> :frameSheet?<><h2>{selectedFrames.length===1?'Sprite':`${selectedFrames.length} frames selected`}</h2>
    <div className="selected-frame-previews" aria-label="Selected frames">{selectedFrames.map(frame=><figure key={frame.frame_id}><div><MapObjectArtwork frame={frame} asset={frameSheet} source={artworkSources[frameSheet.asset_id]} colour={colour} ditherURL={urls[frame.frame_id]}/></div><figcaption>{spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===frame.frame_id))}</figcaption></figure>)}</div>
    {selectedFrames.length===1&&<label>Name<input key={`${selectedFrames[0].frame_id}:${spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===selectedFrames[0].frame_id))}`} defaultValue={spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===selectedFrames[0].frame_id))} disabled={busy} onBlur={e=>{const id=selectedFrames[0].frame_id;if(e.target.value.trim()!==spriteName(frameSheet,frameSheet.frames.findIndex(f=>f.frame_id===id)))edit([{kind:"asset.upsert",asset:renameSprite(frameSheet,id,e.target.value)}]);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>}
    <button disabled={busy||!selectedFrames.length} onClick={createAnimation}>Create animation</button>
    {selectedFrames.length===1&&<button onClick={()=>place(selectedFrames[0].frame_id)}>Place in Scene</button>}
    <button onClick={()=>selectSheet(frameSheet.asset_id)}>Select spritesheet</button></>:<h2>Sprites</h2>;
  if(tab==="fonts")return <div className="asset-tab-workspace">{tabs}<FontWorkspace fonts={fonts} busy={busy} inspector={inspector} read={readSound} importFont={importFont} rename={renameFont} remove={removeFont} place={placeText}/></div>;
  if(tab==="audio")return <div className="asset-tab-workspace">{tabs}<AudioWorkspace doc={doc} inspector={inspector} busy={busy} edit={edit} importSound={importSound} readSound={readSound}/></div>;
  return <section className="assets-workspace sheet-workspace">{tabs}
    {!draft&&inspector&&createPortal(inspectorContent,inspector)}
    <header><h2>{draft ? "Import spritesheet" : "Sprites"}</h2><div className="sheet-toolbar">
      <button aria-label="Zoom sheet out" onClick={()=>setZoom(z=>sheetZoomStep(z,-1))}><Minus size={16}/></button><span>{Math.round(zoom*100)}%</span>
      <button aria-label="Zoom sheet in" onClick={()=>setZoom(z=>sheetZoomStep(z,1))}><Plus size={16}/></button>
      {!draft && <div className="sheet-toolbar" role="group" aria-label="Sprite display"><button aria-label="Colour artwork" title={colour?'Colour view · switch to dither':'Dither view · switch to colour'} aria-pressed={colour} disabled={!colour&&!assets.some(a=>artworkSources[a.asset_id])} onClick={()=>setColour(!colour)}><img className="view-tool-icon" src={`${import.meta.env.BASE_URL}tool-icons/${colour?'colour':'dither'}.png`} alt=""/></button></div>}
      {!draft && <button disabled={busy||loading} onClick={()=>file.current?.click()}><ImagePlus size={18}/>{loading?"Reading image…":"Import PNG"}</button>}
    </div></header>
    <input hidden ref={file} type="file" accept="image/png" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void choose(f);}}/>
    {error && <p role="alert" className="sheet-error">{error}</p>}
    {draft ? <ArtworkImport inspector={inspector} key={draft.assetId??draft.file.name} initial={draft.initial} file={draft.file} zoom={zoom} onZoom={setZoom} busy={busy} cancel={()=>setDraft(null)} commit={(slice,prepared)=>importPNG(draft.file,slice,()=>setDraft(null),prepared,draft.assetId)}/> : <div className="sheet-library">
      {(doc.document.animations??[]).map(clip=><article className={`sheet-asset animation-asset ${animationId===clip.animation_id?"selected-sheet":""}`} key={clip.animation_id}><button className="sheet-heading" aria-pressed={animationId===clip.animation_id} onClick={()=>selectAnimation(clip.animation_id)}><strong>{clip.display_name??clip.animation_id}</strong><small>{clip.frame_refs.length} frames</small></button><button aria-label={`Edit ${clip.display_name??clip.animation_id}`} className="animation-preview" onClick={()=>selectAnimation(clip.animation_id)}><AnimationPreview clip={clip} doc={doc} sources={artworkSources} colour={colour} playing={animationId===clip.animation_id}/></button></article>)}
      {assets.map(asset=>{
        const available=asset.frames.filter(f=>urls[f.frame_id]);
        if (!available.length) return null;
        const width=Math.max(...available.map(f=>(f.source_rect?.x??0)+(f.source_rect?.width??frames.find(x=>x.frame_id===f.frame_id)!.width)));
        const height=Math.max(...available.map(f=>(f.source_rect?.y??0)+(f.source_rect?.height??frames.find(x=>x.frame_id===f.frame_id)!.height)));
        const chosen=group.filter(id=>available.some(f=>f.frame_id===id));
        const chooseFrame=(id:string, extend=false)=>{const ids=extend&&anchor.current?rectangularFrames(available,anchor.current,id):[id];setGroup(ids);select(id);};
        return <article key={asset.asset_id} style={{width:Math.max(260,width*zoom+34)}} className={`sheet-asset ${selectedSheet===asset.asset_id?"selected-sheet":""}`}>
          <header><button className="sheet-heading" aria-pressed={selectedSheet===asset.asset_id} onClick={()=>{anchor.current=null;setGroup([]);selectSheet(asset.asset_id);}}><strong>{asset.display_name??asset.asset_id}</strong><small>{available.length} frames{chosen.length?` · ${chosen.length} selected`:""}</small></button>
            {artworkSources[asset.asset_id]?<button disabled={busy} onClick={()=>editImport(asset.asset_id)}>Edit import</button>:<small>Original colour artwork unavailable</small>}
            <button disabled={busy||chosen.length!==1} onClick={()=>place(chosen[0])}>Place in Scene</button>
          </header>
          <div className="sheet-scroll"><div className="sheet-frames" style={{width:width*zoom,height:height*zoom}}
            onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
            onPointerCancel={()=>{anchor.current=null;}}
            onPointerMove={e=>{if(!anchor.current||!e.currentTarget.hasPointerCapture(e.pointerId))return;
              const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/zoom,y=(e.clientY-r.top)/zoom;
              const f=available.find(f=>{const a=f.source_rect;return a&&x>=a.x&&x<a.x+a.width&&y>=a.y&&y<a.y+a.height;});
              if(f)chooseFrame(f.frame_id,true);
            }}>
            {available.map((f,i)=>{const compiled=frames.find(x=>x.frame_id===f.frame_id)!;const r=f.source_rect??{x:0,y:0,width:compiled.width,height:compiled.height};return <button key={f.frame_id}
              className={`sheet-frame ${chosen.includes(f.frame_id)?"selected":""}`} aria-label={`${asset.display_name??asset.asset_id}, frame ${i+1}`} aria-pressed={chosen.includes(f.frame_id)} title={spriteName(asset,asset.frames.findIndex(v=>v.frame_id===f.frame_id))}
              style={{left:r.x*zoom,top:r.y*zoom,width:r.width*zoom,height:r.height*zoom}}
              onPointerDown={e=>{if(e.button!==0)return; e.preventDefault();if(!e.shiftKey||!anchor.current)anchor.current=f.frame_id;chooseFrame(f.frame_id,e.shiftKey);e.currentTarget.parentElement!.setPointerCapture(e.pointerId);}}
              onClick={e=>{if(e.detail===0){if(!e.shiftKey||!anchor.current)anchor.current=f.frame_id;chooseFrame(f.frame_id,e.shiftKey);}}}>
              {colour&&artworkSources[asset.asset_id]?<svg width="100%" height="100%" viewBox={`${r.x} ${r.y} ${r.width} ${r.height}`}><image href={colourSheets[asset.asset_id].url} width={colourSheets[asset.asset_id].width} height={colourSheets[asset.asset_id].height} transform={`scale(${colourSheets[asset.asset_id].scale})`} style={{imageRendering:"pixelated"}}/></svg>:<img draggable={false} src={urls[f.frame_id]} alt=""/>}
            </button>;})}
          </div></div>
        </article>;
      })}
      {!assets.length&&<div className="empty-workspace"><ImagePlus size={40}/><h2>Artwork library</h2></div>}
    </div>}
  </section>;
}

function SheetProperties({name,frames,source,busy,rename,edit,remove}:{name:string;frames:number;source?:ArtworkSource;busy:boolean;rename:(name:string)=>void;edit:()=>void;remove:()=>void}){
 const [draft,setDraft]=useState(name);
 useEffect(()=>setDraft(name),[name]);
 return <><h2>Spritesheet</h2><label>Name<input value={draft} maxLength={96} disabled={busy} onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft.trim()&&draft.trim()!==name)rename(draft.trim());else if(!draft.trim())setDraft(name);}} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();}}/></label><p>{frames} frames</p>
 {source?<><p>{source.slice.width} × {source.slice.height} source pixels per frame · {source.settings.scale}× output</p><button disabled={busy} onClick={edit}>Edit import</button></>:<p>Original colour artwork unavailable</p>}
 <button className="delete-button" disabled={busy} onClick={remove}>Delete spritesheet</button></>;
}
