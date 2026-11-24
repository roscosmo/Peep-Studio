import {useEffect,useState} from 'react';
import type {DocumentResult} from './model';
export type CreateDestination=(name:string)=>Promise<string|undefined>;
/** Shared destination picker: create in context, keeping the caller's editing selection. */
export function SceneDestinationField(p:{doc:DocumentResult;sceneId:string;value:string;disabled?:boolean;ariaLabel:string;change:(id:string)=>void;create?:CreateDestination;existingRestart?:boolean}){
 const [adding,setAdding]=useState(false),[name,setName]=useState('New Scene'),[pending,setPending]=useState(false),[error,setError]=useState(''),[created,setCreated]=useState<string|null>(null);
 const working=pending||created!==null;
 useEffect(()=>{if(!created||!p.doc.document.scenes.some(s=>s.scene_id===created))return;setCreated(null);setAdding(false);try{p.change(created);}catch(cause){setError((cause as Error).message);}},[created,p.doc]);
 async function create(){const trimmed=name.trim();if(!trimmed||trimmed.length>96){setError('Enter a Scene name (1–96 characters).');return;}setPending(true);setError('');try{const id=await p.create?.(trimmed);if(id){setCreated(id);}else setError('Scene creation did not complete. Your current destination is unchanged.');}catch(cause){setError((cause as Error).message);}finally{setPending(false);}}
 return <><label>Destination Scene<select aria-label={p.ariaLabel} value={adding?'$new':p.value} disabled={p.disabled||working} onChange={e=>{if(e.target.value==='$new'){setAdding(true);setError('');}else{setAdding(false);p.change(e.target.value);}}}>
 <option value="">Choose Scene…</option>{p.value&&!p.doc.document.scenes.some(s=>s.scene_id===p.value)&&<option value={p.value}>Missing Scene · {p.value}</option>}
 {p.doc.document.scenes.map(s=><option key={s.scene_id} value={s.scene_id} disabled={p.existingRestart&&s.scene_id===p.sceneId}>{s.display_name}{s.scene_id===p.sceneId?' · Restart':''}</option>)}{p.create&&<option value="$new">New Scene…</option>}</select></label>
 {adding&&<section aria-label="Create destination Scene"><label>Scene name<input aria-label="New Scene name" value={name} maxLength={96} disabled={working||p.disabled} onChange={e=>setName(e.target.value)}/></label><button disabled={working||p.disabled} onClick={()=>void create()}>{working?'Creating Scene…':'Create Scene'}</button><button disabled={working} onClick={()=>{setAdding(false);setError('');}}>Cancel</button></section>}{error&&<p role="alert">{error}</p>}</>;
}
