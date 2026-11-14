const test=require('node:test'),assert=require('node:assert/strict');
const {setCamera,followCamera,cameraViewport}=require('../dist-test/browser-model/cameraAuthoring.js');
const map={asset_id:'world',snapshot:{width:32,height:24,tilewidth:16,tileheight:16}};
const scene={scene_id:'main',objects:[],world:{entities:[{entity_id:'player',position:{x:20,y:15}}],map:{asset_ref:'world',cell_width:16,cell_height:16,occupancy:[{entity_ref:'player'}],camera:{mode:'manual',position:{x:0,y:0},clamp:true}}},machine_logic:{machines:[],routes:[]}};
test('camera editing changes only the Scene attachment camera',()=>{
 const before=JSON.stringify(scene),camera=followCamera(scene,'player'),command=setCamera(scene,camera);
 assert.equal(command.kind,'scene.map.attach');assert.equal(command.scene_id,'main');
 assert.deepEqual({...command.map,camera:scene.world.map.camera},scene.world.map);
 assert.equal(JSON.stringify(scene),before);
 assert.deepEqual(cameraViewport(scene,map,camera),{x:244,y:176,width:168,height:144});
 assert.throws(()=>setCamera(scene,{mode:'follow',target_ref:'missing'}),/Choose an object/);
 assert.throws(()=>setCamera(scene,{mode:'manual',position:{x:1.5,y:0}}),/whole pixels/);
});
test('camera viewport clamps edges, permits unclamped offsets and preserves map dimensions',()=>{
 assert.deepEqual(cameraViewport(scene,map),{x:0,y:0,width:168,height:144});
 assert.deepEqual(cameraViewport(scene,map,{mode:'manual',position:{x:600,y:500},clamp:true}),{x:344,y:240,width:168,height:144});
 assert.deepEqual(cameraViewport(scene,map,{mode:'manual',position:{x:0,y:0},clamp:false}),{x:-84,y:-72,width:168,height:144});
});
