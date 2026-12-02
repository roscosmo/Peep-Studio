import type {Scene,Command} from './model';
import {behaviors,type Instance} from './behaviorAuthoring';
import {gridEntities} from './gridAuthoring';
export function ownedVisuals(scene:Scene,instance:Instance){
 const entity=gridEntities(scene).find(e=>e.entity_id===instance.entity.owner_id);
 return [...new Set([entity?.visual_ref,...(entity?.visual_bindings??[]).map(b=>b.object_ref)].filter((id):id is string=>!!id))];
}
export function behaviorVisualChoices(scene:Scene,behaviorId:string){
 const instances=behaviors(scene).instances.filter(i=>i.behavior_ref===behaviorId);
 const aliases=[...new Set(instances.flatMap(i=>i.visual_bindings?.map(b=>b.binding_ref)??[]))];
 const valid=(i:Instance,alias:string)=>{const owned=ownedVisuals(scene,i),bound=i.visual_bindings?.find(b=>b.binding_ref===alias);return bound?owned.includes(bound.object_ref):alias==='self'&&owned.length===1;};
 return [...new Set(['self',...aliases])].map(id=>({id,name:id==='self'?'Self':id,disabled:instances.some(i=>!valid(i,id))}));
}
export function setInstanceVisualBindings(scene:Scene,instanceId:string,bindings:NonNullable<Instance['visual_bindings']>):Command[]{
 const all=structuredClone(behaviors(scene)),instance=all.instances.find(i=>i.instance_id===instanceId);
 if(!instance)throw Error('Behaviour instance no longer exists.');
 const names=new Set<string>(),owned=ownedVisuals(scene,instance);
 for(const binding of bindings){if(!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(binding.binding_ref)||names.has(binding.binding_ref))throw Error('Use a unique visual binding name with letters, numbers, dots, underscores or hyphens.');if(!owned.includes(binding.object_ref))throw Error('Choose artwork owned by this object.');names.add(binding.binding_ref);}
 instance.visual_bindings=bindings;
 return [{kind:'scene.machines.set',scene_id:scene.scene_id,machine_logic:{...scene.machine_logic,instance_behaviors:all}}];
}
