import {nextId,type Scene,type Command,type DocumentResult} from "./model";
import {mapBinding} from "./mapAuthoring";
import {gridEntities,type GridEntity} from "./gridAuthoring";
import {placeObject,assignSprite} from "./visualAuthoring";
import {objectBehavior} from "./behaviorAuthoring";
import {gameplayGroups,setGroup} from "./gameplayGroups";
export function createMapObject(scene:Scene,position:{x:number;y:number}){
  if(!mapBinding(scene))throw Error("Attach a map to this Scene first.");
  const id=nextId("entity",gridEntities(scene).map(e=>e.entity_id));
  return {id,commands:[{kind:"scene.entity.add",scene_id:scene.scene_id,entity_id:id,display_name:"New object",position}] as Command[]};
}
export function objectArtwork(doc:DocumentResult,scene:Scene,entity:GridEntity,frameId:string):Command[]{
  if(!frameId)return [{kind:"scene.entity.set",scene_id:scene.scene_id,entity_id:entity.entity_id,changes:{visual_ref:null,...(entity.visual_bindings?.length?{visual_bindings:[]}:{})}}];
  const frame=doc.document.compiled_asset_frames?.find(f=>f.frame_id===frameId);
  if(!frame)throw Error("Choose an imported sprite.");
  const visualId=entity.visual_ref??entity.visual_bindings?.[0]?.object_ref;
  if(visualId&&scene.objects.some(o=>o.object_id===visualId))return [...(scene.objects.find(o=>o.object_id===visualId)?.animation_ref?[{kind:'object.clear_animation',scene_id:scene.scene_id,object_id:visualId}]:[]),...assignSprite({...scene,objects:scene.objects.map(o=>{if(o.object_id!==visualId)return o;const copy={...o};delete copy.animation_ref;return copy;})},visualId,frame)];
  const visual=placeObject(scene,{x:0,y:0},frame);
  return [...visual.commands,{kind:"scene.entity.set",scene_id:scene.scene_id,entity_id:entity.entity_id,changes:{visual_ref:visual.id}}];
}
export function setObjectCollision(scene:Scene,id:string,enabled:boolean):Command{
  const map=mapBinding(scene);if(!map)throw Error("The Scene has no map.");
  return {kind:"scene.map.attach",scene_id:scene.scene_id,map:{...map,occupancy:[...map.occupancy.filter(o=>(o as {entity_ref:string}).entity_ref!==id),...(enabled?[{entity_ref:id}]:[])]}};
}
export function deleteMapObjects(scene:Scene,ids:string[]):Command[]{
  const removed=new Set(ids);
  const groups=gameplayGroups(scene).filter(group=>group.members.some(member=>removed.has(member.entity_ref)));
  return [
    ...groups.map(group=>setGroup(scene,{...group,members:group.members.filter(member=>!removed.has(member.entity_ref))})),
    ...[...removed].map(entity_id=>{
      const instance=objectBehavior(scene,entity_id);
      // A duplicated enemy is a complete placement, not just an entity override.
      // Keep external references protected; the backend refuses referenced removals.
      return instance
        ? {kind:"scene.actor.remove",scene_id:scene.scene_id,instance_ref:instance.instance_id,remove_connections:false}
        : {kind:"scene.entity.remove",scene_id:scene.scene_id,entity_id};
    }),
  ];
}
