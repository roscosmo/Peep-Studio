import type {Scene} from './model';
import {gridEntities} from './gridAuthoring';
import {objectFacing} from './facingAuthoring';
export function objectAttacks(scene:Scene,entityId:string){
 const logic=scene.machine_logic as any;
 return {attacks:(logic.presentation_groups?.groups??[]).filter((g:any)=>g.entity_ref===entityId),projectiles:(logic.projectiles?.projectiles??[]).filter((g:any)=>g.actor_ref===entityId)};
}
export function selfAttackDefaults(scene:Scene,entityId:string){
 const entity=gridEntities(scene).find(e=>e.entity_id===entityId),facing=objectFacing(scene,entityId);
 const owner=[facing?.writer?.id,entity?.position_writer].find(id=>scene.machine_logic.machines.some(m=>m.machine_id===id&&!m.machine_id.startsWith('behavior.')));
 return {owner_ref:owner??'',facing_ref:facing?.reference_id??''};
}
export function attackLabel(scene:Scene,id:string,entityId:string){return `${gridEntities(scene).find(e=>e.entity_id===entityId)?.display_name??entityId} → ${id}`;}
