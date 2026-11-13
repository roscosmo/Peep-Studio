import {createPortal} from "react-dom";
import {fromBase64} from "./runtime";
import type {ArtworkSource} from "./artworkConversion";
import {ArtworkImport,type PreparedArtwork} from "./ArtworkImport";
import { sheetZoomStep } from "./ImportSheetViewport";
import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Minus, Plus } from "lucide-react";
import type { DocumentResult } from "./model";
import { frameURL } from "./VisualWorkspace";
import { rectangularFrames, type SheetSlice } from "./visualAuthoring";

type ImportDraft = { file: File; image: string; width: number; height: number; assetId?:string; initial?:ArtworkSource };
export function AssetsWorkspace({doc, selected, select, importPNG, busy, place,artworkSources,inspector,selectedSheet,selectSheet,renameSheet,deleteSheet}: {
  inspector:HTMLElement|null; selectedSheet:string; selectSheet:(id:string)=>void; renameSheet:(id:string,name:string)=>void; deleteSheet:()=>void;
  doc: DocumentResult; selected: string; select: (id: string) => void;
  importPNG: (file: File, slice: SheetSlice, imported: () => void, prepared: PreparedArtwork, existingId?:string) => void;
  artworkSources:Record<string,ArtworkSource>;
  busy: boolean; place: (frame: string) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<ImportDraft | null>(null);
  const [colour,setColour]=useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(2);
  const [group, setGroup] = useState<string[]>([]);
  const anchor = useRef<string | null>(null);
  const frames = doc.document.compiled_asset_frames ?? [];
  const assets = doc.document.assets ?? [];
  const colourSheets=useMemo(()=>Object.fromEntries(Object.entries(artworkSources).map(([id,source])=>{
    const header=fromBase64(source.source_base64.slice(0,32));
    const view=new DataView(header.buffer,header.byteOffset,header.byteLength);
    return [id,{url:`data:image/png;base64,${source.source_base64}`,width:view.getUint32(16),height:view.getUint32(20),scale:source.settings.scale}];
  })),[artworkSources]);
  const urls = useMemo(() => Object.fromEntries(frames.map(f => [f.frame_id, frameURL(f)])), [frames]);
  useEffect(() => { if (!group.includes(selected)) setGroup(selected ? [selected] : []); }, [selected]);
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
  const inspectorContent=activeSheet?<SheetProperties key={activeSheet.asset_id} name={activeSheet.display_name??activeSheet.asset_id} frames={activeSheet.frames.length} source={artworkSources[activeSheet.asset_id]} busy={busy} rename={name=>renameSheet(activeSheet.asset_id,name)} edit={()=>editImport(activeSheet.asset_id)} remove={deleteSheet}/>:frameSheet?<><h2>Sprite</h2><p>{frameSheet.frames.find(f=>f.frame_id===selected)?.display_name??selected}</p><button onClick={()=>place(selected)}>Place in Scene</button><button onClick={()=>selectSheet(frameSheet.asset_id)}>Select spritesheet</button></>:<h2>Sprites</h2>;
  return <section className="assets-workspace sheet-workspace">
    {!draft&&inspector&&createPortal(inspectorContent,inspector)}
    <header><h2>{draft ? "Import spritesheet" : "Sprites"}</h2><div className="sheet-toolbar">
      <button aria-label="Zoom sheet out" onClick={()=>setZoom(z=>sheetZoomStep(z,-1))}><Minus size={16}/></button><span>{Math.round(zoom*100)}%</span>
      <button aria-label="Zoom sheet in" onClick={()=>setZoom(z=>sheetZoomStep(z,1))}><Plus size={16}/></button>
      {!draft && <div className="sheet-toolbar" role="group" aria-label="Sprite display"><button aria-pressed={!colour} onClick={()=>setColour(false)}>Dither</button><button aria-pressed={colour} disabled={!assets.some(a=>artworkSources[a.asset_id])} onClick={()=>setColour(true)}>Colour</button></div>}
      {!draft && <button disabled={busy||loading} onClick={()=>file.current?.click()}><ImagePlus size={18}/>{loading?"Reading image…":"Import PNG"}</button>}
    </div></header>
    <input hidden ref={file} type="file" accept="image/png" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void choose(f);}}/>
    {error && <p role="alert" className="sheet-error">{error}</p>}
    {draft ? <ArtworkImport inspector={inspector} key={draft.assetId??draft.file.name} initial={draft.initial} file={draft.file} zoom={zoom} onZoom={setZoom} busy={busy} cancel={()=>setDraft(null)} commit={(slice,prepared)=>importPNG(draft.file,slice,()=>setDraft(null),prepared,draft.assetId)}/> : <div className="sheet-library">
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
              className={`sheet-frame ${chosen.includes(f.frame_id)?"selected":""}`} aria-label={`${asset.display_name??asset.asset_id}, frame ${i+1}`} aria-pressed={chosen.includes(f.frame_id)} title={f.display_name??`Frame ${i+1}`}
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
