import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GraphRoutePaint} from '../browser/src/GraphRoutePaint';
import {FlowCanvas} from '../browser/src/FlowCanvas';
import {FlowDataCue} from '../browser/src/FlowDataCue';
import {FlowTransitionProperties} from '../browser/src/FlowTransitionProperties';

test('flow linework scales naturally with its contents and crossings never become joins',()=>{
 for(const scale of [1,.4])for(const theme of ['light','dark']){
  const points=[{x:0,y:100},{x:200,y:100}],peer=[{x:100,y:0},{x:100,y:200}];
  const html=renderToStaticMarkup(<svg data-theme={theme}><g transform={`scale(${scale})`}><GraphRoutePaint id="b" path="M0 100H200" points={points} peers={[{id:'a',points:peer}]} background="var(--flow-canvas-fill,#edf2ee)"/></g></svg>);
  assert.equal((html.match(/data-graph-jump=/g)??[]).length,1);
  assert.ok(!html.includes('data-flow-join'));
  assert.ok(html.includes('stroke-width:2.5'));
  assert.ok(html.includes('stroke-dasharray:8 5'));
  assert.ok(html.includes('markerWidth="10"'));
  assert.ok(html.includes('markerHeight="12"'));
  assert.ok(html.includes('A8 8'));
  assert.ok(html.includes('stroke="var(--flow-canvas-fill,#edf2ee)"'));
 }
});

test('data colour covers the full route, arrow and crossing bridge',()=>{
 const html=renderToStaticMarkup(<svg><GraphRoutePaint id="b" color="var(--graph-data)" path="M0 100H200" points={[{x:0,y:100},{x:200,y:100}]} peers={[{id:'a',points:[{x:100,y:0},{x:100,y:200}]}]}/></svg>);
 assert.equal((html.match(/stroke:var\(--graph-data\)/g)??[]).length,2);
 assert.ok(html.includes('fill="var(--graph-data)"'));assert.ok(!html.includes('var(--graph-route)'));
});

test('unselected flow lines retain purple data routing without displaying value labels',()=>{
 const data=[{id:'found',label:'Found Enemies',type:'Object',origin:'Find'}];
 const html=renderToStaticMarkup(<FlowCanvas definition={{flowchart_id:'flow',display_name:'Flow',root:'end',outputs:[{output_id:'out',label:'Out'}],nodes:[{node_id:'end',kind:'return',output_ref:'out'}]}} positions={{}} dataValues={{'entry:next':data}} select={()=>{}} change={()=>{}} place={()=>{}} move={()=>{}}/>);
 assert.ok(html.includes('var(--graph-data)'));
 assert.ok(!html.includes('data-flow-data-label'));
 const cue=renderToStaticMarkup(<svg><FlowDataCue data={data} x={400} y={60} anchor={{x:400,y:180}}/></svg>);
 assert.ok(cue.includes('height="16"'));
 assert.ok(!cue.includes('flow-data-leader'));
});

test('flow junctions show one outgoing direction without arrowheads on incoming lines',()=>{
 const definition={flowchart_id:'flow',display_name:'Flow',parameters:[],root:'check',outputs:[{output_id:'out',label:'Out'}],nodes:[{node_id:'check',kind:'decision',when_true:{next:'end'},when_false:{next:'end'}},{node_id:'end',kind:'return',output_ref:'out'}]};
 const html=renderToStaticMarkup(<FlowCanvas definition={definition} positions={{}} select={()=>{}} change={()=>{}} place={()=>{}} move={()=>{}}/>);
 assert.ok(html.includes('data-flow-junction-direction="end"'));assert.ok(!html.includes('data-flow-direction='));assert.ok(html.includes('data-flow-arrow="check:when_true"'));assert.ok(html.includes('data-flow-arrow="check:when_false"'));
});

test('selecting a branch shows that transition in the inspector without whole-flow deletion controls',()=>{
 const definition={flowchart_id:'flow',display_name:'Interact ahead',parameters:[],root:'find',outputs:[{output_id:'out',label:'Out'}],nodes:[{node_id:'find',kind:'target',actor_ref:'unconfigured',when_found:{label:'Found',next:'end'},when_missing:{label:'Nothing found',next:'end'}},{node_id:'end',kind:'return',output_ref:'out'}]};
 const html=renderToStaticMarkup(<FlowTransitionProperties definition={definition} scene={{} as any} edgeId="find:when_missing" remove={()=>{}}/>);
 assert.ok(html.includes('Nothing found'));assert.ok(html.includes('→ Out'));assert.ok(html.includes('Delete transition'));assert.ok(!html.includes('Delete flowchart')&&!html.includes('Delete placement'));
});
