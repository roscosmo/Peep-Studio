import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { SceneMachinesGraph, SceneMachinesInspector } from "../src/SceneMachines";
import { FlowchartInspector } from "../src/Flowcharts";
import { MachineSceneHierarchy } from "../src/MachineSceneHierarchy";
import { machineFeatureControls } from "../src/machineFeatures";
import type { SceneCapabilities } from "../src/types";
import type { SceneSelection } from "../src/SceneInspection";
import type { SceneDocument, ProjectDocument, FlowchartCapability, CallableFlowchart, SceneMachinesCapability, PreviewSnapshot } from "../src/types";
import source from "@peepos/build/flowchart_pet_bench/pet.peepproj/scenes/pet.state.json";
import catalog from "@peepos/build/flowchart_pet_bench/pet.peepproj/assets/catalog.json";
import project from "@peepos/build/flowchart_pet_bench/pet.peepproj/project.json";
import retainedSource from "@peepos/build/retained_pet_hardware/pet.peepproj/scenes/pet.state.json";
import localSource from "@peepos/build/retained_pet_hardware/pet.peepproj/scenes/local.state.json";
import "../src/styles.css";
const capability: FlowchartCapability = { host_editing:true,host_preview:true,runtime:true,export:true,
  commands:["scene.flowcharts.set","scene.flowcharts.clear"],node_kinds:["actions","decision","return"],
  action_kinds:["object.select_visual","set_variable","send_event","play_sfx","request_render","start_timer","restart_timer","cancel_timer","object.set_position","object.move_by","object.set_visibility","object.set_frame","object.clear_frame"],
  maximum_flowcharts:8,maximum_total_nodes:128,maximum_actions_per_node:8,maximum_branches_per_node:8,maximum_predicate_tokens:16,maximum_predicate_depth:8 };
const machineCapability = { host_editing:true,export:true,export_profile:{},maximum_events:16,maximum_routes:32,action_kinds:["send_event","run_flowchart","restart_timer","object.play_effect"],
  object_effects:{host_editing:true,runtime:true,export:true,kinds:["invert","shake"],maximum_duration_ms:4294967295,maximum_step_ms:4294967295,maximum_amplitude:32767,maximum_device_targets:8},
  calendar_schedules:{host_editing:true,runtime:true,export:true,modes:["daily","today_offset","next_occurrence","next_weekday","weekly"],maximum_combined_timers:8,day_offset:{minimum:0,maximum:32767}},
  relative_timers:{host_editing:true,modes:["one_shot","periodic"],maximum_combined_timers:8,periodic:{runtime:true,export:true}},
} as SceneMachinesCapability;
function Test() {
  const retained = new URLSearchParams(location.search).has("retained");
  const features = new URLSearchParams(location.search).has("features");
  const [scene,setScene] = useState((retained ? retainedSource : source) as SceneDocument);
  const [editRevision, setEditRevision] = useState(0);
  const chart = scene.machine_logic!.flowcharts![0]!;
  const [selection,onSelect] = useState<SceneSelection>(features ? {kind:"machine",id:"input"} : retained ? {kind:"machine",id:"mood"} : {kind:"flowchart",id:chart.flowchart_id,nodeId:chart.root});
  const document = {...catalog,project,scenes:retained ? [scene,localSource] : [scene]} as unknown as ProjectDocument;
  const apply = async (charts: CallableFlowchart[]) => {
    (window as any).applied=charts;
    setEditRevision(editRevision + 1);
    setScene({...scene,machine_logic:{...scene.machine_logic!,flowcharts:charts}}); return true;
  };
  return <div className="studio-shell" data-theme="light" style={{height:"100vh",display:"grid",gridTemplateColumns:"minmax(0,1fr) 350px",gridTemplateRows:"1fr",overflow:"hidden"}}>
    <SceneMachinesGraph scene={scene} document={document} preview={null} selection={selection} onSelect={onSelect} canEditCharts chartLimit={8} onApplyCharts={apply} />
    <aside style={{overflow:"auto",padding:12}}>
      {selection.kind === "flowchart" ? <FlowchartInspector scene={scene} document={document} capability={capability} selection={selection} onSelect={onSelect} disabled={false}
        saveContext={{ revision: String(editRevision), ready: true }} onApply={async charts => { await apply(charts); return { ok: true, revision: String(editRevision + 1) }; }} />
        : <SceneMachinesInspector scene={scene} document={document} capability={machineCapability} canCallCharts selection={selection} onSelect={onSelect}
            lifetime={retained ? {retainState:true,sceneActivated:true,sceneExits:true,exitActionKinds:["play_sfx"],exitActionLimit:7} : undefined}
            features={features ? machineFeatureControls(machineCapability,machineCapability as unknown as SceneCapabilities) : undefined}
            disabled={false} onApply={async (logic,bindings) => { (window as any).appliedLogic=logic; (window as any).appliedBindings=bindings; setScene({...scene,machine_logic:logic,event_bindings:bindings ?? scene.event_bindings}); return true; }} onClear={async () => false} />}
    </aside>
  </div>;
}
function HierarchyTest() {
  const scene = source as SceneDocument;
  const [collapsed,setCollapsed] = useState<string[]>([]);
  const [selection,setSelection] = useState<SceneSelection>({ kind: "scene" });
  const preview = { scene:{scene_id:scene.scene_id},machines:scene.machine_logic!.machines.map(machine => ({machine_id:machine.machine_id,state_id:machine.entry_state})) } as unknown as PreviewSnapshot;
  const navigate = (mode: string, value?: SceneSelection) => { (window as any).navigation={mode,selection:value}; if(value) setSelection(value); };
  return <div className="studio-shell" data-theme="light" style={{display:"block",height:"100vh",overflow:"auto"}}>
    <nav className="scene-hierarchy" style={{width:310}} aria-label="Project scene hierarchy">
      <MachineSceneHierarchy scene={scene} preview={preview} selection={selection} collapsedIds={collapsed}
        onToggle={id => setCollapsed(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids,id])}
        onLogic={value => navigate("logic",value)} onVariables={() => navigate("variables")} onObjects={() => navigate("placement")}
        emulatorIcon="/topbar-icons/emulator.png"
        renderTimer={(binding,index) => <button key={binding.binding_id} className="scene-reference-row hierarchy-timer-row" onClick={() => navigate("logic",{kind:"timer",id:binding.binding_id})}><img className="studio-ui-icon" src="/ui-icons/scene_timer.png" alt="" /><span><strong>Scene timer {index+1}</strong></span></button>}
        objects={scene.objects?.map((object,index) => <button className="placement-tree-object hierarchy-object-row" key={object.object_id} onClick={() => navigate("placement",{kind:"render",id:object.object_id})}><span className="placement-object-kind"><img className="studio-ui-icon" src={`/ui-icons/${object.kind === "sprite" ? "sprite" : "text"}.png`} alt="" /><span><strong>{object.display_name || `Object ${index+1}`}</strong></span></span></button>)} />
    </nav>
  </div>;
}
createRoot(document.getElementById("root")!).render(new URLSearchParams(location.search).has("hierarchy") ? <HierarchyTest /> : <Test />);
