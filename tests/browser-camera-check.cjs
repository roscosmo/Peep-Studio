const assert=require('node:assert/strict');
module.exports=async function(win){
 const result=await win.webContents.executeJavaScript(`(async()=>{
 const {cameraInteractionCheck,BrowserRuntime,preparePNG,visual,mapObjects,grid,model,flows,camera,attachMap,prepareTileSheet,addMapSheet,mapArtworkKey}=await import('/test-host.mjs');
 const runtime=new BrowserRuntime();await runtime.initialize();
 try{
 const hello=await runtime.rpc('service.hello',{});
 if(!hello.scene_machines.camera.host_editing||!hello.scene_machines.camera.host_preview)throw Error('Camera editing/preview not supported');
 const {root}=await runtime.transport('project.allocate');
 let doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const scene=()=>doc.document.scenes[0];const apply=async commands=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
 await apply([{kind:'map.create',asset_id:'world',width:32,height:24,tile_width:16,tile_height:16}]);
 await apply([attachMap(scene(),doc.document.map_assets[0])]);
 const c=document.createElement('canvas');c.width=16;c.height=16;c.getContext('2d').fillRect(0,0,16,16);
 const png=await preparePNG(new File([await new Promise(r=>c.toBlob(r,'image/png'))],'player.png'));
 await runtime.transport('file.write',{root,path:'imports/player.png',data_base64:png.data_base64});
 await apply([{kind:'asset.upsert',asset:visual.spriteAsset('player','Player','imports/player.png',16,16)}]);
 const packed=await prepareTileSheet(doc,doc.document.map_assets[0],doc.document.assets[0]);await runtime.transport('file.write',{root,path:'imports/tiles.png',data_base64:packed});
 await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[addMapSheet(doc.document.map_assets[0],doc.document.assets[0],'imports/tiles.png',await mapArtworkKey(doc.document.assets[0],doc.document.compiled_asset_frames))]}]);
 const object=mapObjects.createMapObject(scene(),{x:20,y:15});await apply(object.commands);
 await apply(mapObjects.objectArtwork(doc,scene(),grid.gridEntities(scene())[0],doc.document.compiled_asset_frames[0].frame_id));
 const interactions=await cameraInteractionCheck(doc,png.data_base64);
 const logicBefore=JSON.stringify(scene().machine_logic),assetsBefore=JSON.stringify(doc.document.map_assets);
 await apply([camera.setCamera(scene(),camera.followCamera(scene(),object.id))]);
 const unchanged=logicBefore===JSON.stringify(scene().machine_logic)&&assetsBefore===JSON.stringify(doc.document.map_assets);
 doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});const undo=camera.sceneCamera(scene()).mode==='manual';
 doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});const redo=camera.sceneCamera(scene()).mode==='follow';
 const input=model.addTrigger(scene(),'start','JOY_RIGHT','press');await apply(input.commands);await apply([model.connectRoute(scene(),input.id,'start')]);
 const flow=flows.placeFlow(doc,scene());await apply(flow.commands);await apply(flows.updateFlowDefinition(scene(),flow.id,flows.gridCheckFlow(flow.definition)));await apply(flows.attachFlow(scene(),flow.id,flows.definitionFor(doc,scene(),flow.id),input.id));await apply([mapObjects.setObjectCollision(scene(),object.id,true)]);await apply(grid.bindGridCheck(scene(),flow.id,object.id,'right',true));
 const action=visual.addMoveAction(scene(),input.id);await apply(action.commands);
 const destination=grid.gridDestinations(scene())[0].destination_id;
 await apply(visual.updateMoveAction(scene(),input.id,action.id,0,{kind:'destination.move',destination_ref:destination}));
 if(doc.execution_issues.length)throw Error(JSON.stringify(doc.execution_issues));
 const reset=()=>runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main',scope_host:{version:1}});
 const start=await reset();
 const moved=await runtime.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:start.preview_revision,logical_source:'JOY_RIGHT',event_kind:'press'});
 const frame=camera.cameraViewport(scene(),doc.document.map_assets[0]);
 await apply([grid.setGridPosition(scene(),object.id,{x:31,y:23})]);const edge=await reset();
 await apply([camera.setCamera(scene(),{mode:'manual',position:{x:100,y:100},clamp:true})]);const fixed=await reset();
 await apply([camera.setCamera(scene(),camera.followCamera(scene(),object.id))]);
 await runtime.rpc('project.save',{project_revision:doc.project_revision});const archive=await runtime.transport('project.export',{root});
 const fresh=new BrowserRuntime();await fresh.initialize();let reopened;
 try{const imported=await fresh.transport('project.import',{data_base64:archive.data_base64});reopened=await fresh.rpc('project.load',{path:imported.root});}finally{fresh.close();}
 return {interactions,unchanged,undo,redo,start:start.world.camera,moved:moved.world.camera,edge:edge.world.camera,fixed:fixed.world.camera,frame,saved:camera.sceneCamera(scene()),reopened:camera.sceneCamera(reopened.document.scenes[0])};
 }finally{runtime.close();}
 })()`);
 require('node:fs').writeFileSync(require('node:path').join(__dirname,'../dist-test/browser/camera-acceptance.json'),JSON.stringify(result,null,2));
 assert.ok(result.unchanged);assert.ok(result.undo);assert.ok(result.redo);
 assert.deepEqual(result.start,{x:244,y:176});assert.deepEqual(result.moved,{x:260,y:176});assert.deepEqual(result.edge,{x:344,y:240});assert.deepEqual(result.fixed,{x:16,y:28});
 assert.equal(result.frame.x,result.start.x);assert.equal(result.frame.y,result.start.y);
 assert.deepEqual(result.saved,result.reopened);
 console.log('PASS: Camera follow tracks actual movement, clamps to map bounds, fixed position, isolated edits, undo/redo and fresh-worker save/reopen.');
};
