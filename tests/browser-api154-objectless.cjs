const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function(win){
 const result=await win.webContents.executeJavaScript(`(async()=>{
 const {BrowserRuntime,attachMap,preparePNG,sheetAsset,prepareTileSheet,addMapSheet,mapArtworkKey,placement}=await import('/test-host.mjs');
 const r=new BrowserRuntime(),fresh=new BrowserRuntime(),checks=[],commands=[];let doc,root;
 const check=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 const apply=async cs=>{commands.push(...structuredClone(cs));return doc=await r.rpc('project.apply_commands',{project_revision:doc.project_revision,commands:cs});};
 const scene=()=>doc.document.scenes[0];const fixed=()=>JSON.stringify({world:scene().world,logic:scene().machine_logic,states:scene().states,entry:doc.document.project.entry_scene,maps:doc.document.map_assets});
 try{
 const hello=await r.initialize();check(hello.service_api_version===${require('../browser/runtime-release.json').api},'actual packaged pinned worker');check(hello.target_authoring.package_requirements.minimum_visual_objects_per_scene===0,'discovery allows zero visual objects');
 ({root}=await r.transport('project.allocate'));doc=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1',create_initial_scene:false});
 await apply([{kind:'scene.add',display_name:'Empty map',scene_schema_version:2}]);const id=scene().scene_id;
 await apply([{kind:'project.set_entry_scene',scene_id:id},{kind:'map.create',asset_id:'world',width:8,height:6,tile_width:16,tile_height:16,base_colour:'white'}]);
 const c=document.createElement('canvas');c.width=16;c.height=16;c.getContext('2d').fillRect(0,0,16,16);const png=await preparePNG(new File([await new Promise(resolve=>c.toBlob(resolve,'image/png'))],'tile.png'));
 await r.transport('file.write',{root,path:'imports/tile.png',data_base64:png.data_base64});const asset=sheetAsset('tiles','Tiles','imports/tile.png',16,16,{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0});await apply([{kind:'asset.upsert',asset}]);
 const map=doc.document.map_assets[0],packed=await prepareTileSheet(doc,map,asset);await r.transport('file.write',{root,path:'imports/map-sheet.png',data_base64:packed});const tile=addMapSheet(map,asset,'imports/map-sheet.png',await mapArtworkKey(asset,doc.document.compiled_asset_frames));
 await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[tile]},{kind:'map.paint',asset_id:'world',layer_id:1,cells:[{x:1,y:1,tile:tile.firstgid}]}]);check(!scene().world?.map,'painted map stays an independent asset');
 await apply([attachMap(scene(),doc.document.map_assets[0])]);check(scene().objects.length===0&&(scene().world.entities??[]).length===0,'map attachment creates no visual or entity');
 let refused=false;try{await r.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:id});}catch(e){refused=e.code==='PREVIEW_NOT_READY';}check(refused,'missing machine/entry still blocks strict Run');
 let buildRefused=false;try{await r.rpc('project.build_package',{project_revision:doc.project_revision});}catch(e){buildRefused=e.code==='PACKAGE_NOT_READY';}check(buildRefused,'missing machine/entry still blocks Build');
 await apply([{kind:'state.add',scene_id:id,state:{state_id:'start',display_name:'Start',object_overrides:[]}},{kind:'scene.machine.set',scene_id:id,machine:{machine_id:'rules',display_name:'Rules',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}}]);
 const baseline=fixed();const snap=await r.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:id});check(!!snap.framebuffer,'zero-object strict preview renders');
 async function build(){try{return await r.rpc('project.build_package',{project_revision:doc.project_revision});}catch(e){throw Error('API154 TARGET-CONTRACT DEFECT: strict preview passed but Build failed: '+e.message+' '+JSON.stringify(e.details));}}
 const first=await build();check(!!first.package.blob_base64,'zero-object package builds');
 const made=placement.createPlacement(scene(),doc,{tool:'rectangle',start:{x:20,y:20},end:{x:30,y:30}});await apply(made.commands);check(scene().objects.length===1,'explicit ordinary object added');
 doc=await r.rpc('project.undo',{project_revision:doc.project_revision});check(scene().objects.length===0,'addition undo reaches zero');doc=await r.rpc('project.redo',{project_revision:doc.project_revision});check(scene().objects.length===1,'addition redo');
 await apply([{kind:'object.delete',scene_id:id,object_id:made.id}]);check(scene().objects.length===0,'last ordinary visual deleted');check(fixed()===baseline,'last deletion preserves map, camera, machine, State and entry');
 doc=await r.rpc('project.undo',{project_revision:doc.project_revision});check(scene().objects.length===1,'last deletion undo');doc=await r.rpc('project.redo',{project_revision:doc.project_revision});check(scene().objects.length===0,'last deletion redo');
 const second=await build();check(second.package.sha256===first.package.sha256,'zero-object package bytes restored after deleting last object');
 await r.rpc('project.save',{project_revision:doc.project_revision});const saved=await r.transport('project.export',{root});await fresh.initialize();const imported=await fresh.transport('project.import',{data_base64:saved.data_base64});const reopened=await fresh.rpc('project.load',{path:imported.root});check(JSON.stringify(reopened.document)===JSON.stringify(doc.document),'fresh worker Save/reopen preserves exact source');
 const rebuilt=await fresh.rpc('project.build_package',{project_revision:reopened.project_revision});check(rebuilt.package.sha256===first.package.sha256,'fresh worker Build deterministic');check(scene().machine_logic.routes.length===0&&scene().objects.length===0&&(scene().world.entities??[]).length===0,'no hidden handler, anchor or actor');
 return {passed:true,checks,commands,api:hello.service_api_version,sha256:first.package.sha256,bytes:atob(first.package.blob_base64).length};
 }finally{r.close();fresh.close();}})()`);
 assert.equal(result.passed,true);fs.writeFileSync('dist-test/browser/api154-objectless.json',JSON.stringify(result,null,2));console.log('PASS API154 zero-object map ('+result.checks.length+' checks)');
};
