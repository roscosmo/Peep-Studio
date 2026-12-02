/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mapDisplayName } from "../src/mapDisplayName";
import { MapNameField } from "../src/MapNameField";
import { MapWorkspace } from "../src/MapWorkspace";
import { MapsWorkspace } from "../src/MapsWorkspace";
import { MapHierarchyRow } from "../src/MapHierarchyControls";
import { parseStudioLayout } from "../electron/studioLayout";

assert.equal(typeof MapNameField, 'function');
assert.equal(mapDisplayName('map_1'), 'map_1');
assert.equal(mapDisplayName('map_1', { map_1: 'Entrance hall' }), 'Entrance hall');
assert.deepEqual(parseStudioLayout({version:1,scenes:{}}),{version:1,scenes:{}});
assert.deepEqual(parseStudioLayout({version:1,scenes:{},mapNames:{map_1:' Hall '}}).mapNames,{map_1:'Hall'});
assert.throws(()=>parseStudioLayout({version:1,scenes:{},mapNames:{map_1:''}}),/map name/);
const map:any={asset_id:'map_1',source_kind:'native',source_path:'map_1.tmj',snapshot:{width:2,height:2,tilewidth:16,tileheight:16,tilesets:[],layers:[1,2,3].map(id=>({id,type:'tilelayer',name:`Layer ${id}`,width:2,height:2,data:[0,0,0,0]}))}};
const document:any={map_assets:[map],scenes:[],project:{authoring_mode:'incremental_v1'}};
const mapNames={map_1:'Entrance hall'};
const canvas=renderToStaticMarkup(createElement(MapWorkspace,{document,mapNames,projectPath:'test',onChooseAsset(){}}));
assert.match(canvas,/<option value="map_1" selected="">Entrance hall<\/option>/);
const assets=renderToStaticMarkup(createElement(MapsWorkspace,{document,mapNames,service:null,busy:false,onChoose:async()=>null,onApply:async()=>{}}));
assert.match(assets,/<option value="map_1" selected="">Entrance hall<\/option>/);
const row=renderToStaticMarkup(createElement(MapHierarchyRow,{assetId:map.asset_id,name:mapNames.map_1,projectPath:'test',icon:'map.png',selected:true,shared:false,disabled:false,onSelect(){}}));
assert(row.includes('Entrance hall')); assert(row.includes('draggable="true"'));

const file=path.resolve(__dirname,'../src/MapNameField.js'),request=createRequire(file),out:any={};
let index=0;const values:any[]=[], effects:Array<()=>void>=[];let effectName:unknown;
const hooks={
  useState(initial:any){const at=index++;if(!(at in values))values[at]=initial;return[values[at],(v:any)=>{values[at]=v;}];},
  useEffect(effect:()=>void,deps:unknown[]){if(effectName!==deps[0]){effectName=deps[0];effects.push(effect);}},
};
vm.runInNewContext(fs.readFileSync(file,'utf8'),{exports:out,require:(id:string)=>id==='react'?hooks:request(id)});
const changes:string[]=[];const props={name:'Entrance hall',disabled:false,onRename:async(name:string)=>{changes.push(name);}};
const elements=(tree:any):any[]=>!tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(elements):[tree,...elements(tree.props?.children)];
const render=()=>{index=0;const tree=out.MapNameField(props);while(effects.length)effects.shift()!();return tree;};
const input=()=>elements(render()).find(e=>e.type==='input');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function main(){
  render();assert.equal(changes.length,0);
  input().props.onChange({target:{value:'  Castle  '}});assert.equal(changes.length,0,'typing does not issue edits per key');
  let blurred=false;input().props.onKeyDown({key:'Enter',preventDefault(){},currentTarget:{blur(){blurred=true;input().props.onBlur();}}});
  await tick();assert(blurred);assert.deepEqual(changes,['Castle']);
  props.name='Castle';render();assert.equal(input().props.value,'Castle');
  props.name='Entrance hall';render();assert.equal(input().props.value,'Entrance hall','undo refreshes the field');
  input().props.onChange({target:{value:'   '}});input().props.onBlur();await tick();assert.equal(changes.length,1);
  assert(elements(render()).some(e=>e.props?.role==='alert'));
  input().props.onChange({target:{value:'Keep my edit'}});
  props.onRename=async()=>{throw new Error('Edit is stale');};input().props.onBlur();await tick();
  assert.equal(input().props.value,'Keep my edit');assert(elements(render()).some(e=>e.props?.role==='alert'&&String(e.props.children).includes('stale')));
  props.disabled=true;input().props.onBlur();await tick();assert.equal(changes.length,1);
  console.log('Map name UI: creation/properties/selector labels, stable selector IDs, commit on Enter/blur, undo refresh, blank rejection and visible failure retaining text passed.');
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
