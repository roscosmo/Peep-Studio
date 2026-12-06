import {conditionPreviewIssues} from './conditionSupport';
import {changeSceneBackground,mapLogicReferences,type BackgroundMode} from './sceneBackground';
import {emptySceneLogic} from './sceneAuthoring';
import {emptyWorkspace} from './logicWorkspace';
import {previewSceneIds} from './scenePreview';
import {defaultSceneMap} from './mapAuthoring';
import {DeleteLabel} from './DeleteLabel';
import {MachineLayerControls} from './MachineLayerControls';
import {assignEditorState,editorMachineStates,machineLayersFor,stateMachine} from './logicLayers';
import {VariablesWorkspace} from './VariablesWorkspace';
import {InspectorIdentity} from './InspectorIdentity';
import {WorkspaceChrome,WorkspaceControl} from './WorkspaceControls';
import {groupedAnimationCommands} from './animationCells';
import {createWorkspaceMemory} from './workspacePreferences';
import {removeActionPlacement} from './stagedActions';
import {withTransitionJoins,prepareTransitionJoins,recordTransitionJoinPublication} from './transitionJoins';
import {captureMovementCommands} from './movementEditing';
import {WorkspaceMemoryContext,type WorkspaceMemory} from './workspaceMemory';
import {StateInputControls} from './StateInputControls';
import {toggleInputLayer,inputLayers} from './inputVisibility';
import {TriggerBatchInspector} from './TriggerBatchInspector';
import {toggleTriggerPick,triggerPickKey,moveTriggerSelection,type TriggerPick} from './triggerSelection';
import {layersFor,routeLayer,moveTriggerLayer,moveControlLayer,controlLayer,placeOnLogicLayer} from './logicLayers';
import {NamedEventTrigger} from './NamedEventTrigger';
import {addTrigger as createInputTrigger} from './model';
import {DebugInputInjection} from './DebugInputInjection';
import {inputSources,inputEvents,eventLabels} from './inputPolicy';
import {SceneLayers} from "./SceneLayersPanel";
import {diagnosticContext,type DiagnosticLink} from './diagnosticContext';
import {DiagnosticLinks} from './DiagnosticLinks';
import {ReservedInputRepair} from './ReservedInputRepair';
import {reorderArtwork,layerCommandBatches,frontArtworkPosition} from "./sceneLayers";
import {SYSTEM_FONT,rasterizeText,releaseFonts,retainFonts,type TextSpec,type FontAsset} from "./fontAuthoring";
import {replacePlacement,drawingBounds,setPlacementText} from "./placementAuthoring";
import {cloneLayout,sameLayout} from './layout';
import {flowWorkspaceFrames,stagedActionView,positionStagedAction,flowAtPoint} from './stagedActionPlacement';
import {stageDetachedGoTos,readyGoToDrafts,promoteGoToDraft,deriveGoToOwners} from './goToWorkspace';
import {prepareWorkspaceBindings} from './logicWorkspaceBindings';
import {sameFlowActionSlot,placeStagedAction,insertStagedAction,type ActionOrigin,type ActionTarget} from './stagedActions';
import {StagedActionInspector} from './StagedActionInspector';
import {flowActions,resolveFlowAction} from './flowActions';
import {removeFlowNode} from './flowGraph';
import {flowTransition} from './flowRoutes';
import {disconnectKeepingActions,stateTransition} from './stateTransitions';
import {StateTransitionProperties} from './StateTransitionProperties';
import {reconnectFlowWire} from './flowWireGestures';
import {updateFlowDefinition} from './flowAuthoring';
import {editWorkspaceView} from './logicWorkspace';
import {GoToDraftProperties} from './GoToDraftProperties';
import {NewSceneExitProperties,type NewExitDraft} from './NewSceneExitProperties';
import {SceneExitProperties} from './SceneExitProperties';
import {sceneExits,createSceneExit,bindSceneExit,exitName,namedExit,exitUses,disconnectSceneEnding} from './sceneExits';
import {backgroundAuthoringAllowed} from './sceneBackground';
import {SceneProperties} from './SceneProperties';
import {cleanFlowEndpointCommands} from './flowEndpoints';
import {TargetFields} from './TargetFields';
import {targetCheck} from './targetAuthoring';
import {buildGame, downloadGame} from "./buildGame";
import runtimePin from "../runtime-release.json";
import {targetContextAllowed} from './targetCapabilities';
import {objectName,synchronizeObjectNames} from "./objectNames";
import {GroupHierarchy,objectDrag} from "./GroupMembers";
import {flowPlacements} from "./flowPlacements";
import {HierarchyBranch} from "./HierarchyBranch";
import {audioImportCommands,type AudioSupport} from "./audioAuthoring";
import {gameplayGroups,newGroup} from './gameplayGroups';
import {GameplayGroupInspector} from './GameplayGroupInspector';
import {withActionDrafts,extractActionDrafts} from "./actionDrafts";
import {duplicateBehaviorInputs,consolidateBehaviorInputs} from "./behaviorInputs";
import {cleanUnusedCells} from "./checkedCells";
import {bindGridCheck} from "./gridAuthoring";
import {uses,repairDisconnectedFlowOutputs} from "./flowAuthoring";
import type {FlowCheckDraft} from "./layout";
import {useMemo} from 'react';
import {repairBehaviorReferences,behaviorScene,behaviorDocument,translateBehaviorCommands,behaviorSelection,behaviorKey,behaviors,objectBehavior} from './behaviorAuthoring';
import {BehaviorInspector} from './BehaviorInspector';
import {CameraInspector} from "./CameraInspector";
import {actionDrop,actionInsertion,placeInsertedAction} from "./layout";
import {setArrowPlacement} from "./layout";
import {setWireRoute} from "./layout";
import {flowHierarchy} from "./hierarchy";
import {removeInvalidObjectPermission} from "./authoringFeedback";
import {VariableInspector} from "./VariableInspector";
import {createPlacement,type PlacementTool} from "./placementAuthoring";
import {gridEntities,objectEntity} from "./gridAuthoring";
import {MapObjectInspector} from "./MapObjectInspector";
import {deleteMapObjects} from "./mapObjects";
import {movePlacedObject} from "./visualAuthoring";
import type {PreparedArtwork} from "./ArtworkImport";
import { MapWorkspace, type MapCommit, type MapMemory } from "./MapWorkspace";
import { attachMap, mapBinding } from "./mapAuthoring";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ReactFlowProvider } from "@xyflow/react";
import {
  MousePointer2,
  Workflow,
  Square,
  Plus,
  FolderOpen,
  Trash2,
  PanelRightOpen,
  Box,
  Diamond,
  GitBranch,
} from "lucide-react";
import { FlowInspector } from "./FlowInspector";
import { InspectorPanel, ProjectPanel } from "./InspectorPanel";
import {DebugInspector} from './DebugInspector';
import {EmulatorClock} from './EmulatorClock';
import { EmulatorDock } from "./EmulatorDock";
import { StudioSettings } from "./StudioSettings";
import {PerformanceTracking,exportDiagnostics} from './DiagnosticsPanel';
import {diagnostics,type TraceMeta} from './diagnostics';
import {SceneOverview} from './SceneOverview';
import {editingSceneId,newSceneCommand,newSceneFoundation,deleteSceneCommand,addedScene} from './sceneAuthoring';
import {workspaceScene,workspaceDocument,planWorkspaceEdit} from './logicWorkspace';
import {EntryThumbnails,type EntryFrame} from './entryThumbnails';
import type {Viewport} from '@xyflow/react';
import { definitionFor, removePlacement } from "./flowAuthoring";
import {
  AssetsWorkspace,
  PlacementWorkspace,
} from "./VisualWorkspace";
import { ObjectInspector, ActionInspector } from "./VisualInspector";
import {
  sheetAsset,
  type SheetSlice,
  objectProperties,
  addMoveAction,
  actionPhaseForEdge,
  removeMoveAction,
  actionChain,
  moveActions,
  reorderActionTo,
  moveLabel,
} from "./visualAuthoring";
import { nextId,type SceneObject } from "./model";
import {
  authoringFeedback,
  triggerLabel,
  unfinishedConnection,
  issueTarget,
} from "./authoringFeedback";
import { BrowserRuntime, PublicError, fromBase64, toBase64 } from "./runtime";
import { PreviewHost, visualRestartReason, type Preview } from "./preview";
import type {DebugMode} from './debugger';
import { getBrowserSession } from "./browserSession";
import { operationError } from "./operationErrors";
import {
  canRunProjectOperation,
  projectSessionTransition,
  sessionDocument,
  type ProjectSession,
  type ProjectSessionEvent,
} from "./projectSession";
import { savedProjects, saveProject, type SavedProject } from "./storage";
import { LogicCanvas, type Selection, type Tool } from "./LogicCanvas";
import {
  EditHistory,
  emptyLayout,
  initializeLayout,
  resizeMachine,
  moveItem,
  pruneLayout,
  setConnectionPort,
  setActionPositions,
  type Layout,
} from "./layout";
import { openArchive as unpackArchive, saveArchive } from "./projectArchive";
import {
  connectRoute,
  disconnectRoute,
  routeDestination,
  isSimpleRoute,
  type Command,
  type DocumentResult,
  type Scene,
} from "./model";

