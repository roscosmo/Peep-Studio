/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MapHierarchyRow, SceneMapDropTarget } from "../src/MapHierarchyControls";
import { hierarchyMapAttachment, mapSceneIds, unattachedMaps, HIERARCHY_MAP_DRAG, readHierarchyMapDrag } from "../src/mapHierarchy";

const map:any={asset_id:'map_1',source_kind:'native',snapshot:{width:2,height:2,tilewidth:16,tileheight:16,tilesets:[],layers:[1,2,3].map(id=>({id,type:'tilelayer',name:`Layer ${id}`,data:[0,0,0,0]}))}};
const scene:any={scene_id:'main',display_name:'Main',schema_version:2,world:{map:null,entities:[]},objects:[],states:[]};
const other={...structuredClone(scene),scene_id:'other',display_name:'Other room'};
const document:any={project:{authoring_mode:'incremental_v1'},scenes:[scene,other],map_assets:[map,{...map,asset_id:'map_2'}]};
const original=structuredClone(document),roles={background:1,details:2,collision:3},names={map_1:'Dungeon',map_2:'Basement'};
const attach=hierarchyMapAttachment(document,'other','map_1',roles,names,()=>{throw Error('Empty Scene needs no confirmation');})!;
assert.equal(attach.scene_id,'other');assert.equal(attach.map.asset_ref,'map_1');
assert.deepEqual(unattachedMaps(document).map(m=>m.asset_id),['map_1','map_2']);
const attached=structuredClone(document);attached.scenes[1].world.map=attach.map;
assert.deepEqual(mapSceneIds(attached,'map_1'),['other']);assert.deepEqual(unattachedMaps(attached).map(m=>m.asset_id),['map_2']);
attached.scenes[0].world.map=attach.map;
assert.deepEqual(mapSceneIds(attached,'map_1'),['main','other']);
assert.equal(hierarchyMapAttachment(attached,'other','map_1',roles,names,()=>{throw Error('Same map is a no-op');}),null);
let confirmation='';
assert.equal(hierarchyMapAttachment(attached,'other','map_2',roles,names,text=>{confirmation=text;return false;}),null);
assert(confirmation.includes('Dungeon')&&confirmation.includes('Basement')&&confirmation.includes('Other room'));
assert.equal(hierarchyMapAttachment(attached,'other','map_2',roles,names,()=>true)!.map.asset_ref,'map_2');
assert.throws(()=>hierarchyMapAttachment(document,'unknown','map_1',roles,names,()=>true),/no longer exists/);
assert.throws(()=>hierarchyMapAttachment(document,'main','map_1',{...roles,collision:2},names,()=>true),/three different/);
assert.deepEqual(document,original);
const payload=JSON.stringify({project:'test',asset:'map_1'});
assert.equal(readHierarchyMapDrag(payload,'test',document),'map_1');
assert.equal(readHierarchyMapDrag(payload,'another',document),null);
assert.equal(readHierarchyMapDrag('not JSON','test',document),null);
assert.equal(readHierarchyMapDrag(JSON.stringify({project:'test',asset:'absent'}),'test',document),null);
const html=renderToStaticMarkup(createElement(MapHierarchyRow,{assetId:'map_1',name:'Dungeon',projectPath:'test',icon:'map.png',selected:true,shared:true,disabled:false,onSelect(){},onDetach:async()=>{}}));
assert(html.includes('Shared'));assert(html.includes('Detach Dungeon from this Scene'));assert(html.includes('draggable="true"'));
assert(!html.includes('Delete'));
assert.equal(typeof SceneMapDropTarget,'function');
const file=path.resolve(__dirname,'../src/MapHierarchyControls.js'),request=createRequire(file),out:any={};
let index=0;const values:any[]=[];
const hooks={useState(initial:any){const at=index++;if(!(at in values))values[at]=initial;return[values[at],(v:any)=>{values[at]=typeof v==='function'?v(values[at]):v;}];}};
vm.runInNewContext(fs.readFileSync(file,'utf8'),{exports:out,require:(id:string)=>id==='react'?hooks:request(id)});
const elements=(tree:any):any[]=>!tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(elements):[tree,...elements(tree.props?.children)];
const calls:any[]=[];
const props:any={scene:other,document,projectPath:'test',mapNames:names,nativeLayers:roles,enabled:true,children:'Other room',onAttach:async(...args:any[])=>{calls.push(args);}};
const render=()=>{index=0;return out.SceneMapDropTarget(props);};
const drag=(data=payload)=>({preventDefault(){},stopPropagation(){},dataTransfer:{types:[HIERARCHY_MAP_DRAG],getData(){return data;},dropEffect:''}});
async function main(){
  assert.equal(calls.length,0);let e=drag();render().props.onDragOver(e);assert.equal(e.dataTransfer.dropEffect,'copy');assert(render().props.className.includes('map-drag-over'));
  await render().props.onDrop(drag());assert.deepEqual(structuredClone(calls),[['map_1',roles]]);
  props.enabled=false;await render().props.onDrop(drag());assert.equal(calls.length,1);props.enabled=true;
  await render().props.onDrop(drag(JSON.stringify({project:'wrong',asset:'map_1'})));assert.equal(calls.length,1);
  assert(elements(render()).some(e=>e.props?.role==='alert'));
  props.onAttach=async()=>{throw Error('PROJECT_REVISION_STALE');};await render().props.onDrop(drag());
  assert(elements(render()).some(e=>e.props?.role==='alert'&&String(e.props.children).includes('PROJECT_REVISION_STALE')));
  props.onAttach=async(...args:any[])=>{calls.push(args);};
  props.document={...document,map_assets:[{...map,source_kind:'tiled'}]};
  await render().props.onDrop(drag());assert.equal(calls.length,1,'imported map waits for explicit roles');
  for(const [key,label] of [['background','Background'],['details','Details'],['collision','Collision']] as const){
    elements(render()).find(e=>e.props?.['aria-label']===`${label} attachment layer`).props.onChange({target:{value:roles[key]}});
  }
  elements(render()).find(e=>e.type==='form').props.onSubmit({preventDefault(){}});await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(structuredClone(calls.at(-1)),['map_1',roles]);
  values.length=0;index=0;let selected=0,detached=0;
  const row=out.MapHierarchyRow({assetId:'map_1',name:'Dungeon',projectPath:'test',icon:'map',selected:false,shared:false,disabled:false,onSelect(){selected++;},onDetach:async()=>{detached++;}});
  const buttons=elements(row).filter(e=>e.type==='button');buttons[0].props.onClick();assert.equal(selected,1);
  const data=new Map();buttons[0].props.onDragStart({preventDefault(){throw Error('Allowed drag blocked');},stopPropagation(){},dataTransfer:{setData:(k:string,v:string)=>data.set(k,v)}});
  assert.equal(readHierarchyMapDrag(data.get(HIERARCHY_MAP_DRAG),'test',document),'map_1');
  await buttons[1].props.onClick();assert.equal(detached,1);

  // Exercise the actual App callback: dropping on a different Scene must target that Scene.
  const app=fs.readFileSync(path.resolve(process.cwd(),'src/App.tsx'),'utf8');
  const source=app.slice(app.indexOf('  const attachHierarchyMap ='),app.indexOf('  const renderHierarchyMap ='));
  const commands:any[]=[],selectedMaps:any[]=[];
  const context:any={project:{document,studio_layout:{mapNames:names}},busy:null,hierarchyMapAttachment,mapAttachment:(s:any)=>s?.world.map,
    window:{confirm:()=>true},applyWorldCommands:async(batch:any)=>commands.push(batch),setExpandedSceneIds:(fn:any)=>assert.deepEqual(structuredClone(fn([])),['other']),selectHierarchyMap:(...args:any[])=>selectedMaps.push(args)};
  vm.runInNewContext(source.replaceAll(': string', '').replace('roles: import("./sceneMapAttachment").MapLayerRoles', 'roles')
    +'\nglobalThis.attach=attachHierarchyMap;globalThis.detach=detachHierarchyMap;',context);
  await context.attach('other','map_1',roles);assert.equal(commands[0][0].scene_id,'other');assert.deepEqual(selectedMaps,[['map_1','other']]);
  context.project.document=attached;await context.detach('other','map_1');assert.deepEqual(structuredClone(commands[1]),[{kind:'scene.map.detach',scene_id:'other'}]);
  assert.deepEqual(selectedMaps.at(-1),['map_1','main']);
  console.log('Map hierarchy: standalone/shared references, actual drag/select/detach callbacks, target Scene, replacement cancellation, imported roles, stale errors and foreign-project rejection passed.');
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
