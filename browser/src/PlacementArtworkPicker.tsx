import {spriteName} from "./spriteNames";
import {useState} from "react";
import {ChevronRight,Play} from "lucide-react";
import type {DocumentResult} from "./model";
import {AnimationPreview} from "./AnimationPreview";

type Props={doc:DocumentResult;urls:Record<string,string>;frameId:string;animationId:string;chooseFrame:(id:string)=>void;chooseAnimation:(id:string)=>void;openAssets:()=>void};
export function PlacementArtworkPicker({doc,urls,frameId,animationId,chooseFrame,chooseAnimation,openAssets}:Props){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[sort,setSort]=useState('name');
 const [collapsed,setCollapsed]=useState<Set<string>>(()=>new Set()),[hover,setHover]=useState('');
 const term=query.trim().toLocaleLowerCase();
 const matches=(name:string)=>name.toLocaleLowerCase().includes(term);
 const clips=(doc.document.animations??[]).filter(c=>matches(c.display_name??c.animation_id));
 const sheets=(doc.document.assets??[]).map(a=>({asset:a,name:a.display_name??a.asset_id,frames:a.frames.map((f,i)=>({...f,label:spriteName(a,i)})).filter(f=>urls[f.frame_id]&&(matches(f.label)||matches(a.display_name??a.asset_id)))})).filter(a=>a.frames.length);
 if(sort==='name'){clips.sort((a,b)=>(a.display_name??a.animation_id).localeCompare(b.display_name??b.animation_id,undefined,{numeric:true}));sheets.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));for(const sheet of sheets)sheet.frames.sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true}));}
 const expanded=(id:string)=>!!term||!collapsed.has(id);
 function toggle(id:string){setCollapsed(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next;});}
 const heading=(id:string,label:string,count:number)=><button type="button" className="placement-sheet-heading" aria-expanded={expanded(id)} onClick={()=>toggle(id)}><ChevronRight size={14} style={{transform:expanded(id)?'rotate(90deg)':undefined}}/><strong>{label}</strong><small>{count}</small></button>;
 const empty=(filter==='static'||!clips.length)&&(filter==='animated'||!sheets.length);
 return <div className="placement-artwork-picker">
  <div className="placement-artwork-controls">
   <input type="search" aria-label="Search artwork" placeholder="Search artwork" value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className="placement-artwork-filter">{[['all','All'],['static','Static'],['animated','Animated']].map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}<select aria-label="Sort artwork" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Name</option><option value="sheet">Sheet order</option></select></div>
  </div>
  {filter!=='static'&&clips.length>0&&<section>{heading('animations','Animations',clips.length)}{expanded('animations')&&<div className="placement-artwork-grid">{clips.map(c=><button type="button" key={c.animation_id} aria-pressed={animationId===c.animation_id} title={c.display_name??c.animation_id} onClick={()=>chooseAnimation(c.animation_id)} onMouseEnter={()=>setHover(c.animation_id)} onMouseLeave={()=>setHover('')} onFocus={()=>setHover(c.animation_id)} onBlur={()=>setHover('')}><div className="placement-artwork-thumb"><AnimationPreview clip={c} doc={doc} sources={{}} playing={hover===c.animation_id||animationId===c.animation_id}/><Play size={12} className="placement-animation-mark"/></div><span>{c.display_name??c.animation_id}</span></button>)}</div>}</section>}
  {filter!=='animated'&&sheets.map(({asset,name,frames})=><section key={asset.asset_id}>{heading(asset.asset_id,name,frames.length)}{expanded(asset.asset_id)&&<div className="placement-artwork-grid">{frames.map(f=><button type="button" key={f.frame_id} aria-pressed={!animationId&&frameId===f.frame_id} title={f.label} onClick={()=>chooseFrame(f.frame_id)}><div className="placement-artwork-thumb"><img src={urls[f.frame_id]} alt="" draggable={false}/></div><span>{f.label}</span></button>)}</div>}</section>)}
  {empty&&<p>No matching artwork.</p>}
  <button type="button" onClick={openAssets}>Open Assets</button>
 </div>;
}
