import {hasRouteLoop,junctionApproach,junctionDirection,junctionVector,orientJunctionOutput,positionJunctionInput,moveSectionDirect,manualRoutePoints} from '../browser/src/transitionRouting';
import {incomingArrow,socketBoundary} from '../browser/src/graphArrowGeometry';
import {createWorkspaceMemory} from '../browser/src/workspacePreferences';
import {removeActionPlacement} from '../browser/src/stagedActions';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {prepareTransitionJoins,withTransitionJoins,joinTransitionCommand,recordTransitionJoinPublication,junctionMergeMode} from '../browser/src/transitionJoins';
import {removeMoveAction} from '../browser/src/visualAuthoring';
import {disconnectKeepingActions,disconnectStateTransition} from '../browser/src/stateTransitions';
import {readLayout,pruneLayout,EditHistory} from '../browser/src/layout';
import {saveArchive,openArchive} from '../browser/src/projectArchive';
const action=(value:number)=>({kind:'set_variable',variable_scope:'package',variable_ref:'sum',operation:'add',value});
function fixture(){return {scene_id:'main',states:[{state_id:'idle'},{state_id:'done'}],objects:[],input_actions:[],machine_logic:{machines:[{machine_id:'main',states:['idle','done'],entry_state:'idle'}],routes:['a','b'].map((id,i)=>({route_id:id,machine_ref:'main',event_ref:id,from_states:['idle'],response:{root:'actions',nodes:[{node_id:'actions',kind:'actions',actions:i?[action(10)]:[action(1),action(100)],next:'end'},{node_id:'end',kind:'return',target_state:'done'}]}}))}} as any;}
function native(scene:any,result:any){return {...scene,machine_logic:result.commands.findLast((c:any)=>c.kind==='scene.machines.set').machine_logic};}
function values(r:any){return r.response.nodes.filter((n:any)=>n.kind==='actions').flatMap((n:any)=>n.actions.map((a:any)=>a.value));}
function joined(){const s=fixture(),layout:any={version:1,scenes:{}};const result=prepareTransitionJoins(s,layout,[joinTransitionCommand('route:b:idle','route:a:idle',1,{x:400,y:150})]);return {source:s,result,scene:native(s,result)};}
test('join preserves independent prefixes and one editable common tail; edit and destination changes update both',()=>{
 const {source,result,scene}=joined(),id=Object.keys(result.layout.transitionJoins!.main.joins)[0],view=withTransitionJoins(scene,result.layout);
 assert.deepEqual(values(scene.machine_logic.routes[0]),[1,100]);assert.deepEqual(values(scene.machine_logic.routes[1]),[10,100]);
 assert.deepEqual(values(view.machine_logic.routes[0]),[1]);assert.deepEqual(values(view.machine_logic.routes[1]),[10]);
 const common=structuredClone(view.machine_logic.routes.find(r=>r.route_id===id)!);assert.deepEqual(values(common),[100]);(common.response!.nodes.find(n=>n.kind==='actions')!.actions as any[])[0].value=200;common.response!.nodes.find(n=>n.kind==='return')!.target_state='idle';
 const changed=prepareTransitionJoins(view,result.layout,[{kind:'scene.response.set',scene_id:'main',route:common}]),updated=native(scene,changed);
 assert.deepEqual(updated.machine_logic.routes.map(values),[[1,200],[10,200]]);assert.ok(updated.machine_logic.routes.every((r:any)=>r.response.nodes.find((n:any)=>n.kind==='return').target_state==='idle'));
 assert.deepEqual(values(source.machine_logic.routes[0]),[1,100]);assert.ok(!JSON.stringify(updated).includes('studio_join'));
});
test('disconnecting one approach preserves shared actions and destination for the other',()=>{
 const {scene,result}=joined(),view=withTransitionJoins(scene,result.layout),commands=disconnectStateTransition(view,'route:b:idle');
 const changed=prepareTransitionJoins(view,result.layout,commands),updated=native(scene,changed);
 assert.deepEqual(values(updated.machine_logic.routes[0]),[1,100]);assert.deepEqual(values(updated.machine_logic.routes[1]),[10]);assert.equal(updated.machine_logic.routes[1].response.nodes.find((n:any)=>n.node_id==='actions').next,'unconnected');
});
test('deleting a transition detaches its configured actions in order',()=>{
 const s=fixture(),plan=disconnectKeepingActions(s,'route:a:idle'),route=plan.commands[0].route as any;
 assert.deepEqual(plan.actions.map(a=>a.action.value),[1,100]);assert.deepEqual(values(route),[]);assert.equal(route.response.root,'unconnected');
 assert.deepEqual(values(s.machine_logic.routes[0]),[1,100],'the original scene is untouched');
});
test('deleting one junction approach detaches only its actions, keeping the shared tail',()=>{
 const {scene,result}=joined(),view=withTransitionJoins(scene,result.layout),plan=disconnectKeepingActions(view,'route:b:idle');
 assert.deepEqual(plan.actions.map(a=>a.action.value),[10]);const changed=prepareTransitionJoins(view,result.layout,plan.commands),updated=native(scene,changed);
 assert.deepEqual(values(updated.machine_logic.routes[0]),[1,100]);assert.deepEqual(values(updated.machine_logic.routes[1]),[]);
});
test('deleting the shared continuation detaches its actions once and leaves incoming actions intact',()=>{
 const {scene,result}=joined(),view=withTransitionJoins(scene,result.layout),id=Object.keys(result.layout.transitionJoins!.main.joins)[0],plan=disconnectKeepingActions(view,`route:${id}:${id}`);
 assert.deepEqual(plan.actions.map(a=>a.action.value),[100]);const changed=prepareTransitionJoins(view,result.layout,plan.commands),updated=native(scene,changed);
 assert.deepEqual(updated.machine_logic.routes.map(values),[[1],[10]]);
});
test('deleting a wire into a flow retains the flow and detaches only its incoming actions',()=>{
 const s=fixture(),route=s.machine_logic.routes[0];s.machine_logic.flowcharts=[{flowchart_id:'check',parameters:[],outputs:[{output_id:'out'}],root:'exit',nodes:[{node_id:'exit',kind:'return',output_ref:'out'}]}];route.response.nodes[0].next='call';route.response.nodes.push({node_id:'call',kind:'call',flowchart_ref:'check',continuations:{out:'end'}});
 const plan=disconnectKeepingActions(s,'flow-in:a:idle'),changed=plan.commands[0].route as any;assert.deepEqual(plan.actions.map(a=>a.action.value),[1,100]);assert.equal(changed.response.root,'call');assert.deepEqual(changed.from_states,[]);assert.ok(changed.response.nodes.some((n:any)=>n.node_id==='call'));
});
test('deleting one of several state inputs leaves the shared response intact',()=>{
 const s=fixture();s.machine_logic.routes[0].from_states.push('done');const plan=disconnectKeepingActions(s,'route:a:idle'),changed=plan.commands[0].route as any;
 assert.equal(plan.actions.length,0);assert.deepEqual(values(changed),[1,100]);assert.deepEqual(changed.from_states,['done']);
});
test('metadata survives archive, layout pruning and history; externally edited responses are never overwritten',async()=>{
 const {scene,result}=joined(),doc:any={document:{project:{},scenes:[scene]}},layout=readLayout(pruneLayout(result.layout,doc)),zip=new Uint8Array(22);new DataView(zip.buffer).setUint32(0,0x06054b50,true);
 const reopened=await openArchive(saveArchive(zip,layout));assert.deepEqual(reopened.layout.transitionJoins,layout.transitionJoins);
 const history=new EditHistory();history.record('layout',layout);history.finish('undo');assert.equal(history.layout.transitionJoins,undefined);history.finish('redo');assert.deepEqual(history.layout.transitionJoins,layout.transitionJoins);
 const external=structuredClone(scene);external.machine_logic.routes[0].response.nodes[0].actions[0].value=999;
 assert.equal((withTransitionJoins(external,layout).machine_logic.routes[0].response!.nodes[0].actions as any[])[0].value,999);
});
test('unconnected outputs can join; loops and different machines reject atomically',()=>{
 const {scene,result}=joined(),view=withTransitionJoins(scene,result.layout),id=Object.keys(result.layout.transitionJoins!.main.joins)[0];
 view.machine_logic.routes.push({route_id:'c',machine_ref:'main',event_ref:'c',from_states:['idle'],response:{root:'unconnected',nodes:[]}});
 const connected=prepareTransitionJoins(view,result.layout,[{kind:'studio.connect_join',source_edge:'route:c:idle',join_id:id}]);assert.deepEqual(values(native(scene,connected).machine_logic.routes.find((r:any)=>r.route_id==='c')),[100]);
 assert.throws(()=>prepareTransitionJoins(view,result.layout,[{kind:'studio.connect_join',source_edge:`route:${id}:${id}`,join_id:id}]),/loop/);
 const other=fixture();other.machine_logic.routes[1].machine_ref='other';const before=JSON.stringify(other);assert.throws(()=>prepareTransitionJoins(other,{version:1,scenes:{}},[joinTransitionCommand('route:b:idle','route:a:idle',1,{x:0,y:0})]),/same machine/);assert.equal(JSON.stringify(other),before);
});

