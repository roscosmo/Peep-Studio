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
