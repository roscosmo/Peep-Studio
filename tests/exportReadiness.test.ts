import assert from "node:assert/strict";
import { canBuildProject } from "../src/exportReadiness.js";
import type { ProjectLoadResult, ServiceHello } from "../src/types.js";

const service = {
  operations: ["project.build_package"],
  package_export: {operation:"project.build_package",container_versions:[1,2],v2_profile:{profile_id:"restricted"}},
  scene_object_authoring: {egg_export:true,export_requires_project_readiness:true},
} as ServiceHello;
const project = {
  valid:true, document:{scenes:[{scene_id:"main",schema_version:2}]}, build_issues:[],
  scene_capabilities:{main:{egg_export:true,export_ready:true,export_readiness_scope:"whole_project",export_profile_id:"restricted"}},
} as unknown as ProjectLoadResult;
assert(canBuildProject(service,project));
assert(!canBuildProject(null,project));
assert(!canBuildProject(service,null));
assert(!canBuildProject({...service,package_export:undefined},project));
assert(!canBuildProject({...service,operations:[]},project));
assert(!canBuildProject(service,{...project,valid:false}));
for (const patch of [{egg_export:false},{export_ready:false},{export_ready:undefined},
  {export_readiness_scope:"scene"},{export_profile_id:"other"}]) {
  assert(!canBuildProject(service,{...project,scene_capabilities:{main:{...project.scene_capabilities!.main,...patch}}}));
}
assert(!canBuildProject(service,{...project,build_issues:[{code:"V2_TEST",message:"Blocked",path:"project"}]}));
assert(!canBuildProject(service,{...project,scene_capabilities:{}}));
const multiSceneService = {
  ...service,
  scene_object_authoring: {...service.scene_object_authoring,multi_scene_export:true},
} as ServiceHello;
const multiSceneProject = {
  ...project,
  document:{...project.document!,scenes:[...project.document!.scenes!,{scene_id:"garden",schema_version:2}]},
  scene_capabilities:{
    main:{...project.scene_capabilities!.main,multi_scene_export:true},
    garden:{...project.scene_capabilities!.main,multi_scene_export:true},
  },
};
assert(canBuildProject(multiSceneService,multiSceneProject as ProjectLoadResult));
assert(!canBuildProject(service,multiSceneProject as ProjectLoadResult));
assert(!canBuildProject(multiSceneService,{
  ...multiSceneProject,
  scene_capabilities:{...multiSceneProject.scene_capabilities,garden:{...multiSceneProject.scene_capabilities.garden,multi_scene_export:false}},
} as ProjectLoadResult));
const audioProfile = {
  supported:true, capability:"audio.sampled_sfx", action_kinds:["play_sfx"],
  action_contexts:["local_transition","local_timer_handler"], compiled_format:"ima_adpcm",
  sample_rate_hz:16000, channels:1, block_samples:256, maximum_assets:32, maximum_cues:64,
  voice_limit:5, cue_volume:true, cue_priority:true, residency:"whole_package",
  shared_package_limit_bytes:65536, survives_local_state_change:true,
  survives_same_package_scene_replacement:true, package_suspend:"stop_and_discard",
  package_resume:"new_requests_only", package_exit_or_replacement:"stop_and_discard",
  unsupported:[],
};
const audioService = {
  ...multiSceneService,
  package_export:{...multiSceneService.package_export!,v2_profile:{
    ...multiSceneService.package_export!.v2_profile!, audio:true, audio_profile:audioProfile,
  }},
  scene_object_authoring:{...multiSceneService.scene_object_authoring!,audio_export:audioProfile},
} as ServiceHello;
const audioProject = {
  ...multiSceneProject,
  document:{...multiSceneProject.document!,audio_assets:[{asset_id:"short"}],audio_cues:[{cue_id:"short.cue"}]},
  scene_capabilities:Object.fromEntries(Object.entries(multiSceneProject.scene_capabilities).map(([id, capability]) => [id, {
    ...capability, audio_export:audioProfile,
  }])),
} as unknown as ProjectLoadResult;
assert(canBuildProject(audioService,audioProject));
assert(!canBuildProject(multiSceneService,audioProject));
assert(!canBuildProject({...audioService,scene_object_authoring:{...audioService.scene_object_authoring!,audio_export:undefined}},audioProject));
assert(!canBuildProject(audioService,{
  ...audioProject,
  scene_capabilities:{...audioProject.scene_capabilities!,garden:{...audioProject.scene_capabilities!.garden,audio_export:null}},
}));
const legacy = {...project,document:{...project.document!,scenes:[{...project.document!.scenes![0],schema_version:1}]}};
assert(canBuildProject({...service,package_export:undefined},legacy));
const machineProfile = {
  profile_id:"hw6_machines_resident_v1", profile_revision:1, container_version:2,
  execution_model:"scene_machines_v1", status:"development_restricted", resident_audio:true,
};
const machineService = {
  ...service,
  scene_machines:{runtime:true,export:true,export_profile:machineProfile,presentation_selectors:{export:true}},
  package_export:{operation:"project.build_package",container_versions:[2],machine_profile:machineProfile},
} as unknown as ServiceHello;
const machineProject = {
  ...project,
  document:{scenes:[{scene_id:"main",schema_version:2,machine_logic:{presentation_selectors:[{rules:[{visual_ref:"frame"}]}]}}]},
  scene_capabilities:{main:{...project.scene_capabilities!.main,
    execution_model:"scene_machines_v1",export_profile_id:machineProfile.profile_id,
    scene_machines:{export:true},presentation_selectors:{export:true},
  }},
} as unknown as ProjectLoadResult;
assert(canBuildProject(machineService,machineProject));
assert(!canBuildProject(service,machineProject));
for (const patch of [{runtime:false},{export:false},{export_profile:undefined}]) {
  assert(!canBuildProject({...machineService,scene_machines:{...machineService.scene_machines!,...patch}},machineProject));
}
for (const patch of [{profile_revision:2},{profile_id:"other"},{execution_model:"other"},{container_version:1}]) {
  assert(!canBuildProject({...machineService,package_export:{...machineService.package_export!,
    machine_profile:{...machineService.package_export!.machine_profile!,...patch}}},machineProject));
}
for (const patch of [{export_ready:false},{export_readiness_scope:"scene"},{execution_model:"other"},
  {export_profile_id:"other"},{scene_machines:{export:false}},{presentation_selectors:{export:false}}]) {
  assert(!canBuildProject(machineService,{...machineProject,scene_capabilities:{main:{
    ...machineProject.scene_capabilities!.main,...patch}}} as ProjectLoadResult));
}
assert(!canBuildProject(machineService,{...machineProject,build_issues:[{code:"MACHINE_LIMIT",message:"Blocked",path:"project"}]}));
assert(!canBuildProject(machineService,{...machineProject,scene_capabilities:{}}));
const machineAudio = {...machineProject,document:{...machineProject.document!,audio_assets:[{asset_id:"cue"}]}} as ProjectLoadResult;
assert(canBuildProject(machineService,machineAudio));
assert(!canBuildProject({...machineService,package_export:{...machineService.package_export!,
  machine_profile:{...machineService.package_export!.machine_profile!,resident_audio:false}}},machineAudio));
