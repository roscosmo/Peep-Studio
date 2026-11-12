import {createPortal} from "react-dom";
import {useEffect,useMemo,useState} from "react";
import {ImportSheetViewport} from "./ImportSheetViewport";
import {convertArtwork,extraColourTone,defaultConversion,patternsForScale,luminance,parsePalette,type Conversion,type Colour,type ArtworkSource} from "./artworkConversion";
import {sheetRects,type SheetSlice} from "./visualAuthoring";
export type PreparedArtwork={data_base64:string;width:number;height:number;settings:Conversion};
export async function readArtwork(file:File){
 if(file.size>16*1024*1024)throw Error("Choose a PNG smaller than 16 MiB.");
 const bitmap=await createImageBitmap(file);
 try{if(bitmap.width*bitmap.height>16*1024*1024)throw Error("Choose an image with at most 16 million pixels.");const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext("2d")!;ctx.drawImage(bitmap,0,0);return {width:canvas.width,height:canvas.height,image:canvas.toDataURL(),pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data};}finally{bitmap.close();}
}
export function ArtworkImport({file,zoom,onZoom,busy,cancel,commit,initial,inspector}:{inspector?:HTMLElement|null;initial?:ArtworkSource;file:File;zoom:number;onZoom:(z:number)=>void;busy:boolean;cancel:()=>void;commit:(slice:SheetSlice,prepared:PreparedArtwork)=>void}){
 const [source,setSource]=useState<Awaited<ReturnType<typeof readArtwork>>|null>(null),[error,setError]=useState("");
 const [settings,setSettings]=useState(()=>initial?.settings??defaultConversion()),[view,setView]=useState("compare");
 const [slice,setSlice]=useState<SheetSlice>({width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0});
 useEffect(()=>{let active=true;readArtwork(file).then(s=>{if(active){setSource(s);setSlice(initial?.slice??{width:s.width<=168&&s.height<=144?s.width:16,height:s.width<=168&&s.height<=144?s.height:16,marginX:0,marginY:0,spacingX:0,spacingY:0});}},e=>{if(active)setError(e.message);});return()=>{active=false;};},[file]);
 const result=useMemo(()=>{if(!source)return null;try{const converted=convertArtwork(source.pixels,source.width,source.height,settings);const canvas=document.createElement("canvas");canvas.width=converted.width;canvas.height=converted.height;const ctx=canvas.getContext("2d")!;const image=ctx.createImageData(canvas.width,canvas.height);image.data.set(converted.data);ctx.putImageData(image,0,0);return {...converted,url:canvas.toDataURL(),error:""};}catch(e){return {error:(e as Error).message};}},[source,settings]);
 const scaled=Object.fromEntries(Object.entries(slice).map(([k,v])=>[k,v*settings.scale])) as SheetSlice;
 let rects:ReturnType<typeof sheetRects>=[],cutError="";
 if(source)try{sheetRects(source.width*settings.scale,source.height*settings.scale,scaled);rects=sheetRects(source.width,source.height,slice);}catch(e){cutError=(e as Error).message;}
 const valid=result&&"url" in result?result:null;
 const blocked=!!(error||cutError||result?.error||!valid);
 function change<K extends keyof Conversion>(key:K,value:Conversion[K]){setSettings(s=>({...s,[key]:value}));}
 const preview=(colour:boolean)=><svg className="sheet-preview" width={source!.width*settings.scale*zoom} height={source!.height*settings.scale*zoom} viewBox={`0 0 ${source!.width} ${source!.height}`} aria-label={colour?"Colour source":"PeepOS conversion"}>
 <image href={colour?source!.image:valid?.url} width={source!.width} height={source!.height}/>
 {rects.map((r,i)=><rect key={i} {...r} fill="none" stroke="#1593c0" strokeWidth={1/(zoom*settings.scale)}/>)}
 </svg>;
 const options=<aside className="artwork-options">
 <strong>{file.name}</strong>
 <details open><summary>Frames</summary><div className="sheet-fields">{Object.keys(slice).map(key=><label key={key}>{({width:"Width",height:"Height",marginX:"Margin X",marginY:"Margin Y",spacingX:"Spacing X",spacingY:"Spacing Y"} as Record<string,string>)[key]}<input type="number" min={key==="width"||key==="height"?1:0} value={slice[key as keyof SheetSlice]} disabled={busy} onChange={e=>setSlice(s=>({...s,[key]:e.target.valueAsNumber}))}/></label>)}</div></details>
 <details open><summary>Conversion</summary>
 <label>Method<select value={settings.method} onChange={e=>change("method",e.target.value as Conversion["method"])}>{Object.entries({atkinson:"Atkinson",floyd:"Floyd–Steinberg",jarvis:"Jarvis–Judice–Ninke",bayer4:"Bayer 4 × 4",bayer8:"Bayer 8 × 8",threshold:"Threshold",custom:"Painted patterns"}).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 {([['scale','Output scale',1,8,1],['threshold','Threshold',0,255,1],['gamma','Gamma',.4,2.2,.05],['alpha','Alpha cutoff',1,255,1]] as const).map(([key,label,min,max,step])=><label key={key}>{label}<input type="number" value={settings[key]} min={min} max={max} step={step} onChange={e=>change(key,e.target.valueAsNumber)}/></label>)}
 {settings.method!=="custom"&&<label>Resampling<select value={settings.smooth?"smooth":"nearest"} onChange={e=>change("smooth",e.target.value==="smooth")}><option value="nearest">Nearest pixel</option><option value="smooth">Smooth</option></select></label>}
 {settings.method==="custom"&&<div className="pattern-editor">{patternsForScale(settings).map((row,t)=><div key={t}><span>{["Black","75%","50%","25%","White"][t]}</span><div className="pattern-grid" style={{gridTemplateColumns:`repeat(${settings.scale},22px)`}}>{row.map((black,i)=><button key={i} aria-label={`${t}: pattern pixel ${i+1}`} aria-pressed={black} style={{background:black?"#000":"#fff"}} onClick={()=>change("patternsByScale",{...settings.patternsByScale,[settings.scale]:patternsForScale(settings).map((r,j)=>j===t?r.map((v,k)=>k===i?!v:v):r)})}/>)}</div></div>)}</div>}
 </details>
 <details open><summary>Palette</summary><label className="palette-file">Load palette<input type="file" accept=".aseprite,.ase,.gpl,.pal,.hex,.txt" onChange={async e=>{const f=e.target.files?.[0];e.target.value="";if(!f)return;try{const palette=parsePalette(await f.arrayBuffer(),f.name);setSettings(s=>({...s,palette,tones:palette.map(c=>Math.round(luminance(c)/63.75))}));setError("");}catch(e){setError((e as Error).message);}}}/></label>
 {settings.palette.length>0&&<><button onClick={()=>{setSettings(s=>({...s,palette:[],tones:[]}));setError("");}}>Remove palette</button><div className="tone-mappings">
 {settings.palette.map((c,i)=><label key={`palette-${i}`}><span className="tone-swatch" style={{background:`rgb(${c.join(',')})`}}/>#{c.map(n=>n.toString(16).padStart(2,"0")).join("")}<select aria-label={`Tone for palette colour ${i+1}`} value={settings.tones[i]} onChange={e=>change("tones",settings.tones.map((v,j)=>i===j?Number(e.target.value):v))}>{["Black","75% black","50% black","25% black","White"].map((v,j)=><option value={j} key={j}>{v}</option>)}</select></label>)}
 {valid?.outOfPalette.map(hex=>{const rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)) as Colour;return <label key={hex}><span className="tone-swatch" style={{background:`#${hex}`}}/><span>#{hex}<small className="out-of-palette">Out of palette</small></span><select aria-label={`Tone for #${hex}, out of palette`} value={extraColourTone(rgb,settings)} onChange={e=>change("colourTones",{...settings.colourTones,[hex]:Number(e.target.value)})}>{["Black","75% black","50% black","25% black","White"].map((v,j)=><option value={j} key={j}>{v}</option>)}</select></label>;})}
 </div></>}

 </details>
 </aside>;
 return <div className={`artwork-import ${inspector?"inspector-options":""}`}>
 {inspector?createPortal(options,inspector):options}
 <div className="artwork-preview"><div className="sheet-toolbar" role="group" aria-label="Artwork display">{["colour","peepos","compare"].map(v=><button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v==="peepos"?"PeepOS":v[0].toUpperCase()+v.slice(1)}</button>)}</div>
 {source&&<ImportSheetViewport zoom={zoom} onZoom={onZoom}><div className="artwork-compare">{view!=="peepos"&&<div><strong>Colour</strong>{preview(true)}</div>}{view!=="colour"&&<div><strong>PeepOS</strong>{preview(false)}</div>}</div></ImportSheetViewport>}
 {(error||cutError||result?.error)&&<p className="sheet-error" role="alert">{error||cutError||result?.error}</p>}
 <footer className="sheet-toolbar"><span>{rects.length} frames · {scaled.width} × {scaled.height} output pixels</span><button disabled={busy} onClick={cancel}>Cancel</button><button className="primary" disabled={busy||blocked} onClick={()=>valid&&commit(scaled,{data_base64:valid.url.split(',')[1],width:valid.width,height:valid.height,settings:structuredClone(settings)})}>Import sheet</button></footer>
 </div></div>;
}
