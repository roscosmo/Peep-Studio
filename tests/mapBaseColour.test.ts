import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { effectiveMapColour, mapColourAttachments } from "../src/mapBaseColour";
import { MapBaseColourEditor } from "../src/MapBaseColourEditor";
import { MapWorkspace } from "../src/MapWorkspace";
assert.equal(typeof MapBaseColourEditor,"function");assert.equal(typeof MapWorkspace,"function");
const map:any={asset_id:"world",base_colour:"black",snapshot:{width:2,height:2,tilewidth:16,tileheight:16,tilesets:[],layers:[]}};
const scenes:any[]=[{scene_id:"one",display_name:"One",world:{map:{asset_ref:"world",base_colour:"white"}}},
  {scene_id:"two",display_name:"Two",machine_logic:{map_scene:{asset_ref:"world",base_colour:"black"}}}];
const document:any={map_assets:[map],scenes};
assert.deepEqual(effectiveMapColour({...map,base_colour:undefined}),{colour:"white",legacy:false});
assert.deepEqual(effectiveMapColour(map),{colour:"black",legacy:false});
assert.deepEqual(effectiveMapColour(map,scenes[0]),{colour:"white",legacy:true});
assert.equal(mapColourAttachments(document,"world").length,2);
const values:any[]=[];let index=0;
const hooks={useState(initial:any){const at=index++;if(!(at in values))values[at]=typeof initial==='function'?initial():initial;return [values[at],(next:any)=>{values[at]=typeof next==='function'?next(values[at]):next;}];},useRef:(x:any)=>({current:x}),useCallback:(f:any)=>f,useEffect(){},useLayoutEffect(){}};
function load(name:string){const file=path.resolve(__dirname,`../src/${name}.js`),req=createRequire(file),exports:any={};vm.runInNewContext(fs.readFileSync(file,'utf8'),{exports,Map,Set,require:(id:string)=>id==='react'?hooks:req(id)});return exports;}
const editor=load('MapBaseColourEditor').MapBaseColourEditor;
const elements=(tree:any):any[]=>!tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(elements):[tree,...elements(tree.props?.children)];
const calls:any[]=[];const props:any={map,document,disabled:false,colourEnabled:true,onColourCommands:async(c:any)=>{calls.push(c);}};
const render=()=>{index=0;return editor(props);};
const click=async(label:string)=>{elements(render()).find(e=>e.type==='button' && [e.props.children].flat().join('')===label).props.onClick();await new Promise(resolve=>setImmediate(resolve));};
async function run(){
  render();assert.equal(calls.length,0);
  await click('Black');assert.equal(calls.length,0);await click('Keep existing colours');assert.equal(calls.length,0);
  await click('White');await click('Adopt shared white');
  assert.deepEqual(structuredClone(calls[0]),[{kind:'map.base_colour.set',asset_id:'world',base_colour:'white',inherit_attachments:true}]);
  props.document={...document,scenes:[]};await click('White');
  assert.deepEqual(structuredClone(calls[1]),[{kind:'map.base_colour.set',asset_id:'world',base_colour:'white'}]);
  props.onColourCommands=async()=>{throw Error('PROJECT_REVISION_STALE');};await click('White');assert(elements(render()).some(e=>e.props?.role==='alert'&&String(e.props.children).includes('PROJECT_REVISION_STALE')));
  const workspace=load('MapWorkspace').MapWorkspace;
  for(const scene of [undefined,...scenes]){values.length=0;index=0;const tree=workspace({document,scene,projectPath:'test',assetId:'world'});const svg=elements(tree).find(e=>e.type==='svg'&&e.props['aria-label']==='Loaded map layers');assert.equal(svg.props.style.background,scene===scenes[0]?'white':'black');}
  assert.equal(scenes[0].world.map.base_colour,'white');
  console.log('Map colours: actual canvas colour, legacy/default resolution, explicit adoption, cancellation, colour-only command and visible failure passed.');
}
void run().catch(e=>{console.error(e);process.exitCode=1;});