function chromeText(hex: string) {
  const channels = [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
  return channels[0] * 0.299 + channels[1] * 0.587 + channels[2] * 0.114 > 150
    ? "#17251e"
    : "#fff";
}
const studioIcon = (name: string) =>
  `${import.meta.env.BASE_URL}topbar-icons/${name}.png`;

function SelectionName({
  kind,icon,value,
  change,
}: {
  kind:string;icon:string;value: string;
  change: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <InspectorIdentity kind={kind} icon={icon}>
      <input aria-label={`${kind} name`}
        value={draft}
        maxLength={96}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft.trim() && draft !== value) change(draft.trim());
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </InspectorIdentity>
  );
}
export default function App() {
  const [entryThumbnails]=useState(()=>new EntryThumbnails());
  const overviewView=useRef<Viewport|undefined>(undefined);
  const [overviewInspector,setOverviewInspector]=useState<HTMLDivElement|null>(null);
  const journal = useRef(new EditHistory());
  const [multiSelectTriggers,setMultiSelectTriggers]=useState(false);
  const [machineFocus,setMachineFocus]=useState<Record<string,string>>({});
  const [layerPicker,setLayerPicker]=useState<string|null>(null);
  const [activeLogicLayers,setActiveLogicLayers]=useState<Record<string,string>>({});
  const [followLogicLayer,setFollowLogicLayer]=useState(true);
  const [layout, setLayout] = useState<Layout>(emptyLayout);
  function publishLayout() {
    diagnostics.count('layout.published');
    setLayout(journal.current.layout);
    setUnsaved(
      !!current.current?.dirty || nameDirty.current || journal.current.dirty,
    );
  }
  const runtime = useRef<BrowserRuntime | null>(null),
    host = useRef<PreviewHost | null>(null),
    current = useRef<DocumentResult | null>(null),
    queue = useRef(Promise.resolve()),
    pending = useRef(0),
    running = useRef(false),
    nameDirty = useRef(false),
    lastTick = useRef(0);
  const [building, setBuilding] = useState(false);
  const [buildFailure, setBuildFailure] = useState<{revision:number; message:string; issues: import("./model").Issue[]} | null>(null);
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [updating, setUpdating] = useState(0),
    [error, setError] = useState(""),
    [status, setStatus] = useState("Loading browser runtime…");
  const [flowFeedback,setFlowFeedback]=useState('');
  const sessionRef = useRef<ProjectSession<DocumentResult>>({ phase: "empty" });
  const sessionGeneration = useRef(0);
  const [projectSession, setProjectSession] = useState(sessionRef.current);
  const doc = sessionDocument(projectSession);
  const editingProject = projectSession.phase === "editing";
  function sessionEvent(event: ProjectSessionEvent<DocumentResult>) {
    sessionRef.current = projectSessionTransition(sessionRef.current, event);
    current.current = sessionDocument(sessionRef.current);
    if (event.type === "loading" || event.type === "lost") {
      sessionGeneration.current++;
      setShowProblems(false);
      setBuildFailure(null);
      setTriggerState(null);
      setFocusConnection(null);
      setTool("select");
      setPlacementTool("select");
      setReplacement(null);
    }
    setProjectSession(sessionRef.current);
  }
  const [requestedSceneId, setSceneId] = useState("main"),
    [root, setRoot] = useState(""),
    [name, setName] = useState("Untitled project"),
    [unsaved, setUnsaved] = useState(false);
  const sceneId=editingSceneId(doc,requestedSceneId);
  const [selection, setSelection] = useState<Selection>({
      kind: "scene",
      id: "main",
    }),
    [tool, setTool] = useState<Tool>("select"),
    [inspector, setInspector] = useState(true),
    [emulatorVisible, setEmulatorVisible] = useState(false),
    [liveMap, setLiveMap] = useState(false),
    [debugInspector,setDebugInspector] = useState(false),
    [projectPaneVisible, setProjectPaneVisible] = useState(true),
    [showProblems, setShowProblems] = useState(false),
    [preview, setPreview] = useState<Preview | null>(null),
    [isRunning, setRunning] = useState(false);
  const [darkMode,setDarkMode]=useState(()=>{
    try{return localStorage.getItem('peep-studio.theme')==='dark';}catch{return false;}
  });
  const [chromeColours, setChromeColours] = useState(() => {
    const defaults = {light:"#2ca000", dark:"#202e25"};
    try {
      const colour = (key:string, fallback:string) => {
        const saved=localStorage.getItem(key);
        return saved&&/^#[0-9a-f]{6}$/i.test(saved)?saved:fallback;
      };
      return {
        light:colour("peep-studio.chrome-colour.light",colour("peep-studio.chrome-colour",defaults.light)),
        dark:colour("peep-studio.chrome-colour.dark",defaults.dark),
      };
    } catch { return defaults; }
  });
  const chrome=chromeColours[darkMode?'dark':'light'];
  useEffect(()=>{
    document.documentElement.dataset.theme=darkMode?'dark':'light';
    document.documentElement.style.setProperty('--studio-chrome',chrome);
    document.documentElement.style.setProperty('--chrome-text',chromeText(chrome));
    try{localStorage.setItem('peep-studio.theme',darkMode?'dark':'light');}catch{/* Preference remains usable without storage. */}
  },[darkMode,chrome]);
  const [previewStatus, setPreviewStatus] = useState<{
    mode: "idle" | "running" | "paused" | "stopped" | "error";
    reason: string;
  }>({ mode: "idle", reason: "" });
  const [recent, setRecent] = useState<SavedProject[]>([]),
    [replacement, setReplacement] = useState<(() => void) | null>(null);
  const [triggerState, setTriggerState] = useState<string | null>(null),
    [input, setInput] = useState("BUTTON_A"),
    [eventKind, setEventKind] = useState("press");
  const [workspace, setWorkspace] = useState<"scenes" | "logic" | "scene" | "assets" | "map" | "variables">(
    "scenes",
  );
  const [placementTool, setPlacementTool] = useState<PlacementTool>(
    "select",
  );
  const [placementSnap,setPlacementSnap]=useState(()=>{
    try{return localStorage.getItem('peep-studio.placement-snap')!=='false';}catch{return true;}
  });
  useEffect(()=>{
    try{localStorage.setItem('peep-studio.placement-snap',String(placementSnap));}catch{/* Keep the preference for this session when storage is unavailable. */}
  },[placementSnap]);
  const [placementFrame, setPlacementFrame] = useState("");
  const [textSpec,setTextSpec]=useState<TextSpec>({text:"Text",fontId:SYSTEM_FONT,size:1,alignment:"left"});
  useEffect(()=>()=>releaseFonts(),[root]);
  useEffect(()=>retainFonts(new Set(layout.fontAssets?.map(f=>f.path))),[layout.fontAssets]);
  const [focusConnection, setFocusConnection] = useState<{
    sceneId: string;
    routeId: string;
    flowId?: string;
    exitId?: string;
    nodeId?: string;
    token: number;
  } | null>(null);
  const focusSequence = useRef(0);
  function showConnection(sceneId: string, routeId?: string, flowId?: string,nodeId?:string) {
    setSceneId(sceneId);
    if(routeId){const owner=doc?.document.scenes.find(s=>s.scene_id===sceneId)?.machine_logic.routes.find(r=>r.route_id===routeId)?.machine_ref??'';setActiveLogicLayers(v=>({...v,[sceneId+':'+owner]:routeLayer(journal.current.layout,sceneId,routeId)}));setMachineFocus(v=>({...v,[sceneId]:'*'}));}
    switchWorkspace("logic");
    sessionEvent({ type: "return" });
    setShowProblems(false);
    selected({
      kind: flowId ? "flow" : routeId ? "route" : "scene",
      id: flowId ?? routeId ?? sceneId,
      nodeId,
    });
    if (routeId)
      setFocusConnection({
        sceneId,
        routeId,
        flowId,
        nodeId,
        token: ++focusSequence.current,
      });
  }
  function showGoToScene(sceneId:string,exitId:string){
    setSceneId(sceneId);switchWorkspace('logic');setInspector(true);selected({kind:'sceneExit',id:exitId});
    setFocusConnection({sceneId,routeId:'',exitId,token:++focusSequence.current});
  }
  const [diagnosticProperty,setDiagnosticProperty]=useState<DiagnosticLink|null>(null);
  useEffect(()=>{
    if(!diagnosticProperty)return;
    const frame=requestAnimationFrame(()=>{
      const control=document.querySelector<HTMLButtonElement>(`.object-property-toggles button[aria-label="${diagnosticProperty.property}"]`);
      if(control){control.scrollIntoView({block:'center'});if(control.disabled){control.parentElement?.setAttribute('tabindex','-1');control.parentElement?.focus();}else control.focus();setDiagnosticProperty(null);}
    });return()=>cancelAnimationFrame(frame);
  },[diagnosticProperty,selection,workspace,sceneId]);
  function openDiagnostic(link:DiagnosticLink){
    setInspector(true);setShowProblems(false);setError('');setDiagnosticProperty(null);
    if(link.kind==='object'){
      const affected=doc?.document.scenes.find(s=>s.scene_id===link.sceneId);if(!affected)return;
      setSceneId(link.sceneId);setSelectedMap(mapBinding(affected)?.asset_ref??'');switchWorkspace('map');sessionEvent({type:'return'});selected({kind:'mapObject',id:link.id});
      if(link.property)setDiagnosticProperty(link);return;
    }
    showConnection(link.sceneId,link.routeId,link.kind==='flow'?link.id:undefined,link.nodeId);
    if(link.kind==='machine'||link.kind==='state'||link.kind==='scene')selected({kind:link.kind,id:link.id});
  }
  const [destinationTrail,setDestinationTrail]=useState<{sceneId:string;exitId:string}[]>([]);
  const [sceneDeletionAllowed,setSceneDeletionAllowed]=useState(false);
  const [backgroundAllowed,setBackgroundAllowed]=useState(false);
  useEffect(()=>setDestinationTrail([]),[root]);
  function openDestination(exitId:string){
    const source=current.current!.document.scenes.find(s=>s.scene_id===sceneId),exit=source&&sceneExits(source).find(e=>e.scene_exit_id===exitId);
    if(!exit||!current.current!.document.scenes.some(s=>s.scene_id===exit.target_scene))return;
    setDestinationTrail(previous=>[...previous.slice(-31),{sceneId,exitId}]);setSceneId(exit.target_scene);switchWorkspace('logic');setFocusConnection(null);setInspector(true);selected({kind:'scene',id:exit.target_scene});
  }
  function returnToSource(){
    const origin=destinationTrail.at(-1);if(!origin)return;setDestinationTrail(previous=>previous.slice(0,-1));
    const source=current.current!.document.scenes.find(s=>s.scene_id===origin.sceneId);if(!source)return;
    if(sceneExits(source).some(e=>e.scene_exit_id===origin.exitId)||journal.current.layout.goToDrafts?.[origin.sceneId]?.[origin.exitId])showGoToScene(origin.sceneId,origin.exitId);
    else{setSceneId(origin.sceneId);switchWorkspace('logic');setFocusConnection(null);selected({kind:'scene',id:origin.sceneId});}
  }
  const [exitDraft,setExitDraft]=useState<NewExitDraft>({name:'Go to Scene',target:'',error:''});
  useEffect(()=>setExitDraft({name:'Go to Scene',target:'',error:''}),[sceneId]);
  const [assetInspector,setAssetInspector]=useState<HTMLDivElement|null>(null);
  const [placementInspector,setPlacementInspector]=useState<HTMLDivElement|null>(null);
  const [variablesInspector,setVariablesInspector]=useState<HTMLDivElement|null>(null);
  const [mapInspector, setMapInspector] = useState<HTMLDivElement|null>(null);
  const [selectedMap, setSelectedMap] = useState("");
  const mapMemory = useRef<MapMemory>({});
  const file = useRef<HTMLInputElement>(null);
  const workspaceMemory=useMemo<WorkspaceMemory>(()=>{let storage:Storage|undefined;try{storage=window.localStorage;}catch{}return createWorkspaceMemory(doc?.document.project.project_id??'',storage);},[root,doc?.document.project.project_id]);
  const workspaceVisits=useMemo(()=>new Map<string,{selection:Selection;sceneId:string;inspector:boolean;hierarchy:boolean}>(),[root]);
  function resumeWorkspace(value:typeof workspace){
    if(value===workspace)return;
    const saved=workspaceVisits.get(value);
    switchWorkspace(value);
    if(saved){setSelection(saved.selection);setSceneId(saved.sceneId);}
  }
  function switchWorkspace(value: "scenes" | "logic" | "scene" | "assets" | "map" | "variables") {
    workspaceVisits.set(workspace,{selection,sceneId,inspector,hierarchy:projectPaneVisible});
    diagnostics.count(`view.workspace.${value}`);
    sessionEvent({ type: "return" });
    setWorkspace(value);
    const panels=workspaceVisits.get(value);
    setInspector(panels?.inspector??true);
    setProjectPaneVisible(panels?.hierarchy??true);
  }
  function importSound(name:string,wav:Uint8Array,imported:()=>void){
    void perform(async()=>{
      if(!current.current)return;
      const hello=await runtime.current!.rpc<{state_scene_audio:AudioSupport}>("service.hello",{});
      const id="sound_"+crypto.randomUUID().replaceAll("-", ""),path="imports/"+id+".wav";
      const commands=audioImportCommands(current.current,id,path,name,hello.state_scene_audio);
      await runtime.current!.transport("file.write",{root,path,data_base64:toBase64(wav)});
      await stop("Stopped because sound assets changed. Run starts the updated version.");
      const result=await runtime.current!.rpc<DocumentResult>("project.apply_commands",{project_revision:current.current.project_revision,commands});
      journal.current.record("backend",journal.current.layout);adopt(result);imported();setStatus("Sound imported · not saved");
    });
  }
  function reorderSceneArtwork(id:string,beforeId?:string){
    void perform(async()=>{
      const before=current.current!,source=before.document.scenes.find(s=>s.scene_id===sceneId);if(!source)throw Error('Choose a Scene before reordering artwork.');
      if(before.document.project.execution_semantics!=='terminal_order_v1')throw Error('This older project is preserved in read-only mode.');
      const groups=reorderArtwork(source,id,beforeId);if(!groups.length)return;
      const visual=groups.flat().every(c=>c.kind==='object.set_z_order');
      if(!visual)await stop('Stopped because Scene artwork layers changed. Run starts the updated version.');
      let result=before,steps=0;
      try{for(const commands of layerCommandBatches(groups)){const params={project_revision:result.project_revision,commands};result=visual?await host.current!.applyVisualEdit('project.apply_commands',params):await runtime.current!.rpc<DocumentResult>('project.apply_commands',params);steps++;}}
      catch(cause){
        if(steps){try{for(let i=0;i<steps;i++){const params={project_revision:result.project_revision};result=visual?await host.current!.applyVisualEdit('project.undo',params):await runtime.current!.rpc<DocumentResult>('project.undo',params);}adopt(result);if(visual)finishVisualEdit(result);publishLayout();}catch(rollback){journal.current.record('backend',pruneLayout(journal.current.layout,result),visual,steps);adopt(result);if(visual)finishVisualEdit(result);publishLayout();throw Error('Layer ordering failed and could not be restored: '+(rollback as Error).message);}}
        throw cause;
      }
      journal.current.record('backend',pruneLayout(journal.current.layout,result,before),visual,steps);adopt(result,false,groups.flat());if(visual)finishVisualEdit(result);publishLayout();setStatus('Layer order changed · not saved');
    });
  }
  function fontLayout(change:(next:Layout)=>void){const next=cloneLayout(journal.current.layout);change(next);journal.current.record('layout',next);publishLayout();}
  const readResource=async(path:string)=>(await runtime.current!.transport<{data_base64:string}>('file.read',{root,path})).data_base64;
  async function importFont(file:File){
    const document=current.current;if(!document)throw Error('Open a project before importing a font.');
    const projectId=document.document.project.project_id;
    if(!/\.(ttf|otf)$/i.test(file.name)||file.size>8*1024*1024)throw Error('Choose a TTF or OTF font smaller than 8 MiB.');
    const format=file.name.toLowerCase().endsWith('.ttf')?'ttf':'otf',id='font_'+crypto.randomUUID().replaceAll('-',''),path='imports/'+crypto.randomUUID()+'.'+format;
    const bytes=new Uint8Array(await file.arrayBuffer());
    // Validate before registering any library entry. Fonts remain source assets, not runtime fonts.
    await new FontFace('validate_'+id,bytes).load();
    const font:FontAsset={id,path,format,name:file.name.replace(/\.(ttf|otf)$/i,'').slice(0,64)};
    if(current.current?.document.project.project_id!==projectId)throw Error('Font import cancelled because a different project was opened.');
    await runtime.current!.transport('file.write',{root,path,data_base64:toBase64(bytes)});
    if(current.current?.document.project.project_id!==projectId)throw Error('Font import cancelled because a different project was opened.');
    fontLayout(next=>{(next.fontAssets??=[]).push(font);});
    setStatus('Font imported · not saved');
  }
  function commitText(spec:TextSpec,request?:import('./placementAuthoring').PlacementRequest,objectId?:string,boxSize?:{width:number;height:number}){
    void perform(async()=>{
      const before=current.current!,source=before.document.scenes.find(s=>s.scene_id===sceneId);if(!source)throw Error('Choose a Scene before placing text.');
      const old=source.objects.find(o=>o.object_id===objectId),next=cloneLayout(journal.current.layout);
      let object:SceneObject,commands:Command[]=[],assetId=next.bakedTexts?.[sceneId+':'+objectId]?.assetId;
      const bounds=old?{x:old.defaults.x,y:old.defaults.y,width:old.width,height:old.height}:drawingBounds(request!.start,request!.end);
      if(boxSize){bounds.width=boxSize.width;bounds.height=boxSize.height;}
      if(spec.fontId===SYSTEM_FONT){
        if(!/^[\x20-\x7e\n]+$/.test(spec.text)||!spec.text.trim())throw Error('PeepOS system text supports printable ASCII and new lines.');
        const width=Math.max(8,...spec.text.split('\n').map(l=>l.length*8*spec.size)),height=spec.text.split('\n').length*8*spec.size;
        if(width>168||height>144)throw Error('This text is too large for the 168 × 144 canvas.');
        object={...(old??{object_id:nextId('text',source.objects.map(o=>o.object_id)),...frontArtworkPosition(source),defaults:{x:bounds.x,y:bounds.y,visible:true,inverted:request?.white??false}}),display_name:old?.display_name??'Text',kind:'text',text:spec.text,font_id:SYSTEM_FONT,scale:spec.size,alignment:spec.alignment,width:Math.max(width,bounds.width),height:Math.max(height,bounds.height)};
        delete object.animation_ref;object.defaults={...object.defaults};delete object.defaults.visual_ref;
        if(next.bakedTexts)delete next.bakedTexts[sceneId+':'+object.object_id];
      }else{
        const font=next.fontAssets?.find(f=>f.id===spec.fontId);if(!font)throw Error('Choose an available font from Assets → Fonts.');
        const png=await rasterizeText(spec,font,readResource,bounds),path='imports/'+crypto.randomUUID()+'.png';
        await runtime.current!.transport('file.write',{root,path,data_base64:png.data_base64});
        assetId??='text_'+crypto.randomUUID().replaceAll('-','');
        commands.push({kind:'asset.upsert',asset:{asset_id:assetId,display_name:spec.text.split('\n')[0].slice(0,64),asset_type:'masked_1bpp',source_format:'png',source_path:path,frames:[{frame_id:assetId+'.frame',source_rect:{x:0,y:0,width:png.width,height:png.height},pivot_x:0,pivot_y:0}]}});
        object={object_id:old?.object_id??nextId('text',source.objects.map(o=>o.object_id)),display_name:old?.display_name??'Text',kind:'sprite',width:png.width,height:png.height,...(old?{z_order:old.z_order,layer:old.layer}:frontArtworkPosition(source)),defaults:{...(old?.defaults??{x:bounds.x,y:bounds.y,visible:true,inverted:request?.white??false}),visual_ref:assetId+'.frame'}};
        (next.bakedTexts??={})[sceneId+':'+object.object_id]={...spec,assetId};
      }
      object.defaults={...object.defaults,x:Math.max(0,Math.min(168-object.width,object.defaults.x)),y:Math.max(0,Math.min(144-object.height,object.defaults.y))};
      if(old?.kind==='text'&&object.kind==='text'){commands.push(...setPlacementText(source,old.object_id,{text:object.text,font_id:object.font_id,scale:object.scale,alignment:object.alignment,width:object.width,height:object.height}));if(old.defaults.x!==object.defaults.x||old.defaults.y!==object.defaults.y)commands.push({kind:'object.set_defaults',scene_id:sceneId,object_id:old.object_id,properties:{x:object.defaults.x,y:object.defaults.y}});}else if(old){const replacement=replacePlacement(source,old.object_id,object);replacement.find(c=>c.kind==='object.add')!.object=object;commands.push(...replacement);}else commands.push({kind:'object.add',scene_id:sceneId,object});
      await stop('Stopped because text artwork changed. Run starts the updated version.');
      const result=await runtime.current!.rpc<DocumentResult>('project.apply_commands',{project_revision:before.project_revision,commands});
      journal.current.record('backend',pruneLayout(next,result));adopt(result,false,commands);publishLayout();setPlacementTool('select');selected({kind:'object',id:object.object_id});setStatus('Text edited · not saved');
    });
  }
  function importSprite(file: File, slice: SheetSlice, imported: () => void, prepared:PreparedArtwork, existingId?:string) {
    void perform(async () => {
      if (
        !current.current ||
        current.current.document.project.execution_semantics !==
          "terminal_order_v1"
      )
        return;
      const source_base64=toBase64(new Uint8Array(await file.arrayBuffer()));
      const assets = current.current.document.assets ?? [];
      // New imports never inherit the identity of a deleted spritesheet.
      const id = existingId ?? `sprite_${crypto.randomUUID().replaceAll("-", "")}`;
      const nextLayout=cloneLayout(journal.current.layout);
      (nextLayout.artworkSources??={})[id]={source_base64,settings:prepared.settings,slice:Object.fromEntries(Object.entries(slice).map(([k,v])=>[k,v/prepared.settings.scale])) as SheetSlice};
      if(new TextEncoder().encode(JSON.stringify(nextLayout)).length>48*1024*1024)throw Error("Original artwork storage exceeds 48 MiB for this project.");
      const path = "imports/" + crypto.randomUUID() + ".png";
      await runtime.current!.transport("file.write", {
        root,
        path,
        data_base64: prepared.data_base64,
      });
      await stop(
        "Stopped because artwork changed. Run starts the updated version.",
      );
      const asset = sheetAsset(
        id,
        prepared.name?.trim() || file.name.replace(/\.png$/i, ""),
        path,
        prepared.width,
        prepared.height,
        slice,
      );
      const previous=assets.find(a=>a.asset_id===existingId);
      if(previous)asset.frames=asset.frames.map(f=>{const old=previous.frames.find(v=>v.frame_id===f.frame_id);return old?.display_name?{...f,display_name:old.display_name}:f;});
      const result = await runtime.current!.rpc<DocumentResult>(
        "project.apply_commands",
        {
          project_revision: current.current.project_revision,
          commands: [{ kind: "asset.upsert", asset }],
        },
      );
      journal.current.record("backend", nextLayout);
      adopt(result);
      publishLayout();
      selected({ kind: "sheet", id: asset.asset_id });
      setStatus("Spritesheet imported · not saved");
      imported();
    });
  }
  function addAction(routeId: string, placement?:{edgeId:string;fraction:number}) {
    let nodeId = "",actionIndex=0,oldCount=0;
    let insertion:ReturnType<typeof actionInsertion>|undefined;
    edit(
      (s) => {
        const route=s.machine_logic.routes.find(r=>r.route_id===routeId)!;
        oldCount=moveActions(route,actionPhaseForEdge(placement?.edgeId)).length;
        insertion=placement?actionInsertion(journal.current.layout.scenes[s.scene_id]?.actionPositions?.[placement.edgeId],oldCount,placement.fraction):undefined;
        const result = addMoveAction(s, routeId,insertion?.index,actionPhaseForEdge(placement?.edgeId));
        nodeId = result.id;actionIndex=result.index;
        return result.commands;
      },
      () => selected({ kind: "action", id: routeId, nodeId, index: actionIndex }),
      placement?(layout,result)=>placeInsertedAction(layout,result.document.scenes.find(s=>s.scene_id===sceneId)!,routeId,placement.edgeId,insertion!.index,insertion!.positions,oldCount):undefined,
    );
  }
  function workspaceActionFrames(){
    const doc=current.current,source=doc?.document.scenes.find(s=>s.scene_id===sceneId);
    return doc&&source?flowWorkspaceFrames(doc,behaviorScene(workspaceScene(source,journal.current.layout.logicWorkspaces?.[sceneId],doc.document.project.flowchart_definitions)),journal.current.layout):[];
  }
  function stageActionAt(layout:Layout,id:string,center:{x:number;y:number},preferred?:string){
    const action=layout.logicWorkspaces![sceneId].actions![id],placed=positionStagedAction(action,center,workspaceActionFrames(),preferred);
    layout.logicWorkspaces![sceneId].actions![id]=placed;
    if(placed.flowId){
      const owner=layout.logicLayers?.[sceneId]?.placementMachines?.['f:'+placed.flowId];
      if(owner)return placeOnLogicLayer(layout,sceneId,'a:'+id,layout.logicLayers?.[sceneId]?.placements?.['f:'+placed.flowId]??machineLayer(owner),owner);
    }
    return layout;
  }
  function changeWorkspaceAction(id:string,value?:Record<string,unknown>|null,position?:{x:number;y:number}){
    const next=cloneLayout(journal.current.layout),action=next.logicWorkspaces?.[sceneId]?.actions?.[id];if(!action)return;
    if(value===null){delete next.logicWorkspaces![sceneId].actions![id];delete next.logicLayers?.[sceneId]?.placements?.['a:'+id];delete next.logicLayers?.[sceneId]?.placementMachines?.['a:'+id];}else{if(value)action.value=structuredClone(value);if(position)action.position={...position};}
    if(sameLayout(next,journal.current.layout)){publishLayout();return;}journal.current.record('layout',next);publishLayout();setStatus('Action edited · not saved');
  }
  function placeWorkspaceAction(point:{x:number;y:number},context?:'typed_callable_flow',machine?:string,flowId?:string){
    const parent=flowAtPoint(workspaceActionFrames(),point,flowId),owner=parent?journal.current.layout.logicLayers?.[sceneId]?.placementMachines?.['f:'+parent.id]??machine??contextMachine:machine??contextMachine;
    if(!owner){setStatus('Choose a machine before placing unfinished logic, or place it inside a machine box.');return;}
    const placed=placeStagedAction(journal.current.layout,sceneId,point,context?{kind:'unconfigured'}:undefined);
    const next=stageActionAt(placeOnLogicLayer(placed.layout,sceneId,'a:'+placed.id,machineLayer(owner),owner),placed.id,point,parent?.id);
    journal.current.record('layout',next);publishLayout();selected({kind:'stagedAction',id:placed.id});
  }
  async function dropWorkspaceAction(id:string,point:{x:number;y:number},target?:ActionTarget){
    if(!target){const next=cloneLayout(journal.current.layout),draft=next.logicWorkspaces?.[sceneId]?.actions?.[id];if(!draft)return;const view=stagedActionView(draft,workspaceActionFrames());journal.current.record('layout',stageActionAt(next,id,{x:point.x+15*view.scale,y:point.y+15*view.scale}));publishLayout();setStatus('Action moved · not saved');return;}
    let insertion:ReturnType<typeof insertStagedAction>|undefined;
    await edit((s,d)=>{const value=journal.current.layout.logicWorkspaces?.[sceneId]?.actions?.[id]?.value;if(!value)throw Error('This staged action no longer exists.');insertion=insertStagedAction(s,journal.current.layout,target,value,undefined,d);return insertion.commands;},()=>{if(insertion)selected(insertion.selection);},(l,result)=>{const next=cloneLayout(l);delete next.logicWorkspaces?.[sceneId]?.actions?.[id];return insertion!.layout(next,result);});publishLayout();
  }
  async function dropAttachedAction(origin:ActionOrigin,point:{x:number;y:number},target?:ActionTarget){
    let insertion:ReturnType<typeof insertStagedAction>|undefined,draftId='',detached:Record<string,unknown>={},beforeRemoval:Scene|undefined;
    await edit((s,d)=>{const route=s.machine_logic.routes.find(r=>r.route_id===origin.routeId),action=route&&moveActions(route).find(a=>a.nodeId===origin.nodeId&&a.index===origin.index)?.action;if(!action)throw Error('This action no longer exists.');detached=structuredClone(action);beforeRemoval=s;if(target){insertion=insertStagedAction(s,journal.current.layout,target,action,origin,d);return insertion.commands;}return removeMoveAction(s,origin.routeId,origin.nodeId,origin.index);},()=>{if(insertion)selected(insertion.selection);else selected({kind:'stagedAction',id:draftId});},(l,result)=>{if(insertion)return insertion.layout(l,result);const placed=placeStagedAction(removeActionPlacement(l,beforeRemoval!,origin),sceneId,{x:point.x-15,y:point.y-15},detached);draftId=placed.id;const owner=beforeRemoval!.machine_logic.routes.find(r=>r.route_id===origin.routeId)?.machine_ref;const owned=owner?placeOnLogicLayer(placed.layout,sceneId,'a:'+placed.id,machineLayer(owner),owner):placed.layout;return stageActionAt(owned,placed.id,point);});publishLayout();
  }
  async function dropFlowAction(alias:string,nodeId:string,point:{x:number;y:number},target?:ActionTarget){
    if(target?.flow?.alias===alias&&current.current){const source=current.current.document.scenes.find(s=>s.scene_id===sceneId),view=source&&behaviorScene(workspaceScene(source,journal.current.layout.logicWorkspaces?.[sceneId],current.current.document.project.flowchart_definitions)),def=view&&definitionFor(current.current,view,alias);if(def&&sameFlowActionSlot(def,nodeId,target.flow.source,target.flow.port)){move('flow',alias+'.node.'+nodeId,{x:target.flow.point.x-20,y:target.flow.point.y-24});return;}}
    let insertion:ReturnType<typeof insertStagedAction>|undefined,draftId='',value:Record<string,unknown>={};
    await edit((s,d)=>{const definition=definitionFor(d,s,alias);if(!definition)throw Error('This flowchart no longer exists.');const actions=flowActions(definition,nodeId,s);if(actions.length!==1)throw Error('This node contains several actions. Separate its actions before moving it to the workspace.');value=resolveFlowAction(actions[0],definition,s);delete value.node_id;delete value.next;const removed=updateFlowDefinition(s,alias,removeFlowNode(definition,nodeId)),view=editWorkspaceView(s,removed).scene;if(target){insertion=insertStagedAction(view,journal.current.layout,target,value,undefined,d);return [...removed,...insertion.commands];}return removed;},()=>{if(insertion)selected(insertion.selection);else selected({kind:'stagedAction',id:draftId});},(l,result)=>{if(insertion)return insertion.layout(l,result);const placed=placeStagedAction(l,sceneId,point,value);draftId=placed.id;const owner=l.logicLayers?.[sceneId]?.placementMachines?.['f:'+alias],owned=owner?placeOnLogicLayer(placed.layout,sceneId,'a:'+placed.id,l.logicLayers?.[sceneId]?.placements?.['f:'+alias]??machineLayer(owner),owner):placed.layout;return stageActionAt(owned,placed.id,point,alias);});publishLayout();
  }

  function adopt(result: DocumentResult, opened = false, commands?:Command[]) {
    if(opened){entryThumbnails.reset();overviewView.current=undefined;}
    else if(result.project_revision!==current.current?.project_revision)entryThumbnails.changed(result.document.scenes.map(s=>s.scene_id),commands,result.document,current.current?.document);
    const trace=diagnostics.begin('ui.stateScheduled',{revision:result.project_revision});trace.start();
    sessionEvent({ type: opened ? "loaded" : "updated", document: result });
    setUnsaved(result.dirty || nameDirty.current || journal.current.dirty);
    trace.finish();
  }
  const perform = useCallback(
    (work: (trace:TraceMeta) => Promise<void>, quiet = false, requiresProject = true, routineEdit = false) => {
      const trace=diagnostics.begin(quiet?'ui.preview':routineEdit?'ui.edit':'ui.operation',{revision:current.current?.project_revision});
      const generation = sessionGeneration.current;
      if (!quiet) {
        if(routineEdit)setUpdating(count=>count+1);
        else {pending.current++;setBusy(true);}
        setError("");
      }
      const job = queue.current
        .then(() => {
          // An operation queued for a lost/replaced project must never run against
          // a different project, or resurrect the old document in the interface.
          if (
            requiresProject &&
            !canRunProjectOperation(
              sessionRef.current,
              generation,
              sessionGeneration.current,
            )
          )
            {trace.finish('cancelled');return;}
          trace.start();return work({parentId:trace.id});
        })
        .catch(async (cause) => {
          const failure = operationError(cause);
          trace.finish('error',cause instanceof PublicError?cause.code:'CLIENT_ERROR');
          const operationId=cause instanceof PublicError?cause.operationId:undefined;
          setError(`${failure.message} · Operation ${operationId??trace.id}`);
          setShowProblems(failure.showProblems);
          if (failure.sessionLost || sessionRef.current.phase === "loading") {
            sessionEvent({
              type: "lost",
              reason: failure.backendUnavailable
                ? "The browser backend stopped. Refresh this page, then reopen a saved project. Unsaved backend edits are no longer available."
                : failure.sessionLost
                  ? "The backend no longer has this project loaded. Reopen a saved copy to continue. Unsaved backend edits cannot be recovered from the displayed document."
                  : "The project could not be opened. Studio cannot confirm which project is loaded, so editing is unavailable. Choose a saved project or create a new one.",
            });
            running.current = false;
            setRunning(false);
            setPreview(null);
            if (failure.backendUnavailable) setReady(false);
            setStatus(
              failure.backendUnavailable
                ? "Backend unavailable · refresh and reopen"
                : "No editable project · reopen a saved project",
            );
          }
          if (host.current?.snapshot) {
            running.current = false;
            setRunning(false);
            let reason = cause instanceof Error ? cause.message : String(cause);
            try {
              await host.current.stop();
            } catch (stopError) {
              reason += ` · Could not finish stopping: ${String(stopError)}`;
            }
            setPreviewStatus({
              mode: "error",
              reason: `Preview stopped: ${reason}`,
            });
            setProjectPaneVisible(true);
            setEmulatorVisible(true);
          }
        })
        .finally(() => {
          trace.finish();
          if (!quiet) {
            if(routineEdit)setUpdating(count=>count-1);
            else {pending.current--;setBusy(pending.current > 0);}
          }
        });
      queue.current = job;
      return job;
    },
    [],
  );
  useEffect(() => {
    let live = true;
    let failed = false;
    let detachFailure: (() => void) | undefined;
    // Rebinding the interface must not replace its live authoring session.
    const initialize = async () => {
      const session = getBrowserSession();
      runtime.current = session.runtime;
      host.current = session.preview;
      detachFailure = session.runtime.onFailure((cause) => {
        if (!live) return;
        failed = true;
        setReady(false);
        running.current = false;
        setRunning(false);
        setPreview(null);
        sessionEvent({
          type: "lost",
          reason:
            "The browser backend stopped. Refresh this page, then reopen a saved project. Unsaved backend edits are no longer available.",
        });
        setError(cause.message);
        setStatus("Backend unavailable · refresh and reopen");
        void session.preview.stop().catch(() => undefined);
      });
      const hello=await session.ready as {authoring_foundation?:{scene_lifecycle?:{commands?:string[];undo_redo?:boolean}}};
      if(live)setBackgroundAllowed(backgroundAuthoringAllowed(hello));
      if(live)setSceneDeletionAllowed(hello.authoring_foundation?.scene_lifecycle?.commands?.includes('scene.delete')===true&&hello.authoring_foundation.scene_lifecycle.undo_redo===true);
    };
    initialize()
      .then(() => {
        if (live && !failed) {
          setReady(true);
          setStatus((previous) =>
            previous === "Loading browser runtime…"
              ? "Backend ready · create or open a project"
              : previous,
          );
        }
      })
      .catch((e) => {
        if (live) setError(String(e));
      });
    savedProjects()
      .then(setRecent)
      .catch((e) =>
        setError(
          `Browser storage unavailable: ${e.message}. You can still download projects.`,
        ),
      );
    return () => {
      live = false;
      detachFailure?.();
      // The browser releases the dedicated worker when this page is destroyed.
      // React cleanup also runs during hot reload, so it must not close it.
    };
  }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved && current.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  function requestPreviewStop() {
    host.current?.silence();
    running.current=false;setRunning(false);
    void perform(()=>stop());
  }
  async function stop(reason = "Stopped by you.") {
    const hadPreview = !!host.current?.snapshot;
    running.current = false;
    setRunning(false);
    try {
      await host.current?.stop();
    } catch (error) {
      setPreviewStatus({
        mode: "error",
        reason: `Preview stop failed: ${String(error)}`,
      });
      throw error;
    }
    if (hadPreview) {
      setPreview(null);
      setPreviewStatus({ mode: "stopped", reason });
      setStatus(`Preview stopped · ${reason}`);
    }
  }
  useEffect(() => {
    const blur = () => releasePreviewInputs();
    const hidden = () => {
      if (document.hidden) blur();
    };
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [perform]);
  function releasePreviewInputs() {
    const consumer = host.current;
    if(consumer?.debugging){consumer.cancelDebugInput();return;}
    if (!consumer?.held.size) return;
    consumer.held.clear();
    if (!running.current) return;
    void perform(async () => {
      if (running.current && host.current === consumer)
        setPreview(await consumer.synchronizeInputs());
    }, true);
  }
  const debugWaiting=!!preview?.debugger&&!!host.current?.debugWaiting;
  useEffect(() => {
    if (!isRunning&&!debugWaiting) return;
    if(debugWaiting)lastTick.current=performance.now();
    let cancelled = false,
      timer: ReturnType<typeof setTimeout>;
    let timerPending=false;
    const schedule = () => {
      timerPending=true;diagnostics.adjustGauge('preview.timers',1);
      timer = setTimeout(
        () => {
          timerPending=false;diagnostics.adjustGauge('preview.timers',-1);
          void perform(async (trace) => {
            if (cancelled || (!running.current&&!host.current?.debugWaiting)) return;
            const now = performance.now();
            const snapshot=await (running.current?host.current!.advance(now-lastTick.current,trace):host.current!.advanceDebugWait(now-lastTick.current));
            setPreview(snapshot);
            if(snapshot?.debugger?.next){setPreviewStatus({mode:'paused',reason:'Paused at next trigger'});if(snapshot.scene?.scene_id)setSceneId(snapshot.scene.scene_id);switchWorkspace('logic');}
            lastTick.current = now;
            if (!cancelled && (running.current||host.current?.debugWaiting)) schedule();
          }, true);
        },
        Math.max(
          16,
          (host.current?.snapshot?.next_update_ms ?? 250) -
            (performance.now() - lastTick.current),
        ),
      );
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if(timerPending)diagnostics.adjustGauge('preview.timers',-1);
    };
  }, [isRunning, debugWaiting, perform]);
  const displayDoc=useMemo(()=>doc?behaviorDocument(workspaceDocument(doc,layout.logicWorkspaces)):null,[doc,layout.logicWorkspaces]);
  const rawScene =
    doc?.document.scenes.find((s) => s.scene_id === sceneId) ??
    doc?.document.scenes[0];
  const scene = useMemo(()=>{const shown=displayDoc?.document.scenes.find(s=>s.scene_id===rawScene?.scene_id);return shown?withTransitionJoins(withActionDrafts(shown,layout),layout):undefined;},[displayDoc,rawScene?.scene_id,layout]);
  const requestedMachine=machineFocus[sceneId]??'*';
  const focusedMachine=requestedMachine==='*'||scene?.machine_logic.machines.some(m=>m.machine_id===requestedMachine)?requestedMachine:'*';
  const selectedMachine=scene?(selection.kind==='machine'||selection.kind==='entry'?selection.id:(selection.kind==='route'||selection.kind==='action')?scene.machine_logic.routes.find(r=>r.route_id===selection.id)?.machine_ref:stateMachine(scene,selection.stateId??selection.id,layout))??'':'';
  const placementKey=selection.kind==='stagedAction'?'a:'+selection.id:selection.kind==='flow'?'f:'+selection.id:selection.kind==='sceneExit'&&layout.goToDrafts?.[sceneId]?.[selection.id]?'x:'+selection.id:'';
  const placementOwner=placementKey?layout.logicLayers?.[sceneId]?.placementMachines?.[placementKey]:undefined;
  const flowOwner=selection.kind==='flow'&&scene?flowHierarchy(doc!,scene,layout).find(f=>f.id===selection.id)?.machineIds:undefined;
  const contextMachine=focusedMachine==='*'?(placementOwner??(flowOwner?.length===1?flowOwner[0]:selectedMachine)):focusedMachine;
  const layerSettings={...layersFor(layout,sceneId),layers:scene?machineLayersFor(layout,scene,contextMachine):layersFor(layout,sceneId).layers};
  const machineLayer=(id:string)=>{const rows=scene?machineLayersFor(layout,scene,id):[];const saved=activeLogicLayers[sceneId+':'+id];return rows.some(l=>l.id===saved)?saved:'base';};
  const activeLogicLayer=machineLayer(contextMachine);
  function chooseMachineLayer(machine:string,id:string,preserveView=false){if(!preserveView)setMachineFocus(v=>({...v,[sceneId]:machine||'*'}));setActiveLogicLayers(v=>({...v,[sceneId+':'+machine]:id}));}

  function selectLogicLayer(id:string){setActiveLogicLayers(v=>({...v,[sceneId+':'+contextMachine]:id}));}
  const executionLayerRoute=preview?.debugger?.next?.route_id;
  useEffect(()=>{if(!followLogicLayer||!executionLayerRoute||!preview?.scene?.scene_id)return;setMachineFocus(v=>({...v,[preview.scene!.scene_id]:'*'}));const next=preview.debugger!.next!,id=next.behavior_id?behaviorKey(next.behavior_id,executionLayerRoute):executionLayerRoute;setActiveLogicLayers(v=>{const s=scene?.scene_id===preview.scene!.scene_id?scene:undefined,r=s?.machine_logic.routes.find(r=>r.route_id===id),input=s?.input_actions.find(i=>i.action_id===r?.event_ref);const visible=s&&input?r!.from_states.flatMap(state=>inputLayers(s,journal.current.layout,state,input.logical_source+':'+(input.event_kind??'press'))):[];const key=preview.scene!.scene_id+':'+(r?.machine_ref??'');return {...v,[key]:visible.includes(v[key])?v[key]:visible[0]??routeLayer(journal.current.layout,preview.scene!.scene_id,id)};});},[executionLayerRoute,preview?.scene?.scene_id,preview?.debugger?.next?.behavior_id,followLogicLayer]);

  function triggerPicks(value:Selection):TriggerPick[]{
    if(value.kind==='triggers')return value.triggers??[];
    if(value.kind==='inputControl'&&value.nodeId)return [{stateId:value.id,routeId:value.nodeId}];
    if(value.kind==='route'&&!value.edgeId){const route=scene?.machine_logic.routes.find(r=>r.route_id===value.id);if(route)return [{stateId:value.stateId??route.from_states[0]??'',routeId:value.id}];}
    return [];
  }
  function selected(s: Selection,additive=false) {
    diagnostics.count('view.selections');
    if(s.kind === "map") setSelectedMap(s.id);
    sessionEvent({ type: "return" });
    setFocusConnection(null);
    setTool("select");
    setPlacementTool("select");
    const picked=triggerPicks(s)[0];
    if(picked&&(additive||multiSelectTriggers))setSelection(previous=>{
      const picks=toggleTriggerPick(triggerPicks(previous),picked);
      return picks.length?{kind:'triggers',id:sceneId,triggers:picks}:{kind:'scene',id:sceneId};
    });
    else {setSelection(s);if(!picked)setMultiSelectTriggers(false);}
    setTriggerState(null);
    setInspector(true);
  }
  function edit(
    build: (scene: Scene, document: DocumentResult) => Command[],
    after?: (result:DocumentResult) => void,
    layoutChange?: (layout: Layout, result: DocumentResult) => Layout,
  ) {
    return perform(async (trace) => {
      const document = current.current!;
      if (document.document.project.execution_semantics !== "terminal_order_v1")
        throw Error(
          "This first browser editor preserves older projects without editing them.",
        );
      const source = document.document.scenes.find(
        (s) => s.scene_id === sceneId,
      );
      if(!source)throw Error('Choose or create a Scene before editing its logic.');
      const latest=workspaceScene(source,journal.current.layout.logicWorkspaces?.[source.scene_id],document.document.project.flowchart_definitions);
      const joinView=withTransitionJoins(withActionDrafts(behaviorScene(latest),journal.current.layout),journal.current.layout);
      const joined=prepareTransitionJoins(joinView,journal.current.layout,build(joinView,workspaceDocument(document,journal.current.layout.logicWorkspaces)));
      const drafted=extractActionDrafts(latest,joined.commands,joined.layout);
      const naming=synchronizeObjectNames(document,cleanUnusedCells(document,latest,translateBehaviorCommands(latest,drafted.commands)),drafted.layout.objectNameModes);
      const workspacePlan=planWorkspaceEdit(source,journal.current.layout.logicWorkspaces?.[source.scene_id],cleanFlowEndpointCommands(naming.commands));
      const retainedMap=workspacePlan.workspace.detachedMapBinding;
      if(workspacePlan.workspace.detachedMapLogic&&retainedMap&&!mapLogicReferences({...workspacePlan.scene,world:{...workspacePlan.scene.world as object,map:retainedMap}},document).length){
        workspacePlan.commands.push({kind:'scene.machines.set',scene_id:source.scene_id,machine_logic:workspacePlan.workspace.detachedMapLogic});
        delete workspacePlan.workspace.detachedMapLogic;delete workspacePlan.workspace.detachedMapBinding;
      }
      const workspaceEdit=prepareWorkspaceBindings(source,document,workspacePlan);
      drafted.layout={...drafted.layout,objectNameModes:naming.modes};
      (drafted.layout.logicWorkspaces??={})[source.scene_id]=workspaceEdit.workspace;
      const detached=stageDetachedGoTos(source,workspaceEdit.scene,drafted.layout);
      const commands=[...workspaceEdit.commands,...detached.commands];
      const visual=commands.length>0&&commands.every(c=>c.kind==="object.set_defaults"&&Object.keys(c.properties as object).every(k=>k==="visible"||k==="inverted"));
      let result=document,steps=0,nextLayout=detached.layout;const allCommands:Command[]=[],promoted:Record<string,string>={};
      const submit=async (batch:Command[])=>{
        if(!batch.length)return;
        if(!steps&&!visual)await stop("Stopped because gameplay logic changed. Run starts the updated version.");
        batch=captureMovementCommands(result,batch);
        const params={project_revision:result.project_revision,commands:batch};
        const updated=visual?await host.current!.applyVisualEdit("project.apply_commands",params,trace):await runtime.current!.rpc<DocumentResult>("project.apply_commands",params,trace);
        if(updated.project_revision!==result.project_revision)steps++;result=updated;allCommands.push(...batch);
      };
      try{
        await submit(commands);
        if(steps&&joined.layout!==journal.current.layout){const published=withActionDrafts(behaviorScene(workspaceScene(result.document.scenes.find(s=>s.scene_id===sceneId)!,nextLayout.logicWorkspaces?.[sceneId],result.document.project.flowchart_definitions)),nextLayout);nextLayout=recordTransitionJoinPublication(published,nextLayout,drafted.actionRemap);}
        if(layoutChange){const shown=workspaceDocument(result,nextLayout.logicWorkspaces);nextLayout=layoutChange(nextLayout,{...shown,document:{...shown.document,scenes:shown.document.scenes.map(s=>withTransitionJoins(s,nextLayout))}});}
        let ready=readyGoToDrafts(result.document.scenes.find(s=>s.scene_id===source.scene_id)!,nextLayout);
        while(ready.length){
          const [id,draft]=ready[0],beforeScene=result.document.scenes.find(s=>s.scene_id===source.scene_id)!,ids=new Set(sceneExits(beforeScene).map(e=>e.scene_exit_id));
          await submit([createSceneExit(result,source.scene_id,draft.target!,draft.name)]);
          const live=result.document.scenes.find(s=>s.scene_id===source.scene_id)!,exit=sceneExits(live).find(e=>!ids.has(e.scene_exit_id));if(!exit)throw Error('Exit creation did not return an identity.');
          const promotion=promoteGoToDraft(live,nextLayout,id,draft,exit.scene_exit_id);await submit(promotion.commands);nextLayout=promotion.layout;promoted[id]=exit.scene_exit_id;
          ready=readyGoToDrafts(result.document.scenes.find(s=>s.scene_id===source.scene_id)!,nextLayout);
        }
        nextLayout=pruneLayout(deriveGoToOwners(result,nextLayout),result,document);
        {
          const before=new Set(behaviorScene(latest).machine_logic.routes.map(r=>r.route_id));
          const after=behaviorScene(workspaceScene(result.document.scenes.find(s=>s.scene_id===source.scene_id)!,nextLayout.logicWorkspaces?.[source.scene_id],result.document.project.flowchart_definitions));
          for(const r of after.machine_logic.routes)if(!before.has(r.route_id))nextLayout=moveTriggerLayer(nextLayout,source.scene_id,r.route_id,machineLayer(r.machine_ref==='studio.workspace'?stateMachine(after,r.from_states[0],nextLayout):r.machine_ref),after);
          const previousFlows=new Set(flowPlacements(behaviorScene(latest)).map(f=>f.flowchart_id));
          for(const f of flowPlacements(after))if(!previousFlows.has(f.flowchart_id)&&!nextLayout.logicLayers?.[source.scene_id]?.placementMachines?.['f:'+f.flowchart_id]){if(!contextMachine)throw Error('Choose a machine before creating unfinished logic.');nextLayout=placeOnLogicLayer(nextLayout,source.scene_id,'f:'+f.flowchart_id,activeLogicLayer,contextMachine);}
          for(const id of Object.keys(nextLayout.logicWorkspaces?.[source.scene_id]?.actions??{}))if(!journal.current.layout.logicWorkspaces?.[source.scene_id]?.actions?.[id]){if(!contextMachine)throw Error('Choose a machine before detaching unfinished logic.');nextLayout=placeOnLogicLayer(nextLayout,source.scene_id,'a:'+id,activeLogicLayer,contextMachine);}
        }
      }catch(cause){
        if(steps){
          try{for(let i=0;i<steps;i++)result=await runtime.current!.rpc<DocumentResult>('project.undo',{project_revision:result.project_revision},trace);adopt(result);}
          catch(rollback){journal.current.record('backend',pruneLayout(nextLayout,result,document),false,steps);adopt(result,false,allCommands);publishLayout();throw Error(`The edit failed and rollback could not finish: ${(rollback as Error).message}`);}
        }
        throw cause;
      }
      if(visual)finishVisualEdit(result);
      journal.current.record(steps?'backend':'layout',nextLayout,visual,steps||1);
      if(steps)adopt(result,false,allCommands);
      publishLayout();
      after?.(result);
      setSelection(previous=>previous.kind==='sceneExit'&&promoted[previous.id]?{...previous,id:promoted[previous.id]}:previous);
      setSelection(previous=>{if(previous.kind!=='action')return previous;const moved=drafted.actionRemap[previous.id+':'+previous.nodeId+':'+previous.index];return moved?{...previous,...moved}:previous;});
      setStatus("Edited · not saved");
    }, false, true, true);
  }
  const commitMap: MapCommit = async (build, layoutChange) => {
    let success = false;
    await perform(async (trace) => {
      const document = current.current!;
      const commands = await build(document);
      if(!commands.length) { success=true; return; }
      if(new TextEncoder().encode(JSON.stringify({project_revision:document.project_revision,commands})).length+256>1048576)
        throw Error("This map edit is too large. Edit a smaller region.");
      await stop("Stopped because map artwork changed. Run starts the updated version.");
      const result = await runtime.current!.rpc<DocumentResult>("project.apply_commands", {project_revision:document.project_revision,commands},trace);
      const next = layoutChange ? layoutChange(journal.current.layout,result) : journal.current.layout;
      if(result.project_revision!==document.project_revision)journal.current.record("backend",next);
      adopt(result,false,commands);publishLayout();setStatus("Map edited · not saved");success=true;
    }, false, true, true);
    return success;
  };
  function configureFlowCheck(alias:string, draft:FlowCheckDraft) {
    const change=(l:Layout)=>{const next=cloneLayout(l);const target=next.scenes[sceneId]??={machines:{},states:{}};(target.flowChecks??={})[alias]=draft;return next;};
    if(scene&&uses(scene,alias).length&&draft.entityId){
      edit(s=>bindGridCheck(s,alias,draft.entityId!,draft.direction,draft.includeObjects),undefined,change);
    }else{
      journal.current.record("layout",change(journal.current.layout));publishLayout();setStatus("Check edited · not saved");
    }
  }
  function renameMap(id:string,name:string) {
    journal.current.record("layout",{...journal.current.layout,mapNames:{...journal.current.layout.mapNames,[id]:name}});
    publishLayout();setStatus("Map renamed · not saved");
  }
  function updateGoToDraft(sceneId:string,id:string,name?:string,point?:{x:number;y:number},machineId?:string){
    if(name===undefined&&!point){
      void edit(s=>{const staged=structuredClone(s),commands:Command[]=[];for(const route of staged.machine_logic.routes)for(const node of [...route.response?.nodes??[]])if(node.scene_exit_ref===id){const command=disconnectSceneEnding(staged,route.route_id,node.node_id);commands.push(command);staged.machine_logic.routes=staged.machine_logic.routes.map(r=>r.route_id===route.route_id?command.route as typeof r:r);}return commands;},undefined,l=>{const next=cloneLayout(l);delete next.goToDrafts?.[sceneId]?.[id];return next;});return;
    }
    const next=cloneLayout(journal.current.layout);const rows=(next.goToDrafts??={})[sceneId]??={};
    if(name===undefined&&!point)delete rows[id];else rows[id]={...rows[id],name:name??rows[id]?.name??'Go to Scene',position:point??rows[id]?.position??{x:0,y:0},...(machineId?{machineId}:{})};
    journal.current.record('layout',machineId?placeOnLogicLayer(next,sceneId,'x:'+id,machineLayer(machineId),machineId):next);publishLayout();setStatus('Go to Scene edited · not saved');
  }
  function placeGoToDraft(point:{x:number;y:number},machineId?:string){
    const owner=machineId??contextMachine;if(!owner){setStatus('Choose a machine before placing Go to Scene.');return;}
    const rows=journal.current.layout.goToDrafts?.[sceneId]??{};let n=1;while(rows['draft_goto_'+n]||sceneExits(current.current!.document.scenes.find(s=>s.scene_id===sceneId)!).some(e=>e.scene_exit_id==='draft_goto_'+n))n++;
    const id='draft_goto_'+n;updateGoToDraft(sceneId,id,exitDraft.name.trim()||'Go to Scene',point,owner);setTool('select');selected({kind:'sceneExit',id});
  }
  function configureGoToDraft(source:string,id:string,target:string){
    if(source!==sceneId)return;
    void edit(()=>[],undefined,l=>{const next=cloneLayout(l),draft=next.goToDrafts?.[source]?.[id];if(draft)draft.target=target;return next;});
  }
  function renameExit(sceneId:string,id:string,name:string){
    const next=cloneLayout(journal.current.layout);next.sceneExitNames=namedExit(next.sceneExitNames??{},sceneId,id,name);
    journal.current.record('layout',next);publishLayout();setStatus('Exit renamed · not saved');
  }
  function selectSceneStart(sceneId:string,id:string){setSceneId(sceneId);switchWorkspace('logic');selected({kind:'entry',id});}
  function setSceneGameBackground(id:string,mode:BackgroundMode){
    const source=current.current!.document.scenes.find(s=>s.scene_id===id)!;
    const shown=workspaceScene(source,journal.current.layout.logicWorkspaces?.[id],current.current!.document.project.flowchart_definitions);
    const retain=mode!=='map'&&!!mapBinding(shown)&&mapLogicReferences(shown,current.current!).length>0;
    const commands=changeSceneBackground(source,mode);
    if(retain)commands.unshift({kind:'scene.machines.set',scene_id:id,machine_logic:emptySceneLogic()});
    void editProject(commands,undefined,retain?()=>{
      const next=cloneLayout(journal.current.layout),workspaces=next.logicWorkspaces??={};
      workspaces[id]={...(workspaces[id]??emptyWorkspace()),detachedMapLogic:structuredClone(shown.machine_logic),detachedMapBinding:structuredClone(mapBinding(shown)!)};
      return next;
    }:undefined);
  }
  function attachSceneMap(sceneId:string,assetId?:string) {
    let createdId='';
    void commitMap(d=>{
      const source=d.document.scenes.find(s=>s.scene_id===sceneId)!,retained=journal.current.layout.logicWorkspaces?.[sceneId]?.detachedMapBinding;
      const target=retained?{...source,world:{...source.world as object,map:retained}}:source;
      if(assetId===undefined){if(mapBinding(source))return [];const created=defaultSceneMap(d,target);createdId=created.id;return [...created.commands,...(journal.current.layout.logicWorkspaces?.[sceneId]?.detachedMapLogic?[{kind:'scene.machines.set',scene_id:sceneId,machine_logic:journal.current.layout.logicWorkspaces[sceneId].detachedMapLogic}]:[])];}
      if(!assetId)return [{kind:"scene.map.detach",scene_id:sceneId}];
      const asset=d.document.map_assets?.find(m=>m.asset_id===assetId);
      if(!asset)throw Error("Choose an existing map.");return [attachMap(target,asset),{kind:'scene.background.set',scene_id:sceneId,mode:'map'},...(journal.current.layout.logicWorkspaces?.[sceneId]?.detachedMapLogic?[{kind:'scene.machines.set',scene_id:sceneId,machine_logic:journal.current.layout.logicWorkspaces[sceneId].detachedMapLogic}]:[])];
    },l=>{const next=cloneLayout(l);if(assetId!==''&&next.logicWorkspaces?.[sceneId]){delete next.logicWorkspaces[sceneId].detachedMapLogic;delete next.logicWorkspaces[sceneId].detachedMapBinding;}if(createdId)next.mapNames={...next.mapNames,[createdId]:(current.current!.document.scenes.find(s=>s.scene_id===sceneId)?.display_name??'Scene')+' map'};return next;});
  }
  function editAssets(input:Command[]|((document:DocumentResult)=>Command[]),after?:(result:DocumentResult)=>void,changeLayout?:(result:DocumentResult)=>Layout){
    return perform(async trace=>{
      const before=current.current!;
      const commands=typeof input==='function'?input(before):input;
      // The runtime decides whether these assets affect the running program.
      const result=await host.current!.applyVisualEdit('project.apply_commands',{project_revision:before.project_revision,commands},trace,true);
      const next=changeLayout?changeLayout(result):pruneLayout(journal.current.layout,result,before);
      journal.current.record('backend',next,true,1,undefined,true);
      finishVisualEdit(result);adopt(result,false,commands);publishLayout();after?.(result);
      setStatus('Assets edited · not saved');
    },false,true,true);
  }
  function editProject(input:Command[]|((document:DocumentResult)=>Command[]),after?:(result:DocumentResult)=>void,changeLayout?:(result:DocumentResult)=>Layout,initializeScene=false,followUp?:(result:DocumentResult)=>Command[]){
    return perform(async trace=>{
      const before=current.current!;
      let commands=typeof input==='function'?input(before):input;
      await stop('Stopped because Scene authoring changed. Run starts the updated version.');
      let result=await runtime.current!.rpc<DocumentResult>('project.apply_commands',{project_revision:before.project_revision,commands},trace);
      let machine:Command[]|undefined;
      if(initializeScene||followUp){
        try{machine=initializeScene?newSceneFoundation(addedScene(before,result)):followUp?.(result);if(machine?.length){result=await runtime.current!.rpc<DocumentResult>('project.apply_commands',{project_revision:result.project_revision,commands:machine},trace);commands=[...commands,...machine];}}
        catch(cause){
          try{const restored=await runtime.current!.rpc<DocumentResult>('project.undo',{project_revision:result.project_revision},trace);adopt(restored);publishLayout();}
          catch(rollback){journal.current.record('backend',pruneLayout(journal.current.layout,result,before));adopt(result,false,commands);publishLayout();throw new Error(`Scene initialization failed and could not be undone: ${(rollback as Error).message}`);}
          throw cause;
        }
      }
      const next=changeLayout?changeLayout(result):pruneLayout(journal.current.layout,result,before);
      journal.current.record('backend',next,false,machine?.length?2:1,commands.find(c=>c.kind==='scene.delete')?.scene_id as string|undefined);adopt(result,false,commands);publishLayout();after?.(result);setStatus(commands.some(c=>c.kind==='scene.delete')?'Scene deleted · Undo is available.':'Scene edited · not saved');
    });
  }
  async function createDestinationScene(name:string){
    const before=current.current!;let id:string|undefined;
    await editProject([{...newSceneCommand(),display_name:name}],result=>{id=addedScene(before,result).scene_id;},undefined,true);
    return id;
  }
  function removeScene(id:string){
    if(!sceneDeletionAllowed)return;
    void editProject([deleteSceneCommand(current.current!,id)],result=>{
      setSceneId('');switchWorkspace('scenes');selected({kind:'scene',id:''});setDestinationTrail(previous=>previous.filter(origin=>origin.sceneId!==id));
    });
  }
  function createScene(point:{x:number;y:number}){
    const before=current.current!;
    void editProject([newSceneCommand()],result=>{const s=addedScene(before,result);setSceneId(s.scene_id);selected({kind:'scene',id:s.scene_id});},result=>{
      const scene=addedScene(before,result),next=pruneLayout(journal.current.layout,result);
      next.sceneOverview??={positions:{},ports:{}};next.sceneOverview.positions[scene.scene_id]=point;return next;
    },true);
  }
  function overviewLayout(field:'positions'|'ports',id:string,point:{x:number;y:number}){
    diagnostics.measure('layout.sceneOverview',()=>{
      const next=cloneLayout(journal.current.layout);next.sceneOverview??={positions:{},ports:{}};next.sceneOverview[field][id]=point;
      journal.current.record('layout',next);publishLayout();setStatus('Layout edited · not saved');
    });
  }
  function move(
    kind: "state" | "machine" | "flow" | "entry" | "sceneExit",
    id: string,
    point: { x: number; y: number },
    origin?: { x: number; y: number },
  ) {
    const document = current.current;
    if (!document) return;
    if(kind==='sceneExit'){
      if(journal.current.layout.goToDrafts?.[sceneId]?.[id]){updateGoToDraft(sceneId,id,undefined,point);return;}
      const scene=document.document.scenes.find(s=>s.scene_id===sceneId);if(!scene||!sceneExits(scene).some(e=>e.scene_exit_id===id))return;
      const next=cloneLayout(journal.current.layout);next.scenes[sceneId]??={machines:{},states:{}};(next.scenes[sceneId].exitNodes??={})[id]=point;journal.current.record('layout',next);publishLayout();setStatus('Layout edited · not saved');return;
    }
    const source = document.document.scenes.find((s) => s.scene_id === sceneId);
    const target = source ? behaviorScene(workspaceScene(source,journal.current.layout.logicWorkspaces?.[source.scene_id],document.document.project.flowchart_definitions)) : undefined;
    if (!target) return;
    if (
      kind === "machine" || kind === "entry"
        ? !target.machine_logic.machines.some((m) => m.machine_id === id)
        : kind === "flow"
          ? !target.machine_logic.routes.some(r=>r.route_id===id&&!!behaviorSelection(target,id)) && !flowPlacements(target).some(
              (l) => l.flowchart_id === id || id === l.flowchart_id + ".size" || id.startsWith(l.flowchart_id + ".node.") || id.startsWith(l.flowchart_id + ".socket.") || id.startsWith(l.flowchart_id + ".label."),
            )
          : !target.states.some((s) => s.state_id === id)
    )
      return;
    diagnostics.measure('layout.move',()=>{journal.current.record(
      "layout",
      moveItem(
        journal.current.layout,
        behaviorDocument(document),
        target,
        kind,
        id,
        point,
        origin,
      ),
    );
    publishLayout();
    setStatus("Layout edited · not saved");
    },{revision:document.project_revision,path:`scenes[${sceneId}]`});
  }
  function replace(action: () => void) {
    if (current.current && unsaved) setReplacement(() => action);
    else action();
  }
  function chooseProject() {
    if (!current.current) return;
    releasePreviewInputs();
    setShowProblems(false);
    sessionEvent({ type: "choose" });
  }
  function newProject() {
    replace(
      () =>
        void perform(
          async () => {
            await stop();
            setPreview(null);
            setPreviewStatus({ mode: "idle", reason: "" });
            const allocated =
              await runtime.current!.transport("project.allocate");
            sessionEvent({ type: "loading", label: "Creating project…" });
            let created = await runtime.current!.rpc<DocumentResult>(
              "project.create",
              {
                path: allocated.root,
                execution_semantics: "terminal_order_v1",
              },
            );
            created=await runtime.current!.rpc<DocumentResult>('project.apply_commands',{project_revision:created.project_revision,commands:created.document.scenes.map(s=>({kind:'scene.set_joystick_profile',scene_id:s.scene_id,joystick_profile:'neutral_gesture_v1'}))});
            setFocusConnection(null);
            mapMemory.current={};setSelectedMap("");
            setRoot(allocated.root);
            setName("Untitled project");
            setPlacementFrame("");
            setPlacementTool("select");
            nameDirty.current = false;
            journal.current.reset(initializeLayout(emptyLayout(), created));
            setActiveLogicLayers({});setMachineFocus({});setLayerPicker(null);setMultiSelectTriggers(false);
            publishLayout();
            adopt(created, true);
            setUnsaved(true);
            setSceneId(created.document.project.entry_scene??'');
            setSelection({
              kind: "scene",
              id: created.document.project.entry_scene??'',
            });
            setTool("select");
            setStatus("New project · not saved");
            setWorkspace('scenes');
          },
          false,
          false,
        ),
    );
  }
  async function openArchive(archive: string, label: string) {
    const unpacked = await unpackArchive(fromBase64(archive));
    await stop();
    setPreview(null);
    setPreviewStatus({ mode: "idle", reason: "" });
    const imported = await runtime.current!.transport("project.import", {
      data_base64: toBase64(unpacked.archive),
    });
    sessionEvent({ type: "loading", label: `Opening ${label}…` });
    let loaded = await runtime.current!.rpc<DocumentResult>("project.load", {
      path: imported.root,
    });
    setFocusConnection(null);
    mapMemory.current={};setSelectedMap("");
    setRoot(imported.root);
    setName(label);
    setPlacementFrame("");
    setPlacementTool("select");
    nameDirty.current = false;
    journal.current.reset(initializeLayout(unpacked.layout, loaded));
    setActiveLogicLayers({});setMachineFocus({});setLayerPicker(null);setMultiSelectTriggers(false);
    const cleanup = loaded.document.scenes.flatMap(repairDisconnectedFlowOutputs);
    if (cleanup.length) {
      loaded = await runtime.current!.rpc<DocumentResult>('project.apply_commands',{
        project_revision:loaded.project_revision, commands:cleanup,
      });
      journal.current.record('backend',journal.current.layout);
    }
    publishLayout();
    adopt(loaded, true);
    setSceneId(loaded.document.project.entry_scene??'');
    setSelection({ kind: "scene", id: loaded.document.project.entry_scene??'' });
    setTool("select");
    setStatus(cleanup.length ? "Opened · obsolete flow endpoints cleaned up · not saved" : "Opened saved project");
    setWorkspace('scenes');
  }
  function exportGame() {
    setBuilding(true);
    void perform(async () => {
      const revision = current.current!.project_revision;
      setBuildFailure(null);
      setStatus("Building game…");
      try {
        if(Object.values(journal.current.layout.logicWorkspaces??{}).some(w=>w.detachedMapLogic))throw Error('A Scene has retained map-dependent logic. Reattach its map or resolve its map references before building.');
        const unattached=Object.values(journal.current.layout.logicWorkspaces??{}).reduce((count,workspace)=>count+Object.keys(workspace.actions??{}).length+Object.values(workspace.flowNodes??{}).reduce((total,flow)=>total+flow.nodes.filter(node=>node.kind==='actions'||node.kind==='send_input').length,0),0);
        if(unattached)throw Error(`${unattached} unattached ${unattached===1?'action is':'actions are'} not part of the game. Connect ${unattached===1?'it':'them'} to a transition or delete ${unattached===1?'it':'them'} before building.`);
        const artifact = await buildGame(runtime.current!, revision);
        downloadGame(artifact.bytes, name);
        setStatus(`Game downloaded · ${artifact.bytes.length.toLocaleString()} bytes · revision ${revision}`);
      } catch (cause) {
        const failure = cause as Error & {details?: {issues?: import("./model").Issue[]}};
        if (operationError(cause).sessionLost || operationError(cause).backendUnavailable) throw cause;
        setBuildFailure({revision, message: failure.message, issues: failure.details?.issues ?? []});
        setShowProblems(true);
        setStatus("Game not built");
      }
    }).finally(() => setBuilding(false));
  }
  function showBuildIssue(issue: import("./model").Issue) {
    if (!doc) return;
    const target = issueTarget(doc, issue);
    if (target) { showConnection(target.sceneId, target.routeId); return; }
    const path = `${issue.path ?? ""} ${issue.message}`;
    const map = doc.document.map_assets?.find(m => path.includes(`[${m.asset_id}]`));
    if(map){ setSelectedMap(map.asset_id); setInspector(true); setShowProblems(false); sessionEvent({type:"return"}); switchWorkspace("map"); selected({kind:"map",id:map.asset_id}); return; }
    const affected = doc.document.scenes.find(s => path.includes(`scenes[${s.scene_id}]`) || path.includes(`scene[${s.scene_id}]`)) ?? (doc.document.scenes.length===1 ? doc.document.scenes[0] : undefined);
    if (!affected) return;
    setSceneId(affected.scene_id); setInspector(true); setShowProblems(false);
    sessionEvent({type:"return"});
    const object = affected.objects?.find(o => path.includes(`objects[${o.object_id}]`));
    const entity = gridEntities(affected).find(o => path.includes(`[${o.entity_id}]`));
    if (entity) { setSelectedMap(mapBinding(affected)?.asset_ref ?? ""); switchWorkspace("map"); selected({kind:"mapObject",id:entity.entity_id}); }
    else if (object) { switchWorkspace("scene"); selected({kind:"object",id:object.object_id}); }
    else { switchWorkspace("logic"); selected({kind:"scene",id:affected.scene_id}); }
  }
  function save(download = false) {
    void perform(async () => {
      const saved = await runtime.current!.rpc<DocumentResult>("project.save", {
        project_revision: current.current!.project_revision,
      });
      const exported = await runtime.current!.transport("project.export", {
        root,
      });
      const savedLayout = cloneLayout(journal.current.layout);
      const withLayout = saveArchive(
        fromBase64(exported.data_base64),
        savedLayout,
      );
      if (download) {
        const blob = new Blob([new Uint8Array(withLayout)], {
            type: "application/zip",
          }),
          url = URL.createObjectURL(blob),
          a = document.createElement("a");
        a.href = url;
        a.download = `${name.replace(/[<>:"/\\|?*]/g, "_") || "Project"}.peepproj.zip`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        await saveProject({
          id: saved.document.project.project_id,
          name,
          archive: toBase64(withLayout),
          savedAt: Date.now(),
        });
        setRecent(await savedProjects());
      }
      nameDirty.current = false;
      journal.current.markSaved(savedLayout);
      adopt(saved);
      setUnsaved(journal.current.dirty);
      setStatus(download ? "Project downloaded" : "Saved in this browser");
    });
  }
  function finishVisualEdit(result:DocumentResult){
    if(result.preview_update==='restart_required'||!host.current!.snapshot){
      running.current=false;setRunning(false);setPreview(null);
      setPreviewStatus({mode:'stopped',reason:visualRestartReason(result.preview_update_reason)});
    } else setPreview(host.current!.snapshot);
  }
  function history(operation: "undo" | "redo") {
    void perform(async () => {
      const step = journal.current.peek(operation);
      if (!step) return;
      if (step.kind === "backend") {
        if(!step.visual)await stop(
          `Stopped for ${operation} of a logic edit. Run starts the restored version.`,
        );
        let result=current.current!;
        for(let i=0;i<(step.backendSteps??1);i++){
          const params={project_revision:result.project_revision};
          result=step.visual?await host.current!.applyVisualEdit(`project.${operation}`,params,{},step.assetEdit===true):await runtime.current!.rpc<DocumentResult>(`project.${operation}`,params);
        }
        if(step.visual)finishVisualEdit(result);
        journal.current.finish(operation);
        adopt(result);
      } else journal.current.finish(operation);
      if(step.deletedScene){
        const id=operation==='undo'?step.deletedScene:'';setSceneId(id);switchWorkspace('scenes');selected({kind:'scene',id});
        setShowProblems(false);
      }else if(selection.kind==='sceneExit'){
        const restored=journal.current.layout,source=current.current!.document.scenes.find(s=>s.scene_id===sceneId);
        const exists=restored.goToDrafts?.[sceneId]?.[selection.id]||source&&sceneExits(source).some(e=>e.scene_exit_id===selection.id);
        if(!exists){
          const previous=operation==='undo'?step.after:step.before;
          const draft=Object.keys(restored.goToDrafts?.[sceneId]??{}).find(id=>!previous.goToDrafts?.[sceneId]?.[id]);
          const configured=Object.keys(restored.scenes[sceneId]?.exitNodes??{}).find(id=>!previous.scenes[sceneId]?.exitNodes?.[id]&&source&&sceneExits(source).some(e=>e.scene_exit_id===id));
          selected(draft||configured?{kind:'sceneExit',id:(draft??configured)!}:{kind:'scene',id:sceneId});
        }
      }
      publishLayout();
      setStatus(
        operation === "undo" ? "Undone · not saved" : "Redone · not saved",
      );
    });
  }
  function run() { startPreview(); }
  function startPreview(debugMode?:DebugMode) {
    setProjectPaneVisible(true);
    setEmulatorVisible(true);
    if(!scene){
      setError('');setShowProblems(true);setPreviewStatus({mode:'error',reason:'Add a Scene and connect Egg entry before Run.'});setStatus('Add a Scene and connect Egg entry before Run.');
      return;
    }
    const executionScenes=previewSceneIds(current.current!.document,scene.scene_id);
    const conditionIssues=conditionPreviewIssues({...current.current!,document:{...current.current!.document,scenes:current.current!.document.scenes.filter(s=>executionScenes.has(s.scene_id))}});
    if(conditionIssues.length){setError(conditionIssues[0].message);setShowProblems(true);setPreviewStatus({mode:'error',reason:'Machine State preview needs a runtime correction.'});return;}
    if([...previewSceneIds(current.current!.document,scene.scene_id)].some(id=>journal.current.layout.logicWorkspaces?.[id]?.detachedMapLogic)){setError('This Scene has retained map-dependent logic. Reattach its map or resolve its map references before Run.');return;}
    const unlock = host.current!.unlock();
    // Attach a rejection handler immediately, while the serialized job waits.
    void unlock.catch(() => undefined);
    void perform(async () => {
      try {
        await unlock;
        const snapshot = host.current!.snapshot&&!debugMode
          ? await host.current!.play()
          : await host.current!.start(current.current!, scene.scene_id,debugMode);
        setPreview(snapshot);
        const playing=!debugMode&&!snapshot?.debugger;
        running.current = playing;
        setRunning(playing);
        setPreviewStatus({ mode: playing?'running':'paused', reason: playing?'Running':'Paused · ready to step' });
        lastTick.current = performance.now();
        setStatus(playing?'Preview running':'Paused · ready to step');
        if(debugMode){setSceneId(snapshot?.scene?.scene_id??scene.scene_id);switchWorkspace('logic');}
      } catch (error) {
        if(operationError(error).showProblems){
          setError("");setShowProblems(true);setRunning(false);running.current=false;
          setPreviewStatus({mode:"error",reason:"Cannot run"});
          setStatus("Preview stopped");
          return;
        }
        setPreviewStatus({mode:"error",reason:"Preview failed"});
        throw error;
      }
    });
  }
  function debugStep(mode:DebugMode){
    if(!host.current?.snapshot){startPreview('logic');return;}
    switchWorkspace('logic');
    void perform(async()=>{
      if(!host.current?.debugging)await host.current!.pauseForDebug();
      running.current=false;setRunning(false);
      const snapshot=await host.current!.stepDebug(mode);
      setPreview(snapshot);
      if(snapshot?.scene?.scene_id)setSceneId(snapshot.scene.scene_id);
      setPreviewStatus({mode:'paused',reason:host.current!.debugWaiting?'Waiting for input or a timer':'Paused at logic operation'});
    });
  }
  function pausePreview() {
    if (!running.current&&!host.current?.pauseNextArmed) return;
    running.current = false;
    setRunning(false);
    host.current!.pauseNextArmed=false;
    void perform(async () => {
      const snapshot=await host.current!.pauseForDebug();
      setPreview(snapshot);
      if(snapshot?.scene?.scene_id)setSceneId(snapshot.scene.scene_id);
      switchWorkspace('logic');
      setPreviewStatus({
        mode: "paused",
        reason: "Paused · inspect or step, then Play to continue.",
      });
      setStatus("Preview paused by you");
    });
  }
  function pauseNextPreview(){
    running.current=false;setRunning(false);
    void perform(async()=>{
      const snapshot=await host.current!.pauseNext();setPreview(snapshot);
      setPreviewStatus({mode:'paused',reason:'Running until next trigger'});
      lastTick.current=performance.now();
    });
  }
  function sendJoystick(source:string|null){
    const consumer=host.current;if(!consumer?.snapshot||(source!==null&&consumer.snapshot.debugger?.next))return;
    const generation=consumer.captureStick(source);
    void perform(async trace=>{
      if(host.current!==consumer)return;
      if(running.current){const now=performance.now();await consumer.advance(now-lastTick.current,trace);lastTick.current=now;}
      const snapshot=await consumer.sampleStick(source,generation);setPreview(snapshot);
      if(snapshot?.debugger?.next){setPreviewStatus({mode:'paused',reason:'Paused at logic operation'});switchWorkspace('logic');}
    },true);
  }
  function sendInput(source: string, down: boolean) {
    if(host.current?.debugging){
      const consumer=host.current;
      if(down&&!consumer.debugInputReady)return;
      const generation=consumer.capture(source,down);
      void perform(async()=>{if(host.current===consumer&&consumer.debugging){const pending=consumer.snapshot?.debugger?.next;const snapshot=await consumer.debugInput(source,down,generation,true);setPreview(snapshot);if(!consumer.pauseNextArmed)setPreviewStatus({mode:'paused',reason:'Paused at logic operation'});if(down||(!pending&&snapshot?.debugger?.next))switchWorkspace('logic');}});
      return;
    }
    if (!running.current) return;
    const generation = host.current?.capture(source, down);
    void perform(async (trace) => {
      if (!running.current) return;
      const now = performance.now();
      await host.current!.advance(now - lastTick.current,trace);
      lastTick.current = now;
      setPreview(await host.current!.input(source, down, generation,trace));
    }, true);
  }
  function deleteSelected() {
    if(selection.kind==='asset'||selection.kind==='sheet'){
      void editProject(d=>{const asset=d.document.assets?.find(a=>selection.kind==='sheet'?a.asset_id===selection.id:a.frames.some(f=>f.frame_id===selection.id));if(!asset)throw Error('Sprite no longer exists.');return [{kind:'asset.delete',asset_id:asset.asset_id}];},()=>selected({kind:'scene',id:scene?.scene_id??''}));
      return;
    }
    if (!scene) return;
    if(selection.kind==='stagedAction'){changeWorkspaceAction(selection.id,null);selected({kind:'scene',id:scene.scene_id});return;}
    if (selection.kind === "flow" && selection.edgeId){
      const positions:Record<string,{x:number;y:number}>={};
      const flowElement=globalThis.document.querySelector(`.react-flow__node[data-id="${CSS.escape('f:'+selection.id)}"]`);
      flowElement?.querySelectorAll<SVGElement>('[data-flow-node]').forEach(item=>{const transform=item.parentElement?.getAttribute('transform')?.match(/^translate\(\s*([-\d.e]+)[ ,]+([-\d.e]+)\s*\)$/i),id=item.getAttribute('data-flow-node');if(id&&transform)positions[id]={x:Number(transform[1]),y:Number(transform[2])};});
      let detached:string[]=[];
      edit((s,d)=>{const definition=definitionFor(d,s,selection.id),edge=definition&&flowTransition(definition,selection.edgeId!);if(!definition||!edge)throw Error('This transition is no longer connected.');detached=edge.actions;return updateFlowDefinition(s,selection.id,reconnectFlowWire(definition,edge.source,edge.port,null));},()=>selected({kind:'flow',id:selection.id}),l=>{if(!detached.length)return l;const next=cloneLayout(l),flows=next.scenes[scene.scene_id].flows??={};for(const id of detached)if(positions[id])flows[selection.id+'.node.'+id]=positions[id];return next;});
    }
    else if (selection.kind === "flow")
      edit(
        (s,d) => {const definition=definitionFor(d,s,selection.id);return selection.nodeId&&definition?.nodes.some(n=>n.node_id===selection.nodeId)?updateFlowDefinition(s,selection.id,removeFlowNode(definition,selection.nodeId)):removePlacement(s, selection.id);},
        () => selected({ kind: "scene", id: scene!.scene_id }),
      );
    else if(selection.kind==="mapObject") edit(s=>deleteMapObjects(s,[selection.id]),()=>selected({kind:"scene",id:scene.scene_id}));
    else if (selection.kind === "object")
      edit(
        (s) => [
          {
            kind: "object.delete",
            scene_id: s.scene_id,
            object_id: selection.id,
          },
        ],
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === "action")
      edit(
        (s) =>
          removeMoveAction(
            s,
            selection.id,
            selection.nodeId!,
            selection.index ?? 0,
          ),
        () => selected({ kind: "route", id: selection.id }),
        l=>removeActionPlacement(l,scene,{routeId:selection.id,nodeId:selection.nodeId!,index:selection.index??0}),
      );
    else if (selection.kind === "state")
      edit(
        (s) => [
          {
            kind: "state.delete",
            scene_id: s.scene_id,
            state_id: selection.id,
          },
        ],
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === "machine")
      edit(
        (s) => [
          {
            kind: "scene.machine.remove",
            scene_id: s.scene_id,
            machine_id: selection.id,
          },
        ],
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === 'route' && selection.edgeId){
      let pending:ReturnType<typeof stateTransition>;
      let detached:ReturnType<typeof disconnectKeepingActions>['actions']=[];
      const edgeId=selection.edgeId,positions=new Map<string,{x:number;y:number}>();
      const path=globalThis.document.querySelector<SVGPathElement>(`.react-flow__edge[data-id="${CSS.escape(edgeId)}"] .react-flow__edge-path`),matrix=path?.getScreenCTM();
      if(matrix)globalThis.document.querySelectorAll<HTMLElement>(`[data-action-edge="${CSS.escape(edgeId)}"]`).forEach(item=>{const button=item.querySelector('button');if(!button)return;const box=button.getBoundingClientRect(),point=new DOMPoint(box.x+box.width/2,box.y+box.height/2).matrixTransform(matrix.inverse());positions.set(`${item.dataset.executionNode}:${item.dataset.executionAction}`,{x:point.x-15,y:point.y-15});});
      edit(s=>{const plan=disconnectKeepingActions(s,edgeId);pending=plan.edge;detached=plan.actions;for(const action of detached)if(!positions.has(`${action.nodeId}:${action.index}`))throw Error('The transition actions could not be located on the canvas. Select the line and try again.');return plan.commands;},()=>selected({kind:'route',id:selection.id}),l=>{let next=l;for(const action of detached)next=placeStagedAction(next,scene.scene_id,positions.get(`${action.nodeId}:${action.index}`)!,action.action).layout;if(pending?.kind!=='pending'||!pending.source.startsWith('f:')&&pending.route.from_states.length>1)return next;next=cloneLayout(next);const draft=next.goToDrafts?.[scene.scene_id]?.[pending.target.node_id];if(draft)draft.connections=draft.connections?.filter(w=>w.routeId!==pending!.route.route_id||(w.output??'out')!==pending!.output);return next;});
    }
    else if (selection.kind === "route")
      setError('Select the specific transition line to disconnect. Its actions and downstream logic will be kept.');
    else if (selection.kind === "entry")
      edit((s) => [
        {
          kind: "scene.machine.set_entry",
          scene_id: s.scene_id,
          machine_id: selection.id,
          state_id: null,
        },
      ]);
  }
  const machine = scene?.machine_logic?.machines.find(
      (m) => m.machine_id === selection.id,
    ),
    state = scene?.states.find((s) => s.state_id === selection.id),
    route = scene?.machine_logic?.routes.find(
      (r) => r.route_id === selection.id,
    );
  const owner = scene?.machine_logic?.machines.find((m) =>
    selection.kind === "entry"
      ? m.machine_id === selection.id
      : m.states.includes(selection.id),
  );
  const [artworkFocus,setArtworkFocus]=useState<{id:string;token:number}|null>(null);
  const feedback = authoringFeedback(doc,layout.sceneExitNames,layout.goToDrafts,layout.logicWorkspaces);
  const problemCount = feedback.errors.length + feedback.unfinished.length;
  const connectionNotice =
    scene && route ? unfinishedConnection(scene, route) : null;
  const feedbackLabel =
    [
      feedback.unfinished.length
        ? `${feedback.unfinished.length} unfinished`
        : "",
      feedback.errors.length
        ? `${feedback.errors.length} error${feedback.errors.length === 1 ? "" : "s"}`
        : "",
    ]
      .filter(Boolean)
      .join(" · ") || "Problems";
  const newModel =
    doc?.document.project.execution_semantics === "terminal_order_v1";
  const selectedArtwork = selection.kind==='object' ? scene?.objects.find(o=>o.object_id===selection.id) : undefined;
  const placementArtwork = scene&&selectedArtwork&&!objectEntity(scene,selectedArtwork.object_id) ? selectedArtwork : undefined;
  const artworkInspector = scene&&doc&&selectedArtwork ? (
    <ObjectInspector openAssets={()=>switchWorkspace("assets")} nameModes={layout.objectNameModes} scene={scene} doc={doc} object={selectedArtwork} busy={busy}
      fonts={layout.fontAssets??[]} bakedText={layout.bakedTexts?.[scene.scene_id+':'+selectedArtwork.object_id]}
      changeText={spec=>commitText(spec,undefined,selectedArtwork.object_id)}
      resizeText={box=>{
        const spec=layout.bakedTexts?.[scene.scene_id+':'+selectedArtwork.object_id]??{text:typeof selectedArtwork.text==='string'?selectedArtwork.text:'',fontId:SYSTEM_FONT,size:selectedArtwork.scale??1,alignment:selectedArtwork.alignment??'left'};
        commitText(spec,undefined,selectedArtwork.object_id,box);
      }} edit={edit}/>
  ) : null;
  const placementOwnership = workspace==='logic'&&!debugInspector&&scene&&placementKey&&!(selection.kind==='flow'&&(selection.nodeId||selection.edgeId||uses(scene,selection.id).length))&&<section className="logic-ownership"><InspectorIdentity icon="machine" kind="Machine"><select aria-label="Logic item machine" value={placementOwner??''} disabled={busy||updating>0} onChange={e=>{const owner=e.target.value;if(!owner)return;const next=placeOnLogicLayer(cloneLayout(journal.current.layout),sceneId,placementKey,machineLayer(owner),owner);if(placementKey.startsWith('x:')&&next.goToDrafts?.[sceneId]?.[selection.id])next.goToDrafts[sceneId][selection.id].machineId=owner;journal.current.record('layout',next);publishLayout();}}><option value="" disabled>Choose a machine</option>{scene.machine_logic.machines.map(m=><option value={m.machine_id} key={m.machine_id}>{m.display_name}</option>)}</select></InspectorIdentity>{!placementOwner&&<p className="field-note">This existing unfinished item needs a machine and layer.</p>}{placementOwner&&<InspectorIdentity icon="layers" kind="Layer"><select aria-label="Logic item layer" disabled={busy||updating>0} value={layout.logicLayers?.[sceneId]?.placements?.[placementKey]??'base'} onChange={e=>{journal.current.record('layout',placeOnLogicLayer(journal.current.layout,sceneId,placementKey,e.target.value,placementOwner));publishLayout();setActiveLogicLayers(v=>({...v,[sceneId+':'+placementOwner]:e.target.value}));}}>{machineLayersFor(layout,scene,placementOwner).map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></InspectorIdentity>}</section>;
  return (
    <WorkspaceMemoryContext.Provider value={workspaceMemory}><div
      className={`studio ${inspector ? "" : "inspector-closed"} ${editingProject ? "" : "project-screen"} ${projectPaneVisible ? "" : "project-closed"}`}
    >
      <PerformanceTracking/>
      <header
        className="app-bar"
      >
        <div className="header-left">
        <div className="toolbar-project">
          <button
            className="toolbar-icon emulator-toggle"
            disabled={!editingProject}
            aria-label={emulatorVisible ? "Hide emulator" : "Show emulator"}
            title={emulatorVisible ? "Hide emulator" : "Show emulator"}
            aria-pressed={emulatorVisible}
            aria-controls="device-emulator"
            onClick={() => {
              if (emulatorVisible) releasePreviewInputs();
              else setProjectPaneVisible(true);
              setEmulatorVisible(!emulatorVisible);
            }}
          >
            <img
              src={studioIcon(emulatorVisible ? "emulator_open" : "emulator")}
              alt=""
            />
          </button>
          <div className="document-title">
            <input
              aria-label="Project name"
              value={
                doc
                  ? name
                  : projectSession.phase === "lost"
                    ? "Project unavailable"
                    : "No project open"
              }
              disabled={!editingProject || busy}
              onChange={(e) => {
                setName(e.target.value);
                nameDirty.current = true;
                setUnsaved(true);
              }}
            />
            <span className={unsaved ? "unsaved" : ""} aria-hidden={!doc}>
              {doc ? (unsaved ? "Unsaved" : "Saved") : " "}
            </span>
          </div>
        </div>
        <div className="file-actions" aria-label="Project files">
          <button
            className="toolbar-icon"
            title="New project"
            aria-label="New project"
            onClick={newProject}
            disabled={!ready || busy}
          >
            <img src={studioIcon("new_project")} alt="" />
          </button>
          <button
            className="toolbar-icon"
            title="Open project"
            aria-label="Open project"
            onClick={chooseProject}
            disabled={!ready || busy}
          >
            <img src={studioIcon("open")} alt="" />
          </button>
          <button
            className="toolbar-icon"
            title="Save"
            aria-label="Save"
            onClick={() => save()}
            disabled={!editingProject || busy}
          >
            <img src={studioIcon("save")} alt="" />
          </button>
          <button
            className="toolbar-icon"
            title="Download project"
            aria-label="Download project"
            onClick={() => save(true)}
            disabled={!editingProject || busy}
          >
            <img src={studioIcon("save_as")} alt="" />
          </button>
          <button className="toolbar-icon build-game" title={building ? "Building…" : "Build game (.egg)"} aria-label="Build game" aria-busy={building} onClick={exportGame} disabled={!editingProject || busy || building}>
            <img src={studioIcon("build")} alt="" />
          </button>
        </div>
        </div>
        <div className="brand" aria-label="Peep Studio">
          <img
            className="brand-icon"
            src={studioIcon("peep_studio_icon")}
            alt=""
          />
          <img
            className="brand-name"
            src={studioIcon("peep_studio_name_logo")}
            alt="Peep Studio"
          />
        </div>
        <div className="header-right">
            <nav className="workspace-tabs" aria-label="Workspace">
              {([
                ["scenes", "Scene flow", "Scene_flow"],
                ["logic", "Logic", "scene_logic"],
                ["scene", "Scene UI", "Scene_UI"],
                ["map", "Map", "maps"],
                ["variables", "Variables", "variables"],
                ["assets", "Assets", "assets"],
              ] as const).map(([id, label, icon]) => (
                <button key={id} className={editingProject && workspace === id ? "chosen" : ""}
                  aria-label={label} title={label} aria-pressed={editingProject && workspace === id}
                  disabled={!editingProject} onClick={() => resumeWorkspace(id)}>
                  <img src={studioIcon(icon)} alt="" /><span className="sr-only">{label}</span>
                </button>
              ))}
            </nav>
            <div className="system-actions" role="group" aria-label="System controls">
              <button
                className="toolbar-icon"
                aria-label="Undo"
                title="Undo"
                disabled={!editingProject || !journal.current.canUndo || busy}
                onClick={() => history("undo")}
              >
                <img src={studioIcon("undo")} alt="" />
              </button>
              <button
                className="toolbar-icon"
                aria-label="Redo"
                title="Redo"
                disabled={!editingProject || !journal.current.canRedo || busy}
                onClick={() => history("redo")}
              >
                <img src={studioIcon("redo")} alt="" />
              </button>
              <button
                aria-label="Project problems"
                title={problemCount ? feedbackLabel : "No project problems"}
                className={"toolbar-icon problems-toggle " + (
                  feedback.errors.length
                    ? "errors-button"
                    : feedback.unfinished.length
                      ? "issues-button"
                      : ""
                )}
                onClick={() => setShowProblems(!showProblems)}
                disabled={!editingProject || !problemCount}
              >
                <img src={studioIcon("problems")} alt="" />
              </button>
        <StudioSettings
          darkMode={darkMode}
          changeDarkMode={setDarkMode}
          colours={chromeColours}
          changeColour={(mode,value) => {
            setChromeColours(previous=>({...previous,[mode]:value}));
            try {
              localStorage.setItem(`peep-studio.chrome-colour.${mode}`, value);
            } catch {
              /* UI preference only. */
            }
          }}
        />
        </div>
        </div>
      </header>
      {editingProject && (
        <ProjectPanel onToggle={()=>setProjectPaneVisible(false)} dock={emulatorVisible && (
            <EmulatorDock
              document={doc}
              sceneId={sceneId}
              readImage={async path=>`data:image/png;base64,${await readResource(path)}`}
              preview={preview}
              status={previewStatus}
              problemCount={problemCount}
              showProblems={()=>setShowProblems(true)}
              running={isRunning}
              busy={busy}
              canRun={!!doc && ready && newModel}
              run={run}
              debugStep={debugStep}
              debugInputReady={host.current?.debugInputReady}
              debugReleasePending={host.current?.debugReleasePending}
              pause={pausePreview}
              pauseNext={pauseNextPreview}
              pauseNextArmed={!!host.current?.pauseNextArmed}
              stop={requestPreviewStop}
              hide={() => {
                releasePreviewInputs();
                setEmulatorVisible(false);
              }}
              input={sendInput}
              joystick={sendJoystick}
              held={(source) => !!host.current?.held.has(source)}
              releaseInputs={releasePreviewInputs}
            />
          )}>
          <div className="hierarchy">
            {doc ? (
              <>
                {displayDoc!.document.scenes.map((s) => (
                  <div key={s.scene_id} onDragOver={e=>{if(e.dataTransfer.types.includes("application/x-peep-map")){e.preventDefault();e.dataTransfer.dropEffect="link";}}} onDrop={e=>{const id=e.dataTransfer.getData("application/x-peep-map");if(id){e.preventDefault();attachSceneMap(s.scene_id,id);}}}>
                    <HierarchyBranch icon={<img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/scene.png`} alt=""/>} label={s.display_name} selected={selection.kind==='scene'&&selection.id===s.scene_id} onSelect={()=>{setSceneId(s.scene_id);selected({kind:'scene',id:s.scene_id});}}>
                    {mapBinding(s) && <button className="tree-state" draggable onDragStart={e=>e.dataTransfer.setData("application/x-peep-map",mapBinding(s)!.asset_ref)} onClick={()=>selected({kind:"map",id:mapBinding(s)!.asset_ref})} onDoubleClick={()=>{setSelectedMap(mapBinding(s)!.asset_ref);switchWorkspace("map");}}>
                      <img className="tree-map-icon" src={studioIcon("maps")} alt=""/>{layout.mapNames?.[mapBinding(s)!.asset_ref]??mapBinding(s)!.asset_ref}
                    </button>}
                    {mapBinding(s)&&<button className={`tree-state ${selection.kind==="camera"&&selection.id===s.scene_id?"tree-selected":""}`} onClick={()=>{setSceneId(s.scene_id);setSelectedMap(mapBinding(s)!.asset_ref);selected({kind:"camera",id:s.scene_id});}} onDoubleClick={()=>switchWorkspace("map")}><img className="tree-map-icon" src={`${import.meta.env.BASE_URL}tool-icons/camera.png`} alt=""/>Camera</button>}
                    {s.scene_id === scene?.scene_id &&
                      (s.machine_logic?.machines ?? []).map((m) => (
                        <HierarchyBranch key={root+":"+s.scene_id+":"+m.machine_id} defaultOpen={false} label={m.display_name} icon={<img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/machine.png`} alt=""/>} selected={selection.kind==='machine'&&selection.id===m.machine_id} onSelect={()=>selected({kind:'machine',id:m.machine_id})}>
                          {editorMachineStates(s,layout,m.machine_id).map((id) => (
                            <button
                              className={`tree-state ${selection.kind === "state" && selection.id === id ? "tree-selected" : ""}`}
                              key={id}
                              onClick={() => selected({ kind: "state", id })}
                            >
                              <img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/state.png`} alt=""/>
                              {s.states.find((st) => st.state_id === id)
                                ?.display_name ?? id}
                            </button>
                          ))}
                          {flowHierarchy(doc,s,layout).filter(f=>f.machineIds.includes(m.machine_id)).map(f=><button key={`flow:${f.id}`} className={`tree-state ${selection.kind==='flow'&&selection.id===f.id?'tree-selected':''}`} onClick={()=>selected({kind:'flow',id:f.id})}><img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/flow.png`} alt=""/>{definitionFor(doc,s,f.id)?.display_name??"Missing flowchart"}</button>)}
                          {Object.entries(layout.logicWorkspaces?.[s.scene_id]?.actions??{}).filter(([id])=>layout.logicLayers?.[s.scene_id]?.placementMachines?.['a:'+id]===m.machine_id).map(([id,d])=><button key={id} className={`tree-state ${selection.kind==='stagedAction'&&selection.id===id?'tree-selected':''}`} onClick={()=>selected({kind:'stagedAction',id})}><img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/action.png`} alt=""/>{moveLabel(d.value,s)}</button>)}
                        </HierarchyBranch>
                      ))}
                    {s.scene_id===scene?.scene_id&&(s.states.some(st=>!stateMachine(s,st.state_id,layout))||flowHierarchy(doc,s,layout).some(f=>!f.machineIds.length)||Object.values(layout.goToDrafts?.[s.scene_id]??{}).some(d=>!d.machineId)||Object.keys(layout.logicWorkspaces?.[s.scene_id]?.actions??{}).some(id=>!layout.logicLayers?.[s.scene_id]?.placementMachines?.['a:'+id]))&&<HierarchyBranch label="Needs a machine">
                      {s.states.filter(st=>!stateMachine(s,st.state_id,layout)).map(st=><button key={st.state_id} className={`tree-state ${selection.kind==='state'&&selection.id===st.state_id?'tree-selected':''}`} onClick={()=>selected({kind:'state',id:st.state_id})}><img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/state.png`} alt=""/>{st.display_name}</button>)}
                      {flowHierarchy(doc,s,layout).filter(f=>!f.machineIds.length).map(f=><button key={`flow:${f.id}`} className={`tree-state ${selection.kind==='flow'&&selection.id===f.id?'tree-selected':''}`} onClick={()=>selected({kind:'flow',id:f.id})}><img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/flow.png`} alt=""/>{definitionFor(doc,s,f.id)?.display_name??"Missing flowchart"}</button>)}
                      {Object.entries(layout.logicWorkspaces?.[s.scene_id]?.actions??{}).filter(([id])=>!layout.logicLayers?.[s.scene_id]?.placementMachines?.['a:'+id]).map(([id,d])=><button key={id} className={`tree-state ${selection.kind==='stagedAction'&&selection.id===id?'tree-selected':''}`} onClick={()=>selected({kind:'stagedAction',id})}><img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/action.png`} alt=""/>{moveLabel(d.value,s)}</button>)}
                      {Object.entries(layout.goToDrafts?.[s.scene_id]??{}).filter(([,d])=>!d.machineId).map(([id,d])=><button key={id} className={`tree-state ${selection.kind==='sceneExit'&&selection.id===id?'tree-selected':''}`} onClick={()=>selected({kind:'sceneExit',id})}><img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/exit.png`} alt=""/>{d.name}</button>)}
                    </HierarchyBranch>}
                {s.scene_id===scene?.scene_id && (
                  <HierarchyBranch icon={<img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/object.png`} alt=""/>} label="Objects">
                    {gridEntities(scene).map(o=><button draggable={!busy} onDragStart={e=>objectDrag(e,scene.scene_id,o.entity_id)} key={o.entity_id} className={selection.kind==='mapObject'&&selection.id===o.entity_id?'tree-selected':''} onClick={()=>selected({kind:'mapObject',id:o.entity_id})} onDoubleClick={()=>{setSelectedMap(mapBinding(scene)?.asset_ref??'');switchWorkspace('map');}}><img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/object.png`} alt=""/>{o.display_name}</button>)}
                    {(scene.objects ?? []).filter(o=>!objectEntity(scene,o.object_id)).map((o) => (
                      <button
                        key={o.object_id}
                        className={
                          selection.kind === "object" &&
                          selection.id === o.object_id
                            ? "tree-selected"
                            : ""
                        }
                        onClick={() =>
                          selected({ kind: "object", id: o.object_id })
                        }
                      >
                        <img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/${layout.bakedTexts?.[s.scene_id+':'+o.object_id]||o.kind==='text'?'text':o.kind.includes('rect')?'rectangle':o.kind==='line'?'line':o.kind.includes('circle')||o.kind.includes('ellipse')||o.kind.includes('oval')?'circle':o.kind==='sprite'?(o.width>168||o.height>144||(o.width===168&&o.height===144)?'screen_artworks':o.animation_ref?'animation':'sprite'):'object'}.png`} alt=""/>
                        {objectName(doc!,s.scene_id,o,layout.objectNameModes)}
                      </button>
                    ))}
                  </HierarchyBranch>
                )}
                {s.scene_id===scene?.scene_id&&<HierarchyBranch icon={<img className="tree-studio-icon" src={`${import.meta.env.BASE_URL}tool-icons/groups.png`} alt=""/>} label="Groups" actions={<button title="Add group" aria-label="Add group" disabled={busy||gameplayGroups(scene).length>=8} onClick={()=>{let id='';edit(s=>{const made=newGroup(s);id=made.group.group_id;return made.commands;},()=>selected({kind:'group',id}));}}><Plus size={14}/></button>}>{gameplayGroups(scene).map(g=><GroupHierarchy key={g.group_id} scene={scene} id={g.group_id} name={g.display_name} busy={busy} edit={edit} selected={selection.kind==='group'&&selection.id===g.group_id} selectGroup={()=>selected({kind:'group',id:g.group_id})} selectObject={id=>selected({kind:'mapObject',id})}/>)}</HierarchyBranch>}
                    </HierarchyBranch>
                  </div>
                ))}
                {(doc.document.map_assets??[]).filter(m=>!doc.document.scenes.some(s=>mapBinding(s)?.asset_ref===m.asset_id)).length>0 && <HierarchyBranch label="Map assets">
                  {(doc.document.map_assets??[]).filter(m=>!doc.document.scenes.some(s=>mapBinding(s)?.asset_ref===m.asset_id)).map(m=><button key={m.asset_id} draggable onDragStart={e=>e.dataTransfer.setData("application/x-peep-map",m.asset_id)} onClick={()=>selected({kind:"map",id:m.asset_id})} onDoubleClick={()=>{setSelectedMap(m.asset_id);switchWorkspace("map");}}><img className="tree-map-icon" src={studioIcon("maps")} alt=""/>{layout.mapNames?.[m.asset_id]??m.asset_id}</button>)}
                </HierarchyBranch>}



              </>
            ) : (
              <p className="muted">Create or open a project.</p>
            )}
          </div>
        </ProjectPanel>
      )}
      <main className="workspace"><WorkspaceChrome key={workspace} enabled={editingProject}>
        {!editingProject ? (
          <div className="open-panel">
            <h2>
              {projectSession.phase === "loading"
                ? projectSession.label
                : projectSession.phase === "lost"
                  ? "Reopen your project"
                  : doc
                    ? "Open another project"
                    : "Create or open a project"}
            </h2>
            {projectSession.phase === "lost" && (
              <p role="alert">{projectSession.reason}</p>
            )}
            {doc && (
              <p>
                <strong>{name}</strong> is still open
                {unsaved ? " with unsaved changes" : ""}. Cancel to return to
                your workspace.
              </p>
            )}
            {doc && (isRunning || previewStatus.mode === "paused") && (
              <div className="project-preview-controls">
                <span>{host.current?.pauseNextArmed?"Running until next trigger":isRunning?"Preview running":"Paused"}</span>
                <button
                  disabled={busy}
                  onClick={isRunning||host.current?.pauseNextArmed ? pausePreview : run}
                >
                  {isRunning||host.current?.pauseNextArmed ? "Pause" : "Play"}
                </button>
                <button
                  disabled={busy}
                  onClick={requestPreviewStop}
                >
                  Stop
                </button>
              </div>
            )}
            {projectSession.phase !== "loading" && (
              <>
                <p>
                  Saved projects stay in this browser. Download a copy to keep
                  or move elsewhere.
                </p>
                <button
                  disabled={!ready || busy}
                  onClick={() => file.current?.click()}
                >
                  <FolderOpen size={18} />
                  Open project file
                </button>
                <div className="saved-list">
                  {recent.map((project) => (
                    <button
                      key={project.id}
                      disabled={!ready || busy}
                      onClick={() =>
                        replace(
                          () =>
                            void perform(
                              () => openArchive(project.archive, project.name),
                              false,
                              false,
                            ),
                        )
                      }
                    >
                      <strong>{project.name}</strong>
                      <small>
                        {new Date(project.savedAt).toLocaleString()}
                      </small>
                    </button>
                  ))}
                </div>
                {!recent.length && (
                  <p>No projects have been saved in this browser yet.</p>
                )}
                {doc ? (
                  <button
                    disabled={busy}
                    onClick={() => sessionEvent({ type: "return" })}
                  >
                    Cancel · return to {name}
                  </button>
                ) : (
                  <button disabled={!ready || busy} onClick={newProject}>
                    New project
                  </button>
                )}
              </>
            )}
          </div>
        ) : doc && workspace==='variables' ? (
          <VariablesWorkspace key={root} doc={doc} tags={layout.variableTags??{}} busy={busy||!newModel} inspector={variablesInspector} showInspector={()=>setInspector(true)} edit={(make,after)=>void editProject(make,()=>after?.())} assignTags={(key,tags)=>{const next=cloneLayout(journal.current.layout);if(tags.length)(next.variableTags??={})[key]=tags;else delete next.variableTags?.[key];journal.current.record('layout',next);publishLayout();setStatus('Variable tags changed · not saved');}} openUse={use=>{if(use.sceneId)showConnection(use.sceneId,use.routeId,use.flowId,use.nodeId);}}/>
        ) : doc && workspace==='scenes' ? (
          <SceneOverview setBackground={setSceneGameBackground} backgroundAllowed={backgroundAllowed} removeScene={sceneDeletionAllowed?removeScene:undefined} createDestination={createDestinationScene} key={root} doc={displayDoc!} layout={layout.sceneOverview} selected={sceneId} busy={busy||!newModel} inspector={overviewInspector} cache={entryThumbnails} view={overviewView} names={layout.sceneExitNames} mapNames={layout.mapNames} drafts={layout.goToDrafts??{}} renameDraft={(s,id,name)=>updateGoToDraft(s,id,name)} removeDraft={(s,id)=>updateGoToDraft(s,id)} configureDraft={configureGoToDraft} renameExit={renameExit} showNode={showGoToScene} attachMap={attachSceneMap} selectStart={selectSceneStart} showUse={(sceneId,routeId,nodeId)=>showConnection(sceneId,routeId,undefined,nodeId)}
            choose={id=>{setSceneId(id);selected({kind:'scene',id});}} open={id=>{setSceneId(id);selected({kind:'scene',id});switchWorkspace('logic');}}
            create={createScene} move={(id,p)=>overviewLayout('positions',id,p)} port={(id,p)=>overviewLayout('ports',id,p)} edit={commands=>void editProject(commands)}
            thumbnails={()=>runtime.current!.rpc<{thumbnails:{scene_id:string;framebuffer:EntryFrame}[]}>('project.scene_thumbnails',{project_revision:current.current!.project_revision})}/>
        ) : doc && workspace === "map" ? (
          <MapWorkspace assetTags={layout.assetTags??{}} liveMap={liveMap} toggleLiveMap={()=>setLiveMap(v=>!v)} propertyPreview={preview} livePreview={liveMap&&(isRunning||previewStatus.mode==="paused")?preview:null} focusCamera={selection.kind==="camera"} selectCamera={id=>{setSceneId(id);selected({kind:"camera",id});}} showInspector={()=>setInspector(true)} focusToken={selection} focusObject={selection.kind==="mapObject"?selection.id:undefined} selectObject={(id,target)=>{if(target)setSceneId(target);selected({kind:"mapObject",id});}} chooseScene={id=>{setSceneId(id);selected({kind:"scene",id});}} openScene={()=>{switchWorkspace("scene");selected({kind:"scene",id:scene?.scene_id??"main"});}} sceneId={scene?.scene_id} key={root} artworkSources={layout.artworkSources??{}} doc={doc} names={layout.mapNames??{}} chosen={selectedMap || mapBinding(scene)?.asset_ref || ""} choose={id=>selected({kind:"map",id})}
            openBehavior={(id,sceneId)=>{setSceneId(sceneId);switchWorkspace("logic");const s=doc.document.scenes.find(s=>s.scene_id===sceneId)!;selected({kind:"machine",id:behaviorKey(id,behaviors(s).behaviors.find(b=>b.behavior_id===id)!.machine_logic.machines[0].machine_id)});}}
            inspector={mapInspector} commit={commitMap} rename={renameMap} busy={busy||!newModel} memory={mapMemory.current}
            readImage={async path=>{const r=await runtime.current!.transport<{data_base64:string}>("file.read",{root,path});return `data:image/png;base64,${r.data_base64}`;}}
            writeImage={async data_base64=>{const path=`imports/map-sheet-${crypto.randomUUID()}.png`;await runtime.current!.transport("file.write",{root,path,data_base64});return path;}}/>
        ) : doc && workspace === "assets" ? (
          <AssetsWorkspace assetTags={layout.assetTags??{}} changeAssetTags={changes=>{const next=cloneLayout(journal.current.layout);next.assetTags={...next.assetTags,...changes};journal.current.record('layout',next);publishLayout();setStatus('Asset tags changed · not saved');}}
            createCellAnimation={(ids,columns,rows,after)=>{
              let prepared:ReturnType<typeof groupedAnimationCommands>,next:Layout;
              void editAssets(d=>{
                prepared=groupedAnimationCommands(d,ids,columns,rows);
                next=cloneLayout(journal.current.layout);
                const source=next.artworkSources?.[prepared.sourceAssetId];
                const tags=next.assetTags?.['artwork:'+prepared.sourceAssetId];if(tags)(next.assetTags??={})['artwork:'+prepared.asset.asset_id]=[...tags];
                if(source){const rect=prepared.asset.frames[0].source_rect!;(next.artworkSources??={})[prepared.asset.asset_id]={...source,slice:{...source.slice,width:rect.width/source.settings.scale,height:rect.height/source.settings.scale,marginX:rect.x/source.settings.scale,marginY:rect.y/source.settings.scale,spacingX:0,spacingY:0}};}
                if(new TextEncoder().encode(JSON.stringify(next)).length>48*1024*1024)throw Error('Original artwork storage exceeds 48 MiB for this project.');
                return prepared.commands;
              },()=>after(prepared.clip.animation_id),result=>pruneLayout(next,result,current.current!));
            }}
            fonts={layout.fontAssets??[]} importFont={importFont}
            renameFont={(id,name)=>fontLayout(next=>{const f=next.fontAssets?.find(f=>f.id===id);if(f)f.name=name;})}
            removeFont={id=>fontLayout(next=>{next.fontAssets=next.fontAssets?.filter(f=>f.id!==id);if(next.assetTags)delete next.assetTags['font:'+id];})}
            placeText={fontId=>{setTextSpec({text:'Text',fontId,size:fontId===SYSTEM_FONT?1:12,alignment:'left'});switchWorkspace('scene');setPlacementTool('text');setInspector(true);}}
            animationId={selection.kind==="animation"?selection.id:""}
            selectAnimation={id=>selected(id?{kind:"animation",id}:{kind:"scene",id:scene?.scene_id??"main"})}
            edit={(commands,after)=>void editAssets(commands,()=>after?.())}
            doc={doc}
            inspector={assetInspector}
            selectedSheet={selection.kind === "sheet" ? selection.id : ""}
            selectSheet={id=>selected({kind:"sheet",id})}
            renameSheet={(id,name)=>void editProject(d=>{const asset=d.document.assets?.find(a=>a.asset_id===id);if(!asset)throw Error("Spritesheet no longer exists.");return [{kind:"asset.upsert",asset:{...asset,display_name:name}}];})}
            deleteSheet={deleteSelected}
            selected={selection.kind === "asset" ? selection.id : ""}
            select={(id) => selected({ kind: "asset", id })}
            importPNG={importSprite}
            importSound={importSound}
            readSound={async path=>(await runtime.current!.transport<{data_base64:string}>("file.read",{root,path})).data_base64}
            artworkSources={layout.artworkSources??{}}
            busy={busy || !newModel}
          />
        ) : doc && scene && workspace === "scene" ? (
          <PlacementWorkspace
            fonts={layout.fontAssets??[]} textSpec={textSpec} setTextSpec={setTextSpec}
            projectKey={root}
            readImage={async path=>{const r=await runtime.current!.transport<{data_base64:string}>("file.read",{root,path});return `data:image/png;base64,${r.data_base64}`;}}
            viewBackground={layout.placementBackgrounds?.[sceneId]}
            changeViewBackground={mode=>{const next=cloneLayout(journal.current.layout);(next.placementBackgrounds??={})[sceneId]=mode;journal.current.record('layout',next);publishLayout();setStatus('View background changed · not saved');}}
            focusObject={artworkFocus}
            doc={doc}
            scene={scene}
            selected={placementArtwork?.object_id??""}
            select={(id) =>
              selected({
                kind: id ? "object" : "scene",
                id: id || scene.scene_id,
              })
            }
            snap={placementSnap} setSnap={setPlacementSnap}
            tool={placementTool}
            setTool={(t) => {setPlacementTool(t);setInspector(true);}}
            frameId={placementFrame} setFrame={setPlacementFrame} inspector={placementInspector}
            remove={()=>{if(placementArtwork)deleteSelected();}} openAssets={()=>switchWorkspace("assets")}
            busy={busy || !newModel}
            place={(request) => {
              if(request.tool==='text'){commitText(request.textSpec??textSpec,request);return;}
              let id = "";
              edit(
                (s, d) => {
                  const placed = createPlacement(s,d,request);
                  id = placed.id;
                  return placed.commands;
                },
                () => {selected({ kind: "object", id });if(request.tool==='sprite'||request.tool==='animation')setPlacementTool('sprite');},
              );
            }}
            move={async(id,p)=>{
              let committed:number|undefined;
              await edit(s=>movePlacedObject(s,id,p),result=>{committed=result.project_revision;});
              return committed;
            }}
          />
        ) : doc && scene?.machine_logic ? (
          <ReactFlowProvider>
            <div className="canvas">
              <nav className="palette" aria-label="Logic tools">
                {selection.kind === "flow" && (
                  <button
                    onClick={() =>
                      selected({ kind: "scene", id: scene.scene_id })
                    }
                  >
                    ← Logic tools
                  </button>
                )}
                {(selection.kind === "flow"
                  ? ([
                      { id: "select", label: "Select", Icon: MousePointer2 },
                      { id: "variable", label: "Condition", Icon: GitBranch },
                      { id: "action", label: "Action", Icon: Diamond },
                    ] as const)
                  : ([
                      { id: "select", label: "Select", Icon: MousePointer2 },
                      { id: "machine", label: "Machine", Icon: Workflow },
                      { id: "state", label: "State", Icon: Square },
                      { id: "action", label: "Action", Icon: Diamond },
                      { id: "flow", label: "Flow", Icon: GitBranch },
                      { id: "exit", label: "Exit", Icon: PanelRightOpen },
                    ] as const)
                ).map((item) => (
                  <button
                    key={item.id}
                    title={item.label}
                    aria-label={item.label}
                    aria-pressed={tool === item.id}
                    className={tool === item.id ? "chosen" : ""}
                    onClick={() => setTool(item.id)}
                    disabled={
                      !newModel || !targetContextAllowed(selection.kind==='flow'?'typed_callable_flow':'ordinary_response')
                    }
                  >
                    {["select", "state", "machine", "action", "flow", "exit", "variable"].includes(item.id) ? (
                      <img
                        src={`${import.meta.env.BASE_URL}tool-icons/${item.id === 'variable' ? 'condition' : item.id === 'machine' ? 'new_machine' : item.id}.png`}
                        alt=""
                      />
                    ) : (
                      <item.Icon size={36} />
                    )}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
              {destinationTrail.length>0&&(()=>{const origin=destinationTrail.at(-1)!,source=doc!.document.scenes.find(s=>s.scene_id===origin.sceneId),exit=source&&sceneExits(source).find(e=>e.scene_exit_id===origin.exitId);return source?<WorkspaceControl><nav className="logic-destination-return" aria-label="Destination navigation"><button className="workspace-tool workspace-tool-text" aria-label="Return to source logic" onClick={returnToSource}>← {source.display_name} / {exit?exitName(source,exit,layout.sceneExitNames):layout.goToDrafts?.[source.scene_id]?.[origin.exitId]?.name??'Go to Scene'}</button></nav></WorkspaceControl>:null;})()}
              <MachineLayerControls scene={scene} layout={layout} focus={focusedMachine} setFocus={id=>{setMachineFocus(v=>({...v,[sceneId]:id}));setLayerPicker(null);selected(id&&id!=='*'?{kind:'machine',id}:{kind:'scene',id:sceneId});}} active={machineLayer} select={chooseMachineLayer} change={next=>{journal.current.record('layout',next);publishLayout();}} busy={busy||updating>0} open={layerPicker} setOpen={setLayerPicker}/>

              <LogicCanvas authoringMachine={contextMachine} requireMachine={()=>setStatus('Choose a machine before placing unfinished logic, or place it inside a machine box.')} machineFocus={focusedMachine} machineLayer={machineLayer} selectMachineLayer={(machine,layer)=>chooseMachineLayer(machine,layer,true)} activeLayer={machineLayer('')} flowFeedback={setFlowFeedback} openDestination={openDestination} placeGoToDraft={placeGoToDraft} exitDraft={exitDraft} invalidExit={error=>setExitDraft(d=>({...d,error}))}
                document={displayDoc!}
                scene={scene}
                selection={selection}
                tool={newModel ? tool : "select"}
                key={doc.document.project.project_id + scene.scene_id}
                preview={
                  isRunning || previewStatus.mode === "paused" ? preview : null
                }
                paused={previewStatus.mode === "paused"}
                setTool={setTool}
                select={selected}
                addTrigger={(id, source, event) => {
                  selected({ kind: "state", id });
                  setTriggerState(id);
                  setInput(source ?? "");
                  setEventKind(event&&source&&inputEvents(scene!,source).includes(event)?event:"press");
                }}
                apply={edit}
                addAction={addAction}
                placeWorkspaceAction={placeWorkspaceAction}
                dropWorkspaceAction={dropWorkspaceAction}
                dropAttachedAction={dropAttachedAction}
                dropFlowAction={dropFlowAction}
                deleteTransition={deleteSelected}
                layout={layout}
                move={move}
                resize={(id, frame) => {
                  journal.current.record(
                    "layout",
                    resizeMachine(
                      journal.current.layout,
                      doc,
                      scene,
                      id,
                      frame,
                    ),
                  );
                  publishLayout();
                  setStatus("Layout edited · not saved");
                }}
                positionWire={(edgeId, route, fractions)=>{let next=setWireRoute(journal.current.layout,scene.scene_id,edgeId,route);if(fractions)next=setActionPositions(next,scene.scene_id,edgeId,fractions);journal.current.record("layout",next);publishLayout();}}
                positionActions={async (edgeId, fractions, from, routeId) => {
                  const drop=from===undefined?{to:-1,fractions}:actionDrop(fractions,from);
                  const to=drop.to;
                  if(from!==undefined && routeId && to!==from){
                    let target:{nodeId:string;index:number}|undefined;
                    await edit(s=>{const result=reorderActionTo(s,routeId,actionPhaseForEdge(edgeId),from,to);target=result.target;return result.commands;},
                      ()=>{if(target)selected({kind:"action",id:routeId,nodeId:target.nodeId,index:target.index});},
                      l=>setActionPositions(l,scene.scene_id,edgeId,drop.fractions));
                  } else {
                    journal.current.record("layout", setActionPositions(journal.current.layout, scene.scene_id, edgeId, drop.fractions));
                    publishLayout();
                  }
                }}
                pinEntry={(edgeId, target, port, order, placement) => {
                  journal.current.record(
                    "layout",
                    (()=>{let value=setArrowPlacement(journal.current.layout,scene.scene_id,edgeId,target,port,order);if(placement){value=setWireRoute(value,scene.scene_id,edgeId,placement.wire);value=setActionPositions(value,scene.scene_id,edgeId,placement.fractions);}return value;})(),
                  );
                  publishLayout();
                  setStatus("Layout edited · not saved");
                }}
                busy={busy}
                focusConnection={
                  focusConnection?.sceneId === scene.scene_id
                    ? focusConnection
                    : null
                }
              />
            </div>
          </ReactFlowProvider>
        ) : (
          <div className="welcome">
            <h2>No logic canvas for this Scene</h2>
            <p>
              Your project is open. Use Scene or Assets to inspect its content.
            </p>
          </div>
        )}
        {replacement && (
          <div className="inline-confirm">
            <strong>This project has unsaved changes.</strong>
            <span>
              Save or download it before replacing it, or explicitly discard
              them.
            </span>
            <button
              onClick={() => {
                setReplacement(null);
                sessionEvent({ type: "return" });
              }}
            >
              Keep editing
            </button>
            <button
              onClick={() => {
                const action = replacement;
                setReplacement(null);
                action();
              }}
            >
              Discard and continue
            </button>
          </div>
        )}
        {error && (
          <section className="operation-error" role="alert">
            <div>
              <strong>{operationError(error).title}</strong>
              {operationError(error).guidance && (
                <p>{operationError(error).guidance}</p>
              )}
              <p className="operation-error-detail">{error}</p>
              <button onClick={exportDiagnostics}>Export diagnostics</button>
            </div>
            <button
              aria-label="Dismiss operation error"
              onClick={() => setError("")}
            >
              Dismiss
            </button>
          </section>
        )}
        {editingProject && showProblems && (
          <section className="problems">
            <header>
              <strong>Project problems</strong>
              <button onClick={() => setShowProblems(false)}>Close</button>
            </header>
            {scene && duplicateBehaviorInputs(scene).length>0 && <button className="repair-inputs" onClick={()=>edit((s,d)=>consolidateBehaviorInputs(s,d))}>Combine duplicate behaviour inputs</button>}
            {!!doc?.target_issues?.length && <section aria-label="Target compatibility issues"><h3>HW6 compatibility</h3><p>This content is preserved for inspection, Save and removal. It is unsupported for this target.</p>{doc.target_issues.map((issue,i)=><article key={i}><strong>This content is unsupported for HW6.</strong><DiagnosticLinks context={diagnosticContext(doc,issue,layout.logicWorkspaces)} open={openDiagnostic}/><details><summary>Technical details</summary><p>{issue.message}</p><small>{issue.code} · {issue.path}</small></details><button onClick={()=>showBuildIssue(issue)}>Show affected content</button></article>)}</section>}
            {scene && repairBehaviorReferences(scene).length>0 && <button onClick={()=>edit(s=>repairBehaviorReferences(s))}>Repair behaviour flowchart references</button>}
            {feedback.unfinished.length > 0 && (
              <div className="unfinished-list">
                <h3>Unfinished connections</h3>
                <p>
                  These are still being authored. You can keep editing and Save.
                  Run will report anything that prevents execution.
                </p>
                {feedback.unfinished.map((item) => (
                  <article
                    key={item.sceneId + ":" + item.routeId + ":" + item.title}
                    className="unfinished-card"
                  >
                    <small>{item.location}</small>
                    <strong>{item.title}</strong>
                    <p>{item.guidance}</p>
                    <button
                      onClick={() =>
                        item.sceneExitId?(setShowProblems(false),showGoToScene(item.sceneId,item.sceneExitId)):showConnection(item.sceneId, item.routeId, item.flowId)
                      }
                    >
                      {item.sceneExitId?'Choose destination Scene':item.flowId
                        ? "Show flowchart →"
                        : "Show output to connect →"}
                    </button>
                    {!!item.technical.length && (
                      <details>
                        <summary>Technical details</summary>
                        {item.technical.map((i, n) => (
                          <p key={n}>
                            {i.message}
                            <small>
                              {i.code} · {i.path}
                            </small>
                          </p>
                        ))}
                      </details>
                    )}
                  </article>
                ))}
              </div>
            )}
            {feedback.errors.length > 0 && (
              <div className="error-list">
                {doc?.document.scenes.map(s=><ReservedInputRepair key={s.scene_id} scene={s} edit={commands=>void editProject(commands)}/>)}

                {feedback.errors.map((issue, i) => {
                  const target = doc ? issueTarget(doc, issue) : null;
                  const context=doc?diagnosticContext(doc,issue.technical?.[0]??issue,layout.logicWorkspaces):{chain:[]};
                  return (
                    <article key={i}>
                      <strong>{context.summary??(!issue.guidance&&issue.technical?.some(t=>issue.message===t.message||issue.message.endsWith(': '+t.message))?'This part of the project could not be validated.':issue.message)}</strong>
                      <DiagnosticLinks context={context} open={openDiagnostic}/>
                      {(context.guidance??issue.guidance)&&<p>{context.guidance??issue.guidance}</p>}
                      {issue.sceneExit&&<button onClick={()=>{setShowProblems(false);showGoToScene(issue.sceneExit!.sceneId,issue.sceneExit!.exitId);}}>Choose destination Scene</button>}
                      {issue.packageEntry&&<button onClick={()=>{setShowProblems(false);switchWorkspace('scenes');}}>Show Scene flow</button>}
                      {issue.readiness&&<button onClick={()=>{
                        const r=issue.readiness!;setSceneId(r.sceneId);switchWorkspace('logic');setInspector(true);setShowProblems(false);setError('');sessionEvent({type:'return'});
                        selected({kind:r.kind==='entry'?'entry':r.machineId?'machine':'scene',id:r.machineId??r.sceneId});
                        setTool(r.kind==='entry'?'select':r.kind);
                      }}>{issue.readiness.kind==='machine'?'Add machine':issue.readiness.kind==='state'?'Add State':'Connect initial State'} in {doc!.document.scenes.find(s=>s.scene_id===issue.readiness!.sceneId)?.display_name}</button>}
                      {issue.collision&&<>
                        <button onClick={()=>{const c=issue.collision!;setInspector(true);setError("");showConnection(c.sceneId,c.routeId,c.flowId);}}>Show collision check</button>
                        <button onClick={()=>{const c=issue.collision!;setSceneId(c.sceneId);setInspector(true);setShowProblems(false);setError("");sessionEvent({type:"return"});setSelectedMap(mapBinding(doc!.document.scenes.find(s=>s.scene_id===c.sceneId))?.asset_ref??'');switchWorkspace("map");selected({kind:"mapObject",id:c.entityId});}}>Select object</button>
                      </>}
                      {issue.artwork&&<button onClick={()=>{
                        const a=issue.artwork!;
                        setSceneId(a.sceneId);setInspector(true);setShowProblems(false);setError("");
                        sessionEvent({type:"return"});
                        if(a.entityId){setSelectedMap(mapBinding(doc!.document.scenes.find(s=>s.scene_id===a.sceneId))?.asset_ref??'');switchWorkspace("map");selected({kind:"mapObject",id:a.entityId});}
                        else {switchWorkspace("scene");setPlacementTool("select");selected({kind:"object",id:a.objectId});setArtworkFocus({id:a.objectId,token:Date.now()});}
                      }}>Select object</button>}
                      <details><summary>Technical details</summary><small>{issue.code} · {issue.path}</small>{issue.technical?.map((t,j)=><small key={j}>{t.code} · {t.path} · {t.message}</small>)}</details>
                      {issue.reference && <>
                        <button onClick={()=>{
                          const ref=issue.reference!;
                          showConnection(ref.sceneId,ref.routeId);
                          selected(ref.routeId?{kind:"action",id:ref.routeId,nodeId:ref.nodeId,index:ref.index}:{kind:"machine",id:ref.machineId});
                        }}>{issue.reference.ownership?"Show machine":"Show action on canvas"}</button>
                        {issue.reference.ownership&&<button disabled={busy} onClick={()=>edit((_,d)=>{
                          const ref=issue.reference!;
                          const s=d.document.scenes.find(s=>s.scene_id===ref.sceneId)!;
                          return [removeInvalidObjectPermission(s,ref.machineId,ref.objectId)];
                        })}>Remove invalid permission</button>}
                      </>}
                      {!context.repair && !issue.readiness && !issue.reference && !issue.collision && !issue.sceneExit && target && (
                        <button
                          onClick={() =>
                            showConnection(target.sceneId, target.routeId)
                          }
                        >
                          Show affected logic
                        </button>
                      )}
                      {!issue.readiness&&!issue.reference&&!issue.collision&&!issue.artwork&&!issue.sceneExit&&!target&&doc?.document.scenes.some(s=>(issue.path??'').includes(`scenes[${s.scene_id}]`))&&<button onClick={()=>showBuildIssue(issue)}>Show affected Scene</button>}
                    </article>
                  );
                })}
              </div>
            )}
            {!feedback.unfinished.length && !feedback.errors.length && (
              <p>No authoring or execution issues reported.</p>
            )}
            {buildFailure && buildFailure.revision === doc?.project_revision && <section aria-label="Build problems">
              <h3>Game could not be built</h3>
              {!buildFailure.issues.length && <p>{buildFailure.message}</p>}
              {buildFailure.issues.map((issue,i)=>{const context=doc?diagnosticContext(doc,issue,layout.logicWorkspaces):{chain:[]};return <article className="problem-card" key={i}>
                <strong>{context.summary??'This part of the project prevents the build.'}</strong>
                <DiagnosticLinks context={context} open={openDiagnostic}/>
                {context.guidance&&<p>{context.guidance}</p>}
                {!context.repair && doc && (doc.document.scenes.length===1 || doc.document.scenes.some(s=>`${issue.path} ${issue.message}`.includes(`[${s.scene_id}]`)) || doc.document.map_assets?.some(m=>`${issue.path} ${issue.message}`.includes(`[${m.asset_id}]`))) && <button onClick={()=>showBuildIssue(issue)}>Show affected content</button>}
                <details><summary>Technical details</summary><p>{issue.message}</p>{issue.code}<small>{issue.path}</small></details>
              </article>;})}
            </section>}
            <details>
              <summary>
                Device export diagnostics ({doc?.build_issues?.length ?? 0})
              </summary>
              {doc?.build_issues?.map((issue, i) => (
                <p key={i}>
                  {issue.message}
                  <small>{issue.path}</small>
                </p>
              ))}
            </details>
          </section>
        )}
      </WorkspaceChrome></main>
      {editingProject && inspector && (
        <InspectorPanel
          onToggle={()=>debugInspector?setDebugInspector(false):setInspector(false)}
          headingTitle={debugInspector?'DEBUG':'INSPECTOR'} propertiesActive={!debugInspector}
          headingActions={<button title={debugInspector?'Hide debug panel':'Open debug panel'} aria-label="Toggle debug panel" aria-pressed={debugInspector} onClick={()=>debugInspector?setInspector(false):setDebugInspector(true)}><img className="panel-toggle-icon" src={`${import.meta.env.BASE_URL}tool-icons/debug.png`} alt=""/></button>}
          selectionKey={`${debugInspector}:${workspace}:${sceneId}:${JSON.stringify(selection)}`}
          lowerPanel={!debugInspector&&workspace==='scene'&&scene?<SceneLayers key={scene.scene_id} scene={scene} doc={doc!} busy={busy||!newModel} selected={selection.kind==='object'?selection.id:''} textIds={Object.keys(layout.bakedTexts??{}).filter(key=>key.startsWith(scene.scene_id+':')).map(key=>key.slice(scene.scene_id.length+1))}
            choose={id=>{setPlacementTool('select');selected({kind:'object',id});}} reorder={reorderSceneArtwork}
            visible={(id,visible)=>edit(s=>[{kind:'object.set_defaults',scene_id:s.scene_id,object_id:id,properties:{visible}}])}
            remove={id=>edit(s=>[{kind:'object.delete',scene_id:s.scene_id,object_id:id}],()=>selected({kind:'scene',id:scene.scene_id}))}/>:undefined}
        >

          {workspace==='logic'&&!debugInspector&&triggerPicks(selection).length>0&&<div className="trigger-selection-mode"><button aria-label="Select multiple triggers" aria-pressed={multiSelectTriggers} onClick={()=>setMultiSelectTriggers(v=>!v)}>Select multiple</button><small>Shift/Ctrl-click to add or remove triggers.</small></div>}
          {workspace==='logic'&&!debugInspector&&scene&&selection.kind==='state'&&!stateMachine(scene,selection.id,layout)&&<label>Machine<select aria-label="State machine" value="" disabled={busy||updating>0} onChange={e=>{const owner=e.target.value;journal.current.record('layout',assignEditorState(journal.current.layout,sceneId,selection.id,owner));publishLayout();}}><option value="" disabled>Choose a machine</option>{scene.machine_logic.machines.map(m=><option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}</select></label>}
          {selection.kind!=='flow'&&placementOwnership}
          {workspace==='logic'&&!debugInspector&&scene&&selection.kind==='route'&&route&&!layout.transitionJoins?.[sceneId]?.joins[route.route_id]&&<label>Trigger layer<select aria-label="Trigger layer" disabled={busy||updating>0} value={routeLayer(layout,sceneId,route.route_id)} onChange={e=>{const id=e.target.value;journal.current.record('layout',moveTriggerLayer(journal.current.layout,sceneId,route.route_id,id,scene));publishLayout();setActiveLogicLayers(v=>({...v,[sceneId+':'+contextMachine]:id}));}}>{layerSettings.layers.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>}
          {debugInspector&&doc?<><label className="check-field"><input type="checkbox" checked={followLogicLayer} onChange={e=>setFollowLogicLayer(e.target.checked)}/>Follow execution across layers</label><EmulatorClock inputPending={!!host.current?.clockInputPending} preview={preview} running={isRunning||!!host.current?.pauseNextArmed} busy={busy} apply={value=>void perform(async()=>{setPreview(await host.current!.setLocalTime(value));lastTick.current=performance.now();setStatus(value?'Emulator clock set · paused':'Emulator clock unavailable · paused');})}/><DebugInputInjection disabled={busy||isRunning||!!host.current?.pauseNextArmed||!preview?.debugger||!!preview.debugger.next||!!host.current?.clockInputPending} scene={doc.document.scenes.find(s=>s.scene_id===preview?.scene?.scene_id)??scene!} inject={(source,event)=>void perform(async()=>{setPreview(await host.current!.debug({command:'input',logical_source:source,event_kind:event,...(preview?.scope_input?{focus_generation:preview.scope_input.generation}:{})}));})}/><DebugInspector document={doc} preview={preview}/></>:workspace==='variables'?<div ref={setVariablesInspector}/>:workspace==='scene' ? (
            placementTool!=='select' ? <div ref={setPlacementInspector} className="placement-inspector-content"/> : placementArtwork ? artworkInspector : null
          ) : workspace==='scenes'&&selection.kind!=='variable'&&selection.kind!=='newVariable'?<div ref={setOverviewInspector}/>:workspace==='logic'&&tool==='exit'&&doc?<NewSceneExitProperties busy={busy} createScene={createDestinationScene} doc={doc} sceneId={sceneId} value={exitDraft} change={setExitDraft}/>:selection.kind==='group'&&scene?<GameplayGroupInspector scene={scene} id={selection.id} busy={busy} edit={edit} selectObject={id=>selected({kind:"mapObject",id})}/>:selection.kind==="camera"&&workspace!=="map"&&scene?<CameraInspector scene={scene} busy={busy} edit={make=>edit(make)} openMap={()=>{setSelectedMap(mapBinding(scene)?.asset_ref??"");switchWorkspace("map");}}/>:selection.kind==='variable'||selection.kind==='newVariable' ? (()=>{
            const variable=doc?.document.project.package_variables?.find(v=>v.variable_id===selection.id);
            return doc&&(selection.kind==='newVariable'||variable)?<VariableInspector key={selection.kind+JSON.stringify(variable)} doc={doc} variable={variable} busy={busy} edit={(make,after)=>scene?edit((_s,d)=>make(d),after):void editProject(make,()=>after?.())} created={id=>selected({kind:'variable',id})}/>:<p>Variable no longer exists.</p>;
          })() : workspace === "map" ? <div ref={setMapInspector} className="map-inspector-content"/> : workspace === "assets" && newModel ? <div ref={setAssetInspector} className="asset-inspector-content"/> : scene && newModel ? (
            <>
              {selection.kind==='triggers'?<TriggerBatchInspector layers={layerSettings.layers.filter(l=>triggerPicks(selection).every(p=>machineLayersFor(layout,scene,stateMachine(scene,p.stateId,layout)).some(row=>row.id===l.id)))} busy={busy||updating>0} items={triggerPicks(selection).map(p=>{
                const route=scene.machine_logic.routes.find(r=>r.route_id===p.routeId),[,source,event]=p.routeId.split(':');
                return {key:triggerPickKey(p),label:(scene.states.find(s=>s.state_id===p.stateId)?.display_name??p.stateId)+' · '+(route?triggerLabel(scene,route):source?.replace('JOY_','Joystick ').replace('BUTTON_','Button ').replaceAll('_',' ')+' '+(eventLabels[event]??event)),layer:p.routeId.startsWith('draft:')?controlLayer(layout,sceneId,p.stateId,p.routeId):routeLayer(layout,sceneId,p.routeId)};
              })} move={layer=>{journal.current.record('layout',moveTriggerSelection(journal.current.layout,sceneId,triggerPicks(selection),layer,scene));publishLayout();setActiveLogicLayers(v=>({...v,[sceneId+':'+contextMachine]:layer}));}} deselect={key=>{const picks=triggerPicks(selection).filter(p=>triggerPickKey(p)!==key);setSelection(picks.length?{kind:'triggers',id:sceneId,triggers:picks}:{kind:'scene',id:sceneId});}}/>:selection.kind==='inputControl'&&selection.nodeId?(()=>{
                const [,source,event]=selection.nodeId!.split(':');
                return <><h2>{source.replace('JOY_','Joystick ').replace('BUTTON_','Button ').replaceAll('_',' ')} · {eventLabels[event]??event}</h2>
                  <label>Trigger layer<select aria-label="Trigger layer" disabled={busy||updating>0} value={controlLayer(layout,sceneId,selection.id,selection.nodeId!)} onChange={e=>{const layer=e.target.value;journal.current.record('layout',moveControlLayer(journal.current.layout,sceneId,selection.id,selection.nodeId!,layer,scene));publishLayout();setActiveLogicLayers(v=>({...v,[sceneId+':'+contextMachine]:layer}));}}>{layerSettings.layers.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
                  <p>No response connected.</p><button disabled={busy||updating>0} onClick={()=>{const id=selection.id;selected({kind:'state',id});setTriggerState(id);setInput(source);setEventKind(event);}}>Add response</button></>;
              })():selection.kind==="route"&&selection.edgeId?<StateTransitionProperties edit={edit} scene={scene} document={doc!} layout={layout} edgeId={selection.edgeId} busy={busy||updating>0} remove={deleteSelected}/>:selection.kind!=="action"&&behaviorSelection(scene,selection.id)?<BehaviorInspector key={selection.id} scene={scene} selection={selection} triggerState={triggerState} busy={busy} edit={edit} select={selected} addTrigger={()=>setTriggerState(selection.id)} closeTrigger={()=>setTriggerState(null)}/> : selection.kind==="mapObject"&&gridEntities(scene).some(o=>o.entity_id===selection.id)?<><MapObjectInspector preview={preview} doc={doc} scene={scene} object={gridEntities(scene).find(o=>o.entity_id===selection.id)!} busy={busy} edit={make=>edit(make)} openBehavior={id=>{switchWorkspace("logic");selected({kind:"machine",id:behaviorKey(id,behaviors(scene).behaviors.find(b=>b.behavior_id===id)!.machine_logic.machines[0].machine_id)});}}/><button onClick={()=>{setSelectedMap(mapBinding(scene)?.asset_ref??'');switchWorkspace('map');}}>Open in Map editor</button></>:selection.kind === "map" ? <><InspectorIdentity icon="map" kind="Map" name={layout.mapNames?.[selection.id]??selection.id}/><button onClick={()=>switchWorkspace("map")}>Open in Map editor</button></> : selection.kind === "flow" ? (
                <FlowInspector
                  ownership={placementOwnership}
                  removeFlow={deleteSelected}
                  key={selection.id}
                  document={doc}
                  scene={scene}
                  alias={selection.id}
                  nodeId={selection.nodeId}
                  edgeId={selection.edgeId}
                  removeTransition={deleteSelected}
                  gridDraft={layout.scenes[sceneId]?.flowChecks?.[selection.id]}
                  configureGrid={draft=>configureFlowCheck(selection.id,draft)}
                  busy={busy || updating > 0}
                  edit={edit}
                />
              ) : selection.kind === "object" &&
                scene.objects?.some((o) => o.object_id === selection.id) ? (
                <>
                  {artworkInspector}
                  <button onClick={() => switchWorkspace("scene")}>
                    Open in Scene
                  </button>
                </>
              ) : selection.kind === "asset" ? (
                <>
                  <InspectorIdentity icon="sprite" kind="Sprite" name={doc?.document.assets?.find((a) =>
                      a.frames.some((f) => f.frame_id === selection.id),
                    )?.frames.find((f) => f.frame_id === selection.id)?.display_name ?? selection.id}/>
                  <button
                    onClick={() => {
                      setPlacementFrame(selection.id);
                      setWorkspace("scene");
                      setPlacementTool("sprite");
                    }}
                  >
                    Place in {scene.display_name}
                  </button>
                </>
              ) : selection.kind==='stagedAction'&&layout.logicWorkspaces?.[sceneId]?.actions?.[selection.id] ? <StagedActionInspector doc={doc!} scene={scene} machineId={placementOwner} id={selection.id} draft={layout.logicWorkspaces[sceneId].actions[selection.id]} change={value=>changeWorkspaceAction(selection.id,value)}/> : selection.kind === "action" && route ? (
                <ActionInspector
                  document={doc!}
                  scene={scene}
                  route={route}
                  selectAction={(nodeId, index) => setSelection({kind:"action", id:route.route_id, nodeId, index})}
                  nodeId={selection.nodeId!}
                  index={selection.index ?? 0}
                  edit={edit}
                />
              ) : triggerState ? (
                <>
                  <h2>Add trigger</h2>
                  <NamedEventTrigger key={triggerState} scene={scene} stateId={triggerState} busy={busy} edit={edit} done={()=>setTriggerState(null)}/>
                  <label>Device input<select aria-label="Trigger device input" value={input} onChange={e=>{setInput(e.target.value);setEventKind('press');}}><option value="">{activeLogicLayer==='base'?'Show input controls':'Choose input'}</option>{inputSources(scene).map(source=><option key={source} value={source}>{source.replace('BUTTON_','Button ').replace('JOY_','Joystick ').replaceAll('_',' ')}</option>)}</select></label>
                  {input && (
                    <label>
                      {input.replace("BUTTON_", "").replace("JOY_", "")} input
                      <select
                        aria-label="Trigger event"
                        value={eventKind}
                        onChange={(e) => setEventKind(e.target.value)}
                      >
                        {inputEvents(scene,input).map(kind=><option key={kind} value={kind}>{eventLabels[kind]}</option>)}
                      </select>
                    </label>
                  )}
                  {input.startsWith('BUTTON_')&&<p className="field-note">Short Press fires on release before one second. Long Press fires once at one second. Press fires immediately and is independent.</p>}
                  <button
                    className="primary"
                    disabled={busy||(!input&&activeLogicLayer!=='base')}
                    onClick={() => {
                      if(input){edit(s=>createInputTrigger(s,triggerState,input,eventKind).commands,()=>setTriggerState(null));return;}
                      const next = cloneLayout(journal.current.layout);
                      next.scenes[scene.scene_id] ??= {
                        machines: {},
                        states: {},
                      };
                      const exposed = (next.scenes[scene.scene_id].exposed ??=
                        {});
                      const sources = inputSources(scene);
                      exposed[triggerState] = sources.map((source) =>
                        source === input
                          ? `${source}:${eventKind}`
                          : (exposed[triggerState]?.find((v) =>
                              v.startsWith(`${source}:`),
                            ) ?? `${source}:press`),
                      );
                      journal.current.record("layout", next);
                      publishLayout();
                      setTriggerState(null);
                    }}
                  >
                    {input||activeLogicLayer!=='base' ? "Add input trigger" : "Inputs"}
                  </button>
                  <button onClick={() => setTriggerState(null)}>Cancel</button>
                </>
              ) : selection.kind === "machine" && machine ? (
                <>
                  <SelectionName kind="Machine" icon="machine"
                    value={machine.display_name}
                    change={(value) =>
                      edit((s) => [
                        {
                          kind: "scene.machine.set",
                          scene_id: s.scene_id,
                          machine: {
                            ...s.machine_logic.machines.find(
                              (m) => m.machine_id === machine.machine_id,
                            )!,
                            display_name: value,
                          },
                        },
                      ])
                    }
                  />
                  <p>
                    {editorMachineStates(scene,layout,machine.machine_id).length} {editorMachineStates(scene,layout,machine.machine_id).length===1?'State':'States'}
                  </p>
                  <p>
                    {machine.entry_state
                      ? <>Starts in: <strong>{scene.states.find(s=>s.state_id===machine.entry_state)?.display_name??machine.entry_state}</strong></>
                      : "Inactive until an initial State is connected"}
                  </p>
                  <div className="machine-state-list" aria-label="Machine States">
                    {editorMachineStates(scene,layout,machine.machine_id).map(id=><button key={id} onClick={()=>selected({kind:'state',id})}>
                      <img className="machine-state-icon" src={`${import.meta.env.BASE_URL}tool-icons/state.png`} alt=""/>
                      <span>{scene.states.find(s=>s.state_id===id)?.display_name??id}{!machine.states.includes(id)&&' · Unconnected'}</span>
                      {id===machine.entry_state&&<img className="machine-state-icon" src={`${import.meta.env.BASE_URL}tool-icons/initial_state.png`} alt="Initial State" title="Initial State"/>}
                    </button>)}
                  </div>
                </>
              ) : selection.kind === "state" && state ? (
                <>
                  <SelectionName kind="State" icon="state"
                    value={state.display_name}
                    change={(value) =>
                      edit((s) => [
                        {
                          kind: "state.rename",
                          scene_id: s.scene_id,
                          state_id: state.state_id,
                          display_name: value,
                        },
                      ])
                    }
                  />
                  {(()=>{
                    const machineId=stateMachine(scene,state.state_id,layout),stateOwner=scene.machine_logic.machines.find(m=>m.machine_id===machineId),rows=machineLayersFor(layout,scene,machineId),layer=machineLayer(machineId);
                    return <>
                      <button className="inspector-owner-button" disabled={!stateOwner} onClick={()=>selected({kind:'machine',id:machineId})}>
                        <InspectorIdentity icon="machine" kind="Owned by" name={stateOwner?.display_name??"Needs a machine"}/>
                      </button>
                      {stateOwner&&<section className="state-inspector-layers" aria-label="Machine layers">
                        <InspectorIdentity icon="layers" kind="Layers"/>
                        <div className="state-layer-buttons">{rows.map(row=><button key={row.id} aria-pressed={row.id===layer} onClick={()=>chooseMachineLayer(machineId,row.id,true)}>{row.name}</button>)}</div>
                      </section>}
                      <StateInputControls busy={busy||updating>0} scene={scene} layout={layout} state={state.state_id} layer={layer} layerName={rows.find(l=>l.id===layer)?.name??'Main'} switchLayer={id=>chooseMachineLayer(machineId,id,true)} move={key=>{journal.current.record('layout',toggleInputLayer(scene,journal.current.layout,state.state_id,key,layer,true));publishLayout();}} toggle={key=>{journal.current.record('layout',toggleInputLayer(scene,journal.current.layout,state.state_id,key,layer));publishLayout();}}/>
                    </>;
                  })()}
                  <button onClick={() => {setInput('');setTriggerState(state.state_id);}}>
                    <Plus size={16} />
                    Add trigger
                  </button>
                </>
              ) : selection.kind === "entry" && owner ? (
                <>
                  <InspectorIdentity icon="initial_state" kind="Initial State" name={owner.display_name}/>
                  <p>
                    This connection starts {owner.display_name}. Disconnecting
                    it makes the machine inactive.
                  </p>
                  <label>
                    Start in
                    <select
                      value={owner.entry_state ?? ""}
                      onChange={(e) =>
                        edit((s) => [
                          {
                            kind: "scene.machine.set_entry",
                            scene_id: s.scene_id,
                            machine_id: owner.machine_id,
                            state_id: e.target.value || null,
                          },
                        ])
                      }
                    >
                      <option value="">Not connected</option>
                      {owner.states.map((id) => (
                        <option key={id} value={id}>
                          {scene.states.find((st) => st.state_id === id)
                            ?.display_name ?? id}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : selection.kind === "sceneExit" && layout.goToDrafts?.[scene.scene_id]?.[selection.id] ? <GoToDraftProperties createScene={createDestinationScene} doc={doc!} sceneId={scene.scene_id} id={selection.id} draft={layout.goToDrafts[scene.scene_id][selection.id]} busy={busy} rename={name=>updateGoToDraft(scene.scene_id,selection.id,name)} configure={target=>configureGoToDraft(scene.scene_id,selection.id,target)} remove={()=>{updateGoToDraft(scene.scene_id,selection.id);selected({kind:'scene',id:scene.scene_id});}}/> : selection.kind === "sceneExit" ? <SceneExitProperties createScene={createDestinationScene} doc={doc!} scene={scene} id={selection.id} names={layout.sceneExitNames} rename={(id,name)=>renameExit(scene.scene_id,id,name)} busy={busy} edit={commands=>edit(()=>commands)} showUse={(id,node)=>showConnection(scene.scene_id,id,undefined,node)}/> : selection.kind === "route" && route ? (
                <>
                  <h2>Trigger response</h2>
                  {selection.nodeId&&(()=>{const end=route.response?.nodes.find(n=>n.node_id===selection.nodeId),exit=sceneExits(scene).find(e=>e.scene_exit_id===end?.scene_exit_ref);if(!exit)return null;const use=exitUses(scene,exit.scene_exit_id,doc!).find(u=>u.routeId===route.route_id&&u.nodeId===selection.nodeId);return <section aria-label="Selected Scene ending" data-node-id={selection.nodeId}><h3>{exitName(scene,exit,layout.sceneExitNames)}</h3><p>{use?.origin}</p>{use?.branches.map(branch=><p key={branch}>{branch}</p>)}<details><summary>Authored location</summary>{use?.path}</details></section>;})()}
                  {targetCheck(route)&&<TargetFields scene={scene} route={route} edit={edit}/>}
                  {connectionNotice && (
                    <section className="connection-notice">
                      <small>{connectionNotice.location}</small>
                      <strong>{connectionNotice.title}</strong>
                      <p>{connectionNotice.guidance}</p>
                      <button
                        onClick={() =>
                          showConnection(scene.scene_id, route.route_id)
                        }
                      >
                        Show output on canvas
                      </button>
                    </section>
                  )}
                  <p>
                    {scene.input_actions
                      .find((a) => a.action_id === route.event_ref)
                      ?.logical_source.replace("BUTTON_", "") ??
                      route.event_ref}
                  </p>
                  {targetCheck(route) ? null : !isSimpleRoute(route) ? (
                    <p>
                      This response has checks or actions. They are preserved;
                      their editor comes in a later slice.
                    </p>
                  ) : (
                    <label>
                      Destination
                      <select
                        value={
                          routeDestination(route) === undefined
                            ? "unconnected"
                            : (routeDestination(route) ?? "stay")
                        }
                        onChange={(e) =>
                          edit((s) => [
                            e.target.value === "unconnected"
                              ? disconnectRoute(s, route.route_id)
                              : e.target.value.startsWith("exit:") ? bindSceneExit(s,route.route_id,e.target.value.slice(5)) : connectRoute(
                                  s,
                                  route.route_id,
                                  e.target.value === "stay"
                                    ? null
                                    : e.target.value,
                                ),
                          ])
                        }
                      >
                        <option value="unconnected">Not connected</option>
                        <option value="stay">Stay in current State</option>
                        {sceneExits(scene).map(exit=><option key={exit.scene_exit_id} value={'exit:'+exit.scene_exit_id}>{exitName(scene,exit,layout.sceneExitNames)} → {doc?.document.scenes.find(s=>s.scene_id===exit.target_scene)?.display_name??'Missing Scene'}</option>)}
                        {scene.machine_logic.machines
                          .find((m) => m.machine_id === route.machine_ref)
                          ?.states.map((id) => (
                            <option key={id} value={id}>
                              {scene.states.find((st) => st.state_id === id)
                                ?.display_name ?? id}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {actionChain(route) && (
                    <>
                      <button
                        disabled={busy || routeDestination(route) === undefined}
                        onClick={() => addAction(route.route_id)}
                      >
                        <Diamond size={16} />
                        Add action to transition
                      </button>
                      {moveActions(route).map((a, i) => (
                        <button
                          key={a.nodeId + ":" + a.index}
                          className="action-summary"
                          onClick={() =>
                            selected({
                              kind: "action",
                              id: route.route_id,
                              nodeId: a.nodeId,
                              index: a.index,
                            })
                          }
                        >
                          ◇ {i + 1}. {moveLabel(a.action, scene)}
                        </button>
                      ))}
                    </>
                  )}
                </>
              ) : (
                <>
                  <SceneProperties setBackground={mode=>setSceneGameBackground(scene.scene_id,mode)} backgroundAllowed={backgroundAllowed} remove={sceneDeletionAllowed?()=>removeScene(scene.scene_id):undefined} drafts={layout.goToDrafts?.[scene.scene_id]} scene={scene} doc={doc!} names={layout.sceneExitNames} mapNames={layout.mapNames} busy={busy} edit={commands=>edit(()=>commands)} attachMap={id=>attachSceneMap(scene.scene_id,id)} selectStart={id=>selectSceneStart(scene.scene_id,id)} selectExit={id=>selected({kind:"sceneExit",id})}/>
                </>
              )}
              {selection.kind !== "triggers" && selection.kind !== "inputControl" && selection.kind !== "action" && !(selection.kind==='route'&&selection.edgeId) && !(selection.kind==='flow'&&(selection.nodeId||selection.edgeId)) && !(selection.kind==='flow'&&definitionFor(doc!,scene,selection.id)) && selection.kind !== "stagedAction" && selection.kind !== "sceneExit" && selection.kind !== "scene" && selection.kind !== "map" && !behaviorSelection(scene,selection.id) && !triggerState && (
                <button
                  className="delete-button"
                  disabled={busy}
                  onClick={deleteSelected}
                >
                  <DeleteLabel icon={selection.kind==='entry'?'initial_state':selection.kind==='route'?'trigger':selection.kind==='asset'?'sprite':selection.kind==='flow'?'flow':selection.kind==='machine'?'machine':selection.kind==='state'?'state':'object'} secondaryIcon={selection.kind==='machine'?'state':undefined}>
                    {selection.kind==='entry'?'Disconnect entry':selection.kind==='flow'?'Delete flow · disconnect response':selection.kind==='machine'?`Delete machine and its ${machine?.states.length??0} States`:`Delete ${selection.kind==='route'?'trigger':selection.kind==='asset'?'sprite':selection.kind}`}
                  </DeleteLabel>
                </button>
              )}
            </>
          ) : doc ? (
            <p>
              This project uses an older execution model. It is preserved; this
              browser slice edits new terminal-order projects.
            </p>
          ) : null}
        </InspectorPanel>
      )}
      {editingProject&&!projectPaneVisible&&<button className="panel-reopen project-reopen" title="Open project panel" aria-label="Toggle project panel" aria-expanded="false" onClick={()=>setProjectPaneVisible(true)}><img className="panel-toggle-icon" src={`${import.meta.env.BASE_URL}tool-icons/hierarchy.png`} alt=""/></button>}
      {editingProject&&!inspector&&<button className="panel-reopen inspector-reopen" title="Open inspector" aria-label="Toggle inspector" aria-expanded="false" onClick={()=>{setDebugInspector(false);setInspector(true);}}><img className="panel-toggle-icon" src={`${import.meta.env.BASE_URL}tool-icons/inspector.png`} alt=""/></button>}
      {editingProject&&!inspector&&<button className="panel-reopen debug-reopen" title="Open debug panel" aria-label="Toggle debug panel" aria-expanded="false" onClick={()=>{setDebugInspector(true);setInspector(true);}}><img className="panel-toggle-icon" src={`${import.meta.env.BASE_URL}tool-icons/debug.png`} alt=""/></button>}
      <footer className="statusbar">
        <span className={error ? "error" : ""} data-flow-feedback={flowFeedback?"":undefined} role={flowFeedback?'status':undefined}>
          {busy || updating > 0 ? "Updating…" : flowFeedback || status}
        </span>

        <span className="spacer" />
        <span title={runtimePin.revision}>API {runtimePin.api} · Local browser execution</span>
      </footer>
      <input
        type="file"
        ref={file}
        hidden
        accept=".zip"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          e.target.value = "";
          if (!picked) return;
          if (picked.size > 64 * 1024 * 1024) {
            setError("Project archive exceeds 64 MiB.");
            return;
          }
          replace(
            () =>
              void perform(
                async () =>
                  openArchive(
                    toBase64(new Uint8Array(await picked.arrayBuffer())),
                    picked.name.replace(/\.peepproj\.zip$|\.zip$/i, ""),
                  ),
                false,
                false,
              ),
          );
        }}
      />
    </div></WorkspaceMemoryContext.Provider>
  );
}
function ArrowLabel() {
  return <span aria-hidden="true">→</span>;
}
