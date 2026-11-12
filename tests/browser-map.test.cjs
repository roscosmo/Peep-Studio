const test=require('node:test');const assert=require('node:assert/strict');
const {lineCells,floodCells,resizeMap,paintCommands,resourcePath,relativeResource,attachMap}=require('../dist-test/browser-model/mapAuthoring.js');
const {readLayout,pruneLayout}=require('../dist-test/browser-model/layout.js');
const map={asset_id:'world',snapshot:{width:3,height:2,tilewidth:16,tileheight:16,layers:[{id:1,type:'tilelayer',data:[0,7,0,0,0,0]},{id:3,type:'tilelayer',data:[0,0,0,0,0,0]}]}};
test('map resize preserves cell coordinates and refuses painted cropping',()=>{
 const before=JSON.stringify(map);assert.deepEqual(resizeMap(map,4,3).layers[0].data,[0,7,0,0,0,0,0,0,0,0,0,0]);
 assert.throws(()=>resizeMap(map,1,2),/Erase/);assert.equal(JSON.stringify(map),before);
});
test('stroke interpolation and flood filling are bounded and layer-local',()=>{
 assert.deepEqual(lineCells({x:0,y:0},{x:3,y:0}),[{x:0,y:0},{x:1,y:0},{x:2,y:0},{x:3,y:0}]);
 const data=[0,1,0,0,1,0];assert.equal(floodCells(data,3,2,0,0,2).length,2);assert.equal(data[0],0);assert.equal(floodCells(data,3,2,1,0,1).length,0);
 assert.equal(paintCommands('world',2,[{x:1,y:1,tile:7}])[0].layer_id,2);
});
test('map references and names remain independent of Scene logic',()=>{
 const scene={scene_id:'main',objects:[{object_id:'player'}],machine_logic:{machines:[]}};const before=JSON.stringify(scene);const c=attachMap(scene,map);assert.equal(c.kind,'scene.map.attach');assert.equal(c.map.asset_ref,'world');assert.ok(!('base_colour'in c.map));assert.equal(JSON.stringify(scene),before);
 const l=readLayout({version:1,scenes:{},mapNames:{world:'Forest'}});assert.equal(pruneLayout(l,{document:{scenes:[]}}).mapNames.world,'Forest');
 assert.equal(resourcePath('assets/maps/world.tmj','../../imports/sheet.png'),'imports/sheet.png');assert.equal(relativeResource('assets/maps/world.tmj','imports/sheet.png'),'../../imports/sheet.png');assert.throws(()=>resourcePath('map.tmj','../../outside'),/leaves/);
});

test('deleted library sheets cannot become map brushes; painted copies and imported tilesets survive',()=>{
 const {mapPaintingSheets,resolveMapBrush}=require('../dist-test/browser-model/mapAuthoring.js');
 const sheet={asset_id:'sheet',frames:[{frame_id:'tile',source_rect:{x:0,y:0,width:16,height:16}}]};
 const native={firstgid:1,name:'Imported tiles',tilecount:2};
 const copy={firstgid:3,name:'studio.asset:sheet',tilecount:1};
 const fixture={...map,snapshot:{...map.snapshot,tilesets:[native,copy]}};
 const before=JSON.stringify(fixture);
 assert.equal(resolveMapBrush(fixture,[sheet],'sheet').asset,sheet);
 assert.deepEqual(resolveMapBrush(fixture,[],'sheet'),{asset:undefined,tileset:undefined});
 assert.equal(resolveMapBrush(fixture,[],'3').tileset,undefined);
 assert.equal(resolveMapBrush(fixture,[],'').tileset,undefined);
 assert.deepEqual(mapPaintingSheets(fixture),[native]);
 assert.equal(resolveMapBrush(fixture,[],'1').tileset,native);
 assert.equal(resolveMapBrush(fixture,[sheet],'sheet').asset,sheet); // Undo restores the choice.
 assert.equal(JSON.stringify(fixture),before);
});

test('transparent bucket clears only the connected region on its selected layer',()=>{
 const cells=floodCells([7,7,2,7,2,2],3,2,0,0,0);
 assert.deepEqual(cells.map(c=>c.y*3+c.x).sort((a,b)=>a-b),[0,1,3]);
 assert.ok(cells.every(c=>c.tile===0));
 const commands=paintCommands('world',2,cells);
 assert.ok(commands.every(c=>c.layer_id===2));
});
