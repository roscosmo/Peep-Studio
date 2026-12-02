const assert = require('node:assert/strict');
const path = require('node:path');
const {test} = require('node:test');
const modelRoot = path.resolve(process.env.STUDIO_MANUAL_ROUTE_MODEL || 'dist-test/condition-model');
const {routePoints, renderedRoute, moveSection, insertBend, removeBend} = require(path.join(modelRoot, 'transitionRouting.js'));

const directions = {left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}};
const samePoint = (a,b) => Math.abs(a.x-b.x)<1e-7 && Math.abs(a.y-b.y)<1e-7;
function verify(points, from, to, source=points[0], target=points.at(-1)) {
  assert.ok(samePoint(points[0],source), 'source socket stays fixed');
  assert.ok(samePoint(points.at(-1),target), 'target socket stays fixed');
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i];
    assert.ok(a.x===b.x||a.y===b.y, 'every section stays orthogonal');
    assert.ok(!samePoint(a,b), 'duplicate corners are compacted');
  }
  const departure={x:points[1].x-source.x,y:points[1].y-source.y};
  const arrival={x:points.at(-2).x-target.x,y:points.at(-2).y-target.y};
  for(const [v,side] of [[departure,from],[arrival,to]]) {
    const d=directions[side];
    assert.ok(v.x*d.x+v.y*d.y>0, side+' socket keeps its outward direction');
    assert.equal(v.x*d.y-v.y*d.x,0, side+' socket keeps its axis');
  }
}
function railIndex(points,axis,value,minLength=1) {
  return points.slice(1).findIndex((b,i)=>{
    const a=points[i],cross=axis==='x'?'y':'x';
    return Math.abs(a[axis]-value)<1e-7&&Math.abs(b[axis]-value)<1e-7&&Math.abs(a[cross]-b[cross])>=minLength;
  });
}
function roundTrip(points,from,to,bounds) {
  const saved=JSON.parse(JSON.stringify({source:points[0],points:points.slice(1,-1)}));
  const reopened=routePoints(points[0],points.at(-1),from,to,saved,bounds);
  assert.deepEqual(reopened,points,'Save/reopen preserves the authored rail and doglegs');
  assert.deepEqual(renderedRoute(reopened,to).controlPoints,points,'rendering preserves authored crossings');
}
const original=[{x:0,y:0},{x:100,y:0},{x:100,y:-100},{x:200,y:-100},{x:200,y:100},{x:300,y:100}];
const transforms=[
  p=>({x:p.x,y:p.y}),p=>({x:-p.x,y:p.y}),
  p=>({x:p.x,y:-p.y}),p=>({x:-p.x,y:-p.y}),
  p=>({x:p.y,y:p.x}),p=>({x:-p.y,y:p.x}),
  p=>({x:p.y,y:-p.x}),p=>({x:-p.y,y:-p.x}),
];
function transformedSide(side,transform) {
  const v=transform(directions[side]);
  return Object.keys(directions).find(key=>samePoint(directions[key],v));
}
function transformedBounds(bounds,transform) {
  return Object.fromEntries(Object.entries(bounds).map(([id,b])=>{
    const corners=[transform({x:b.x,y:b.y}),transform({x:b.x+b.width,y:b.y+b.height})];
    return [id,{x:Math.min(...corners.map(p=>p.x)),y:Math.min(...corners.map(p=>p.y)),width:Math.abs(corners[1].x-corners[0].x),height:Math.abs(corners[1].y-corners[0].y)}];
  }));
}

test('patrol bottom-output rail follows the pointer upward past its flow and States',()=>{
  const source={x:1800.833931779371,y:-81.16763202934312},target={x:920,y:-265};
  const patrol=[source,{x:source.x,y:-10},{x:998,y:-10},{x:998,y:-295},{x:920,y:-295},target];
  const bounds={source:{x:1708,y:-161,width:184,height:80},target:{x:628,y:-233,width:292,height:200}};
  for(const y of [-82.5,-100,-200,-350,-500]) {
    const moved=moveSection(patrol,1,{x:1400,y},'bottom','top',bounds);
    verify(moved,'bottom','top',source,target);
    assert.ok(railIndex(moved,'y',y,500)>=0,'horizontal patrol rail stays at cursor y='+y);
    assert.ok(moved.some(p=>p.x>=bounds.source.x+bounds.source.width+24),'departure turns outside the flow face');
    roundTrip(moved,'bottom','top',bounds);
  }
  assert.deepEqual(patrol,[source,{x:source.x,y:-10},{x:998,y:-10},{x:998,y:-295},{x:920,y:-295},target],'drag does not mutate the gesture origin');
});

