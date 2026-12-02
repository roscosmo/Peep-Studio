/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MapAssetWorkspace } from "../src/MapAssetWorkspace";
import { MapCreationPalette } from "../src/MapCreationPalette";
assert.equal(typeof MapAssetWorkspace, 'function');
function elements(tree: any): any[] { return !tree || typeof tree !== 'object' ? [] : Array.isArray(tree) ? tree.flatMap(elements) : [tree,...elements(tree.props?.children)]; }
const values: any[] = []; let index=0; const effects: Array<()=>void> = [];
const hooks = {
  useState(initial: any) { const at=index++; if (!(at in values)) values[at]=typeof initial==='function'?initial():initial;
    return [values[at],(next:any)=>{values[at]=typeof next==='function'?next(values[at]):next;}]; },
  useRef(initial:any) {const at=index++; return values[at] ??= {current:initial};},
  useEffect(effect:()=>void) {effects.push(effect);},
};
const file=path.resolve(__dirname,'../src/MapAssetWorkspace.js'), request=createRequire(file), exported:any={};
vm.runInNewContext(fs.readFileSync(file,'utf8'),{exports:exported,require:(id:string)=>id==='react'?hooks:request(id)});
const creates:any[]=[], names:string[]=[], paints:any[]=[], sheets:any[]=[], renames:any[]=[];
const props:any={document:{project:{authoring_mode:'incremental_v1'},scenes:[],map_assets:[],assets:[]},projectPath:'test-api114',disabled:false,mapIcon:'map',toolIcons:{},
  onCreate:async(size:any,name:string)=>{creates.push(size);names.push(name);},onRename:async(...args:any[])=>{renames.push(args);},onEdit:async(...args:any[])=>{paints.push(args);},onUseSprite:async(...args:any[])=>{sheets.push(args);},onAssets(){}};
