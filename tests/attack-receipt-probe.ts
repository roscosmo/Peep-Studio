import {debugInspection,debugValueText} from '../browser/src/DebugInspector';
import {debugVisualObjects,paintDebugVisual} from '../browser/src/debugVisual';
import {saveArchive} from '../browser/src/projectArchive';
import {emptyLayout} from '../browser/src/layout';
import {BrowserRuntime,fromBase64,toBase64} from '../browser/src/runtime';
import {PreviewHost} from '../browser/src/preview';
import {type DocumentResult,type Command,addTrigger} from '../browser/src/model';
import {sheetAsset,placeObject} from '../browser/src/visualAuthoring';
import {attachMap,relativeResource,mapBinding} from '../browser/src/mapAuthoring';
import {objectArtwork} from '../browser/src/mapObjects';
import {gridEntities} from '../browser/src/gridAuthoring';
import {facingCommands,objectFacing,setDirectionalArtwork} from '../browser/src/facingAuthoring';

export async function probe(){
 const r=new BrowserRuntime(),h=new PreviewHost(r),checks:string[]=[];const check=(v:unknown,label:string)=>{if(!v)throw Error(label);checks.push(label);};
 try{
  await r.initialize();const {root}=await r.transport('project.allocate');
  let d=await r.rpc<DocumentResult>('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const scene=()=>d.document.scenes[0],apply=async(commands:Command[])=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
  const c=document.createElement('canvas');c.width=32;c.height=16;const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,32,16);ctx.fillStyle='black';ctx.fillRect(0,0,8,16);ctx.fillRect(24,0,8,16);
  const png=c.toDataURL().split(',')[1];await r.transport('file.write',{root,path:'imports/sheet.png',data_base64:png});
  await apply([{kind:'asset.upsert',asset:sheetAsset('sheet','Sheet','imports/sheet.png',32,16,{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0})},{kind:'map.create',asset_id:'world',width:12,height:10,tile_width:16,tile_height:16}]);
  await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[{firstgid:1,name:'Tile',image:relativeResource(d.document.map_assets[0].source_path,'imports/sheet.png'),imagewidth:32,imageheight:16,tilewidth:16,tileheight:16,columns:2,tilecount:2}]},attachMap(scene(),d.document.map_assets[0]),{kind:'scene.entity.add',scene_id:'main',entity_id:'player',display_name:'Player',position:{x:2,y:2}}]);
  await apply([{kind:'scene.map.attach',scene_id:'main',map:{...mapBinding(scene()),occupancy:[{entity_ref:'player'}]}}]);
  await apply([{kind:'map.paint',asset_id:'world',layer_id:1,cells:[{x:2,y:2,tile:2}]}]);
  await apply(objectArtwork(d,scene(),gridEntities(scene())[0],'sheet.frame_1'));
  await apply(facingCommands(scene(),'player','left','main'));
  await apply(setDirectionalArtwork(d,scene(),gridEntities(scene())[0],'right','sheet.frame_2'));
  await apply([{kind:'scene.entity.set',scene_id:'main',entity_id:'player',changes:{position_writer:'main'}}]);

  await apply([{kind:'animation.upsert',animation:{animation_id:'attack',frame_refs:['sheet.frame_1','sheet.frame_2'],frame_duration_ms:[100,100],loop_policy:'once'}}]);
  await apply([{kind:'object.add',scene_id:'main',object:{object_id:'sword',kind:'sprite',width:16,height:16,z_order:5,layer:'SCENE',defaults:{x:0,y:0,visible:false,visual_ref:'sheet.frame_1'}}},{kind:'scene.entity.set',scene_id:'main',entity_id:'player',changes:{visual_bindings:[{object_ref:'sword',offset_x:0,offset_y:0}]}}]);
  const body=gridEntities(scene())[0].visual_ref!;
  const graph=structuredClone(scene().machine_logic) as any;
  graph.machines[0].object_writes=[{object_ref:body,properties:['visual_ref']},{object_ref:'sword',properties:['visual_ref','visible']}];
  graph.events.push({event_id:'finished',display_name:'Finished'});
  graph.presentation_groups={version:1,groups:[{group_id:'attack',owner_ref:'main',entity_ref:'player',facing_ref:objectFacing(scene(),'player')!.reference_id,members:[{member_id:'body',object_ref:body,animation_ref:'attack'},{member_id:'sword',object_ref:'sword',animation_ref:'attack',temporary_visible:true,attachment:{forward:1,right:0}}],completion:{machine_ref:'main',event_ref:'finished'}}]};
  graph.routes.push({route_id:'completed',machine_ref:'main',event_ref:'finished',from_states:['start'],trigger_scope:'state',response:{root:'end',nodes:[{node_id:'end',kind:'return'}]}});
  await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:graph}]);
  const trigger=addTrigger(scene(),'start','BUTTON_A','press');await apply(trigger.commands);
  const route=scene().machine_logic.routes.find(v=>v.route_id===trigger.id)!;
  await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'play',nodes:[{node_id:'play',kind:'actions',actions:[{kind:'presentation.start',group_ref:'attack'}],next:'end'},{node_id:'end',kind:'return'}]}}}]);
  if(d.execution_issues?.length)return {api:166,issues:d.execution_issues};await h.start(d,'main');await h.input('BUTTON_A',true,h.snapshot?.scope_input?.generation);
  const results:any[]=[];for(let i=0;i<8;i++){try{await h.advance(250);results.push({step:i,next:h.snapshot?.next_update_ms});}catch(e){results.push({step:i,error:String(e)});break;}}
  return {api:166,results};
 }finally{r.close();}
}
