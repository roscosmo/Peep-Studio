import type {DragEvent} from 'react';
import {ArrowUp,ArrowDown,X,GripVertical} from 'lucide-react';
import type {Scene,Command} from './model';
import {gridEntities} from './gridAuthoring';
import {gameplayGroups,groupMemberChange,removeGroupMember,objectDragType} from './gameplayGroups';
import {HierarchyBranch} from './HierarchyBranch';

type Props={scene:Scene;id:string;busy:boolean;edit:(build:(s:Scene)=>Command[])=>void;selectObject:(id:string)=>void};
export function objectDrag(e:DragEvent,sceneId:string,entityId:string){e.dataTransfer.setData(objectDragType,JSON.stringify({sceneId,entityId}));e.dataTransfer.effectAllowed='copyMove';}
export function GroupMembers({scene,id,busy,edit,selectObject}:Props){
 const group=gameplayGroups(scene).find(g=>g.group_id===id);if(!group)return null;
 const drop=(e:DragEvent,index?:number)=>{
  e.preventDefault();e.stopPropagation();e.currentTarget.classList.remove('group-drop-active');if(busy)return;
  try{const value=JSON.parse(e.dataTransfer.getData(objectDragType));if(value.sceneId!==scene.scene_id||typeof value.entityId!=='string')return;
   edit(s=>groupMemberChange(s,id,value.entityId,index));}catch{return;}
 };
 const over=(e:DragEvent)=>{if(!busy&&e.dataTransfer.types.includes(objectDragType)){e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy';e.currentTarget.classList.add('group-drop-active');}};
 return <div className="group-members" data-group-id={id} onDragOver={over} onDragLeave={e=>e.currentTarget.classList.remove('group-drop-active')} onDrop={e=>drop(e)}>
  {!group.members.length&&<div className="group-empty">No members</div>}
  {group.members.map((member,index)=>{const name=gridEntities(scene).find(o=>o.entity_id===member.entity_ref)?.display_name??member.entity_ref;
   const move=(to:number)=>edit(s=>groupMemberChange(s,id,member.entity_ref,to));
   return <div key={member.entity_ref} className="group-member" data-entity-id={member.entity_ref} draggable={!busy} onDragStart={e=>objectDrag(e,scene.scene_id,member.entity_ref)} onDragOver={over} onDrop={e=>{
    const rect=e.currentTarget.getBoundingClientRect();let target=index+(e.clientY>rect.top+rect.height/2?1:0);
    try{const source=JSON.parse(e.dataTransfer.getData(objectDragType));const from=group.members.findIndex(m=>m.entity_ref===source.entityId);if(from>=0&&from<target)target--;}catch{}
    drop(e,target);
   }}>
    <GripVertical size={12}/><button className="group-member-name" onClick={()=>selectObject(member.entity_ref)}>{name}</button>
    <button title="Earlier" aria-label={`Move ${name} earlier`} disabled={busy||index===0} onClick={()=>move(index-1)}><ArrowUp size={12}/></button>
    <button title="Later" aria-label={`Move ${name} later`} disabled={busy||index===group.members.length-1} onClick={()=>move(index+1)}><ArrowDown size={12}/></button>
    <button title="Remove from group" aria-label={`Remove ${name} from group`} disabled={busy} onClick={()=>edit(s=>removeGroupMember(s,id,member.entity_ref))}><X size={12}/></button>
   </div>;
  })}
 </div>;
}
export function GroupHierarchy(props:Props&{name:string;selected:boolean;selectGroup:()=>void}){
 const {scene,id,busy,edit}=props;
 return <div className="group-tree" data-group-id={id} onDragOver={e=>{if(!busy&&e.dataTransfer.types.includes(objectDragType)){e.preventDefault();e.currentTarget.classList.add('group-drop-active');}}} onDragLeave={e=>e.currentTarget.classList.remove('group-drop-active')} onDrop={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.classList.remove('group-drop-active');if(busy)return;try{const value=JSON.parse(e.dataTransfer.getData(objectDragType));if(value.sceneId===scene.scene_id)edit(s=>groupMemberChange(s,id,value.entityId));}catch{}}}>
 <HierarchyBranch icon={<img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/groups.png`} alt=""/>} label={props.name} selected={props.selected} onSelect={props.selectGroup}><GroupMembers {...props}/></HierarchyBranch>
 </div>;
}
