const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {stateEntryGroups,entryGroupKey,entrySocket,snapEntryPort,portPoint,entryInsertionOrder,stateEntryDrop}=require(path.resolve('dist-test/condition-model/stateConnections.js'));
const box={x:100,y:200,width:300,height:250},left='entry-free-4000:left';
test('only live incoming wires create entries, with shared pins grouped independently of runtime identity',()=>{
 const edges=[{id:'a',target:'s:start',targetHandle:left},{id:'b',target:'s:start',targetHandle:left},{id:'other',target:'s:other',targetHandle:left},{id:'not-a-state-entry',target:'s:start',targetHandle:'in'}],before=structuredClone(edges),groups=stateEntryGroups('s:start',edges);
 assert.equal(groups.length,1);assert.deepEqual(groups[0].members.map(m=>m.id),['a','b']);assert.equal(stateEntryGroups('s:start',edges.filter(e=>!['a','b'].includes(e.id))).length,0);assert.deepEqual(edges,before);
});
test('drop position chooses before, between or after on every State border independently of approach distance',()=>{
 for(const side of ['left','right','top','bottom']){const socket=entrySocket('entry-free-5000:'+side,box,3),axis=side==='left'||side==='right'?'y':'x',normal=axis==='x'?'y':'x';
  for(const offset of [-500,0,500]){const p={...socket.center,[normal]:socket.center[normal]+offset};assert.deepEqual(entryInsertionOrder(socket,side,['a','c'],['b'],{...p,[axis]:p[axis]-100}),['b','a','c']);assert.deepEqual(entryInsertionOrder(socket,side,['a','c'],['b'],p),['a','b','c']);assert.deepEqual(entryInsertionOrder(socket,side,['a','c'],['b'],{...p,[axis]:p[axis]+100}),['a','c','b']);}
 }
});
test('merging a whole group inserts an ordered block and never sorts it by identity',()=>{
 const socket=entrySocket(left,box,4),p=socket.center;
 assert.deepEqual(entryInsertionOrder(socket,'left',['a','c'],['z','b'],{x:p.x,y:p.y-100}),['z','b','a','c']);
 assert.deepEqual(entryInsertionOrder(socket,'left',['a','c'],['z','b'],p),['a','z','b','c']);
 assert.deepEqual(entryInsertionOrder(socket,'left',['a','c'],['z','b'],{x:p.x,y:p.y+100}),['a','c','z','b']);
 assert.deepEqual(entryInsertionOrder(socket,'left',['z','a','b','c'],['z','b'],p),['a','z','b','c']);
});
test('the full length of an elongated entry remains available for joining and reordering',()=>{
 const group=stateEntryGroups('s:start',Array.from({length:6},(_,i)=>({id:String(i),target:'s:start',targetHandle:left}))),socket=entrySocket(left,box,6);
 assert.equal(snapEntryPort({x:socket.center.x,y:socket.center.y+socket.height/2-2},box,group,[],4),left);
});
test('all rounded and sharp State corners accept the same entry at every supported zoom',()=>{
 for(const corner of ['entry-top-left','entry-top-right','entry-bottom-left','entry-bottom-right'])for(const inset of [0,12*(1-Math.SQRT1_2),8])for(const zoom of [.25,.5,1,2,4,8]){
  const point={x:box.x+(corner.includes('right')?box.width-inset:inset),y:box.y+(corner.includes('bottom')?box.height-inset:inset)},drop=stateEntryDrop(point,box,[],12/zoom);
  assert.ok(drop,`${corner} inset ${inset} at zoom ${zoom} accepts the visible corner`);assert.equal(entryGroupKey(drop.port),corner);
 }
});
test('corner admission retains exit clearance and rejects distant drops',()=>{
 const point={x:box.x,y:box.y};assert.equal(stateEntryDrop(point,box,[point],12),null);
 assert.equal(stateEntryDrop({x:box.x-100,y:box.y-100},box,[],48),null);
 const nearby=stateEntryGroups('s:start',[{id:'nearby',target:'s:start',targetHandle:'entry-free-480:left'}]);
 assert.equal(entryGroupKey(snapEntryPort(point,box,nearby)),'entry-top-left','a nearby free pin cannot reserve an otherwise unused corner');
});
test('joining a corner preserves the chosen approach from either adjoining edge',()=>{
 const groups=stateEntryGroups('s:start',[{id:'existing',target:'s:start',targetHandle:'entry-top-right:top'}]);
 assert.equal(snapEntryPort({x:box.x+box.width,y:box.y+9},box,groups),'entry-top-right:right');
 assert.equal(snapEntryPort({x:box.x+box.width-8,y:box.y},box,groups),'entry-top-right:top');
});
test('legacy approaches share their corner shape while free entries share only the exact pin',()=>{
 const groups=stateEntryGroups('s:start',[{id:'a',target:'s:start',targetHandle:'entry-top-left:top'},{id:'b',target:'s:start',targetHandle:'entry-top-left:left'},{id:'c',target:'s:start',targetHandle:left}]);
 assert.equal(groups.length,2);assert.equal(groups[0].members.length,2);assert.equal(entryGroupKey(left),left);assert.equal(entryGroupKey('entry-top-left:left'),'entry-top-left');
});
test('shared capsules elongate along each border and shrink when a connection is removed',()=>{
 for(const side of ['left','right','top','bottom']){const port='entry-free-5000:'+side,one=entrySocket(port,box,1),two=entrySocket(port,box,2),three=entrySocket(port,box,3);assert.deepEqual(two.center,one.center);assert.equal(Math.max(one.width,one.height),16);assert.equal(Math.max(two.width,two.height),28);assert.equal(Math.max(three.width,three.height),40);assert.equal(side==='left'||side==='right'?two.width:two.height,16);}
});
test('entry drops snap to another live pin and leave free border positions available',()=>{
 const group=stateEntryGroups('s:start',[{id:'a',target:'s:start',targetHandle:left}]),p=portPoint(left,box);
 assert.equal(snapEntryPort({x:p.x,y:p.y+10},box,group),left);const apart=snapEntryPort({x:p.x,y:p.y+40},box,group);assert.notEqual(apart,left);assert.ok(Math.abs(portPoint(apart,box).y-p.y-40)<2);assert.notEqual(snapEntryPort({x:p.x,y:p.y+10},box,[],[],2),left);
});
