import {DeleteLabel} from './DeleteLabel';
import {InspectorIdentity} from './InspectorIdentity';
import {GroupMembers} from "./GroupMembers";
import type {Scene,Command} from './model';
import {behaviors} from './behaviorAuthoring';
import {gridEntities} from './gridAuthoring';
import {gameplayGroups,groupMemberChange,removeGroupMember,setGroup,type GameplayGroup} from './gameplayGroups';
export function GameplayGroupInspector({scene,id,busy,edit,selectObject}:{scene:Scene;id:string;busy:boolean;selectObject:(id:string)=>void;edit:(build:(s:Scene)=>Command[])=>void}){
 const g=gameplayGroups(scene).find(g=>g.group_id===id);if(!g)return <p>Group no longer exists.</p>;
 const change=(fn:(g:GameplayGroup)=>GameplayGroup)=>edit(s=>[setGroup(s,fn(gameplayGroups(s).find(x=>x.group_id===id)!))]);
 const all=behaviors(scene),objects=gridEntities(scene);
 const definitions=g.members.map(m=>all.behaviors.find(b=>b.behavior_id===all.instances.find(i=>i.instance_id===m.instance_ref)?.behavior_ref));
 const properties=(definitions[0]?.properties??[]).filter(p=>p.value_type==='bool'&&definitions.every(b=>b?.properties.some(q=>q.name===p.name&&q.value_type==='bool')));
 return <fieldset disabled={busy}><InspectorIdentity icon="groups" kind="Group"><input aria-label="Group name" key={g.display_name} defaultValue={g.display_name} onBlur={e=>{const display_name=e.currentTarget.value.trim();if(display_name&&display_name!==g.display_name)change(v=>({...v,display_name}));}}/></InspectorIdentity>
 <h3>Members · execution order</h3>
 <GroupMembers scene={scene} id={id} busy={busy} edit={edit} selectObject={selectObject}/>
 <details><summary>Add members</summary><div className="group-candidates">{all.instances.map(i=>{const member=g.members.some(m=>m.instance_ref===i.instance_id);return <label className="check-field" key={i.instance_id}><input type="checkbox" checked={member} disabled={!member&&g.members.length>=8} onChange={e=>{const checked=e.currentTarget.checked;edit(s=>checked?groupMemberChange(s,id,i.entity.owner_id):removeGroupMember(s,id,i.entity.owner_id));}}/>{objects.find(o=>o.entity_id===i.entity.owner_id)?.display_name??i.instance_id}</label>;})}</div></details>
 <details><summary>Eligibility</summary><label>Boolean property<select value={g.eligible_when?.property_ref??''} onChange={e=>{const property_ref=e.currentTarget.value;change(v=>{const n={...v};if(property_ref)n.eligible_when={property_ref,value:v.eligible_when?.value??true};else delete n.eligible_when;return n;});}}><option value="">All members</option>{g.eligible_when&&!properties.some(p=>p.name===g.eligible_when?.property_ref)&&<option value={g.eligible_when.property_ref}>Unavailable · {g.eligible_when.property_ref}</option>}{properties.map(p=><option key={String(p.name)} value={String(p.name)}>{String(p.display_name??p.name)}</option>)}</select></label>{g.eligible_when&&<label>Required value<select value={String(g.eligible_when.value)} onChange={e=>{const value=e.currentTarget.value==='true';change(v=>({...v,eligible_when:{...v.eligible_when!,value}}));}}><option value="true">True</option><option value="false">False</option></select></label>}</details>
 <button className="danger" onClick={()=>edit(s=>[{kind:'scene.gameplay_group.remove',scene_id:s.scene_id,group_id:id}])}><DeleteLabel icon="groups">Delete group</DeleteLabel></button></fieldset>;
}