test('custom flow outputs can share a tail without changing a third output or its bindings',()=>{
 const s=fixture();s.machine_logic.flowcharts=[{flowchart_id:'flow',parameters:[],outputs:[{output_id:'yes'},{output_id:'no'},{output_id:'third'}],root:'end',nodes:[{node_id:'end',kind:'return',output_ref:'yes'}]}];
 s.machine_logic.routes=[{route_id:'r',machine_ref:'main',event_ref:'a',from_states:['idle'],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',continuations:{yes:{next:'first',bindings:{value:'received'}},no:'second',third:'third'}},{node_id:'first',kind:'actions',actions:[action(1),action(100)],next:'end'},{node_id:'second',kind:'actions',actions:[action(10)],next:'end'},{node_id:'third',kind:'actions',actions:[action(20)],next:'end'},{node_id:'end',kind:'return',target_state:'done'}]}}];
 const joined=prepareTransitionJoins(s,{version:1,scenes:{}},[joinTransitionCommand('output:r:no','output:r:yes',1,{x:100,y:100})]),r=native(s,joined).machine_logic.routes[0];
 const path=(start:string)=>{const values:number[]=[];while(start){const n=r.response.nodes.find((n:any)=>n.node_id===start);if(n.kind==='return')break;values.push(...n.actions.map((a:any)=>a.value));start=n.next;}return values;};
 const call=r.response.nodes.find((n:any)=>n.kind==='call');assert.deepEqual(call.continuations.yes.bindings,{value:'received'});assert.deepEqual(path(call.continuations.yes.next),[1,100]);assert.deepEqual(path(call.continuations.no),[10,100]);assert.deepEqual(path(call.continuations.third),[20]);
 const locations=joined.layout.transitionJoins!.main.locations!.r;const shared=r.response.nodes.find((n:any)=>n.actions?.some((a:any)=>a.value===100));assert.equal(locations[shared.node_id].routeId,'studio_join_1');assert.equal(locations[shared.node_id].nodeId,'join_tail_1');
});


test('removing a shared action updates both paths and preserves newly claimed machine writes',()=>{
 const {scene,result}=joined(),view=withTransitionJoins(scene,result.layout),id=Object.keys(result.layout.transitionJoins!.main.joins)[0],common=view.machine_logic.routes.find(r=>r.route_id===id)!;
 const machine={...view.machine_logic.machines[0],object_writes:[{object_ref:'body',properties:['visible']}]};
 const changed=prepareTransitionJoins(view,result.layout,[{kind:'scene.machine.set',scene_id:'main',machine},...removeMoveAction(view,id,common.response!.root,0)]),updated=native(scene,changed);
 assert.deepEqual(updated.machine_logic.routes.map(values),[[1],[10]]);assert.deepEqual(updated.machine_logic.machines[0].object_writes,machine.object_writes);
});

test('behaviour joins emit expanded response edits for the behaviour translation pipeline',()=>{
 const s=fixture(),prefix='behavior.enemy.';s.machine_logic.routes.forEach((r:any)=>{r.route_id=prefix+r.route_id;r.machine_ref=prefix+r.machine_ref;r.from_states=r.from_states.map((id:string)=>prefix+id);r.response.nodes.find((n:any)=>n.kind==='return').target_state=prefix+'done';});
 const result=prepareTransitionJoins(s,{version:1,scenes:{}},[joinTransitionCommand('route:'+prefix+'b:'+prefix+'idle','route:'+prefix+'a:'+prefix+'idle',1,{x:0,y:0})]);
 const edits=result.commands.filter(c=>c.kind==='scene.response.set');assert.equal(edits.length,2);assert.deepEqual(edits.map(c=>values(c.route)),[[1,100],[10,100]]);assert.ok(edits.every(c=>!JSON.stringify(c).includes('studio_join')));
});


test('publication splitting preserves shared editor identity and action highlight indices',()=>{
 const {scene,result}=joined(),id=Object.keys(result.layout.transitionJoins!.main.joins)[0],actual=structuredClone(scene),route=actual.machine_logic.routes[0];
 const shared=route.response.nodes.find((n:any)=>n.actions?.some((a:any)=>a.value===100));const old=shared.node_id;
 shared.actions.push(action(200));const split={...structuredClone(shared),node_id:'split_action',actions:[shared.actions.pop()]};shared.next=split.node_id;route.response.nodes.push(split);
 const recorded=recordTransitionJoinPublication(actual,result.layout,{['a:'+old+':1']:{nodeId:split.node_id,index:0}}),restored=withTransitionJoins(actual,recorded);
 assert.deepEqual(values(restored.machine_logic.routes[0]),[1]);assert.deepEqual(recorded.transitionJoins!.main.locations!.a.split_action,{routeId:id,nodeId:'join_tail_1',actionOffset:1});
 const external=structuredClone(actual);external.machine_logic.routes[0].response.nodes[0].actions[0].value=999;assert.equal(values(withTransitionJoins(external,recorded).machine_logic.routes[0])[0],999);
});


test('deleting a diamond retains exact neighbour positions, default spacing and unrelated geometry',()=>{
 const s=fixture();s.machine_logic.routes[0].response.nodes[0].actions.push(action(300));
 const layout:any={version:1,scenes:{main:{states:{idle:{x:10,y:20}},machines:{},actionPositions:{'route:a:idle':[.12,.44,.91],'route:b:idle':[.6]},wireRoutes:{'route:a:idle':{bends:[{x:100,y:200}]}}}}};
 const next=removeActionPlacement(layout,s,{routeId:'a',nodeId:'actions',index:1});
 assert.deepEqual(next.scenes.main.actionPositions['route:a:idle'],[.12,.91]);assert.deepEqual(next.scenes.main.actionPositions['route:b:idle'],[.6]);assert.deepEqual(next.scenes.main.wireRoutes,layout.scenes.main.wireRoutes);assert.deepEqual(next.scenes.main.states,layout.scenes.main.states);
 const defaults=removeActionPlacement({version:1,scenes:{}},s,{routeId:'a',nodeId:'actions',index:1});assert.deepEqual(defaults.scenes.main.actionPositions!['route:a:idle'],[.25,.75]);
 const history=new EditHistory();history.record('layout',layout);history.record('layout',next);history.finish('undo');assert.deepEqual(history.layout,layout);history.finish('redo');assert.deepEqual(history.layout,next);
});


test('workspace views survive fresh project stores without persisting drafts or crossing projects',()=>{
 const disk=new Map<string,string>(),storage={getItem:(k:string)=>disk.get(k)??null,setItem:(k:string,v:string)=>{disk.set(k,v);}};
 const first=createWorkspaceMemory('dungeon',storage);
 const settings={'map:main:cameraColour':'#ff4545','map:main:cameraThickness':3,'map:main:hidden':[2,3],'map:main:objectLabels':false,'map:main:view':{x:12,y:34,zoom:2},'logic:main:viewport':{x:-10,y:20,zoom:.5},'placement:main:viewReady':true};
 for(const [k,v]of Object.entries(settings))first.set(k,v);first.set('assets:draft',{unsaved:'artwork'});first.set('map:main:focus',{token:123});
 const reopened=createWorkspaceMemory('dungeon',storage);for(const [k,v]of Object.entries(settings))assert.deepEqual(reopened.get(k),v);
 assert.equal(reopened.has('assets:draft'),false);assert.equal(reopened.has('map:main:focus'),false);assert.equal(createWorkspaceMemory('other',storage).size,0);
 reopened.set('map:main:cameraThickness',NaN);assert.equal(createWorkspaceMemory('dungeon',storage).get('map:main:cameraThickness'),3);
 assert.doesNotThrow(()=>createWorkspaceMemory('broken',{getItem:()=>'{bad',setItem:()=>{throw Error('full');}}).set('map:main:grid',false));
});


test('last surviving approach removes its junction and keeps the shared actions and destination',()=>{
 const {scene,result}=joined(),view=withTransitionJoins(scene,result.layout);
 const changed=prepareTransitionJoins(view,result.layout,disconnectStateTransition(view,'route:b:idle')),updated=native(scene,changed),reopened=withTransitionJoins(updated,changed.layout);
 assert.equal(Object.keys(changed.layout.transitionJoins!.main.joins).length,0);assert.equal(reopened.machine_logic.routes.length,2);
 assert.deepEqual(values(updated.machine_logic.routes[0]),[1,100]);assert.equal(updated.machine_logic.routes[0].response.nodes.find((n:any)=>n.kind==='return').target_state,'done');assert.deepEqual(values(updated.machine_logic.routes[1]),[10]);
});


test('junction routing detects loops while preserving ordinary bends',()=>{
 assert.equal(hasRouteLoop([{x:0,y:0},{x:50,y:0},{x:50,y:40},{x:20,y:40},{x:20,y:-20}]),true);
 assert.equal(hasRouteLoop([{x:0,y:0},{x:-24,y:0},{x:100,y:0}]),true);
 assert.equal(hasRouteLoop([{x:0,y:0},{x:50,y:0},{x:50,y:40},{x:80,y:40}]),false);
});


test('parallel incoming routes approach a junction on separate sides',()=>{
 const target={x:300,y:100},first=junctionApproach({x:0,y:100},target,0,2),second=junctionApproach({x:0,y:100},target,1,2);
 assert.ok(first[2].y<target.y);assert.ok(second[2].y>target.y);assert.deepEqual(first.at(-1),target);assert.deepEqual(second.at(-1),target);assert.equal(hasRouteLoop(first),false);assert.equal(hasRouteLoop(second),false);
});

test('multiple state entrance arrows end at the capsule with no diagonal lead',()=>{
 const inside=(p:{x:number;y:number},polygon:{x:number;y:number}[])=>polygon.every((a,i)=>{const b=polygon[(i+1)%polygon.length];return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>=-.0001;});
 for(const rotation of [-Math.PI/6,Math.PI/6])for(const side of ['left','right','top','bottom'] as const)for(const count of [1,2,3,6]){
  const socket={center:{x:120,y:80},width:20,height:29,rotation},ids=Array.from({length:count},(_,i)=>'route_'+i),arrows=ids.map(id=>incomingArrow(socket,side,ids,id));
  assert.equal(new Set(arrows.map(a=>JSON.stringify(a.tip))).size,count);
  for(const arrow of arrows){assert.deepEqual(arrow.routeTarget,arrow.tip);assert.equal(arrow.leadPath,'');assert.ok(inside(arrow.tip,arrow.hitPolygon));assert.ok(arrows.filter(other=>inside(arrow.tip,other.hitPolygon)).length===1,'each arrow remains independently selectable');
   const dx=arrow.tip.x-socket.center.x,dy=arrow.tip.y-socket.center.y,angle=Math.atan2(dy,dx),boundary=socketBoundary(socket,angle);assert.ok(Math.hypot(boundary.x-arrow.tip.x,boundary.y-arrow.tip.y)<.0001);
   const v=arrow.arrowPath.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi)!.map(Number),base={x:(v[2]+v[4])/2,y:(v[3]+v[5])/2};assert.ok(side==='left'||side==='right'?Math.abs(base.y-v[1])<.0001:Math.abs(base.x-v[0])<.0001,'arrow points along a cardinal axis');
  }
 }
});


test('junction approaches remain orthogonal and never loop as the junction moves around sources',()=>{
 for(const x of [-120,0,120])for(const y of [-120,0,120])for(const from of ['left','right','top','bottom'] as const)for(const axis of ['x','y'] as const){if(!x&&!y)continue;for(let i=0;i<2;i++){
  const points=junctionApproach({x:0,y:0},{x,y},i,2,from,axis);assert.ok(points.slice(1).every((p,j)=>p.x===points[j].x||p.y===points[j].y),JSON.stringify({x,y,from,axis,points}));assert.equal(hasRouteLoop(points),false,JSON.stringify({x,y,from,axis,points}));assert.deepEqual(points.at(-1),{x,y});
 }}
});

test('junction direction snaps to four sides while preserving its outgoing action and destination',async()=>{
 const original=[{x:0,y:0},{x:180,y:0},{x:180,y:80}],actionPoint={x:100,y:0};for(const side of ['left','right','top','bottom'] as const){const v=junctionVector(side),route=orientJunctionOutput(original,[actionPoint],{x:0,y:0},side);assert.ok(route,side);assert.equal(junctionDirection(v.x,v.y),side);assert.equal(junctionDirection(route[1].x-route[0].x,route[1].y-route[0].y),side);assert.equal(hasRouteLoop(route),false);assert.deepEqual(route.at(-1),original.at(-1));assert.ok(route.some((p,i)=>{if(!i)return false;const a=route[i-1],b=p;return Math.abs((b.x-a.x)*(actionPoint.y-a.y)-(b.y-a.y)*(actionPoint.x-a.x))<.01&&actionPoint.x>=Math.min(a.x,b.x)-.01&&actionPoint.x<=Math.max(a.x,b.x)+.01&&actionPoint.y>=Math.min(a.y,b.y)-.01&&actionPoint.y<=Math.max(a.y,b.y)+.01;}),'the action stays on its original position');}
 for(const side of ['left','right','top','bottom'] as const){const route=orientJunctionOutput(original,[actionPoint],{x:0,y:0},side,1);assert.ok(route,side);assert.equal(junctionDirection(route[1].x-route[0].x,route[1].y-route[0].y),side);assert.equal(Math.hypot(route[1].x-route[0].x,route[1].y-route[0].y),6);assert.equal(hasRouteLoop(route),false);}
 const {result}=joined(),id=Object.keys(result.layout.transitionJoins!.main.joins)[0],changed=structuredClone(result.layout);changed.transitionJoins!.main.joins[id].orientation='left';const zip=new Uint8Array(22);new DataView(zip.buffer).setUint32(0,0x06054b50,true);assert.equal((await openArchive(saveArchive(zip,readLayout(changed)))).layout.transitionJoins!.main.joins[id].orientation,'left');const invalid=structuredClone(changed);(invalid.transitionJoins!.main.joins[id] as any).orientation='diagonal';assert.throws(()=>readLayout(invalid),/junction/);
});

test('an incoming junction line follows the chosen side and preserves its actions and saved route',async()=>{
 const points=[{x:-180,y:-80},{x:-100,y:-80},{x:-100,y:0},{x:0,y:0}],action={x:-140,y:-80};
 for(const side of ['left','right','top','bottom'] as const){const vector=junctionVector(side),route=positionJunctionInput(points,[action],{x:vector.x*80,y:vector.y*80});assert.ok(route,side);assert.deepEqual(route[0],points[0]);assert.deepEqual(route.at(-1),points.at(-1));const end=route.at(-1)!,before=route.at(-2)!;assert.equal(junctionDirection(before.x-end.x,before.y-end.y),side);assert.equal(hasRouteLoop(route),false);assert.ok(route.some((p,i)=>{if(!i)return false;const a=route[i-1],b=p;return Math.abs((b.x-a.x)*(action.y-a.y)-(b.y-a.y)*(action.x-a.x))<.01&&action.x>=Math.min(a.x,b.x)-.01&&action.x<=Math.max(a.x,b.x)+.01&&action.y>=Math.min(a.y,b.y)-.01&&action.y<=Math.max(a.y,b.y)+.01;}),'the configured action remains on the line');}
 const route=positionJunctionInput(points,[action],{x:0,y:-80})!,layout:any={version:1,scenes:{main:{machines:{},states:{},wireRoutes:{'route:a:idle':{source:route[0],points:route.slice(1,-1),manualJunctionInput:true}},actionPositions:{'route:a:idle':[.3]}}}},zip=new Uint8Array(22);new DataView(zip.buffer).setUint32(0,0x06054b50,true);const saved=readLayout(layout),archive=await openArchive(saveArchive(zip,saved));assert.deepEqual(archive.layout.scenes.main.wireRoutes!['route:a:idle'],saved.scenes.main.wireRoutes!['route:a:idle']);const history=new EditHistory();history.record('layout',{version:1,scenes:{}});history.record('layout',saved);history.finish('undo');history.finish('redo');assert.deepEqual(history.layout.scenes.main.wireRoutes!['route:a:idle'],saved.scenes.main.wireRoutes!['route:a:idle']);
});


test('dragging a previously routed line preserves every untouched corner and begins without a jump',()=>{
 const p=[{x:0,y:0},{x:50,y:0},{x:50,y:80},{x:140,y:80},{x:140,y:130},{x:220,y:130}];
 assert.deepEqual(moveSectionDirect(p,2,{x:0,y:0}),p);
 const moved=moveSectionDirect(p,2,{x:5,y:12});assert.deepEqual(moved,[p[0],p[1],{x:50,y:92},{x:140,y:92},p[4],p[5]]);
 assert.deepEqual(manualRoutePoints(moved[0],moved.at(-1)!,{source:moved[0],points:moved.slice(1,-1)}),moved);
});


test('merging junctions with matching shared actions keeps all four approaches and one continuation',()=>{
 const s=fixture(),make=(id:string,v:number)=>({route_id:id,machine_ref:'main',event_ref:id,from_states:['idle'],response:{root:'actions',nodes:[{node_id:'actions',kind:'actions',actions:id==='b'||id==='d'?[action(v)]:[action(v),action(100)],next:'end'},{node_id:'end',kind:'return',target_state:'done'}]}});s.machine_logic.routes=[make('a',1),make('b',10),make('c',20),make('d',30)];
 const one=prepareTransitionJoins(s,{version:1,scenes:{}},[joinTransitionCommand('route:b:idle','route:a:idle',1,{x:100,y:100})]),first=native(s,one),view=withTransitionJoins(first,one.layout),two=prepareTransitionJoins(view,one.layout,[joinTransitionCommand('route:d:idle','route:c:idle',1,{x:200,y:100})]),second=native(first,two),joined=withTransitionJoins(second,two.layout),ids=Object.keys(two.layout.transitionJoins!.main.joins);
 assert.equal(junctionMergeMode(joined,two.layout,ids[1],ids[0]),'same');const merged=prepareTransitionJoins(joined,two.layout,[{kind:'studio.merge_joins',from_join:ids[1],to_join:ids[0]}]),final=native(second,merged);assert.equal(Object.keys(merged.layout.transitionJoins!.main.joins).length,1);assert.deepEqual(final.machine_logic.routes.map(values),[[1,100],[10,100],[20,100],[30,100]]);
});

test('a junction can connect its outgoing path to an existing junction with a continuation',async()=>{
 const s=fixture(),make=(id:string,v:number,shared:number)=>({route_id:id,machine_ref:'main',event_ref:id,from_states:['idle'],response:{root:'actions',nodes:[{node_id:'actions',kind:'actions',actions:id==='b'||id==='d'?[action(v)]:[action(v),action(shared)],next:'end'},{node_id:'end',kind:'return',target_state:'done'}]}});s.machine_logic.routes=[make('a',1,100),make('b',10,100),make('c',20,200),make('d',30,200)];
 const one=prepareTransitionJoins(s,{version:1,scenes:{}},[joinTransitionCommand('route:b:idle','route:a:idle',1,{x:100,y:100})]),first=native(s,one),two=prepareTransitionJoins(withTransitionJoins(first,one.layout),one.layout,[joinTransitionCommand('route:d:idle','route:c:idle',1,{x:200,y:100})]),second=native(first,two),view=withTransitionJoins(second,two.layout),[target,source]=Object.keys(two.layout.transitionJoins!.main.joins);
 const connected=prepareTransitionJoins(view,two.layout,[{kind:'studio.connect_join',source_edge:`route:${source}:${source}`,join_id:target}]),final=native(second,connected),editor=withTransitionJoins(final,connected.layout);
 assert.equal(Object.keys(connected.layout.transitionJoins!.main.joins).length,2);assert.deepEqual(final.machine_logic.routes.map(values),[[1,100],[10,100],[20,200,100],[30,200,100]]);
 assert.equal(editor.machine_logic.routes.find(r=>r.route_id===source)!.response!.nodes.find(n=>n.kind==='return')!.target_state,target);
 assert.throws(()=>prepareTransitionJoins(editor,connected.layout,[{kind:'studio.connect_join',source_edge:`route:${target}:${target}`,join_id:source}]),/loop/);
 const history=new EditHistory();history.record('layout',two.layout);history.record('layout',connected.layout);history.finish('undo');assert.deepEqual(history.layout,two.layout);history.finish('redo');assert.deepEqual(history.layout,connected.layout);
 const zip=new Uint8Array(22);new DataView(zip.buffer).setUint32(0,0x06054b50,true);const archive=await openArchive(saveArchive(zip,readLayout(connected.layout)));assert.equal(withTransitionJoins(final,archive.layout).machine_logic.routes.find(r=>r.route_id===source)!.response!.nodes.find(n=>n.kind==='return')!.target_state,target);
});

test('a junction output can join the line leaving another junction',()=>{
 const s=fixture(),make=(id:string,v:number,shared:number)=>({route_id:id,machine_ref:'main',event_ref:id,from_states:['idle'],response:{root:'actions',nodes:[{node_id:'actions',kind:'actions',actions:id==='b'||id==='d'?[action(v)]:[action(v),action(shared)],next:'end'},{node_id:'end',kind:'return',target_state:'done'}]}});s.machine_logic.routes=[make('a',1,100),make('b',10,100),make('c',20,200),make('d',30,200)];
 const one=prepareTransitionJoins(s,{version:1,scenes:{}},[joinTransitionCommand('route:b:idle','route:a:idle',1,{x:100,y:100})]),first=native(s,one),two=prepareTransitionJoins(withTransitionJoins(first,one.layout),one.layout,[joinTransitionCommand('route:d:idle','route:c:idle',1,{x:200,y:100})]),second=native(first,two),view=withTransitionJoins(second,two.layout),[target,source]=Object.keys(two.layout.transitionJoins!.main.joins);
 const connected=prepareTransitionJoins(view,two.layout,[joinTransitionCommand(`route:${source}:${source}`,`route:${target}:${target}`,0,{x:300,y:100})]),final=native(second,connected);assert.deepEqual(final.machine_logic.routes.map(values),[[1,100],[10,100],[20,200,100],[30,200,100]]);assert.equal(Object.keys(connected.layout.transitionJoins!.main.joins).length,3);
});

test('merging directly connected junctions preserves their continuation',()=>{
 const {scene,result}=joined(),view=withTransitionJoins(scene,result.layout),id=Object.keys(result.layout.transitionJoins!.main.joins)[0],copy=structuredClone(result.layout),other='studio_join_2',original=structuredClone(copy.transitionJoins!.main.joins[id]);
 copy.transitionJoins!.main.joins[other]={route:{...structuredClone(original.route),route_id:other,from_states:[other],response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:id}]}},position:{x:10,y:10}};
 const augmented=withTransitionJoins(scene,copy);assert.equal(junctionMergeMode(augmented,copy,other,id),'source_passthrough');
 const merged=prepareTransitionJoins(augmented,copy,[{kind:'studio.merge_joins',from_join:other,to_join:id}]);assert.equal(Object.keys(merged.layout.transitionJoins!.main.joins).length,1);
});