const render=()=>{index=0;const tree=exported.MapAssetWorkspace(props); while(effects.length)effects.shift()!(); return tree;};
async function run() {
  let canvas=render();
  assert.equal(canvas.props.scene,undefined); assert.equal(canvas.props.palette.props.assetOnly,true);
  elements(canvas.props.inspectorChildren).find(e=>e.props?.['aria-label']==='New map name').props.onChange({target:{value:'  Entrance hall  '}});
  canvas=render();
  elements(canvas.props.inspectorChildren).find(e=>e.type==='form').props.onSubmit({preventDefault(){}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(structuredClone(creates),[{width:32,height:24,tileWidth:16,tileHeight:16}]);
  assert.deepEqual(names,['Entrance hall']);
  const map={asset_id:'map_1',source_kind:'native',source_path:'map_1.tmj',snapshot:{width:8,height:6,tilewidth:16,tileheight:16,
    tilesets:[{firstgid:1,name:'tiles',tilecount:2,columns:2,imagewidth:32,imageheight:16,tilewidth:16,tileheight:16,image:'assets/tiles.png'}],
    layers:[1,2,3].map(id=>({id,type:'tilelayer',data:Array(48).fill(0)}))}};
  props.document={...props.document,map_assets:[map]}; props.mapNames={map_1:'Entrance hall'}; render(); canvas=render();
  assert.equal(canvas.props.mapNames.map_1,'Entrance hall');
  canvas.props.palette.props.onTool('paint'); canvas=render();
  assert.equal(canvas.props.paint.layer,1); assert(canvas.props.paint.tile>0);
  const picker=elements(canvas.props.inspectorChildren).find(e=>e.type?.name==='MapTilePicker'); assert(picker);
  picker.props.onStamp({width:2,height:1,tiles:[1,2]}); canvas=render();
  assert.deepEqual(canvas.props.paint.stamp.tiles,[1,2]);
  await canvas.props.onPaint([{x:0,y:0,tile:1},{x:1,y:0,tile:2}]);
  assert.deepEqual(structuredClone(paints[0]),['map_1',{kind:'stroke',layer:1,tile:1,cells:[{x:0,y:0,tile:1},{x:1,y:0,tile:2}]}]);
  canvas.props.onSelectLayer(3); canvas=render();
  assert.equal(canvas.props.paint.tile,1); assert.equal(canvas.props.paint.stamp,undefined);
  canvas.props.palette.props.onTool('erase'); canvas=render(); assert.equal(canvas.props.paint.tile,0);
  canvas.props.palette.props.onTool('fill'); canvas=render(); assert.equal(canvas.props.paint.fill,true);
  canvas.props.palette.props.onTool('select'); canvas=render(); assert.equal(canvas.props.selectMode,true);
  await canvas.props.onMoveTiles(2,[{x:1,y:1,tile:0}]); assert.equal(paints[1][1].layer,2);
  assert(map.snapshot.layers.every(l=>l.data.every(n=>n===0)), 'callbacks must not mutate source');
  props.disabled=true; canvas.props.palette.props.onTool('paint'); canvas=render(); assert.equal(canvas.props.paint,undefined);
  props.disabled=false; canvas=render(); assert(canvas.props.paint,'tool stays selected across backend busy changes');
  const html=renderToStaticMarkup(createElement(MapCreationPalette,canvas.props.palette.props));
  assert(!html.includes('Objects palette tool')); assert(html.includes('Paint bucket'));
  canvas.props.palette.props.onSelectMap(); canvas=render();
  const properties=elements(canvas.props.inspectorChildren).find(e=>e.type?.name==='MapAssetProperties'); assert(properties);
  assert(!elements(canvas.props.inspectorChildren).some(e=>e.type?.name==='SceneMapAttachment'),'attachment controls do not belong in Map properties');
  assert.equal(properties.props.name,'Entrance hall');
  await properties.props.onRename('Dungeon'); assert.deepEqual(renames,[['map_1','Dungeon']]);
  await properties.props.onResize(12,9);
  assert.deepEqual(structuredClone(paints.at(-1)),['map_1',{kind:'resize',width:12,height:9,tileSize:16}]);
  props.document={...props.document,map_assets:[map,{...map,asset_id:'map_2'}]};render();render();
  props.focus={id:'map_1',serial:1};render();canvas=render();assert.equal(canvas.props.assetId,'map_1');
  canvas.props.palette.props.onTool('paint');canvas=render();assert(canvas.props.paint);
  props.focus={id:'map_1',serial:2};render();canvas=render();assert.equal(canvas.props.assetId,'map_1');assert.equal(canvas.props.paint,undefined,'clicking the same map in the hierarchy opens properties');
  props.focus={id:'map_2',serial:3};render();canvas=render();assert.equal(canvas.props.assetId,'map_2','hierarchy selection changes the actual canvas map');
  const objects:any[]=[];
  props.scene={scene_id:'main',display_name:'Main',schema_version:2,objects:[],world:{map:{asset_ref:'map_1'},entities:[]}};
  props.focus={id:'map_1',serial:4};props.onObjectCommands=async(commands:any)=>{objects.push(structuredClone(commands));};render();canvas=render();
  assert.equal(canvas.props.palette.props.assetOnly,false);assert.equal(canvas.props.palette.props.canPlacePlayer,true);
  canvas.props.palette.props.onTool('player');canvas=render();assert.equal(canvas.props.placementActive,true);assert.equal(canvas.props.activeLayer,-1);
  canvas.props.onPlace({x:48,y:32});await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(objects[0],[{kind:'scene.entity.add',scene_id:'main',entity_id:'object_1',display_name:'Object 1',position:{x:3,y:2}}]);
  props.scene={...props.scene,world:{...props.scene.world,entities:[{entity_id:'object_1',local_id:1,display_name:'Object 1',position:{x:3,y:2},visual_ref:null,properties:[],position_writer:null}]}};
  canvas=render();assert.equal(canvas.props.selectedEntity,-1);assert(elements(canvas.props.inspectorChildren).some(e=>e.type?.name==='PlacedObjectInspector'));
  canvas.props.palette.props.onTool('select');canvas=render();assert.equal(canvas.props.selectMode,true);assert.deepEqual(structuredClone(canvas.props.movableEntities),[-1]);
  canvas.props.onSelectEntity(-1);canvas=render();
  await canvas.props.onMoveEntities([{id:-1,x:64,y:48}]);
  assert.deepEqual(objects[1],[{kind:'scene.entity.set',scene_id:'main',entity_id:'object_1',changes:{position:{x:4,y:3}}}]);
  await canvas.props.onDeleteEntities([-1]);assert.deepEqual(objects[2],[{kind:'scene.entity.remove',scene_id:'main',entity_id:'object_1'}]);
  assert(map.snapshot.layers.every(l=>l.data.every(n=>n===0)));
  props.scene=undefined;canvas=render();assert.equal(canvas.props.palette.props.assetOnly,true,'unattached asset has no Scene placement tool');
  const propertyModule:any={};
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../src/MapAssetProperties.js'),'utf8'),{exports:propertyModule,require:(id:string)=>id==='react'?hooks:request(id)});
  values.length=0; index=0;
  const requested:any[]=[];
  const propertyProps={map,capability:{command:'map.update',dimensions_min:1,dimensions_max:65535},disabled:false,onResize:async(w:number,h:number)=>{requested.push([w,h]);}};
  const renderProperties=()=>{index=0;return propertyModule.MapAssetProperties(propertyProps);};
  let propertyTree=renderProperties();
  elements(propertyTree).find(e=>e.props?.['aria-label']==='Map columns').props.onChange({target:{value:'14'}});
  propertyTree=renderProperties();
  elements(propertyTree).find(e=>e.props?.['aria-label']==='Map rows').props.onChange({target:{value:'10'}});
  propertyTree=renderProperties();
  elements(propertyTree).find(e=>e.type==='form').props.onSubmit({preventDefault(){}});
  assert.deepEqual(requested,[[14,10]]);
  console.log('Standalone map UI: creation dimensions, no Scene/Objects tools, inspector tile picker, stamps, collision 0/1, fill, erase, selection and retained tool passed.');
}
void run().catch(e=>{console.error(e);process.exitCode=1;});
