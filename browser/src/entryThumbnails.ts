import {diagnostics} from './diagnostics';
import type {Command,DocumentResult} from './model';
export type EntryFrame={width:number;height:number;row_stride_bytes:number;data_base64:string};
export class EntryThumbnails {
 private generation=0;
 private initialRefreshStarted=false;
 /** One initial render per opened project, shared across workspace remounts. */
 beginInitialRefresh(){if(this.initialRefreshStarted)return false;this.initialRefreshStarted=true;return true;}
 private epochs=new Map<string,number>();
 private frames=new Map<string,{epoch:number;frame:EntryFrame}>();
 reset(){this.generation++;this.initialRefreshStarted=false;this.epochs.clear();this.frames.clear();diagnostics.gauge('thumbnails.cached',0);}
 changed(sceneIds:string[],commands?:Command[],document?:DocumentResult['document'],previous?:DocumentResult['document']){
  const affected=new Set<string>();
  if(!commands){
   if(document&&previous){
    // Undo/redo returns source rather than its inverse commands. Compare that source
    // so a local background history step does not invalidate unrelated Scenes.
    const source=(scene:typeof document.scenes[number])=>{const {display_name,...rest}=scene;return JSON.stringify(rest);};
    const before=new Map(previous.scenes.map(scene=>[scene.scene_id,scene]));
    for(const scene of document.scenes)if(!before.has(scene.scene_id)||source(scene)!==source(before.get(scene.scene_id)!))affected.add(scene.scene_id);
    for(const scene of previous.scenes)if(!document.scenes.some(s=>s.scene_id===scene.scene_id))affected.add(scene.scene_id);
    const project=(value:typeof document.project)=>{const {entry_scene,project_name,editor,...rest}=value;return rest;};
    if(JSON.stringify([project(document.project),document.assets,document.animations,document.audio_assets,document.audio_cues])!==JSON.stringify([project(previous.project),previous.assets,previous.animations,previous.audio_assets,previous.audio_cues]))sceneIds.forEach(id=>affected.add(id));
    const maps=new Map(previous.map_assets?.map(map=>[map.asset_id,JSON.stringify(map)]));
    const changedMaps=new Set<string>();for(const map of document.map_assets??[])if(maps.get(map.asset_id)!==JSON.stringify(map))changedMaps.add(map.asset_id);
    for(const map of previous.map_assets??[])if(!document.map_assets?.some(m=>m.asset_id===map.asset_id))changedMaps.add(map.asset_id);
    for(const scene of document.scenes){const map=(scene.world as {map?:{asset_ref?:string}}|undefined)?.map??scene.machine_logic?.map_scene as {asset_ref?:string}|undefined;if(map?.asset_ref&&changedMaps.has(map.asset_ref))affected.add(scene.scene_id);}
   }else sceneIds.forEach(id=>affected.add(id));
  }
  for(const c of commands??[]){
   if(['scene.rename','scene.add','project.set_entry_scene'].includes(String(c.kind)))continue;
   if(c.kind==='map.base_colour.set'&&document){for(const scene of document.scenes){const maps=[(scene.world as {map?:{asset_ref?:string}}|undefined)?.map,(scene.machine_logic?.map_scene as {asset_ref?:string}|undefined)];if(maps.some(map=>map?.asset_ref===c.asset_id))affected.add(scene.scene_id);}continue;}
   if(typeof c.scene_id==='string')affected.add(c.scene_id);else sceneIds.forEach(id=>affected.add(id));
  }
  // A Scene entry can transitively include its Go to Scene destinations.
  if(document){const references=(value:unknown):string[]=>{if(!value||typeof value!=='object')return [];return Object.entries(value).flatMap(([key,v])=>key==='target_scene'&&typeof v==='string'?[v]:references(v));};const shared=references(document.project.flowchart_definitions);let changed=true;while(changed){changed=false;for(const scene of document.scenes)if(!affected.has(scene.scene_id)&&[...references(scene),...shared].some(id=>affected.has(id))){affected.add(scene.scene_id);changed=true;}}}
  for(const id of affected)this.epochs.set(id,(this.epochs.get(id)??0)+1);
 }
 capture(ids:string[]){return {generation:this.generation,epochs:Object.fromEntries(ids.map(id=>[id,this.epochs.get(id)??0]))};}
 accept(ticket:ReturnType<EntryThumbnails['capture']>,frames:{scene_id:string;framebuffer:EntryFrame}[]){
  if(ticket.generation!==this.generation)return;
  for(const item of frames){const epoch=ticket.epochs[item.scene_id];if(epoch===undefined||epoch!==(this.epochs.get(item.scene_id)??0)){diagnostics.count('thumbnails.obsoleteResults');continue;}
   this.frames.delete(item.scene_id);this.frames.set(item.scene_id,{epoch,frame:item.framebuffer});
   while(this.frames.size>32)this.frames.delete(this.frames.keys().next().value!);
  }diagnostics.gauge('thumbnails.cached',this.frames.size);
 }
 get(id:string){const item=this.frames.get(id);return item?{frame:item.frame,stale:item.epoch!==(this.epochs.get(id)??0)}:undefined;}
}
