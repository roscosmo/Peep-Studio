import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { newProjectParameters } from "../src/projectCreation";
const source=fs.readFileSync(path.resolve(__dirname,"../../src/App.tsx"),"utf8");
const handler=source.slice(source.indexOf("  const newProject = async"),source.indexOf("  const openExample = async"))
  .replace("serviceRequest<ProjectLoadResult>","serviceRequest");
const service:any={authoring_foundation:{create_value:"incremental_v1"},scene_creation:{supported_versions:[2],version_parameter:"scene_schema_version",project_operation:"project.create",scene_command:"scene.add"}};
assert.throws(()=>newProjectParameters("unused",null),/updated authoring backend/);
assert(!source.includes("openDungeonProgress"));
async function check(cancel=false,dirty=false,discard=true) {
  const calls:any[]=[];let selected:any,project:any;
  const context:any={busy:null,projectReplacementRef:{current:{pending:false,generation:0}},flowchartDirty:false,mapDirty:false,dirty,
    project:dirty?{}:null,window:{confirm:()=>discard},service,newProjectParameters,
    bridge:{chooseNewProjectPath:async()=>cancel?null:"C:/test/new.peepproj",serviceRequest:async(operation:string,params:any)=>{calls.push({operation,params});return {valid:true,summary:{entry_scene:"main",project_name:"New"},dirty:false,can_undo:false,can_redo:false};}},
    previewRef:{current:{}},previewStartRef:{current:{}},setSelectedScene:(id:string)=>{selected=id;},setProject:(p:any)=>{project=p;},
    startPreview:()=>{throw Error("Creation must not start preview");},errorText:(e:any)=>{throw e;}};
  for(const name of ["setProjectReplacing","setBusy","setPlaying","setBuild","setPreview","setPlacementPreview","setPlacementPreviewLoading","setPlacementPreviewError","setPlacementStateId","setSceneThumbnails","setExpandedSceneIds","setCollapsedHierarchyIds","setSceneSelection","setSelectedPlacementElement","setAssetSelection","setProjectPath","setTemporaryProject","setWorkspaceMode","setDirty","setCanUndo","setCanRedo","setMessage"]) context[name]=()=>{};
  await vm.runInNewContext(`${handler}\nnewProject()`,context);
  if(cancel || (dirty&&!discard)) {assert.equal(calls.length,0);assert.equal(project,undefined);return;}
  assert.deepEqual(calls,[{operation:"project.create",params:{path:"C:/test/new.peepproj",authoring_mode:"incremental_v1",scene_schema_version:2,create_initial_scene:true,initial_scene_id:"main"}}]);
  assert.equal(selected,"main");assert(project);assert.equal(context.previewRef.current,null);
}
void Promise.all([check(),check(true),check(false,true,false),check(false,true,true)]).then(()=>console.log("Ordinary New Project: explicit Main/egg entry, no preview or autosave, cancellation and removed progress shortcut passed."));
