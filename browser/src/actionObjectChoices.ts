import type {DocumentResult,Scene} from './model';
import {objectEntity} from './gridAuthoring';
import {objectName} from './objectNames';
/** Display the owning gameplay object while retaining the visual ID required by actions. */
export function actionObjectChoices(doc:DocumentResult,scene:Scene){
 const choices=scene.objects.map(object=>{
  const owner=objectEntity(scene,object.object_id);
  const visualName=objectName(doc,scene.scene_id,object);
  const owned=owner?scene.objects.filter(o=>objectEntity(scene,o.object_id)?.entity_id===owner.entity_id):[];
  return {id:object.object_id,name:owner?(owned.length===1?owner.display_name:`${owner.display_name} · ${visualName}`):visualName};
 });
 return choices.map(c=>({...c,name:choices.filter(other=>other.name===c.name).length>1?`${c.name} · ${c.id}`:c.name}));
}
