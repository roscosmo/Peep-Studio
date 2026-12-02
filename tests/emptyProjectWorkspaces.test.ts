import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SceneFlowView } from "../src/SceneInspection";
import { WorkspaceEmpty } from "../src/WorkspaceEmpty";

const empty = (projectOpen: boolean, sceneCount: number) => renderToStaticMarkup(createElement(WorkspaceEmpty, {
  projectOpen, sceneCount, workspace: "States", onOpenProject() {}, onScenes() {},
}));
assert.match(empty(false, 0), /Open project/);
assert.match(empty(true, 0), /No Scenes yet/);
assert(!empty(true, 0).includes("No project open"));
assert.match(empty(true, 2), /No Scene selected/);
const graphProps: any = { scenes: [], projectOpen: true, entrySceneId: null, thumbnails: {},
  canEdit: true, canAddScene: true, readOnlySceneIds: [] };
const html = renderToStaticMarkup(createElement(SceneFlowView, graphProps));
assert.match(html, /New scene/);
assert(!html.match(/<button[^>]*aria-label="New scene"[^>]*>/)?.[0].includes("disabled"));
assert.match(html, /No Scenes yet/);
assert(!html.includes("Open a project"));

const source = fs.readFileSync(path.resolve(__dirname, "../../src/App.tsx"), "utf8");
const handler = source.slice(source.indexOf("  const addScene = async"), source.indexOf("  const stepHistory = async"));
const effectAt = source.indexOf("    const restoreKey =");
const effect = source.slice(source.lastIndexOf("  useEffect(() => {", effectAt), source.indexOf("  const placementState =", effectAt));
const compile = (code: string) => code.replace("requestedName: string", "requestedName").replace("serviceRequest<ProjectCommandResult>", "serviceRequest");

async function run() {
  const calls: any[] = []; let selection: any, applied = false;
  const project = {document:{project:{authoring_mode:"incremental_v1"},scenes:[]},summary:{entry_scene:null},project_revision:7};
  const context: any = { project, busy: null, service:{}, supportsNativeCreation:()=>true,
    bridge:{serviceRequest:async(op:string,params:any)=>{calls.push({op,params});return {applied_commands:[{scene_id:"room"}],project_revision:8};}},
    setBusy(){},setPlaying(){},setPreview(){},previewRef:{current:{}},previewStartRef:{current:{}},
    setSelectedScene:(id:string)=>{selection=id;},setSceneSelection(){},setSelectedPlacementElement(){},setWorkspaceMode(){},setMessage(){},
    applyProjectResult(){applied=true;},errorText:(e:unknown)=>{throw e;},startPreview(){throw Error("Unexpected preview");},
  };
  await vm.runInNewContext(compile(`${handler}\naddScene(' Room ');`),context);
  assert.deepEqual(structuredClone(calls),[{op:"project.apply_commands",params:{project_revision:7,commands:[{kind:"scene.add",display_name:"Room",scene_schema_version:2}]}}]);
  assert(applied); assert.equal(selection,"room"); assert.equal(context.previewRef.current,null);
  assert.equal(context.previewStartRef.current,null);
  // A valid newly selected Scene must not trigger the legacy automatic preview effect.
  vm.runInNewContext(compile(effect),{...context,useEffect:(fn:()=>void)=>fn(),projectRevision:8,projectValid:true,
    selectedSceneDocument:{scene_id:"room"},preview:null,draftProblems:[],flowchartDirty:false,
    worldReadiness:()=>[],previewRestoreAttemptRef:{current:null},
    window:{setTimeout(){throw Error("Unexpected automatic preview scheduling");}},
  });
  const thumbnailAt = source.indexOf('.serviceRequest<ProjectSceneThumbnailsResult>("project.scene_thumbnails"');
  const thumbnailEffect = source.slice(source.lastIndexOf("  useEffect(() => {", thumbnailAt), source.indexOf("  useEffect(() => {", thumbnailAt));
  for (const scenes of [[], [{scene_id:"room"}]]) {
    vm.runInNewContext(thumbnailEffect.replace("serviceRequest<ProjectSceneThumbnailsResult>","serviceRequest"), {
      ...context, bridge:{serviceRequest(){throw Error("Incomplete source must not request runtime thumbnails");}},
      project:{...project,execution_issues:[{code:"ENTRY_SCENE_REQUIRED"}]},
      projectRevision:8,projectValid:true,thumbnailsSupported:true,scenes,setSceneThumbnails(){},useEffect:(fn:()=>void)=>fn(),
    });
  }
  console.log("Empty workspace states, first-Scene palette, explicit creation callback and no automatic preview passed.");
}
void run().catch(e=>{console.error(e);process.exitCode=1;});
