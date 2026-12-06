import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FlowCanvas,type FlowCanvasProps} from '../browser/src/FlowCanvas';
import type {FlowDefinition} from '../browser/src/model';

const definition:FlowDefinition={flowchart_id:'flow',display_name:'Flow',parameters:[],root:'check',outputs:[{output_id:'out',label:'Out'},{output_id:'unused',label:'Unused'}],nodes:[{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'score'},operator:'eq',value:0},when_true:{next:'end'},when_false:{next:'unconnected'}},{node_id:'end',kind:'return',output_ref:'out'},{node_id:'isolated',kind:'return',output_ref:'unused'}]};
const render=(props:Partial<FlowCanvasProps>={})=>renderToStaticMarkup(<FlowCanvas definition={definition} positions={{}} select={()=>{}} change={()=>assert.fail('Rendering sockets must not author wiring')} place={()=>assert.fail('Rendering sockets must not place nodes')} move={()=>assert.fail('Rendering sockets must not move nodes')} {...props}/>);
const socket=(html:string,id:string)=>{
 const match=html.match(new RegExp('<button[^>]*data-flow-socket="'+id+'"[^>]*>'));
 assert.ok(match,`Missing ${id} boundary socket`);return match[0];
};

test('unfinished checks have an icon and no unused exits; configuring restores exits without changing source',()=>{
 const pending:FlowDefinition={...definition,outputs:[],nodes:[{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'unconfigured'},operator:'eq',value:0},when_true:{label:'True',next:'unconnected'},when_false:{label:'False',next:'unconnected'}}]};
 const before=JSON.stringify(pending),html=render({definition:pending});
 assert.match(html,/data-flow-unconfigured=""/);assert.match(html,/>Unconfigured</);
 assert.doesNotMatch(html,/data-flow-output="check:/);
 assert.equal(JSON.stringify(pending),before,'Rendering must preserve the authoring placeholder');
 const configured=structuredClone(pending);(configured.nodes[0].condition as any).binding.variable_ref='score';
 const ready=render({definition:configured});
 assert.doesNotMatch(ready,/data-flow-unconfigured/);
 assert.match(ready,/data-flow-output="check:when_true"/);assert.match(ready,/data-flow-output="check:when_false"/);
 const connected=structuredClone(pending);(connected.nodes[0].when_false as any).next='end';connected.nodes.push({node_id:'end',kind:'return',output_ref:'out'});connected.outputs=[{output_id:'out',label:'Out'}];
 const preserved=render({definition:connected});
 assert.doesNotMatch(preserved,/data-flow-output="check:when_true"/);
 assert.match(preserved,/data-flow-output="check:when_false"[^>]*cy="46"/,'Existing connected exits keep their original positions');
});

test('condition types share icon, type and check content without moving their sockets',()=>{
 const examples=[
  {kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'score'},operator:'eq',value:3},icon:'variables',type:'Variable'},
  {kind:'decision',condition:{kind:'destination.clear',destination_ref:'cell'},icon:'check_cell',type:'Cell clear'},
  {kind:'destination.check',destination_ref:'cell',icon:'check_cell',type:'Cell clear'},
  {kind:'decision',condition:{kind:'property.compare',property_ref:'health',operator:'gt',value:0},icon:'property',type:'Property'},
  {kind:'target',actor_ref:'player',group_ref:'enemies',icon:'find_object',type:'Group in range'},
 ];
 for(const {icon,type,...fields}of examples){
  const def={...definition,nodes:[{node_id:'check',...fields,when_true:{label:'True',next:'end'},when_false:{label:'False',next:'unconnected'}},definition.nodes[1]]} as FlowDefinition;
  const before=JSON.stringify(def),html=render({definition:def,labels:{check:'Player / Health > 0'}});
  assert.match(html,new RegExp('href="[^\"]*'+icon+'\\.png"'));
  assert.ok(html.includes('>'+type+'</text>'));
  assert.match(html,/data-flow-condition-check="" x="54" y="34"/);
  assert.match(html,/data-flow-input="check"[^>]*cx="0" cy="24"/);
  assert.match(html,/data-flow-output="check:when_true"[^>]*cx="200" cy="24"/);
  assert.equal(JSON.stringify(def),before);
 }
});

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
