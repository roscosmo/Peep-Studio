import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GraphRoutePaint} from '../browser/src/GraphRoutePaint';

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
