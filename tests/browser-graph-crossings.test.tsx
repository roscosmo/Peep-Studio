import React from 'react';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {graphCrossings,graphJumps,type GraphRouteGeometry} from '../browser/src/graphCrossings';
import {GraphJumpPaint,GraphRoutePaint} from '../browser/src/GraphRoutePaint';
import {renderedRoute} from '../browser/src/transitionRouting';

const horizontal:GraphRouteGeometry={id:'z',points:[{x:0,y:50},{x:120,y:50}],path:'M0 50H120',arrow:false};
const vertical=(id='a',x=50):GraphRouteGeometry=>({id,points:[{x,y:0},{x,y:100}],path:`M${x} 0V100`,arrow:false});

test('stable identity owns a crossing regardless of order and style',()=>{
 const a=vertical(),peers=[horizontal,a],before=JSON.stringify(peers);
 assert.equal(graphJumps(horizontal,peers).length,1);
 assert.equal(graphJumps(a,peers).length,0);
 assert.deepEqual(graphJumps(horizontal,peers),graphJumps(horizontal,[...peers].reverse()));
 assert.equal(JSON.stringify(peers),before);
 assert.deepEqual(graphCrossings('b',[{x:0,y:50},{x:100,y:50}],[{id:'a',points:a.points}]),[{point:{x:50,y:50},horizontal:true}]);
});

test('shared endpoints, socket-to-line joins and shared tails never gain a bridge',()=>{
 for(const peer of [
  {id:'a',points:[{x:50,y:50},{x:50,y:100}]},
  {id:'a',points:[{x:0,y:50},{x:0,y:100}]},
  {id:'a',points:[{x:0,y:50},{x:60,y:50},{x:60,y:100}]},
 ])assert.equal(graphJumps(horizontal,[peer]).length,0);
});

test('short and fractional line sections retain crossings without an 18px margin',()=>{
 const short={id:'z',points:[{x:0,y:50.25},{x:12,y:50.25}],arrow:false};
 const jumps=graphJumps(short,[vertical('a',6.125)]);
 assert.equal(jumps.length,1);assert.equal(jumps[0].crossings[0].x,6.125);assert.equal(jumps[0].crossings[0].y,50.25);
 assert.ok(jumps[0].start>=2&&jumps[0].end<=10);
});

test('rendered rounded geometry, including its short middle section, determines intersections',()=>{
 const rounded={id:'z',points:[{x:0,y:0},{x:24,y:0},{x:24,y:30},{x:60,y:30}],path:'M0 0 L12 0 Q24 0 24 12 L24 15 Q24 30 36 30 L60 30',arrow:false};
 const real={id:'a',points:[{x:-20,y:14.6},{x:60,y:14.6}],path:'M-20 14.6H60',arrow:false};
 const jumps=graphJumps(rounded,[real]);assert.equal(jumps.length,1);assert.ok(Math.abs(jumps[0].crossings[0].x-24)<.1);
 // The control polygon crosses here; the rounded path stays clear of this line.
 const phantom={id:'a',points:[{x:23,y:-5},{x:23,y:1}],path:'M23 -5V1',arrow:false};
 assert.equal(graphJumps(rounded,[phantom]).length,0);
 assert.ok(jumps[0].clearPath.split('L').length>3,'clearance follows the actual rounded path');
});

test('quadratic, cubic, relative and arc route geometry supports curved crossings',()=>{
 const cases=[
  {path:'M0 0 Q50 100 100 0',at:{x:50,y:50},peer:'M50 -20V90'},
  {path:'m0 0 c0 100 100 0 100 100',at:{x:50,y:50},peer:'M-20 50H120'},
  {path:'M0 0 A50 50 0 0 1 100 0',at:{x:50,y:-50},peer:'M50 -80V20'},
 ];
 for(const item of cases){const route={id:'z',points:[{x:0,y:0},{x:100,y:0}],path:item.path,arrow:false},peer={id:'a',points:[],path:item.peer,arrow:false},jumps=graphJumps(route,[peer]);assert.equal(jumps.length,1,item.path);assert.ok(Math.hypot(jumps[0].crossings[0].x-item.at.x,jumps[0].crossings[0].y-item.at.y)<.15,item.path);}
 const tangent={id:'a',points:[],path:'M-20 50H120',arrow:false};
 assert.equal(graphJumps({id:'z',points:[],path:'M0 0 Q50 100 100 0',arrow:false},[tangent]).length,0,'a tangential touch does not cross');
});

test('a manual self-crossing gets a bridge on its later traversal',()=>{
 const route={id:'self',points:[{x:0,y:0},{x:120,y:0},{x:120,y:120},{x:60,y:120},{x:60,y:-60},{x:180,y:-60}],arrow:false};
 const jumps=graphJumps(route,[route]);assert.equal(jumps.length,1);assert.deepEqual(jumps[0].crossings,[{x:60,y:0}]);assert.equal(jumps[0].horizontal,false);
 assert.ok(jumps[0].start>300);
});

test('clustered crossings and unconnected overlaps become continuous rounded detours',()=>{
 const jumps=graphJumps(horizontal,[vertical('a',40),vertical('b',49),vertical('c',58)]);
 assert.equal(jumps.length,1);assert.equal(jumps[0].crossings.length,3);assert.equal(jumps[0].start,32);assert.equal(jumps[0].end,66);
 const overlap={id:'a',points:[{x:35,y:50},{x:75,y:50}],arrow:false};
 const detour=graphJumps(horizontal,[overlap]);assert.equal(detour.length,1);assert.equal(detour[0].start,27);assert.equal(detour[0].end,83);
});