test('endpoint crossings preserve the selected rail in every reflected and rotated direction',()=>{
  const bounds={source:{x:-200,y:-50,width:200,height:100},target:{x:300,y:50,width:180,height:100}};
  for(const transform of transforms) {
    const points=original.map(transform),from=transformedSide('right',transform),to=transformedSide('left',transform),faces=transformedBounds(bounds,transform);
    for(const [index,x] of [[1,-50.25],[3,350.75]]) {
      const cursor=transform({x,y:-50}),axis=transform({x:1,y:0}).x?'x':'y';
      const moved=moveSection(points,index,cursor,from,to,faces);
      verify(moved,from,to,points[0],points.at(-1));
      assert.ok(railIndex(moved,axis,cursor[axis],50)>=0,'crossing an endpoint does not clamp the authored rail');
      roundTrip(moved,from,to,faces);
    }
  }
});

test('crossing a later route section never shortcuts away the actively dragged rail',()=>{
  for(const x of [199,200,201,250,500]) {
    const moved=moveSection(original,1,{x,y:-50},'right','left');
    verify(moved,'right','left');
    assert.ok(railIndex(moved,'x',x,50)>=0,'active rail follows x='+x+' through the later x200 section');
    roundTrip(moved,'right','left');
  }
  const moved=moveSection(original,1,{x:250,y:-50},'right','left');
  assert.ok(moved.some(p=>p.x===250&&p.y===-100),'upper authored corner survives the crossing');
  assert.ok(moved.some(p=>p.x===200&&p.y===-100),'the other authored approach survives too');
});

test('endpoint section dragging and all cardinal socket pairs retain directions and cursor coordinates',()=>{
  for(const from of Object.keys(directions))for(const to of Object.keys(directions)) {
    const points=routePoints({x:20,y:30},{x:300,y:160},from,to);
    for(let index=0;index<points.length-1;index++)for(const value of [-500.5,600.25]) {
      const axis=points[index].x===points[index+1].x?'x':'y';
      const moved=moveSection(points,index,{x:value,y:value},from,to);
      verify(moved,from,to,points[0],points.at(-1));
      assert.ok(railIndex(moved,axis,value,1)>=0,`${from}/${to} section ${index} follows ${axis}=${value}`);
      roundTrip(moved,from,to);
    }
  }
});

test('bend insertion and removal preserve authored crossings and existing route editing',()=>{
  const bent=insertBend(original,1,'right','left');
  verify(bent,'right','left');
  assert.ok(bent.length>original.length);
  assert.deepEqual(removeBend(bent,3,'right','left'),original,'removing an inserted bend restores the route');
  const crossed=moveSection(original,1,{x:250,y:-50},'right','left');
  const crossBent=insertBend(crossed,2,'right','left');
  verify(crossBent,'right','left');
  assert.ok(crossBent.some(p=>p.x===250&&p.y===-100),'inserting another bend does not shortcut an existing crossing');
  roundTrip(crossBent,'right','left');
});

test('saved manual rails translate with their source and keep the fixed target approach',()=>{
  const moved=moveSection(original,3,{x:350.75,y:0},'right','left');
  const delta={x:40.5,y:20.25},source={x:delta.x,y:delta.y},target={x:300+delta.x,y:100+delta.y};
  const saved={source:original[0],points:moved.slice(1,-1)};
  const translated=routePoints(source,target,'right','left',saved);
  assert.deepEqual(translated,moved.map(p=>({x:p.x+delta.x,y:p.y+delta.y})));
  verify(translated,'right','left',source,target);
});

test('unsaved automatic routing keeps its existing lane choices',()=>{
  const source={x:0,y:0},target={x:300,y:100};
  assert.deepEqual(routePoints(source,target,'right','left'),[source,{x:150,y:0},{x:150,y:100},target]);
  assert.deepEqual(routePoints(source,target,'left','left'),[source,{x:-72,y:0},{x:-72,y:100},target]);
  assert.deepEqual(routePoints(source,target,'top','bottom'),[source,{x:0,y:-72},{x:150,y:-72},{x:150,y:148},{x:300,y:148},target]);
});

