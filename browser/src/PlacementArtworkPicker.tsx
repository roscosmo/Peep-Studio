import {ToolIcon} from './WorkspaceControls';
import {spriteName} from "./spriteNames";
import {useId,useState} from "react";
import {ChevronRight} from "lucide-react";
import type {DocumentResult} from "./model";
import {AnimationPreview} from "./AnimationPreview";
import {useFrameURLs} from "./useFrameURLs";

type Props={doc:DocumentResult;urls?:Record<string,string>;frameId:string;animationId:string;chooseFrame:(id:string)=>void;chooseAnimation:(id:string)=>void;openAssets?:()=>void;defaultExpanded?:boolean};
export function PlacementArtworkPicker({doc,urls={},frameId,animationId,chooseFrame,chooseAnimation,openAssets,defaultExpanded=true}:Props){
 const [browserOpen,setBrowserOpen]=useState(defaultExpanded),browserId=useId();
 const ownedURLs=useFrameURLs((doc.document.compiled_asset_frames??[]).filter(frame=>(browserOpen||!animationId&&frame.frame_id===frameId)&&!urls[frame.frame_id]));
 const artworkURLs={...ownedURLs,...urls};
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[sort,setSort]=useState('name');
 const [collapsed,setCollapsed]=useState<Set<string>>(()=>new Set()),[hover,setHover]=useState('');
 const currentAnimation=doc.document.animations?.find(clip=>clip.animation_id===animationId);
 const currentSheet=doc.document.assets?.find(asset=>asset.frames.some(frame=>frame.frame_id===frameId));
 const currentName=animationId?(currentAnimation?.display_name??(currentAnimation?animationId:'Missing animation')):currentSheet?spriteName(currentSheet,currentSheet.frames.findIndex(frame=>frame.frame_id===frameId)):'Missing sprite';
 const term=query.trim().toLocaleLowerCase();
 const matches=(name:string)=>name.toLocaleLowerCase().includes(term);
 const clips=browserOpen?(doc.document.animations??[]).filter(c=>matches(c.display_name??c.animation_id)):[];
 const sheets=browserOpen?(doc.document.assets??[]).map(a=>({asset:a,name:a.display_name??a.asset_id,frames:a.frames.map((f,i)=>({...f,label:spriteName(a,i)})).filter(f=>artworkURLs[f.frame_id]&&(matches(f.label)||matches(a.display_name??a.asset_id)))})).filter(a=>a.frames.length):[];
 if(sort==='name'){clips.sort((a,b)=>(a.display_name??a.animation_id).localeCompare(b.display_name??b.animation_id,undefined,{numeric:true}));sheets.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));for(const sheet of sheets)sheet.frames.sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true}));}
 const expanded=(id:string)=>!!term||!collapsed.has(id);
 function toggle(id:string){setCollapsed(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next;});}
 const heading=(id:string,label:string,count:number,icon='spritesheet')=><button type="button" className="placement-sheet-heading" aria-expanded={expanded(id)} onClick={()=>toggle(id)}><ChevronRight size={14} style={{transform:expanded(id)?'rotate(90deg)':undefined}}/><ToolIcon name={icon}/><strong>{label}</strong><small>{count}</small></button>;
 const empty=(filter==='static'||!clips.length)&&(filter==='animated'||!sheets.length);
 return <div className="placement-artwork-picker">
  <div className="placement-current-artwork" role="region" aria-label={frameId||animationId?'Current artwork':'Artwork selector'} data-current-artwork={animationId||frameId}>
   <button type="button" className="placement-artwork-toggle" aria-label="Browse artwork" aria-expanded={browserOpen} aria-controls={browserId} onClick={()=>{setHover('');setBrowserOpen(value=>!value);}}>
   {(frameId||animationId)&&<span className="placement-current-preview" aria-hidden="true">
    {currentAnimation?<><AnimationPreview clip={currentAnimation} doc={doc} sources={{}}/><img src={`${import.meta.env.BASE_URL}tool-icons/animation.png`} className="placement-animation-mark" alt=""/></>:!animationId&&artworkURLs[frameId]?<img src={artworkURLs[frameId]} alt="" draggable={false}/>:null}
   </span>}
   <span className="placement-current-copy">{(frameId||animationId)&&<span className="placement-artwork-kind"><ToolIcon name={animationId?'animation':'sprite'}/>{animationId?'Animation':'Sprite'}</span>}<strong className="placement-current-name">{frameId||animationId?currentName:'Artwork'}</strong></span>
   <ChevronRight size={16} className="placement-artwork-chevron" style={{transform:browserOpen?'rotate(90deg)':undefined}}/>
   </button>
  </div>
  {browserOpen&&<div id={browserId} className="placement-artwork-browser">
  <div className="placement-artwork-controls">
   <input type="search" aria-label="Search artwork" placeholder="Search artwork" value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className="placement-artwork-filter">{[['all','All'],['static','Static'],['animated','Animated']].map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}<select aria-label="Sort artwork" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Name</option><option value="sheet">Sheet order</option></select></div>
  </div>
  <div className="placement-artwork-results">
  {filter!=='static'&&clips.length>0&&<section>{heading('animations','Animations',clips.length,'animation')}{expanded('animations')&&<div className="placement-artwork-grid">{clips.map(c=><button type="button" key={c.animation_id} data-artwork-animation={c.animation_id} aria-pressed={animationId===c.animation_id} title={c.display_name??c.animation_id} onClick={()=>chooseAnimation(c.animation_id)} onMouseEnter={()=>setHover(c.animation_id)} onMouseLeave={()=>setHover('')} onFocus={()=>setHover(c.animation_id)} onBlur={()=>setHover('')}><div className="placement-artwork-thumb"><AnimationPreview clip={c} doc={doc} sources={{}} playing={hover===c.animation_id}/><img src={`${import.meta.env.BASE_URL}tool-icons/animation.png`} className="placement-animation-mark" alt=""/></div><span>{c.display_name??c.animation_id}</span></button>)}</div>}</section>}
  {filter!=='animated'&&sheets.map(({asset,name,frames})=><section key={asset.asset_id}>{heading(asset.asset_id,name,frames.length)}{expanded(asset.asset_id)&&<div className="placement-artwork-grid">{frames.map(f=><button type="button" key={f.frame_id} data-artwork-frame={f.frame_id} aria-pressed={!animationId&&frameId===f.frame_id} title={f.label} onClick={()=>chooseFrame(f.frame_id)}><div className="placement-artwork-thumb"><img src={artworkURLs[f.frame_id]} alt="" draggable={false}/></div><span>{f.label}</span></button>)}</div>}</section>)}
  {empty&&<p>No matching artwork.</p>}
  </div>
  {openAssets&&<button type="button" className="placement-open-assets" onClick={openAssets}><ToolIcon name="assets"/>Open Assets</button>}
  </div>}
 </div>;
}
