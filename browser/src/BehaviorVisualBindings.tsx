import {useState} from 'react';
import type {Scene,DocumentResult,Command} from './model';
import {behaviors} from './behaviorAuthoring';
import {ownedVisuals,setInstanceVisualBindings} from './behaviorVisuals';
import {actionObjectChoices} from './actionObjectChoices';
export function BehaviorVisualBindings({scene,doc,instanceId,edit}:{scene:Scene;doc:DocumentResult;instanceId:string;edit:(make:(s:Scene)=>Command[])=>void}){
 const [name,setName]=useState(''),[visual,setVisual]=useState(''),[error,setError]=useState('');
 const instance=behaviors(scene).instances.find(i=>i.instance_id===instanceId);if(!instance)return null;
 const owned=ownedVisuals(scene,instance),choices=actionObjectChoices(doc,scene).filter(c=>owned.includes(c.id));
 const change=(bindings:NonNullable<typeof instance.visual_bindings>)=>{try{setInstanceVisualBindings(scene,instanceId,bindings);edit(s=>setInstanceVisualBindings(s,instanceId,bindings));setError('');return true;}catch(e){setError((e as Error).message);return false;}};
 return <details><summary>Visual bindings</summary><p>Use the same binding names in each linked object’s behaviour. Each binding selects this object’s own artwork.</p>{owned.length===1&&<small>Self is available automatically for the sole owned visual.</small>}
 {(instance.visual_bindings??[]).map((b,index)=><div className="field-pair" key={b.binding_ref}><label>{b.binding_ref}<select value={b.object_ref} onChange={e=>change(instance.visual_bindings!.map((v,i)=>i===index?{...v,object_ref:e.target.value}:v))}>{!owned.includes(b.object_ref)&&<option value={b.object_ref}>Unavailable · {b.object_ref}</option>}{choices.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button onClick={()=>change(instance.visual_bindings!.filter((_,i)=>i!==index))}>Remove binding</button></div>)}
 <label>Binding name<input value={name} placeholder="body" onChange={e=>setName(e.target.value)}/></label><label>Owned artwork<select value={visual} onChange={e=>setVisual(e.target.value)}><option value="">Choose…</option>{choices.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button disabled={!name.trim()||!visual} onClick={()=>{if(change([...(instance.visual_bindings??[]),{binding_ref:name.trim(),object_ref:visual}])){setName('');setVisual('');}}}>Add visual binding</button>{error&&<p role="alert">{error}</p>}</details>;
}
