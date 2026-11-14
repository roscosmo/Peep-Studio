const {test}=require('node:test');const assert=require('node:assert/strict');
const {mapSelectionLayer,mapEntryLayer}=require('../dist-test/browser-model/mapSelection');
test('map entry prioritises objects then collision and upper artwork',()=>{
 const layers={1:[1,1],2:[0,2],3:[0,1]};assert.equal(mapEntryLayer(layers,true),4);assert.equal(mapEntryLayer(layers,false),3);assert.equal(mapEntryLayer({...layers,3:[0,0]},false),2);assert.equal(mapEntryLayer({},false),1);
});
test('selection picks highest visible nonempty tile layer at the clicked cell',()=>{
 const layers={1:[1,1],2:[0,2],3:[0,1]};assert.equal(mapSelectionLayer(layers,[],1,1),3);assert.equal(mapSelectionLayer(layers,[3],1,1),2);assert.equal(mapSelectionLayer(layers,[3,2],1,4),1);assert.equal(mapSelectionLayer(layers,[],0,3),1);
});
test('empty space keeps the current visible layer for box selection',()=>{
 assert.equal(mapSelectionLayer({},[],0,4),4);assert.equal(mapSelectionLayer({},[],0,2),2);assert.equal(mapSelectionLayer({},[2,4],0,2),3);
});
