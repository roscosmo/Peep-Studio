import type {Scene,Logic} from './model';
import {gridEntities} from './gridAuthoring';
export function claimAttackWrites(scene:Scene,logic:Logic,ownerId:string,members:any[]):Logic{
 const next=structuredClone(logic),owner=next.machines.find(m=>m.machine_id===ownerId);
 if(!owner)throw Error('Choose a controlling machine.');
 for(const member of members){
  const id=member.object_ref,required=['visual_ref',...(member.temporary_visible?['visible']:[])];
  for(const machine of next.machines)if(machine.machine_id!==ownerId&&(machine.object_writes as any[]).some(w=>w.object_ref===id&&w.properties.some((p:string)=>required.includes(p))))throw Error('Another machine controls this artwork. Choose its controller.');
  let write=(owner.object_writes as any[]).find(w=>w.object_ref===id);
  if(!write)owner.object_writes.push(write={object_ref:id,properties:[]});
  // World bindings own both position axes. Repair the competing claims added by
  // the old attack editor, scoped to this attack's visuals and controlling machine.
  const bound=gridEntities(scene).some(e=>e.visual_ref===id||e.visual_bindings?.some(b=>b.object_ref===id));
  write.properties=[...new Set([...write.properties.filter((p:string)=>!bound||!['x','y'].includes(p)),...required])];
 }
 return next;
}
