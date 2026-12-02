import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FlowCanvas,type FlowCanvasProps} from '../browser/src/FlowCanvas';
import type {FlowDefinition} from '../browser/src/model';

const definition:FlowDefinition={flowchart_id:'flow',display_name:'Flow',parameters:[],root:'check',outputs:[{output_id:'out',label:'Out'},{output_id:'unused',label:'Unused'}],nodes:[{node_id:'check',kind:'decision',when_true:{next:'end'},when_false:{next:'unconnected'}},{node_id:'end',kind:'return',output_ref:'out'},{node_id:'isolated',kind:'return',output_ref:'unused'}]};
const render=(props:Partial<FlowCanvasProps>={})=>renderToStaticMarkup(<FlowCanvas definition={definition} positions={{}} select={()=>{}} change={()=>assert.fail('Rendering sockets must not author wiring')} place={()=>assert.fail('Rendering sockets must not place nodes')} move={()=>assert.fail('Rendering sockets must not move nodes')} {...props}/>);
const socket=(html:string,id:string)=>{
 const match=html.match(new RegExp('<button[^>]*data-flow-socket="'+id+'"[^>]*>'));
 assert.ok(match,`Missing ${id} boundary socket`);return match[0];
};

test('caller boundary wiring determines entry and exit activity at overview and editing detail',()=>{
 for(const interactive of [false,true])for(const selected of [undefined,'check']){
  const html=render({interactive,selected,boundaryConnections:{input:false,outputs:{out:false,unused:true}}});
  assert.match(socket(html,'in'),/data-flow-socket-kind="entry" data-flow-connected="false"/);
  assert.match(socket(html,'out'),/data-flow-socket-kind="exit" data-flow-connected="false"/);
  assert.match(socket(html,'unused'),/data-flow-socket-kind="exit" data-flow-connected="true"/);
 }
 const html=render({boundaryConnections:{input:true,outputs:{}}});
 assert.match(socket(html,'in'),/data-flow-connected="true"/);
 assert.match(socket(html,'out'),/data-flow-connected="false"/);
});

test('standalone sockets use actual links and never count declarations or isolated returns as connected',()=>{
 const connected=render();
 assert.match(socket(connected,'in'),/data-flow-connected="true"/);
 assert.match(socket(connected,'out'),/data-flow-connected="true"/);
 assert.match(socket(connected,'unused'),/data-flow-connected="false"/);
 const disconnected=render({definition:{...definition,root:'unconnected',nodes:definition.nodes.filter(n=>n.kind==='return')}});
 for(const id of ['in','out','unused'])assert.match(socket(disconnected,id),/data-flow-connected="false"/);
 const direct=render({definition:{...definition,root:'end'}});
 assert.match(socket(direct,'in'),/data-flow-connected="true"/);
 assert.match(socket(direct,'out'),/data-flow-connected="true"/);
});

test('custom socket renderers receive the same state without changing socket positions or exit gestures',()=>{
 const calls:{id:string;x:number;y:number;kind?:string;connected?:boolean;input?:string}[]=[];
 render({sockets:{in:{x:0,y:.3},out:{x:1,y:.7},unused:{x:.5,y:1}},boundaryConnections:{input:true,outputs:{out:false,unused:true}},renderSocket:(id,p,internal,state)=>{
  calls.push({id,...p,...state,input:internal?.['data-flow-input']});
  assert.equal(typeof internal?.onPointerDown,'function');return null;
 }});
 assert.deepEqual(calls,[{id:'in',x:0,y:.3,kind:'entry',connected:true,input:undefined},{id:'out',x:1,y:.7,kind:'exit',connected:false,input:'end'},{id:'unused',x:.5,y:1,kind:'exit',connected:true,input:'isolated'}]);
 const html=render();
 assert.equal((html.match(/class="flow-socket-grip /g)??[]).length,1,'Only Entry retains its separate movement ring');
 assert.match(socket(html,'out'),/data-flow-input="end"/,'Exit keeps its existing direct gesture target');
 assert.match(html,/data-flow-output="check:when_true"[^>]*fill="var\(--flow-output\)"/,'Interior condition ports keep their separate visual treatment');
});

test('internal socket connectivity follows authored links independently of caller boundary activity',()=>{
 const html=render({boundaryConnections:{input:false,outputs:{out:false}}});
 assert.match(html,/<circle[^>]*data-flow-output="check:when_true"[^>]*data-flow-connected="true"/);
 assert.match(html,/<circle[^>]*data-flow-output="check:when_false"[^>]*data-flow-connected="false"/);
 assert.match(html,/<circle[^>]*data-flow-input="check"[^>]*data-flow-connected="true"/);
 assert.match(socket(html,'in'),/data-flow-connected="false"/);
 const staged=render({definition:{...definition,root:'unconnected'}});
 assert.match(staged,/<circle[^>]*data-flow-input="check"[^>]*data-flow-connected="false"/);
 assert.match(staged,/<circle[^>]*data-flow-output="check:when_true"[^>]*data-flow-connected="true"/,'A staged branch retains its own authored connection');
 assert.doesNotMatch(html,/data-flow-wire-(?:source|target)=/,'Rendering without a gesture does not invent interaction feedback');
});