test('merging different continuations keeps incoming actions and uses the dropped-on junction path',async()=>{
 const s=fixture(),make=(id:string,v:number,shared:number,destination:string)=>({route_id:id,machine_ref:'main',event_ref:id,from_states:['idle'],response:{root:'actions',nodes:[{node_id:'actions',kind:'actions',actions:id==='b'||id==='d'?[action(v)]:[action(v),action(shared)],next:'end'},{node_id:'end',kind:'return',target_state:destination}]}});s.machine_logic.routes=[make('a',1,100,'done'),make('b',10,100,'done'),make('c',20,200,'idle'),make('d',30,200,'idle')];
 const one=prepareTransitionJoins(s,{version:1,scenes:{}},[joinTransitionCommand('route:b:idle','route:a:idle',1,{x:100,y:100})]),first=native(s,one),two=prepareTransitionJoins(withTransitionJoins(first,one.layout),one.layout,[joinTransitionCommand('route:d:idle','route:c:idle',1,{x:200,y:100})]),second=native(first,two),view=withTransitionJoins(second,two.layout),ids=Object.keys(two.layout.transitionJoins!.main.joins);
 assert.equal(junctionMergeMode(view,two.layout,ids[1],ids[0]),'different');
 const merged=prepareTransitionJoins(view,two.layout,[{kind:'studio.merge_joins',from_join:ids[1],to_join:ids[0]}]),final=native(second,merged);
 const read=(route:any)=>{let id=route.response.root;const result:number[]=[];const seen=new Set();while(id&&id!=='unconnected'){assert.ok(!seen.has(id));seen.add(id);const n=route.response.nodes.find((v:any)=>v.node_id===id);assert.ok(n);if(n.kind==='return')return {result,destination:n.target_state};result.push(...n.actions.map((v:any)=>v.value));id=n.next;}throw Error('missing return');};
 assert.deepEqual(final.machine_logic.routes.map(read),[{result:[1,100],destination:'done'},{result:[10,100],destination:'done'},{result:[20,200,100],destination:'done'},{result:[30,200,100],destination:'done'}]);
 const reopened=withTransitionJoins(final,merged.layout);assert.equal(Object.keys(merged.layout.transitionJoins!.main.joins).length,1);assert.deepEqual(reopened.machine_logic.routes.filter((r:any)=>['c','d'].includes(r.route_id)).map(read),[{result:[20,200],destination:ids[0]},{result:[30,200],destination:ids[0]}]);
 const history=new EditHistory();history.record('layout',two.layout);history.record('layout',merged.layout);history.finish('undo');assert.equal(Object.keys(history.layout.transitionJoins!.main.joins).length,2);history.finish('redo');assert.equal(Object.keys(history.layout.transitionJoins!.main.joins).length,1);
 const zip=new Uint8Array(22);new DataView(zip.buffer).setUint32(0,0x06054b50,true);const archive=await openArchive(saveArchive(zip,readLayout(merged.layout)));assert.deepEqual(withTransitionJoins(final,archive.layout).machine_logic.routes.filter((r:any)=>['c','d'].includes(r.route_id)).map(read),[{result:[20,200],destination:ids[0]},{result:[30,200],destination:ids[0]}]);
});

