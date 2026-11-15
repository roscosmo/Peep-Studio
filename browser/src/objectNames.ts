import type {Command,DocumentResult,SceneObject} from './model';
import {spriteName} from './spriteNames';
export type ObjectNameModes=Record<string,Record<string,'artwork'|'custom'>>;
export function artworkName(doc:DocumentResult,object:SceneObject):string|undefined {
 if(object.animation_ref)return doc.document.animations?.find(a=>a.animation_id===object.animation_ref)?.display_name;
 const asset=doc.document.assets?.find(a=>a.frames.some(f=>f.frame_id===object.defaults.visual_ref));
 return asset?spriteName(asset,asset.frames.findIndex(f=>f.frame_id===object.defaults.visual_ref)):undefined;
}
export function nameMode(doc:DocumentResult,object:SceneObject):'artwork'|'custom' {
 if(object.kind!=='sprite')return 'custom';
 const frame=doc.document.assets?.flatMap(a=>a.frames).find(f=>f.frame_id===object.defaults.visual_ref);
 const label=artworkName(doc,object);
 // Exact matches only: never strip arbitrary suffixes from authored object names.
 return label&&(!object.display_name||object.display_name===label||(!object.animation_ref&&frame?.display_name===object.display_name))?'artwork':'custom';
}
export function objectName(doc:DocumentResult,sceneId:string,object:SceneObject,modes?:ObjectNameModes):string {
 return (modes?.[sceneId]?.[object.object_id]??nameMode(doc,object))==='artwork'
  ?artworkName(doc,object)??object.display_name??object.object_id:object.display_name??object.object_id;
}
export function synchronizeObjectNames(doc:DocumentResult,commands:Command[],saved?:ObjectNameModes){
 const modes: ObjectNameModes=structuredClone(saved??{}), projected=structuredClone(doc);
 for(const scene of doc.document.scenes)for(const object of scene.objects)(modes[scene.scene_id]??={})[object.object_id]??=nameMode(doc,object);
 for(const c of commands){
  if(c.kind==='asset.upsert'){const asset=c.asset as NonNullable<typeof doc.document.assets>[number];projected.document.assets=[...(projected.document.assets??[]).filter(a=>a.asset_id!==asset.asset_id),asset];}
  if(c.kind==='animation.upsert'){const animation=c.animation as NonNullable<typeof doc.document.animations>[number];projected.document.animations=[...(projected.document.animations??[]).filter(a=>a.animation_id!==animation.animation_id),animation];}
  const scene=projected.document.scenes.find(s=>s.scene_id===c.scene_id);if(!scene)continue;
  if(c.kind==='object.add'){const o=structuredClone(c.object as SceneObject);scene.objects.push(o);}
  const object=scene.objects.find(o=>o.object_id===c.object_id);if(!object)continue;
  if(c.kind==='object.delete')scene.objects=scene.objects.filter(o=>o.object_id!==c.object_id);
  if(c.kind==='object.rename'){object.display_name=String(c.display_name);(modes[scene.scene_id]??={})[object.object_id]='custom';}
  if(c.kind==='object.set_defaults')Object.assign(object.defaults,c.properties);
  if(c.kind==='object.bind_animation')object.animation_ref=String(c.animation_ref);
  if(c.kind==='object.clear_animation')delete object.animation_ref;
 }
 for(const c of commands)if(c.kind==='object.add'){const scene=projected.document.scenes.find(s=>s.scene_id===c.scene_id),o=scene?.objects.find(o=>o.object_id===(c.object as SceneObject).object_id);if(scene&&o)(modes[scene.scene_id]??={})[o.object_id]??=nameMode(projected,o);}
 const result=[...commands];
 for(const scene of projected.document.scenes)for(const object of scene.objects){
  const name=objectName(projected,scene.scene_id,object,modes);
  if(name!==object.display_name)result.push({kind:'object.rename',scene_id:scene.scene_id,object_id:object.object_id,display_name:name.slice(0,96)});
 }
 return {commands:result,modes};
}
