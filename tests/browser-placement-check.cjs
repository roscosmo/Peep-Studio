const assert=require('node:assert/strict');
module.exports=async win=>{
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {BrowserRuntime,preparePNG,visual,placement,model,mapObjects,grid,attachMap,workspaceMarkup}=await import('/test-host.mjs');
  const runtime=new BrowserRuntime();await runtime.initialize();const hello=await runtime.rpc('service.hello',{});
  const {root}=await runtime.transport('project.allocate');let doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const scene=()=>doc.document.scenes[0],apply=async commands=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
  const logic=JSON.stringify(scene().machine_logic);
  const blank=await runtime.rpc('project.preview_scene_base',{project_revision:doc.project_revision,scene_id:scene().scene_id});
  const canvas=document.createElement('canvas');canvas.width=16;canvas.height=8;canvas.getContext('2d').fillRect(0,0,4,8);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png')),png=await preparePNG(new File([blob],'sheet.png'));
  await runtime.transport('file.write',{root,path:'imports/sheet.png',data_base64:png.data_base64});
  await apply([{kind:'asset.upsert',asset:visual.sheetAsset('sheet','Sheet','imports/sheet.png',16,8,{width:8,height:8,marginX:0,marginY:0,spacingX:0,spacingY:0})}]);
  const frameIds=doc.document.compiled_asset_frames.map(f=>f.frame_id);
  await apply([{kind:'animation.upsert',animation:{animation_id:'idle',display_name:'Idle',frame_refs:frameIds,frame_duration_ms:[200,200],loop_policy:'loop'}}]);
  const added=[];
  for(const tool of ['sprite','animation','text','rectangle','circle','line']){
   const made=placement.createPlacement(scene(),doc,{tool,start:{x:16,y:16},end:{x:64,y:40},frameId:frameIds[0],animationId:tool==='animation'?'idle':undefined});
   await apply(made.commands);added.push({tool,id:made.id});
  }
  const noLogic=JSON.stringify(scene().machine_logic)===logic,initialKinds=scene().objects.map(o=>o.kind);
  const textId=added.find(a=>a.tool==='text').id,rectId=added.find(a=>a.tool==='rectangle').id;
  await apply(placement.setPlacementText(scene(),textId,{text:'Hello',alignment:'center'}));
  await apply([{kind:'object.set_kind',scene_id:scene().scene_id,object_id:rectId,object_kind:'filled_rect'}]);
  await apply([{kind:'object_override.set',scene_id:scene().scene_id,state_id:'start',object_id:rectId,properties:{x:40}}]);
  // Geometry edits retain State overrides and ordinary references through the public transaction.
  const route=model.addTrigger(scene(),'start','BUTTON_A','press');await apply(route.commands);await apply([model.connectRoute(scene(),route.id,'start')]);
  const action=visual.addMoveAction(scene(),route.id);await apply(action.commands);await apply(visual.updateMoveAction(scene(),route.id,action.id,0,{kind:'object.move_by',object_ref:rectId,dx:1,dy:0}));
  const beforeLogic=JSON.stringify(scene().machine_logic),overrides=JSON.stringify(scene().states);
  await apply(placement.replacePlacement(scene(),rectId,{width:56,z_order:3}));
  const retained=beforeLogic===JSON.stringify(scene().machine_logic)&&overrides===JSON.stringify(scene().states);
  doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});const undone=scene().objects.find(o=>o.object_id===rectId).width===48;
  doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});const redone=scene().objects.find(o=>o.object_id===rectId).width===56;
  if(doc.execution_issues?.length)throw Error(JSON.stringify(doc.execution_issues));
  const snapshot=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:scene().scene_id,scope_host:{version:1}});
  await apply([{kind:'map.create',asset_id:'world',width:8,height:6,tile_width:16,tile_height:16}]);await apply([attachMap(scene(),doc.document.map_assets[0])]);
  const obj=mapObjects.createMapObject(scene(),{x:2,y:2});await apply(obj.commands);await apply(mapObjects.objectArtwork(doc,scene(),grid.gridEntities(scene())[0],frameIds[0]));
  const uiIds=added.map(a=>a.id),mapVisual=grid.gridEntities(scene())[0].visual_ref;
  const separation=scene().objects.filter(o=>!grid.objectEntity(scene(),o.object_id)).every(o=>uiIds.includes(o.object_id))&&!uiIds.includes(mapVisual);
  const worldBefore=JSON.stringify(scene().world),mapsBefore=JSON.stringify(doc.document.map_assets);
  await apply([{kind:'object.delete',scene_id:scene().scene_id,object_id:textId}]);
  const deletion=worldBefore===JSON.stringify(scene().world)&&mapsBefore===JSON.stringify(doc.document.map_assets)&&!scene().objects.some(o=>o.object_id===textId);
  doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});
  await runtime.rpc('project.save',{project_revision:doc.project_revision});const saved=JSON.stringify(doc.document.scenes);
  const archive=await runtime.transport('project.export',{root}),fresh=new BrowserRuntime();await fresh.initialize();const imported=await fresh.transport('project.import',{data_base64:archive.data_base64});const loaded=await fresh.rpc('project.load',{path:imported.root});
  const reopened=JSON.stringify(loaded.document.scenes)===saved;
  const markup=workspaceMarkup(doc);
  runtime.close();fresh.close();return {markup,noLogic,initialKinds,retained,undone,redone,separation,deletion,reopened,rendered:snapshot.framebuffer.data_base64!==blank.framebuffer.data_base64,commands:hello.scene_object_authoring.commands};
 })().catch(e=>{throw Error(e.stack)})`);
 for(const label of ['Select','Sprite','Animation','Text','Rectangle','Oval','Line'])assert.ok(result.markup.scene.includes('aria-label="'+label+'"'),label);
 assert.ok(!result.markup.scene.includes('tool-icons/object.png'));
 for(const scope of ['map','standalone'])assert.ok(result.markup[scope].includes('aria-label="Objects"'),scope);
 for(const key of ['noLogic','retained','undone','redone','separation','deletion','reopened','rendered'])assert.ok(result[key],key);
 assert.deepEqual(result.initialKinds,['sprite','sprite','text','outline_rect','ellipse','line']);
 for(const kind of ['object.add','object.set_kind','object.set_text','object.bind_animation'])assert.ok(result.commands.includes(kind),kind);
 console.log('PASS: Scene sprite/animation/text/shape tools, reference-preserving edits, Map object separation, deletion, undo/redo, fresh-worker reopen and public rendering.');
};
