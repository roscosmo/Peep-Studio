import {mapBinding} from './mapAuthoring';
import type {Command,Scene,DocumentResult} from './model';
export type BackgroundMode='white'|'black'|'map';
export function sceneBackground(scene:Scene):BackgroundMode {
 return scene.background?.mode??(mapBinding(scene)?'map':'white');
}
export function backgroundAuthoringAllowed(hello:unknown){
 const capability=(hello as {authoring_foundation?:{scene_background?:{command?:string;modes?:string[]}}})?.authoring_foundation?.scene_background;
 return capability?.command==='scene.background.set'&&['white','black','map'].every(mode=>capability.modes?.includes(mode));
}
export function setSceneBackground(scene:Scene,mode:BackgroundMode):Command {
 if(!['white','black','map'].includes(mode))throw Error('Choose White, Black or Map.');
 return {kind:'scene.background.set',scene_id:scene.scene_id,mode};
}
export function backgroundGuidance(scene:Scene){
 const mode=sceneBackground(scene),attached=!!mapBinding(scene);
 return mode==='map'&&!attached?'Attach a map, or choose White or Black as the Game background.':mode!=='map'&&attached?'Set Game background to Map in Scene properties. Use View background in Scene for a White/Black editing surface; detach the map only if it should not be part of the game.':'';
}

export function changeSceneBackground(scene:Scene,mode:BackgroundMode):Command[]{
 return [...(mode!=='map'&&mapBinding(scene)?[{kind:'scene.map.detach',scene_id:scene.scene_id}]:[]),setSceneBackground(scene,mode)];
}
/** Authoring references matter even when their response is not executable yet. */
export function mapLogicReferences(scene:Scene,document:DocumentResult):string[]{
 const map=mapBinding(scene);if(!map)return [];
 const names=new Map<string,string>([[map.asset_ref,'Map']]);
 const world=scene.world as {entities?:{entity_id:string;display_name?:string;visual_ref?:string;visual_bindings?:{object_ref:string}[]}[]}|undefined;
 for(const e of world?.entities??[]){const name=e.display_name??e.entity_id;names.set(e.entity_id,name);if(e.visual_ref)names.set(e.visual_ref,name);for(const b of e.visual_bindings??[])names.set(b.object_ref,name);}
 const found=new Set<string>(),visited=new Set<string>();
 const definitions=new Map((document.document.project.flowchart_definitions??[]).map(f=>[f.flowchart_id,f]));
 const visit=(value:unknown):void=>{
  if(!value||typeof value!=='object')return;
  for(const [key,item] of Object.entries(value)){
   if(key==='map_scene')continue; // The attachment itself is not game logic.
   if(typeof item==='string'){
    if((key.endsWith('_ref')||key==='owner_id'||key==='asset_id'||key==='object_id')&&names.has(item))found.add(names.get(item)!);
    if(key==='kind'&&/^(camera\.|world\.|destination\.|collision\.|entity\.)/.test(item))found.add('Map / camera logic');
    if((key==='definition_ref'||key==='flowchart_ref')&&definitions.has(item)&&!visited.has(item)){visited.add(item);visit(definitions.get(item));}
   }else {if(key==='object_writes'&&Array.isArray(item))for(const id of item)if(typeof id==='string'&&names.has(id))found.add(names.get(id)!);visit(item);}
  }
 };
 visit(scene.machine_logic);visit(scene.states);
 return [...found];
}
