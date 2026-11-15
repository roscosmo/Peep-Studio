import type {Scene} from "./model";
import type {Preview} from "./preview";
import {gridEntities} from "./gridAuthoring";

// Runtime visuals are camera-relative. Map coordinates stay independent of the viewport.
export function liveMapObjects(scene:Scene,preview:Preview){
 if(preview.scene?.scene_id!==scene.scene_id)return [];
 const owners=new Map<string,string>();
 for(const entity of gridEntities(scene)){
  if(entity.visual_ref)owners.set(entity.visual_ref,entity.display_name);
  for(const binding of entity.visual_bindings??[])owners.set(binding.object_ref,entity.display_name);
 }
 const camera=preview.world?.camera??{x:0,y:0};
 return (preview.objects??[]).filter(o=>owners.has(o.object_id)&&o.effective.visible)
  .sort((a,b)=>(a.effective.z_order??0)-(b.effective.z_order??0))
  .map(o=>({id:o.object_id,name:owners.get(o.object_id)!,x:o.effective.x+camera.x,y:o.effective.y+camera.y,width:o.effective.width,height:o.effective.height,frameId:o.effective.static_frame_ref??o.effective.visual_ref,inverted:o.effective.inverted??false}));
}
