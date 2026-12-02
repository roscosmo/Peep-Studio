import type {Scene,DocumentResult,Command} from './model';
import {gridEntities,type GridEntity} from './gridAuthoring';
// Older Studio versions repeated the primary visual as a zero-offset extra binding.
// Remove only that redundant entry; preserve authored offsets and other bindings.
export function attackBindingsNeedRepair(actor:GridEntity|undefined){return !!actor?.visual_ref&&!!actor.visual_bindings?.some(b=>b.object_ref===actor.visual_ref&&b.offset_x===0&&b.offset_y===0);}
export function repairedAttackBindings(actor:GridEntity){return (actor.visual_bindings??[]).filter(b=>!(b.object_ref===actor.visual_ref&&b.offset_x===0&&b.offset_y===0));}
// Compose public object/entity commands; presentation.start remains the single runtime action.
export function attackVisualCommands(scene:Scene,doc:DocumentResult,entityId:string,members:any[],names:Record<string,string>):Command[]{
 const actor=gridEntities(scene).find(e=>e.entity_id===entityId);
 if(!actor)throw Error('The owning object no longer exists.');
 const commands:Command[]=[],bindings=repairedAttackBindings(actor);
 for(const member of members){
  const id=member.object_ref;
  if(names[id]===undefined||scene.objects.some(o=>o.object_id===id))continue;
  const animationId=member.animation_ref||Object.values(member.directional_clips??{}).find(Boolean);
  const clip=doc.document.animations?.find(a=>a.animation_id===animationId);
  const frameId=clip?.frame_refs[0];
  const compiled=doc.document.compiled_asset_frames?.find(f=>f.frame_id===frameId);
  const rect=doc.document.assets?.flatMap(a=>a.frames).find(f=>f.frame_id===frameId)?.source_rect;
  if(!frameId||(!compiled&&!rect))throw Error(`Choose an animation with artwork for ${names[id]||'the additional visual'} before applying.`);
  commands.push({kind:'object.add',scene_id:scene.scene_id,object:{object_id:id,display_name:names[id]||'Additional visual',kind:'sprite',width:compiled?.width??rect!.width,height:compiled?.height??rect!.height,z_order:Math.min(255,scene.objects.length+commands.length),layer:'SCENE',defaults:{x:0,y:0,visible:false,visual_ref:frameId}}});
  bindings.push({object_ref:id,offset_x:0,offset_y:0});
 }
 if(commands.length||attackBindingsNeedRepair(actor))commands.push({kind:'scene.entity.set',scene_id:scene.scene_id,entity_id:entityId,changes:{visual_bindings:bindings}});
 return commands;
}