const bump=[{x:0,y:0},{x:80,y:0},{x:80,y:32},{x:160,y:32},{x:160,y:0},{x:300,y:0}];
test('drag alignment collapses adjoining bends in every orientation and preserves fractional coordinates',()=>{
 for(const transform of transforms){
  const points=bump.map(p=>transform({x:p.x+.25,y:p.y+.375})),before=structuredClone(points);
  const from=transformedSide('right',transform),to=transformedSide('left',transform);
  const result=moveSection(points,2,transform({x:120.5,y:7.75}),from,to,undefined,8);
  assert.deepEqual(result,[points[0],points.at(-1)],'the local detour becomes one straight section');
  verify(result,from,to,points[0],points.at(-1));roundTrip(result,from,to);
  assert.deepEqual(points,before,'alignment never changes the original gesture snapshot');
 }
});
test('alignment chooses the closest adjoining parallel section with a stable tie',()=>{
 const points=[{x:0,y:0},{x:80,y:0},{x:80,y:30},{x:160,y:30},{x:160,y:12},{x:300,y:12}];
 const nearAfter=moveSection(points,2,{x:120,y:8},'right','left',undefined,8);
 assert.deepEqual(nearAfter,[points[0],{x:80,y:0},{x:80,y:12},points.at(-1)]);
 const tie=moveSection(points,2,{x:120,y:6},'right','left',undefined,8);
 assert.deepEqual(tie,[points[0],{x:160,y:0},{x:160,y:12},points.at(-1)]);
 verify(nearAfter,'right','left');verify(tie,'right','left');roundTrip(nearAfter,'right','left');roundTrip(tie,'right','left');
});
test('leaving the alignment window continues dragging without losing the editable section',()=>{
 const collapsed=moveSection(bump,2,{x:120,y:7.5},'right','left',undefined,8);
 assert.equal(collapsed.length,2);
 for(const y of [-8.25,8.25,40]){
  const beyond=moveSection(bump,2,{x:120,y},'right','left',undefined,8);
  assert.deepEqual(beyond,moveSection(bump,2,{x:120,y},'right','left'));
  assert.ok(railIndex(beyond,'y',y,50)>=0,'the held section remains under the cursor beyond alignment');
  verify(beyond,'right','left');roundTrip(beyond,'right','left');
 }
 for(const scale of [.4,.75,1,2.49]){
  assert.equal(moveSection(bump,2,{x:120,y:7/scale},'right','left',undefined,8/scale).length,2,'seven display pixels is within the supplied local tolerance');
  assert.ok(moveSection(bump,2,{x:120,y:9/scale},'right','left',undefined,8/scale).length>2,'nine display pixels remains outside the supplied local tolerance');
 }
});
test('alignment ignores distant sections and keeps authored self-crossings',()=>{
 const distant=[{x:0,y:0},{x:80,y:0},{x:80,y:100},{x:160,y:100},{x:160,y:200},{x:240,y:200},{x:240,y:10},{x:300,y:10}];
 const at={x:120,y:12},result=moveSection(distant,2,at,'right','left',undefined,8);
 assert.deepEqual(result,moveSection(distant,2,at,'right','left'),'the nearby remote y=10 section is not a snap candidate');
 assert.ok(railIndex(result,'y',12,50)>=0);verify(result,'right','left');roundTrip(result,'right','left');
 const crossed=moveSection(original,1,{x:250,y:-50},'right','left',undefined,8);
 assert.deepEqual(crossed,moveSection(original,1,{x:250,y:-50},'right','left'));
 assert.ok(crossed.some(p=>p.x===250&&p.y===-100));assert.ok(crossed.some(p=>p.x===200&&p.y===-100));
 roundTrip(crossed,'right','left');
});
test('alignment preserves fixed socket sides and necessary endpoint leads',()=>{
 const bounds={source:{x:-200,y:-50,width:200,height:100},target:{x:300,y:50,width:180,height:100}};
 for(const transform of transforms){
  const points=original.map(transform),from=transformedSide('right',transform),to=transformedSide('left',transform),faces=transformedBounds(bounds,transform);
  for(const index of [0,points.length-2]){
   const moved=moveSection(points,index,transform({x:120,y:-96}),from,to,faces,8);
   verify(moved,from,to,points[0],points.at(-1));roundTrip(moved,from,to,faces);
  }
 }
});