assert(!canBuildProject(machineService,{...machineProject,document:{...machineProject.document!,
  scenes:[...machineProject.document!.scenes!,...project.document!.scenes!]}}));
console.log("Export capability and whole-project readiness checks passed");
const flowchartCapability = { host_editing:true,host_preview:true,runtime:true,export:true,
  commands:["scene.flowcharts.set","scene.flowcharts.clear"] };
const flowService = {...machineService,scene_machines:{...machineService.scene_machines!,flowcharts:flowchartCapability}} as ServiceHello;
const flowProject = {...machineProject,document:{...machineProject.document!,scenes:[{
  ...machineProject.document!.scenes![0],machine_logic:{...machineProject.document!.scenes![0]!.machine_logic!,flowcharts:[{flowchart_id:"chart",nodes:[{node_id:"end",kind:"return"}]}]},
}]},scene_capabilities:{main:{...machineProject.scene_capabilities!.main,flowcharts:flowchartCapability}}} as unknown as ProjectLoadResult;
assert(canBuildProject(flowService,flowProject));
assert(!canBuildProject(machineService,flowProject));
assert(!canBuildProject(flowService,{...flowProject,scene_capabilities:{main:{...flowProject.scene_capabilities!.main,flowcharts:undefined}}}));
assert(!canBuildProject({...flowService,scene_machines:{...flowService.scene_machines!,flowcharts:{...flowService.scene_machines!.flowcharts!,runtime:false}}},flowProject));
const lifetimeCapability = {host_editing:true,host_preview:true,runtime:true,export:true};
const replacementCapability = {runtime:true,export:true,maximum_scenes:8,triggers:["direct_input"],action_kinds:["play_sfx"],maximum_actions:7};
const retainedProfile = {...machineService.scene_machines!.export_profile!,scene_replacement:true,retain_state:true,scene_activated:true};
const retainedService = {...machineService,scene_machines:{...machineService.scene_machines!,export_profile:retainedProfile,retain_state:lifetimeCapability,scene_activated:lifetimeCapability,scene_replacement:replacementCapability},package_export:{...machineService.package_export!,machine_profile:retainedProfile}};
const retainedCapability = {...machineProject.scene_capabilities!.main,retain_state:lifetimeCapability,scene_activated:lifetimeCapability,machine_scene_replacement:replacementCapability};
const retainedProject = {...machineProject,document:{...machineProject.document!,scenes:["main","local"].map(scene_id=>({scene_id,schema_version:2,machine_logic:{machines:[{retain_state:true}],scene_activated:{machine_ref:"m",event_ref:"e"}}}))},scene_capabilities:{main:retainedCapability,local:retainedCapability}} as unknown as ProjectLoadResult;
assert(canBuildProject(retainedService,retainedProject));
assert(!canBuildProject(machineService,retainedProject));
for(const key of ["retain_state","scene_activated","machine_scene_replacement"] as const) {
  assert(!canBuildProject(retainedService,{...retainedProject,scene_capabilities:{...retainedProject.scene_capabilities!,local:{...retainedCapability,[key]:undefined}}}));
}
assert(!canBuildProject(retainedService,{...retainedProject,build_issues:[{code:"MACHINE_SCENE_EXIT_UNSUPPORTED",message:"Not a direct input",path:"routes"}]}));
