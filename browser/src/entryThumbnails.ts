import {diagnostics} from './diagnostics';
import type {Command} from './model';
export type EntryFrame={width:number;height:number;row_stride_bytes:number;data_base64:string};
export class EntryThumbnails {
 private generation=0;
 private epochs=new Map<string,number>();
 private frames=new Map<string,{epoch:number;frame:EntryFrame}>();
 reset(){this.generation++;this.epochs.clear();this.frames.clear();diagnostics.gauge('thumbnails.cached',0);}
 changed(sceneIds:string[],commands?:Command[]){
  const affected=new Set<string>();
  if(!commands)sceneIds.forEach(id=>affected.add(id));
  for(const c of commands??[]){
   if(['scene.rename','scene.add','project.set_entry_scene'].includes(String(c.kind)))continue;
   if(typeof c.scene_id==='string')affected.add(c.scene_id);else sceneIds.forEach(id=>affected.add(id));
  }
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
