import {DeleteLabel} from './DeleteLabel';
import {ToolIcon} from './WorkspaceControls';
import {InspectorIdentity} from './InspectorIdentity';
import {useState,useEffect} from 'react';
import type {AnimationClip,DocumentResult,Command} from './model';
import type {ArtworkSource} from './artworkConversion';
import {animationCommand} from './animationAuthoring';
import {AnimationPreview} from './AnimationPreview';
import {frameURL} from './VisualWorkspace';
export function AnimationEditor({clip,doc,sources,colour,busy,edit,selectedFrames,onDeleted}:{clip:AnimationClip;doc:DocumentResult;sources:Record<string,ArtworkSource>;colour:boolean;busy:boolean;edit:(commands:Command[],after?:()=>void)=>void;selectedFrames:string[];onDeleted:()=>void}){
 const [step,setStep]=useState(0),[playing,setPlaying]=useState(true),[error,setError]=useState('');
 useEffect(()=>setStep(i=>Math.min(i,clip.frame_refs.length-1)),[clip.frame_refs.length]);
 const commit=(next:AnimationClip)=>{try{const command=animationCommand(doc,next);setError('');edit([command]);}catch(e){setError((e as Error).message);}};
 const move=(delta:number)=>{const refs=[...clip.frame_refs],times=[...clip.frame_duration_ms],next=step+delta;[refs[step],refs[next]]=[refs[next],refs[step]];[times[step],times[next]]=[times[next],times[step]];commit({...clip,frame_refs:refs,frame_duration_ms:times});setStep(next);};
 const used=doc.document.scenes.flatMap(s=>s.objects.filter(o=>o.animation_ref===clip.animation_id));
 return <fieldset disabled={busy} className="animation-editor"><InspectorIdentity icon="animation" kind="Animation"><input aria-label="Animation name" key={clip.display_name} defaultValue={clip.display_name??clip.animation_id} maxLength={96} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==clip.display_name)commit({...clip,display_name:name});}}/></InspectorIdentity>
 <div className="animation-preview"><AnimationPreview clip={clip} doc={doc} sources={sources} colour={colour} playing={playing}/></div>
 <button onClick={()=>setPlaying(v=>!v)}>{playing?'Pause preview':'Play preview'}</button>
 <label>Cadence (ms)<input aria-label="Animation cadence" type="number" min={1} max={60000} key={clip.frame_duration_ms.join(',')} defaultValue={clip.frame_duration_ms[0]??250} onBlur={e=>{const ms=Number(e.target.value);if(clip.frame_duration_ms.some(n=>n!==ms))commit({...clip,frame_duration_ms:clip.frame_refs.map(()=>ms)});}}/></label>
 <span>Loop</span>
 <div className="animation-strip" aria-label="Animation frames">{clip.frame_refs.map((id,i)=>{const frame=doc.document.compiled_asset_frames?.find(f=>f.frame_id===id);return <button key={i} aria-label={`Animation frame ${i+1}`} aria-pressed={step===i} onClick={()=>setStep(i)}>{frame&&<img src={frameURL(frame)} alt=""/>}<small>{i+1}</small></button>;})}</div>
 <div className="animation-tools"><button disabled={busy||step===0} onClick={()=>move(-1)}>← Earlier</button><button disabled={busy||step>=clip.frame_refs.length-1} onClick={()=>move(1)}>Later →</button><button disabled={busy||clip.frame_refs.length>=256} onClick={()=>{const refs=[...clip.frame_refs],times=[...clip.frame_duration_ms];refs.splice(step+1,0,refs[step]);times.splice(step+1,0,times[step]);commit({...clip,frame_refs:refs,frame_duration_ms:times});}}>Repeat frame</button><button disabled={busy||clip.frame_refs.length===1} onClick={()=>{commit({...clip,frame_refs:clip.frame_refs.filter((_,i)=>i!==step),frame_duration_ms:clip.frame_duration_ms.filter((_,i)=>i!==step)});setStep(Math.max(0,step-1));}}><DeleteLabel icon="sprite">Remove frame</DeleteLabel></button></div>
 <button disabled={busy||!selectedFrames.length} onClick={()=>commit({...clip,frame_refs:[...clip.frame_refs,...selectedFrames],frame_duration_ms:[...clip.frame_duration_ms,...selectedFrames.map(()=>250)]})}>Append selected frames</button>
 {error&&<p role="alert">{error}</p>}
 <button className="asset-icon-action asset-icon-only" aria-label="Delete animation" disabled={busy||used.length>0} title={used.length?'Assigned to '+used.map(o=>o.display_name??o.object_id).join(', '):'Delete animation'} onClick={()=>edit([{kind:'animation.delete',animation_id:clip.animation_id}],onDeleted)}><ToolIcon name="delete"/></button>
 </fieldset>;
}