test('merging onto a junction whose path already reaches the dragged junction does not make a loop',()=>{
 const {scene,result}=joined(),id=Object.keys(result.layout.transitionJoins!.main.joins)[0],layout=structuredClone(result.layout),other='studio_join_2',source=layout.transitionJoins!.main.joins[id];
 layout.transitionJoins!.main.joins[other]={route:{...structuredClone(source.route),route_id:other,from_states:[other],response:{root:'before',nodes:[{node_id:'before',kind:'actions',actions:[action(50)],next:'end'},{node_id:'end',kind:'return',target_state:id}]}},position:{x:10,y:10}};
 const view=withTransitionJoins(scene,layout);view.machine_logic.routes.push({route_id:'c',machine_ref:'main',event_ref:'c',from_states:['idle'],response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:other}]}} as any);
 assert.equal(junctionMergeMode(view,layout,id,other),'target_reaches_source');const merged=prepareTransitionJoins(view,layout,[{kind:'studio.merge_joins',from_join:id,to_join:other}]),final=native(scene,merged);
 const sequence=(route:any)=>{let next=route.response.root,steps=0;const out:number[]=[];while(steps++<20){const node=route.response.nodes.find((n:any)=>n.node_id===next);assert.ok(node);if(node.kind==='return')return out;out.push(...node.actions.map((a:any)=>a.value));next=node.next;}throw Error('unexpected loop');};
 assert.deepEqual(final.machine_logic.routes.map(sequence),[[1,50,100],[10,50,100],[50,100]]);assert.equal(Object.keys(merged.layout.transitionJoins!.main.joins).length,1);
});
