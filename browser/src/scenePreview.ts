import {BrowserRuntime,PublicError,fromBase64,toBase64} from './runtime';
import {replaceArchiveFiles} from './projectArchive';
import type {DocumentResult} from './model';

/** Editor Scenes are not automatically members of a running game's graph. */
export function previewSceneIds(document:DocumentResult['document'],start:string){
 const scenes=new Map(document.scenes.map(s=>[s.scene_id,s])),definitions=new Map((document.project.flowchart_definitions??[]).map(f=>[f.flowchart_id,f]));
 if(!scenes.has(start))throw Error('Choose an existing Scene to preview.');
 const included=new Set<string>(),visitedDefinitions=new Set<string>();
 const visit=(value:unknown):void=>{
  if(!value||typeof value!=='object')return;
  for(const [key,item] of Object.entries(value)){
   if(key==='target_scene'&&typeof item==='string')add(item);
   else if((key==='definition_ref'||key==='flowchart_ref')&&typeof item==='string'&&definitions.has(item)&&!visitedDefinitions.has(item)){
    visitedDefinitions.add(item);visit(definitions.get(item));
   }else visit(item);
  }
 };
 const add=(id:string)=>{if(included.has(id))return;included.add(id);visit(scenes.get(id));};
 add(start);return included;
}

export async function prepareScenePreview(source:BrowserRuntime,document:DocumentResult,start:string){
 const included=previewSceneIds(document.document,start);
 const scenes=document.document.scenes.filter(s=>included.has(s.scene_id));
 // Imported maps belong to the authoring catalogue. Only maps referenced by
 // this execution graph belong to its preview, including legacy bindings.
 const mapRefs=new Set<string>();
 const collectMapRefs=(value:unknown):void=>{
  if(!value||typeof value!=='object')return;
  for(const [key,item] of Object.entries(value)){
   if(key==='asset_ref'&&typeof item==='string')mapRefs.add(item);
   else collectMapRefs(item);
  }
 };
 scenes.forEach(collectMapRefs);
 const maps=(document.document.map_assets??[]).filter(map=>mapRefs.has(map.asset_id));
 if(document.document.scenes.every(s=>included.has(s.scene_id))&&maps.length===(document.document.map_assets??[]).length)return null;
 if(!source.projectRoot)throw Error('The authoring project has no resource root.');
 // Export supplies resources only. Replace all source with the live document;
 // never save the author's session merely to start the emulator.
 const archive=await source.transport<{data_base64:string}>('project.export',{root:source.projectRoot});
 const paths=scenes.map((_,i)=>`scenes/studio-preview-${i}.state.json`);
 const d=document.document;
 const files:Record<string,unknown>={
  'project.json':{...d.project,entry_scene:start,scene_sources:paths,asset_sources:['assets/studio-preview.json']},
  'assets/studio-preview.json':{schema_id:'peepshow.authoring.assets',schema_version:1,assets:d.assets??[],animations:d.animations??[],audio_assets:(d.audio_assets??[]).map(a=>({asset_id:a.asset_id,asset_type:'sampled_sfx',source_path:a.source_path,source_format:'wav'})),audio_cues:d.audio_cues??[],map_assets:maps},
 };
 scenes.forEach((scene,i)=>files[paths[i]]=scene);
 const runtime=new BrowserRuntime(),unsubscribe=source.onFailure(()=>runtime.close());
 const close=()=>{unsubscribe();runtime.close();};
 try{
  await runtime.initialize();
  const imported=await runtime.transport<{root:string}>('project.import',{data_base64:toBase64(replaceArchiveFiles(fromBase64(archive.data_base64),files))});
  const projected=await runtime.rpc<DocumentResult>('project.load',{path:imported.root});
  if(!projected.document)throw new PublicError('PREVIEW_NOT_READY','The selected Scene graph could not be prepared for preview',{issues:(projected as DocumentResult&{issues?:unknown}).issues});
  return {runtime,document:projected,close};
 }catch(error){close();throw error;}
}
