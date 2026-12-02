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

export async function debuggerVisualCheck(){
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
  const graph=structuredClone(scene().machine_logic);graph.destinations=[{destination_id:'right',entity_ref:'player',cell:{kind:'adjacent',direction:'right'},include_actors:false}];await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:graph}]);
  const foreground=placeObject(scene(),{x:53,y:36},d.document.compiled_asset_frames![0]);await apply(foreground.commands);
  const screen=placeObject(scene(),{x:100,y:80},d.document.compiled_asset_frames![0]);await apply(screen.commands);
  const trigger=addTrigger(scene(),'start','BUTTON_A','press');await apply(trigger.commands);
  const route=scene().machine_logic.routes.find(v=>v.route_id===trigger.id)!;
  await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'clear',nodes:[{node_id:'clear',kind:'decision',label:'Clear?',condition:{kind:'destination.clear',destination_ref:'right'},when_true:{label:'Clear',next:'move'},when_false:{label:'Blocked',next:'done'}},{node_id:'move',kind:'actions',actions:[{kind:'destination.move',destination_ref:'right'}],next:'face'},{node_id:'face',kind:'actions',actions:[{kind:'facing.set',reference_ref:objectFacing(scene(),'player')!.reference_id,direction:'right'}],next:'done'},{node_id:'done',kind:'return',target_state:'start'}]}}}]);
  const screenTrigger=addTrigger(scene(),'start','BUTTON_B','press');await apply(screenTrigger.commands);
  const screenGraph=structuredClone(scene().machine_logic);screenGraph.machines[0].object_writes=[{object_ref:screen.id,properties:['x','y']}];
  screenGraph.routes.find(r=>r.route_id===screenTrigger.id)!.response={root:'move_screen',nodes:[{node_id:'move_screen',kind:'actions',actions:[{kind:'object.move_by',object_ref:screen.id,dx:5,dy:0}],next:'done_screen'},{node_id:'done_screen',kind:'return',target_state:'start'}]};await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:screenGraph}]);
  if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));await h.start(d,'main','logic');await h.stepDebug('run');await h.debugInput('BUTTON_A',true,undefined);await h.stepDebug('logic');await h.stepDebug('logic');
  const moved=structuredClone(h.snapshot!),source=JSON.stringify(d.document);
  const inspection=debugInspection(d,moved),player=inspection.objects.find(o=>o.id==='player')!;
  check(!!player&&inspection.instances.length===0,'debug inspector includes the machine-controlled player without a behaviour');
  const x=player.properties.find(p=>p.id==='x')!,y=player.properties.find(p=>p.id==='y')!;
  check(debugValueText(x,x.committed)==='2'&&debugValueText(x,x.pending)==='3'&&debugValueText(y,y.committed)==='2','player position uses map cells for committed and pending movement');
  check(player.description.includes('Main'),'player inspector identifies its machine controller');
  const cameraSnapshot=structuredClone(moved);delete cameraSnapshot.debugger;cameraSnapshot.world!.camera.x=16;cameraSnapshot.objects!.find(o=>o.object_id==='object_1')!.effective.x-=16;
  check(debugInspection(d,cameraSnapshot).objects.find(o=>o.id==='player')!.properties.find(p=>p.id==='x')!.committed===32,'player map position accounts for camera offset');
  check(debugValueText({...x,cellSize:8},352)==='44'&&debugValueText({...y,cellSize:16},160)==='10','coordinate formatting respects each axis cell dimension');
  check(debugValueText(x,5)==='0.3125','partial cell positions are not rounded away');

  const tileImage=new Image();tileImage.src=c.toDataURL();await tileImage.decode();
  const paint=(snap:typeof moved)=>{const f=snap.framebuffer!,canvas=document.createElement('canvas');canvas.width=f.width;canvas.height=f.height;const ctx=canvas.getContext('2d')!,image=ctx.createImageData(f.width,f.height),bits=fromBase64(f.data_base64);for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++){const i=(y*f.width+x)*4;image.data[i]=image.data[i+1]=image.data[i+2]=bits[y*f.row_stride_bytes+(x>>3)]&(128>>(x%8))?15:245;image.data[i+3]=255;}ctx.putImageData(image,0,0);paintDebugVisual(canvas,d,snap,{[d.document.map_assets[0].snapshot.tilesets[0].image]:tileImage});return canvas;};
  const dark=(canvas:HTMLCanvasElement,x:number,y:number)=>canvas.getContext('2d')!.getImageData(x,y,1,1).data[0]<128;
  check(moved.debugger?.outcome==='pending'&&debugVisualObjects(d,moved)?.objects.get('object_1')?.x===48,'Move preview uses recorded position before State return');
  const movement=paint(moved);check(!dark(movement,33,33)&&dark(movement,49,33),'Move erases old sprite and draws its pending position');check(dark(movement,41,33),'vacated pixels restore underlying map tiles');
  await h.debug({command:'inspect'});check(paint(h.snapshot!).toDataURL()===movement.toDataURL(),'Inspect does not accumulate movement');
  await h.stepDebug('logic');const faced=structuredClone(h.snapshot!),facing=paint(faced);
  check(faced.debugger?.outcome==='pending'&&!dark(facing,49,33)&&dark(facing,57,33),'Facing switches directional artwork at its action');check(dark(facing,54,37),'foreground artwork stays above the pending actor');
  check(faced.framebuffer!.data_base64===moved.framebuffer!.data_base64,'Studio visual audition leaves committed framebuffer untouched');
  const facingRow=debugInspection(d,faced).objects.find(o=>o.id==='player')!.properties.find(p=>p.id==='Facing')!;
  check(debugValueText(facingRow,facingRow.committed)==='Left'&&debugValueText(facingRow,facingRow.pending)==='Right','player Facing shows recorded direction names at the action');
  check(debugValueText(facingRow,7)==='Unknown (7)','invalid facing is not silently assigned a direction');

  await h.debug({command:'abort'});check(!debugVisualObjects(d,h.snapshot!)&&dark(paint(h.snapshot!),33,33),'Abort restores committed position and facing');
  await h.debugInput('BUTTON_A',true,undefined);await h.stepDebug('run');
  const settled=paint(h.snapshot!);check(!debugVisualObjects(d,h.snapshot!)&&!dark(settled,49,33)&&dark(settled,57,33),'commit replaces audition with actual moved/facing framebuffer');
  await h.debug({command:'input',logical_source:'BUTTON_B',event_kind:'press'});await h.stepDebug('logic');
  check(debugVisualObjects(d,h.snapshot!)?.objects.get(screen.id)?.x===105,'screen-space Move uses recorded before/after coordinates');await h.debug({command:'abort'});
  check(JSON.stringify(d.document)===source,'visual stepping never edits project source');
  await h.stop();await r.rpc('project.save',{project_revision:d.project_revision});const exported=await r.transport('project.export',{root});
  return {checks,archive:toBase64(saveArchive(fromBase64(exported.data_base64),emptyLayout()))};
 }finally{await h.stop();r.close();}
}
