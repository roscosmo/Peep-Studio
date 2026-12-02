import type {Scene} from './model';
import {gridEntities} from './gridAuthoring';
import {objectFacing} from './facingAuthoring';
export function FacingReferencePicker({scene,actor,value,change}:{scene:Scene;actor?:string;value?:string;change:(id:string)=>void}){
 const choices=gridEntities(scene).filter(e=>!actor||e.entity_id===actor).flatMap(e=>{const ref=objectFacing(scene,e.entity_id);return ref?[{id:ref.reference_id,label:e.display_name+' → Facing'}]:[];});
 return <label>Direction source<select value={value??''} onChange={e=>change(e.target.value)}><option value="">Choose Facing…</option>{value&&!choices.some(c=>c.id===value)&&<option value={value} disabled>Unavailable · {value}</option>}{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>;
}
