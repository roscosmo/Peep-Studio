const assert=require('node:assert/strict');
module.exports=async function(win){
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {BrowserRuntime,preparePNG,sheetAsset,prepareTileSheet,mapArtworkKey,addMapSheet,attachMap,resizeMap,resourcePath,saveArchive,openArchive,fromBase64,toBase64}=await import('/test-host.mjs');
  const runtime=new BrowserRuntime();await runtime.initialize();const {root}=await runtime.transport('project.allocate');
  let doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const original=JSON.stringify(doc.document.scenes[0]);const apply=async commands=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
  await apply([{kind:'map.create',asset_id:'world',width:8,height:6,tile_width:16,tile_height:16,base_colour:'black'}]);
  const independent=JSON.stringify(doc.document.scenes[0])===original;
  const canvas=document.createElement('canvas');canvas.width=35;canvas.height=18;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(1,1,16,16);ctx.fillStyle='black';ctx.fillRect(18,1,16,16);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));const png=await preparePNG(new File([blob],'tiles.png'));
  await runtime.transport('file.write',{root,path:'imports/tiles.png',data_base64:png.data_base64});
  const asset=sheetAsset('tiles','Tiles','imports/tiles.png',35,18,{width:16,height:16,marginX:1,marginY:1,spacingX:1,spacingY:0});await apply([{kind:'asset.upsert',asset}]);
  let map=doc.document.map_assets[0];const packed=await prepareTileSheet(doc,map,asset);await runtime.transport('file.write',{root,path:'imports/map-sheet.png',data_base64:packed});const tileset=addMapSheet(map,asset,'imports/map-sheet.png',await mapArtworkKey(asset,doc.document.compiled_asset_frames));tileset.name='studio.asset:tiles'; // Previously saved Studio map, before artwork identities.
  await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[...map.snapshot.tilesets,tileset]}, {kind:'map.paint',asset_id:'world',layer_id:1,cells:[{x:1,y:1,tile:tileset.firstgid}]}]);
  await apply([{kind:'map.paint',asset_id:'world',layer_id:2,cells:[{x:2,y:1,tile:tileset.firstgid+1}]}]);
  await apply([{kind:'map.paint',asset_id:'world',layer_id:3,cells:[{x:3,y:2,tile:1}]}]);
  const painted=JSON.stringify(doc.document.map_assets);
  const sceneBefore=JSON.stringify({...doc.document.scenes[0],world:undefined});await apply([attachMap(doc.document.scenes[0],doc.document.map_assets[0])]);
  const preserved=JSON.stringify({...doc.document.scenes[0],world:undefined})===sceneBefore;
  doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});const detached=!doc.document.scenes[0].world?.map;
  doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});
  await apply([{kind:'map.paint',asset_id:'world',layer_id:1,cells:[{x:1,y:1,tile:0}]}]);doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});
  const undoPaint=JSON.stringify(doc.document.map_assets)===painted;
  await apply([resizeMap(doc.document.map_assets[0],10,8)]);let resized=doc.document.map_assets[0];
  let failed=false;const rev=doc.project_revision;try{await apply([{kind:'map.paint',asset_id:'world',layer_id:3,cells:[{x:0,y:0,tile:99}]}]);}catch(e){failed=true;}
  const revisionUnchanged=rev===doc.project_revision;
  // Reproduce delete/reimport with the SAME asset/frame IDs in an existing painted map.
  await apply([{kind:'asset.delete',asset_id:asset.asset_id}]);
  ctx.fillStyle='black';ctx.fillRect(1,1,16,16);ctx.fillStyle='white';ctx.fillRect(18,1,16,16);
  const replacementBlob=await new Promise(r=>canvas.toBlob(r,'image/png'));
  const replacementPNG=await preparePNG(new File([replacementBlob],'replacement.png'));
  await runtime.transport('file.write',{root,path:'imports/replacement.png',data_base64:replacementPNG.data_base64});
  const replacement={...asset,source_path:'imports/replacement.png'};
  await apply([{kind:'asset.upsert',asset:replacement}]);
  const oldMap=JSON.stringify(doc.document.map_assets[0]);
  const newPacked=await prepareTileSheet(doc,doc.document.map_assets[0],replacement);
  if(newPacked===packed)throw Error('Replacement fixture did not change its pixels.');
  await runtime.transport('file.write',{root,path:'imports/replacement-baked.png',data_base64:newPacked});
  const newTiles=addMapSheet(doc.document.map_assets[0],replacement,'imports/replacement-baked.png',await mapArtworkKey(replacement,doc.document.compiled_asset_frames));
  await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[...doc.document.map_assets[0].snapshot.tilesets,newTiles]},
    {kind:'map.paint',asset_id:'world',layer_id:1,cells:[{x:0,y:0,tile:newTiles.firstgid}]}]);
  const replaced=JSON.stringify(doc.document.map_assets[0]);
  doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});
  const replacementUndo=JSON.stringify(doc.document.map_assets[0])===oldMap;
  doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});
  const replacementRedo=JSON.stringify(doc.document.map_assets[0])===replaced;
  resized=doc.document.map_assets[0];
  await runtime.rpc('project.save',{project_revision:doc.project_revision});const archived=await runtime.transport('project.export',{root});const layout={version:1,scenes:{},mapNames:{world:'Test room'}};
  const saved=saveArchive(fromBase64(archived.data_base64),layout);const reopened=await openArchive(saved);const fresh=new BrowserRuntime();await fresh.initialize();const imported=await fresh.transport('project.import',{data_base64:toBase64(reopened.archive)});const loaded=await fresh.rpc('project.load',{path:imported.root});
  let previewError='';try{await fresh.rpc('project.preview_reset',{project_revision:loaded.project_revision,scene_id:'main',scope_host:{version:1}});}catch(e){previewError=e.message;}
  const artwork=await fresh.transport('file.read',{root:imported.root,path:resourcePath(loaded.document.map_assets[0].source_path,tileset.image)});
  const newArtwork=await fresh.transport('file.read',{root:imported.root,path:resourcePath(loaded.document.map_assets[0].source_path,newTiles.image)});
  const layers=loaded.document.map_assets[0].snapshot.layers;
  const replacementPreserved=artwork.data_base64===packed&&newArtwork.data_base64===newPacked&&
    layers.find(l=>l.id===1).data[11]===tileset.firstgid&&layers.find(l=>l.id===1).data[0]===newTiles.firstgid&&newTiles.firstgid>=tileset.firstgid+tileset.tilecount;
  runtime.close();fresh.close();
  return {previewError,mapCount:loaded.document.map_assets.length,independent,preserved,detached,undoPaint,failed,revisionUnchanged,replacementUndo,replacementRedo,replacementPreserved,resized,loadedMap:loaded.document.map_assets[0],binding:loaded.document.scenes[0].world?.map,layout:reopened.layout,artwork:!!artwork.data_base64};
 })().catch(e=>{throw Error(e.stack)})`);
 assert.ok(result.replacementUndo);assert.ok(result.replacementRedo);assert.ok(result.replacementPreserved);
 assert.equal(result.mapCount,1);assert.ok(result.independent);assert.ok(result.preserved);assert.ok(result.detached);assert.ok(result.undoPaint);assert.ok(result.failed);assert.ok(result.revisionUnchanged);
 assert.equal(result.resized.snapshot.layers.find(l=>l.id===3).data[2*10+3],1);assert.deepEqual(result.loadedMap,result.resized);assert.equal(result.binding.asset_ref,'world');assert.equal(result.layout.mapNames.world,'Test room');assert.ok(result.artwork);
 if(result.previewError){if(!result.previewError.includes('MAP_PREVIEW_UNSUPPORTED'))throw Error(result.previewError);console.log('KNOWN API140 LIMIT: one attached map and no entities: '+result.previewError);}
 require('node:fs').writeFileSync(require('node:path').join(__dirname,'../dist-test/browser/map-acceptance.json'),JSON.stringify(result,null,2));
 console.log('PASS: independent native map, sliced-sheet atlas, BG1/BG2/collision paint, attachment without logic/object changes, undo/redo, resize, failed-edit rollback and fresh-worker save/reopen.');
};
