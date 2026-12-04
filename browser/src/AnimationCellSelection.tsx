import {useState} from 'react';
import type {DocumentResult} from './model';
import {AnimationTimelinePreview} from './AnimationTimelinePreview';
import {AnimationPreview} from './AnimationPreview';
import {animationProblem,newAnimation} from './animationAuthoring';
import {animationCellGroups} from './animationCells';

export function AnimationCellSelection({doc,ids,urls,busy,create,createGrouped}:{doc:DocumentResult;ids:string[];urls:Record<string,string>;busy:boolean;create:()=>void;createGrouped:(ids:string[],columns:number,rows:number)=>void}){
 const [columns,setColumns]=useState(1),[rows,setRows]=useState(1);
 const [playing,setPlaying]=useState(true);
 const grouped=columns!==1||rows!==1;
 const clip=newAnimation(doc,ids);
 const canPreview=!animationProblem(doc,clip);
 let preview:ReturnType<typeof animationCellGroups>|undefined,error='';
 if(grouped)try{preview=animationCellGroups(doc,ids,columns,rows);}catch(e){error=(e as Error).message;}
 return <div className="animation-cell-selection"><div className="field-pair"><label>Columns per animation frame<input aria-label="Columns per animation frame" type="number" min={1} max={168} value={columns} disabled={busy} onChange={e=>setColumns(Number(e.target.value))}/></label><label>Rows per animation frame<input aria-label="Rows per animation frame" type="number" min={1} max={144} value={rows} disabled={busy} onChange={e=>setRows(Number(e.target.value))}/></label></div>
 {preview&&<><p>{preview.groups.length} animation {preview.groups.length===1?'frame':'frames'} · {preview.groups[0].source_rect.width} × {preview.groups[0].source_rect.height} pixels</p><div className="animation-cell-previews" aria-label="Combined animation frames">{preview.groups.map((group,i)=><figure key={i}><svg viewBox={`0 0 ${group.source_rect.width} ${group.source_rect.height}`} style={{width:group.source_rect.width*2,height:group.source_rect.height*2}}>{group.frames.map(frame=><image key={frame.frame_id} href={urls[frame.frame_id]} x={frame.source_rect!.x-group.source_rect.x} y={frame.source_rect!.y-group.source_rect.y} width={frame.source_rect!.width} height={frame.source_rect!.height}/>)}</svg><figcaption>{i+1}</figcaption></figure>)}</div></>}
 {(preview||(!grouped&&canPreview))&&<section className="animation-draft-preview" aria-label="Animation preview before creation"><div className="animation-preview">{preview?<AnimationTimelinePreview identity={JSON.stringify(preview.groups.map(group=>group.frames.map(frame=>frame.frame_id)))} durations={preview.groups.map(()=>250)} playing={playing}>{index=>{const group=preview!.groups[index];return <svg aria-hidden="true" viewBox={`0 0 ${group.source_rect.width} ${group.source_rect.height}`}>{group.frames.map(frame=><image key={frame.frame_id} href={urls[frame.frame_id]} x={frame.source_rect!.x-group.source_rect.x} y={frame.source_rect!.y-group.source_rect.y} width={frame.source_rect!.width} height={frame.source_rect!.height}/>)}</svg>;}}</AnimationTimelinePreview>:<AnimationPreview clip={clip} doc={doc} sources={{}} playing={playing}/>}</div><button onClick={()=>setPlaying(value=>!value)}>{playing?'Pause preview':'Play preview'}</button></section>}
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy||!ids.length||!!error} onClick={()=>grouped?createGrouped(ids,columns,rows):create()}>Create animation</button></div>;
}
