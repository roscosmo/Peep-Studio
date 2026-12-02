import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { logicWorkspaceScene, placedMachineLayout } from "../src/logicWorkspace";
import { MachineSceneHierarchy } from "../src/MachineSceneHierarchy";
import { MachineCreationPalette } from "../src/MachineCreationPalette";
import { createMachineCommands } from "../src/machineAuthoring";
import { machineMapGroupBounds, machineMapPositions } from "../src/machineMap";

const scene: any = {scene_id:"main",display_name:"Main",schema_version:2,states:[],entry_state:null,objects:[],world:{entities:[],map:null}};
const before = structuredClone(scene);
const view = logicWorkspaceScene(scene);
assert.deepEqual(scene,before); assert(!scene.machine_logic); assert.equal(view.machine_logic!.machines.length,0);
const created = createMachineCommands(scene,{project:{authoring_mode:"incremental_v1"}} as any,"New machine",{x:321,y:456});
const machine = created.commands[0].machine as any;
const after = {...scene,machine_logic:{...view.machine_logic!,machines:[machine]}};
const hierarchy = (s:any) => renderToStaticMarkup(createElement(MachineSceneHierarchy,{scene:s,selection:null,preview:null,collapsedIds:[],onToggle:()=>{},onLogic:()=>{},onVariables:()=>{},onObjects:()=>{},renderTimer:()=>null,objects:null,emulatorIcon:""}));
for (const key of ["logic","machines","flowcharts","timers","variables","objects"]) {
  assert(hierarchy(scene).includes(`data-hierarchy-group="${key}"`));
  assert(hierarchy(after).includes(`data-hierarchy-group="${key}"`));
}
const palette = renderToStaticMarkup(createElement(MachineCreationPalette,{machines:[],disabled:false,canAddMachine:true,onMachine:async()=>true,onState:async()=>true,onPlaceMachine:()=>{},machineSelected:true}));
assert(palette.includes('aria-label="New machine"'));assert(!palette.includes("<form"));assert(!palette.includes("<input"));
const layout=placedMachineLayout({nodes:{other:{x:1,y:2}},paths:{}},machine.machine_id,{x:321,y:456});
assert.deepEqual(layout.nodes[`machine:${machine.machine_id}`],{x:321,y:456});assert.deepEqual(layout.nodes.other,{x:1,y:2});
const bounds=machineMapGroupBounds(after,machine.machine_id,machineMapPositions(after));
assert(Number.isFinite(bounds.width)&&Number.isFinite(bounds.height));
assert.deepEqual(machine.states,[]); assert.equal(machine.entry_state,null); assert.deepEqual(scene,before);
console.log("Unified empty/first-machine hierarchy, placement-only palette, finite empty frame and source-preserving view passed.");