test('arrow approaches remain clear by assigning a near-tip crossing to the eligible peer',()=>{
 const h={...horizontal,arrow:true},v=vertical('a',114);
 assert.equal(graphJumps(h,[v]).length,0);assert.equal(graphJumps(v,[h]).length,1);
});

test('a nearby obstacle chooses the opposite bridge side without changing ownership',()=>{
 const route=graphJumps(horizontal,[vertical()])[0],avoided=graphJumps(horizontal,[vertical()],{avoid:[{x:44,y:39,width:12,height:6}]})[0];
 assert.notEqual(route.path,avoided.path);assert.deepEqual(route.crossings,avoided.crossings);
});

test('clearance never paints over a node, diamond or label and visible nearby crossings survive',()=>{
 const hidden={x:47,y:46,width:6,height:8};
 assert.equal(graphJumps(horizontal,[vertical()],{avoid:[hidden]}).length,0);
 const two=graphJumps(horizontal,[vertical('a',40),vertical('b',58)],{avoid:[{x:47,y:46,width:4,height:8}]});
 assert.equal(two.length,2);assert.deepEqual(two.flatMap(j=>j.crossings).map(p=>p.x),[40,58]);
 for(const bridge of two)assert.ok(bridge.end<45||bridge.start>53,'clearance remains outside the obstacle');
});

test('50 rounded routes retain bounded repeated-drag geometry work',context=>{
 const make=(i:number,shift=0):GraphRouteGeometry=>{
  const x=(i%10)*37,y=Math.floor(i/10)*61;
  const points=[{x:x-80,y:y+17},{x:x+50+shift,y:y+17},{x:x+50+shift,y:y+200},{x:x+210,y:y+200},{x:x+210,y:y-70},{x:x+330,y:y-70}];
  return {id:'route-'+String(i).padStart(2,'0'),points,path:renderedRoute(points,'left').path,arrow:true};
 };
 const routes=Array.from({length:50},(_,i)=>make(i)),paint=()=>routes.reduce((sum,route)=>sum+graphJumps(route,routes).length,0),start=performance.now(),first=paint(),cold=performance.now()-start,times:number[]=[];
 for(let step=0;step<30;step++){routes[0]=make(0,step+.25);const before=performance.now();paint();times.push(performance.now()-before);}
 assert.ok(first>0);times.sort((a,b)=>a-b);
 context.diagnostic(JSON.stringify({routes:50,dragFrames:times.length,coldMs:Number(cold.toFixed(2)),meanFrameMs:Number((times.reduce((a,b)=>a+b)/times.length).toFixed(2)),p95FrameMs:Number(times[Math.floor(times.length*.95)].toFixed(2))}));
});

test('shared overlay preserves route colour, dashes, selection, scale and theme clearance',()=>{
 for(const theme of ['light','dark'])for(const scale of [1,.75,.4]){
  const peer=vertical(),props={...horizontal,peers:[peer],scale,selected:true,color:'var(--graph-data)',background:()=>`var(--${theme}-graph-canvas)`};
  const html=renderToStaticMarkup(<svg><GraphRoutePaint {...peer} jumps={false}/><GraphRoutePaint {...props} jumps={false}/><GraphJumpPaint {...props}/></svg>);
  assert.equal((html.match(/data-graph-jump="/g)??[]).length,1);assert.ok(html.indexOf('data-graph-jump="')>html.lastIndexOf('data-graph-route="'));
  assert.ok(html.includes(`stroke="var(--${theme}-graph-canvas)"`));assert.ok(!html.includes('stroke="white"'));
  assert.ok(html.includes(`stroke-width:${3.5*(1/scale)}`));assert.ok(html.includes(`stroke-dasharray:${8*(1/scale)} ${5*(1/scale)}`));
  assert.ok(html.includes('data-graph-jump-owner="z"'));assert.ok(html.includes('aria-hidden="true"'));
  assert.equal((html.slice(html.indexOf('data-graph-jump="')).match(/pointer-events="none"/g)??[]).length,4);
  assert.equal((html.match(/stroke:var\(--graph-data\)/g)??[]).length,2);
 }
});

test('selection keeps bridge ownership and geometry stable beside a tight obstacle',()=>{
 for(const x of [33.25,39.25]){
  const peer=vertical(),avoid=[{x,y:41.25,width:5,height:5}];
  const paint=(selected:boolean)=>renderToStaticMarkup(<svg>{[horizontal,peer].map(route=><GraphJumpPaint key={route.id} {...route} peers={[horizontal,peer]} selected={selected} avoid={avoid}/>)}</svg>);
  const geometry=(html:string)=>[...html.matchAll(/data-graph-jump-owner="([^"]+)"[^>]*>[\s\S]*?<path d="([^"]+)"/g)].map(m=>({owner:m[1],clearPath:m[2]}));
  assert.ok(geometry(paint(false)).length,'The visible crossing keeps a bridge');
  assert.deepEqual(geometry(paint(false)),geometry(paint(true)));
 }
});
