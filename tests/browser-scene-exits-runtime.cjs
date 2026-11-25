'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
// Headless consumer of the packaged public worker. Never mounts Studio or opens user source.
module.exports=async function(win){
 const result=await win.webContents.executeJavaScript(`(async()=>{
 const {BrowserRuntime,sceneExits:exits,sceneEditingView,model,flows,cleanFlowEndpointCommands,placement,visual,mapObjects,attachMap,preparePNG,sheetAsset,prepareTileSheet,addMapSheet,mapArtworkKey,diagnostics,saveArchive,openArchive,fromBase64,toBase64}=await import('/test-host.mjs');
 const runtime=new BrowserRuntime(),fresh=new BrowserRuntime();const checks=[];let mapBuild,mapBaseline,mapPreview;const check=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
 try{const hello=await runtime.initialize();check(hello.target_authoring.contexts.ordinary_response.author_save,'target registry admits ordinary responses');const {root}=await runtime.transport('project.allocate');let doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const apply=async commands=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
 const main=()=>doc.document.scenes[0],scene=id=>doc.document.scenes.find(s=>s.scene_id===id);
 await apply([{kind:'scene.add',display_name:'Garden',scene_schema_version:2}]);const garden=doc.document.scenes[1].scene_id;
 const before=JSON.stringify(doc.document);let rejected=false;
 try{await apply([{kind:'scene_exit.add',scene_id:'main'}]);}catch(e){rejected=true;}

 check(rejected,'exit creation requires an explicit destination');
 await apply([exits.createSceneExit(doc,'main',garden)]);let door=exits.sceneExits(main())[0].scene_exit_id;
 doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});check(exits.sceneExits(main()).length===0,'exit creation undo');
 doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});check(exits.sceneExits(main())[0].scene_exit_id===door,'exit creation redo retains identity');
 check(main().machine_logic.routes.length===0&&scene(garden).states.length===0&&scene(garden).objects.length===0,'declaring exit creates no gameplay or target contents');
 await runtime.rpc('project.save',{project_revision:doc.project_revision});
 const unfinished=await runtime.transport('project.export',{root});
 await fresh.initialize();let imported=await fresh.transport('project.import',{data_base64:unfinished.data_base64});let reopened=await fresh.rpc('project.load',{path:imported.root});
 check(exits.sceneExits(reopened.document.scenes[0])[0].scene_exit_id===door,'unused exit survives fresh-worker save/reopen');
 await apply([{kind:'state.add',scene_id:garden,state:{state_id:'start',display_name:'Start',object_overrides:[]}},{kind:'scene.machine.set',scene_id:garden,machine:{machine_id:'garden',display_name:'Garden',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}}]);
 await apply([{kind:'scene.add',display_name:'Hall',scene_schema_version:2}]);const hall=doc.document.scenes[2].scene_id;
 await apply([{kind:'state.add',scene_id:hall,state:{state_id:'start',display_name:'Start',object_overrides:[]}},{kind:'scene.machine.set',scene_id:hall,machine:{machine_id:'hall',display_name:'Hall',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}}]);
 const trigger=model.addTrigger(main(),'start','BUTTON_A','press');await apply(trigger.commands);
 const rectangle=placement.createPlacement(main(),doc,{tool:'rectangle',start:{x:8,y:8},end:{x:24,y:24}});await apply(rectangle.commands);
 await apply([model.connectRoute(main(),trigger.id,null)]);const action=visual.addMoveAction(main(),trigger.id);await apply(action.commands);await apply(visual.updateMoveAction(main(),trigger.id,action.id,0,{kind:'object.move_by',object_ref:rectangle.id,dx:1,dy:0}));
 const actions=JSON.stringify(main().machine_logic.routes[0].response.nodes.filter(n=>n.kind==='actions'));
 await apply([exits.bindSceneExit(main(),trigger.id,door)]);
 check(JSON.stringify(main().machine_logic.routes[0].response.nodes.filter(n=>n.kind==='actions'))===actions,'Scene ending preserves ordered actions');
 const bound=JSON.stringify(doc.document),revision=doc.project_revision;let blocked=false;
 try{await apply([{kind:'scene_exit.delete',scene_id:'main',scene_exit_id:door}]);}catch(e){blocked=true;}
 check(blocked&&doc.project_revision===revision&&JSON.stringify(doc.document)===bound,'used exit deletion rejected atomically');
 await apply([exits.retargetSceneExit(doc,'main',door,hall)]);check(main().machine_logic.routes[0].response.nodes.find(n=>n.scene_exit_ref===door).target_scene===hall,'retarget synchronizes response ending');
 doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});check(main().machine_logic.routes[0].response.nodes.find(n=>n.scene_exit_ref===door).target_scene===garden,'retarget undo');
 doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});check(exits.sceneExits(main())[0].target_scene===hall,'retarget redo');
 await apply([exits.retargetSceneExit(doc,'main',door,garden)]);
 let snapshot=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});snapshot=await runtime.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:snapshot.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
 check(snapshot.scene.scene_id===garden,'A response enters destination Scene in public preview');
 const terminal=main().machine_logic.routes[0].response.nodes.find(n=>n.scene_exit_ref===door).node_id;
 await apply([exits.disconnectSceneEnding(main(),trigger.id,terminal)]);check(exits.exitUses(main(),door).length===0,'disconnect removes hidden endpoint dependency');
 await runtime.rpc('project.save',{project_revision:doc.project_revision});const saved=await runtime.transport('project.export',{root});
 imported=await fresh.transport('project.import',{data_base64:saved.data_base64});reopened=await fresh.rpc('project.load',{path:imported.root});check(reopened.execution_issues.length>0&&exits.exitUses(reopened.document.scenes[0],door).length===0,'unfinished response saves and reopens');
 await apply([exits.deleteSceneExit(main(),door)]);check(exits.sceneExits(main()).length===0,'unused exit removal');
 doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});check(exits.sceneExits(main()).length===1,'exit removal undo');doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});check(exits.sceneExits(main()).length===0,'exit removal redo');
 await apply([exits.createSceneExit(doc,'main','main')]);const restart=exits.sceneExits(main())[0];await apply([exits.bindSceneExit(main(),trigger.id,restart.scene_exit_id)]);
 snapshot=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});snapshot=await runtime.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:snapshot.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});check(snapshot.scene.scene_id==='main'&&snapshot.machines[0].state_id==='start','explicit restart uses same-Scene semantics');
 let nonMapBuildBlocked=false;try{await runtime.rpc('project.build_package',{project_revision:doc.project_revision});}catch(e){nonMapBuildBlocked=/PACKAGE_NOT_READY/.test(e.message);}
 check(nonMapBuildBlocked,'non-map authoring preserves public package readiness refusal');
 await apply([{kind:'map.create',asset_id:'world',width:8,height:6,tile_width:16,tile_height:16,base_colour:'white'}]);
 const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,16,16);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));const png=await preparePNG(new File([blob],'tiles.png'));
 await runtime.transport('file.write',{root,path:'imports/tiles.png',data_base64:png.data_base64});const asset=sheetAsset('tiles','Tiles','imports/tiles.png',16,16,{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0});await apply([{kind:'asset.upsert',asset}]);
 const map=doc.document.map_assets[0],packedTiles=await prepareTileSheet(doc,map,asset);await runtime.transport('file.write',{root,path:'imports/map-sheet.png',data_base64:packedTiles});const tileset=addMapSheet(map,asset,'imports/map-sheet.png',await mapArtworkKey(asset,doc.document.compiled_asset_frames));await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[tileset]}]);
 await apply(doc.document.scenes.map(s=>attachMap(s,doc.document.map_assets[0])));
 for(const id of [garden,hall])await apply(placement.createPlacement(scene(id),doc,{tool:'rectangle',start:{x:8,y:8},end:{x:24,y:24}}).commands);
 for(const s of doc.document.scenes){await apply([{kind:'scene.entity.add',scene_id:s.scene_id,entity_id:'actor',display_name:'Actor',position:{x:1,y:1}}]);await apply(mapObjects.objectArtwork(doc,scene(s.scene_id),{entity_id:'actor'},doc.document.compiled_asset_frames[0].frame_id));}
 try{const built=await runtime.rpc('project.build_package',{project_revision:doc.project_revision});mapBuild={passed:!!built.package.blob_base64};}catch(e){mapBuild={passed:false,code:e.code,message:e.message};}check(mapBuild.passed||/PACKAGE_NOT_READY/.test(mapBuild.message),'map build returns artifact or exact public readiness failure');
 try{const snap=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});mapPreview={passed:!!snap.framebuffer};}catch(e){mapPreview={passed:false,code:e.code,message:e.message};}
 const mapRoute=structuredClone(main().machine_logic.routes[0]);await apply([model.connectRoute(main(),trigger.id,null)]);
 try{const built=await runtime.rpc('project.build_package',{project_revision:doc.project_revision});mapBaseline={passed:!!built.package.blob_base64};}catch(e){mapBaseline={passed:false,code:e.code,message:e.message};}
 await apply([{kind:'scene.response.set',scene_id:'main',route:mapRoute}]);
 await apply([exits.retargetSceneExit(doc,'main',restart.scene_exit_id,garden)]);
 let mapSnap=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});mapSnap=await runtime.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:mapSnap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});check(mapSnap.scene.scene_id===garden,'map response enters destination Scene in public preview');
 doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});
 await runtime.rpc('project.save',{project_revision:doc.project_revision});const archive=await runtime.transport('project.export',{root});const source=JSON.stringify(doc.document);
 const counts={...diagnostics.snapshot().counters};const layout={version:1,scenes:{main:{machines:{},states:{},exitNodes:{[restart.scene_exit_id]:{x:1000,y:140}}}},sceneOverview:{positions:{main:{x:300,y:80}},ports:{['main:exit:main:'+restart.scene_exit_id]:{x:.4,y:0}}}};
 const packed=saveArchive(fromBase64(archive.data_base64),layout),opened=await openArchive(packed);
 check(JSON.stringify(opened.layout)===JSON.stringify(layout),'exit nodes and socket layout survive archive');
 for(const key of ['semantic.requests','build.requests','preview.resets','thumbnail.requests'])check((diagnostics.snapshot().counters[key]??0)===(counts[key]??0),'layout/archive does not request '+key);
 imported=await fresh.transport('project.import',{data_base64:toBase64(opened.archive)});reopened=await fresh.rpc('project.load',{path:imported.root});check(JSON.stringify(reopened.document)===source,'complete source round trips without generated records');
 const placed=flows.placeFlow(doc,main());await apply(placed.commands);await apply(flows.attachFlow(main(),placed.id,flows.definitionFor(doc,main(),placed.id),trigger.id));
 await apply([exits.createSceneExit(doc,'main',garden)]);const flowExit=exits.sceneExits(main()).find(e=>e.target_scene===garden);
 await apply(cleanFlowEndpointCommands([exits.bindFlowSceneExit(main(),trigger.id,placed.id,'out',flowExit.scene_exit_id)]));
 let flowSnap=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});flowSnap=await runtime.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:flowSnap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});check(flowSnap.scene.scene_id===garden,'ordinary flow Out enters destination Scene in map preview');
 const flowEnd=model.linearResponse(main().machine_logic.routes[0]).terminal.node_id;
 await apply(cleanFlowEndpointCommands([exits.disconnectSceneEnding(main(),trigger.id,flowEnd)]));check(model.linearResponse(main().machine_logic.routes[0])?.connected===false,'cleaned flow disconnect remains editable and unfinished');
 await runtime.rpc('project.save',{project_revision:doc.project_revision});const flowArchive=await runtime.transport('project.export',{root});imported=await fresh.transport('project.import',{data_base64:flowArchive.data_base64});reopened=await fresh.rpc('project.load',{path:imported.root});check(reopened.execution_issues.length>0,'unfinished flow Scene ending saves and reopens');
 await apply(cleanFlowEndpointCommands([exits.bindFlowSceneExit(main(),trigger.id,placed.id,'out',flowExit.scene_exit_id)]));check(model.linearResponse(main().machine_logic.routes[0])?.terminal.scene_exit_ref===flowExit.scene_exit_id,'unfinished flow reconnects without an orphan ending');
 check(mapPreview.passed,'explicit map source previews');
 if(hello.service_api_version>=154)check(mapBuild.passed&&mapBaseline.passed,'API154 advertised map Scene endings and Stay must both build');
 check(mapBuild.passed||(!mapBaseline.passed&&mapBaseline.message===mapBuild.message&&mapBuild.message==='PACKAGE_NOT_READY: SMG1: invalid instance metadata context/work bound'),'known map build restriction reproduces without Scene ending');
 return {passed:true,api:hello.service_api_version,checks,mapBuild,mapBaseline,mapPreview,fixtureBase64:archive.data_base64};
 }finally{runtime.close();fresh.close();}})()`);
 assert.equal(result.passed,true);fs.writeFileSync('dist-test/browser/scene-exits-map-fixture.zip',Buffer.from(result.fixtureBase64,'base64'));delete result.fixtureBase64;fs.writeFileSync('dist-test/browser/scene-exits-runtime.json',JSON.stringify(result,null,2));console.log('PASS Scene exit public-worker journey ('+result.checks.length+' checks)');if(!result.mapBuild.passed)console.log('PUBLIC BUILD BLOCKER:',result.mapBuild.message);console.log('Map profile comparison',JSON.stringify({baseline:result.mapBaseline,preview:result.mapPreview}));
};
