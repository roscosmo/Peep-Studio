import {flowWorkspaceFrames,stagedActionView} from './stagedActionPlacement';
import {readAssetTags,migrateAssetTags,type AssetTags} from './assetTags';
import {readVariableTags,variableRows,type VariableTags} from './variableWorkspaceData';
import {readSheetCategories,type SheetCategories} from './sheetCategoryData';
import {withTransitionJoins,readTransitionJoins,type TransitionJoins} from './transitionJoins';
import {editorOwnedScene,readLogicLayers,type LogicLayers} from './logicLayers';
import {readBakedTexts} from "./fontAuthoring";
import type {ObjectNameModes} from "./objectNames";
import {diagnostics} from './diagnostics';
import {readSceneOverview,maintainScenePorts,type SceneOverview} from './sceneAuthoring';
import {flowPlacements} from "./flowPlacements";
import type {DraftEntries} from "./actionDrafts";
import {behaviorScene,behaviorDocument} from './behaviorAuthoring';
import type {WireLayout} from "./transitionRouting";
import {validateConversion,type ArtworkSource} from "./artworkConversion";
import {pendingGoToActive} from './pendingGoTo';
import {readLogicWorkspace,workspaceDocument,type LogicWorkspace} from './logicWorkspace';
import {
  controllerRoutes,
  cardHeight,
  cardRoutes,
  STATE_WIDTH,
  isStatePort,
  type StatePort,
} from "./stateConnections";
import { expandMachineFrame } from "./machineBounds";
import type { Bounds } from "./stateConnections";
import type { DocumentResult, Scene, Point } from "./model";

export type FlowCheckDraft = {entityId?:string;direction:string;includeObjects:boolean};
export type PendingGoToWire={routeId:string;flowId?:string;output?:'out'|'blocked'};
export type GoToDraft={name:string;position:Point;target?:string;machineId?:string;connections?:PendingGoToWire[]};
export type Layout = {
  assetTags?:AssetTags;
  variableTags?:VariableTags;
  sheetCategories?:SheetCategories;
  transitionJoins?:Record<string,TransitionJoins>;
  logicLayers?:Record<string,LogicLayers>;
  placementBackgrounds?:Record<string,import("./sceneBackground").BackgroundMode>;
  fontAssets?:import("./fontAuthoring").FontAsset[];
  bakedTexts?:Record<string,import("./fontAuthoring").BakedText>;
  logicWorkspaces?:Record<string,LogicWorkspace>;
  goToDrafts?:Record<string,Record<string,GoToDraft>>;
  goToOwners?:Record<string,Record<string,string>>;
  version: 1;
  sceneOverview?:SceneOverview;
  sceneExitNames?:Record<string,string>;
  objectNameModes?: ObjectNameModes;
  artworkSources?: Record<string,ArtworkSource>;
  mapNames?: Record<string,string>;
  scenes: Record<
    string,
    {
      machines: Record<string, Point>;
      states: Record<string, Point>;
      flows?: Record<string, Point>;
      exitNodes?: Record<string,Point>;
      flowChecks?: Record<string, FlowCheckDraft>;
      actionDrafts?: DraftEntries;
      entries?: Record<string, Point>;
      machineSizes?: Record<string, { width: number; height: number }>;
      exposed?: Record<string, string[]>;
      actionPositions?: Record<string, number[]>;
      dataLabelOffsets?: Record<string,Point>;
      wireRoutes?: Record<string, WireLayout>;
      arrowOrders?: Record<string,string[]>;
      connections?: Record<string, { target: string; port: StatePort }>;
    }
  >;
};
export const emptyLayout = (): Layout => ({ version: 1, scenes: {} });
// These are opaque editor connection identities, not runtime capability names.
// The same keys carry bends, action positions, endpoint placement and ordering.
// Validate their safe shape once; a new editor edge kind must remain saveable.
const transitionLayoutKey=(key:string)=>/^[a-z][a-z0-9_.-]*(?::[a-z0-9_.-]+)+$/.test(key);
/** Original image strings are immutable payloads, not diagram state. Clone
 * editable metadata independently while sharing unchanged bytes across history. */
function cloneArtworkSources(sources:NonNullable<Layout['artworkSources']>,reuse?:Layout['artworkSources']){
 return Object.fromEntries(Object.entries(sources).map(([id,source])=>{const {source_base64,...metadata}=source,previous=reuse?.[id]?.source_base64;return [id,{source_base64:previous===source_base64?previous:source_base64,...structuredClone(metadata)}];}));
}
export function cloneLayout(layout:Layout,reuse?:Layout):Layout{
 const {artworkSources,...metadata}=layout,copy=structuredClone(metadata) as Layout;
 if(artworkSources)copy.artworkSources=cloneArtworkSources(artworkSources,reuse?.artworkSources);
 return copy;
}
function layoutMetadata(layout:Layout){const {artworkSources,...metadata}=layout;return JSON.stringify({...metadata,...(artworkSources?{artworkSources:Object.fromEntries(Object.entries(artworkSources).map(([id,{source_base64,...settings}])=>[id,settings]))}:{})});}
function artworkBytes(layout:Layout){return Object.fromEntries(Object.entries(layout.artworkSources??{}).map(([id,source])=>[id,source.source_base64]));}
function sameArtwork(layout:Layout,bytes:Record<string,string>){const sources=layout.artworkSources??{};return Object.keys(sources).length===Object.keys(bytes).length&&Object.entries(sources).every(([id,source])=>Object.hasOwn(bytes,id)&&source.source_base64===bytes[id]);}
export function sameLayout(a:Layout,b:Layout){return layoutMetadata(a)===layoutMetadata(b)&&sameArtwork(a,artworkBytes(b));}
export function readLayout(value: unknown): Layout {
  const source = value as Layout;
  if (
    !source ||
    source.version !== 1 ||
    !source.scenes ||
    typeof source.scenes !== "object" ||
    Array.isArray(source.scenes)
  )
    throw Error("Unsupported Studio layout file.");
  const scenes: Layout["scenes"] = {};
  for (const [id, scene] of Object.entries(source.scenes)) {
    if (!/^[a-z][a-z0-9_.-]{0,63}$/.test(id) || id === "__proto__")
      throw Error("Invalid layout Scene.");
    const copy: {
      machines: Record<string, Point>;
      states: Record<string, Point>;
      flows?: Record<string, Point>;
      exitNodes?: Record<string,Point>;
      flowChecks?: Record<string, FlowCheckDraft>;
      actionDrafts?: DraftEntries;
      entries?: Record<string, Point>;
      machineSizes?: Record<string, { width: number; height: number }>;
      exposed?: Record<string, string[]>;
      actionPositions?: Record<string, number[]>;
      dataLabelOffsets?: Record<string,Point>;
      wireRoutes?: Record<string, WireLayout>;
      arrowOrders?: Record<string,string[]>;
      connections?: Record<string, { target: string; port: StatePort }>;
    } = { machines: {}, states: {} };
    for (const kind of ["machines", "states", "flows", "entries", "exitNodes"] as const) {
      if ((kind === "flows" || kind === "entries" || kind === "exitNodes") && !scene[kind]) continue;
      if (kind === "flows" || kind === "entries" || kind === "exitNodes") copy[kind] = {};
      const entries = scene?.[kind];
      if (!entries || typeof entries !== "object" || Array.isArray(entries))
        throw Error("Invalid layout positions.");
      for (const [key, p] of Object.entries(entries)) {
        if (
          !/^[a-z][a-z0-9_.-]{0,63}$/.test(key) ||
          key === "__proto__" ||
          !p ||
          !Number.isFinite(p.x) ||
          !Number.isFinite(p.y) ||
          Math.abs(p.x) > 1e7 ||
          Math.abs(p.y) > 1e7
        )
          throw Error("Invalid layout position.");
        copy[kind]![key] = { x: p.x, y: p.y };
      }
    }
    if (scene.machineSizes !== undefined) {
      if (
        !scene.machineSizes ||
        typeof scene.machineSizes !== "object" ||
        Array.isArray(scene.machineSizes)
      )
        throw Error("Invalid machine sizes.");
      copy.machineSizes = {};
      for (const [id, size] of Object.entries(scene.machineSizes)) {
        if (
          !/^[a-z][a-z0-9_.-]{0,63}$/.test(id) ||
          !size ||
          !Number.isFinite(size.width) ||
          !Number.isFinite(size.height) ||
          size.width < 240 ||
          size.height < 160 ||
          size.width > 1e7 ||
          size.height > 1e7
        )
          throw Error("Invalid machine size.");
        copy.machineSizes[id] = { width: size.width, height: size.height };
      }
    }
    if(scene.flowChecks!==undefined){
      copy.flowChecks={};
      for(const [key,value] of Object.entries(scene.flowChecks)){
        if(!/^[a-z][a-z0-9_.-]{0,63}$/.test(key)||!value||!["left","right","up","down"].includes(value.direction)||typeof value.includeObjects!=="boolean"||(value.entityId!==undefined&&typeof value.entityId!=="string"))throw Error("Invalid flowchart check settings.");
        copy.flowChecks[key]={...value};
      }
    }
    if(scene.arrowOrders!==undefined){
      copy.arrowOrders={};
      for(const [key,ids] of Object.entries(scene.arrowOrders)){
        if(!transitionLayoutKey(key)||!Array.isArray(ids)||ids.some(id=>typeof id!=="string"||!transitionLayoutKey(id))||new Set(ids).size!==ids.length)throw Error(`Invalid arrow order at scenes[${id}].arrowOrders[${key}].`);
        copy.arrowOrders[key]=[...ids];
      }
    }
    if(scene.dataLabelOffsets!==undefined){copy.dataLabelOffsets={};for(const [key,p] of Object.entries(scene.dataLabelOffsets)){if(!transitionLayoutKey(key)||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>100000||Math.abs(p.y)>100000)throw Error('Invalid transition label position.');copy.dataLabelOffsets[key]={x:p.x,y:p.y};}}
    if(scene.wireRoutes!==undefined){
      copy.wireRoutes={};
      for(const [key,value] of Object.entries(scene.wireRoutes)){
        const valid=(p:Point)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<1e7&&Math.abs(p.y)<1e7;
        if(!transitionLayoutKey(key)||!value||!valid(value.source)||!Array.isArray(value.points)||value.points.length>256||!value.points.every(valid))throw Error(`Invalid transition layout at scenes[${id}].wireRoutes[${key}].`);
        if(value.manualJunctionInput!==undefined&&typeof value.manualJunctionInput!=='boolean')throw Error(`Invalid transition layout at scenes[${id}].wireRoutes[${key}].`);
        copy.wireRoutes[key]={source:{...value.source},points:value.points.map(p=>({...p})),...(value.manualJunctionInput?{manualJunctionInput:true}:{})};
      }
    }
    if(scene.actionDrafts!==undefined){
      if(!scene.actionDrafts||typeof scene.actionDrafts!=="object"||Array.isArray(scene.actionDrafts))throw Error("Invalid action drafts.");
      copy.actionDrafts={};
      for(const [key,values] of Object.entries(scene.actionDrafts)){
        if(!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(key)||!Array.isArray(values)||!values.every((d,i)=>Number.isInteger(d.index)&&d.index>=0&&d.index<256&&(!i||d.index>values[i-1].index)&&d.action&&typeof d.action.kind==="string"&&d.action._studioDraft===true))throw Error("Invalid action draft.");
        copy.actionDrafts[key]=structuredClone(values);
      }
    }
    if (scene.actionPositions !== undefined) {
      copy.actionPositions = {};
      for (const [key, fractions] of Object.entries(scene.actionPositions)) {
        if (!transitionLayoutKey(key) ||
            !Array.isArray(fractions) || fractions.some((v, i) => !Number.isFinite(v) || v < .02 || v > .98 || (i > 0 && v <= fractions[i-1])))
          throw Error(`Invalid action positions at scenes[${id}].actionPositions[${key}].`);
        copy.actionPositions[key] = [...fractions];
      }
    }
    if (scene.connections !== undefined) {
      if (
        !scene.connections ||
        typeof scene.connections !== "object" ||
        Array.isArray(scene.connections)
      )
        throw Error("Invalid connection layout.");
      copy.connections = {};
      for (const [key, value] of Object.entries(scene.connections)) {
        if (
          !transitionLayoutKey(key) ||
          !value ||
          typeof value.target !== "string" ||
          !/^[a-z][a-z0-9_.-]{0,63}$/.test(value.target) ||
          value.target === "__proto__" ||
          !isStatePort(value.port)
        )
          throw Error(`Invalid connection layout at scenes[${id}].connections[${key}].`);
        copy.connections[key] = { target: value.target, port: value.port };
      }
    }
    if (scene.exposed !== undefined) {
      if (
        !scene.exposed ||
        typeof scene.exposed !== "object" ||
        Array.isArray(scene.exposed)
      )
        throw Error("Invalid exposed controls.");
      copy.exposed = {};
      for (const [state, items] of Object.entries(scene.exposed)) {
        if (
          !/^[a-z][a-z0-9_.-]{0,63}$/.test(state) ||
          !Array.isArray(items) ||
          !items.every((v) =>
            /^(BUTTON_[ABLR]|BUTTON_START|JOY_(UP|DOWN|LEFT|RIGHT|UP_LEFT|UP_RIGHT|DOWN_LEFT|DOWN_RIGHT)):(press|release)$/.test(
              v,
            ),
          )
        )
          throw Error("Invalid exposed controls.");
        copy.exposed[state] = [...new Set(items)];
      }
    }
    scenes[id] = copy;
  }
  const mapNames:Record<string,string> = {};
  const sceneExitNames:Record<string,string>={};
  if(source.sceneExitNames)for(const [id,name]of Object.entries(source.sceneExitNames)){
    if(!/^[a-z][a-z0-9_.-]{0,63}:[a-z][a-z0-9_.-]{0,63}$/.test(id)||typeof name!=='string'||!name.trim()||name.length>96)throw Error('Invalid Scene exit name.');
    sceneExitNames[id]=name;
  }
  if(source.mapNames) for(const [id,name] of Object.entries(source.mapNames)) {
    if(!/^[a-z][a-z0-9_.-]{0,63}$/.test(id)||id==="__proto__"||typeof name!=="string"||!name.trim()||name.length>512)throw Error("Invalid map name.");
    mapNames[id]=name;
  }
  const artworkSources:Record<string,ArtworkSource>={};
  if(source.artworkSources)for(const [id,entry] of Object.entries(source.artworkSources)){
    if(!/^[a-z][a-z0-9_.-]{0,63}$/.test(id)||id==="__proto__"||!entry||typeof entry.source_base64!=="string"||entry.source_base64.length>24*1024*1024||!/^iVBORw0KGgo[A-Za-z0-9+/=]*$/.test(entry.source_base64))throw Error("Invalid original artwork.");
    validateConversion(entry.settings);
    if(!entry.slice||Object.values(entry.slice).some(v=>!Number.isInteger(v)||v<0))throw Error("Invalid artwork slicing.");
    artworkSources[id]=cloneArtworkSources({[id]:entry})[id];
  }
  const objectNameModes:ObjectNameModes={};
  if(source.objectNameModes)for(const [scene,entries] of Object.entries(source.objectNameModes)){
    if(scene==='__proto__'||!entries||typeof entries!=='object')throw Error('Invalid object names.');
    objectNameModes[scene]={};for(const [id,mode] of Object.entries(entries)){
      if(id==='__proto__'||(mode!=='artwork'&&mode!=='custom'))throw Error('Invalid object naming mode.');
      objectNameModes[scene][id]=mode;
    }
  }
  const goToDrafts:NonNullable<Layout['goToDrafts']>={},goToOwners:NonNullable<Layout['goToOwners']>={};
  const validId=(id:string)=>/^[a-z][a-z0-9_.-]{0,63}$/.test(id)&&id!=='__proto__';
  for(const [scene,rows]of Object.entries(source.goToDrafts??{})){
    if(!validId(scene)||!rows||typeof rows!=='object'||Array.isArray(rows))throw Error('Invalid Go to Scene drafts.');goToDrafts[scene]={};
    for(const [id,d]of Object.entries(rows)){
      if(!validId(id)||!d||typeof d.name!=='string'||!d.name.trim()||d.name.length>96||!d.position||![d.position.x,d.position.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=100000)||(d.machineId!==undefined&&!validId(d.machineId)))throw Error('Invalid Go to Scene draft.');
      if(d.target!==undefined&&!validId(d.target))throw Error('Invalid staged Scene destination.');
      if(d.connections!==undefined&&(!Array.isArray(d.connections)||d.connections.length>1024||d.connections.some(w=>!w||!validId(w.routeId)||(w.flowId!==undefined&&!validId(w.flowId))||(w.output!==undefined&&!['out','blocked'].includes(w.output))||(!w.flowId&&w.output!==undefined))))throw Error('Invalid unfinished Go to Scene connections.');
      goToDrafts[scene][id]=structuredClone(d);
    }
  }
  for(const [scene,rows]of Object.entries(source.goToOwners??{})){
    if(!validId(scene)||!rows||typeof rows!=='object'||Array.isArray(rows))throw Error('Invalid Go to Scene ownership.');goToOwners[scene]={};
    for(const [id,owner]of Object.entries(rows)){if(!validId(id)||!validId(owner))throw Error('Invalid Go to Scene ownership.');goToOwners[scene][id]=owner;}
  }
  const logicWorkspaces:NonNullable<Layout['logicWorkspaces']>={};
  for(const [scene,w]of Object.entries(source.logicWorkspaces??{})){if(!validId(scene))throw Error('Invalid Logic workspace Scene.');logicWorkspaces[scene]=readLogicWorkspace(w);}
  const fontAssets=source.fontAssets?.map(f=>{if(!f||!/^font_[a-f0-9]+$/.test(f.id)||typeof f.name!=="string"||f.name.length>64||!/^imports\/[a-f0-9-]+\.(ttf|otf)$/.test(f.path)||!["ttf","otf"].includes(f.format))throw Error("Invalid font asset.");return {...f};});
  const bakedTexts=readBakedTexts(source.bakedTexts);
  const placementBackgrounds=source.placementBackgrounds?Object.fromEntries(Object.entries(source.placementBackgrounds).filter(([id,mode])=>/^[a-z][a-z0-9_.-]{0,63}$/.test(id)&&["white","black","map"].includes(mode))):undefined;
  return { version: 1, scenes,...(source.variableTags?{variableTags:readVariableTags(source.variableTags)}:{}),...((source.assetTags||source.sheetCategories)?{assetTags:migrateAssetTags(source.assetTags?readAssetTags(source.assetTags):{},source.sheetCategories?readSheetCategories(source.sheetCategories):{})}:{}),...(source.transitionJoins?{transitionJoins:readTransitionJoins(source.transitionJoins)}:{}),...(source.logicLayers?{logicLayers:readLogicLayers(source.logicLayers)}:{}),...(placementBackgrounds?{placementBackgrounds}:{}),...(fontAssets?{fontAssets}:{}),...(bakedTexts?{bakedTexts}:{}), ...(source.logicWorkspaces?{logicWorkspaces}:{}),...(source.goToDrafts?{goToDrafts}:{}),...(source.goToOwners?{goToOwners}:{}), ...(source.sceneExitNames?{sceneExitNames}:{}), ...(source.sceneOverview?{sceneOverview:readSceneOverview(source.sceneOverview)}:{}), ...(source.objectNameModes?{objectNameModes}:{}), ...(source.mapNames?{mapNames}:{}),...(source.artworkSources?{artworkSources}:{}) };
}
export function statePositions(
  document: DocumentResult,
  scene: Scene,
  layout: Layout,
) {
  scene=editorOwnedScene(scene,layout);
  const stored =
    document.document.project.editor?.state_graph?.scenes?.[scene.scene_id]
      ?.nodes ?? {};
  const positions: Record<string, Point> = {};
  scene.machine_logic.machines.forEach((m, index) => {
    const base = scene.machine_logic.layout?.[m.machine_id] ?? {
      x: 80 + index * 700,
      y: 80,
    };
    m.states.forEach((id, i) => {
      positions[id] = layout.scenes[scene.scene_id]?.states[id] ??
        stored[id] ?? {
          x: base.x + 200 + (i % 2) * 300,
          y: base.y + 100 + Math.floor(i / 2) * 380,
        };
    });
  });
  for(const state of scene.states)if(!positions[state.state_id])positions[state.state_id]=layout.scenes[scene.scene_id]?.states[state.state_id]??stored[state.state_id]??{x:850,y:160+Object.keys(positions).length*280};
  return positions;
}
export function machineFrame(
  document: DocumentResult,
  scene: Scene,
  layout: Layout,
  id: string,
  content?: Bounds,
) {
  scene=editorOwnedScene(scene,layout);
  const machine = scene.machine_logic.machines.find(
    (m) => m.machine_id === id,
  )!;
  const positions = statePositions(document, scene, layout);
  const legacy = scene.machine_logic.layout?.[id] ?? {
    x: 80 + scene.machine_logic.machines.indexOf(machine) * 700,
    y: 80,
  };
  const base =
    layout.scenes[scene.scene_id]?.machines[id] ??
    (machine.states.length
      ? {
          x: Math.min(...machine.states.map((s) => positions[s].x)) - 200,
          y: Math.min(...machine.states.map((s) => positions[s].y)) - 100,
        }
      : legacy);
  const entry = layout.scenes[scene.scene_id]?.entries?.[id];
  const x = Math.min(
    entry ? entry.x - 25 : base.x,
    base.x,
    ...machine.states.map((s) => positions[s].x - 35),
  );
  const y = Math.min(
    entry ? entry.y - 60 : base.y,
    base.y,
    ...machine.states.map((s) => positions[s].y - 90),
  );
  const size = layout.scenes[scene.scene_id]?.machineSizes?.[id];
  const right = Math.max(
    base.x + (size?.width ?? 610),
    entry ? entry.x + 145 : x,
    ...machine.states.map((s) => positions[s].x + STATE_WIDTH + 50),
  );
  const bottom = Math.max(
    base.y + (size?.height ?? 350),
    entry ? entry.y + 65 : y,
    ...machine.states.map(
      (s) =>
        positions[s].y +
        cardHeight(
          controllerRoutes(
            cardRoutes(scene, s),
            layout.scenes[scene.scene_id]?.exposed?.[s],
            scene.joystick_policy === 'eight_way',
          ),
        ) +
        50,
    ),
  );
  return expandMachineFrame(
    { x, y, width: right - x, height: bottom - y },
    content,
  );
}
export function resizeMachine(
  layout: Layout,
  document: DocumentResult,
  scene: Scene,
  id: string,
  frame: Bounds,
): Layout {
  const copy = cloneLayout(layout);
  copy.scenes[scene.scene_id] ??= { machines: {}, states: {} };
  const target = copy.scenes[scene.scene_id];
  const positions = statePositions(document, scene, layout);
  const previous = machineFrame(document, scene, layout, id);
  for (const state of scene.machine_logic.machines.find(
    (m) => m.machine_id === id,
  )!.states)
    target.states[state] = positions[state];
  (target.entries ??= {})[id] ??= { x: previous.x + 25, y: previous.y + 75 };
  target.machines[id] = { x: frame.x, y: frame.y };
  (target.machineSizes ??= {})[id] = {
    width: frame.width,
    height: frame.height,
  };
  return copy;
}
export function placeMachine(
  layout: Layout,
  sceneId: string,
  id: string,
  point: Point,
): Layout {
  const copy = cloneLayout(layout);
  copy.scenes[sceneId] ??= { machines: {}, states: {} };
  copy.scenes[sceneId].machines[id] = {
    x: Math.round(point.x),
    y: Math.round(point.y),
  };
  return copy;
}
export function moveItem(
  layout: Layout,
  document: DocumentResult,
  scene: Scene,
  kind: "state" | "machine" | "flow" | "entry",
  id: string,
  point: Point,
  origin?: Point,
): Layout {
  scene=editorOwnedScene(scene,layout);
  const copy = cloneLayout(layout);
  copy.scenes[scene.scene_id] ??= { machines: {}, states: {} };
  const result = copy.scenes[scene.scene_id];
  const next = kind === "flow" && id.includes(".socket.") ? {...point} : { x: Math.round(point.x), y: Math.round(point.y) };
  if (kind === "entry") (result.entries ??= {})[id] = next;
  else if (kind === "flow") {
    const frames=flowWorkspaceFrames(document,scene,layout),frame=frames.find(f=>f.id===id),start=origin??frame;
    if(frame&&start)for(const action of Object.values(copy.logicWorkspaces?.[scene.scene_id]?.actions??{})){
      const view=stagedActionView(action,frames);if(view.flowId!==id)continue;
      action.position={x:view.position.x+next.x-start.x,y:view.position.y+next.y-start.y};action.flowId=id;action.context='typed_callable_flow';
    }
    (result.flows ??= {})[id] = next;
  }
  else if (kind === "state") result.states[id] = next;
  else {
    const frame = origin ?? machineFrame(document, scene, layout, id),
      positions = statePositions(document, scene, layout);
    result.machines[id] = next;
    for(const [actionId,action]of Object.entries(copy.logicWorkspaces?.[scene.scene_id]?.actions??{})){
      if(copy.logicLayers?.[scene.scene_id]?.placementMachines?.['a:'+actionId]===id){
        action.position.x+=next.x-frame.x;action.position.y+=next.y-frame.y;
      }
    }
    for(const join of Object.values(copy.transitionJoins?.[scene.scene_id]?.joins??{}))if(join.route.machine_ref===id){join.position.x+=next.x-frame.x;join.position.y+=next.y-frame.y;}
    for(const draft of Object.values(copy.goToDrafts?.[scene.scene_id]??{}))if(draft.machineId===id){draft.position.x+=next.x-frame.x;draft.position.y+=next.y-frame.y;}
    for(const [exit,owner]of Object.entries(copy.goToOwners?.[scene.scene_id]??{}))if(owner===id&&result.exitNodes?.[exit]){result.exitNodes[exit].x+=next.x-frame.x;result.exitNodes[exit].y+=next.y-frame.y;}
    const before = machineFrame(document, scene, layout, id);
    (result.entries ??= {})[id] ??= { x: before.x + 25, y: before.y + 75 };
    flowPlacements(scene).forEach((link, index) => {
      const owners=flowHierarchy(document,scene,layout).find(f=>f.id===link.flowchart_id)?.machineIds??[];
      if (owners.length === 1 && owners[0] === id) {
        const position = result.flows?.[link.flowchart_id] ?? {
          x: 760 + index * 380,
          y: 240,
        };
        (result.flows ??= {})[link.flowchart_id] = {
          x: position.x + next.x - frame.x,
          y: position.y + next.y - frame.y,
        };
      }
    });
    scene.machine_logic.routes.filter(r=>r.machine_ref===id&&r.route_id.startsWith('behavior.')).forEach(r=>{const old=result.flows?.[r.route_id];if(old)(result.flows??={})[r.route_id]={x:old.x+next.x-frame.x,y:old.y+next.y-frame.y};});
    if (result.entries?.[id])
      result.entries[id] = {
        x: result.entries[id].x + next.x - frame.x,
        y: result.entries[id].y + next.y - frame.y,
      };
    for (const state of scene.machine_logic.machines.find(
      (m) => m.machine_id === id,
    )!.states)
      result.states[state] = {
        x: positions[state].x + next.x - frame.x,
        y: positions[state].y + next.y - frame.y,
      };
  }
  return copy;
}
export function pruneLayout(layout: Layout, document: DocumentResult, before?:DocumentResult): Layout {
  document=behaviorDocument(workspaceDocument(document,layout.logicWorkspaces));
  document={...document,document:{...document.document,scenes:document.document.scenes.map(s=>withTransitionJoins(s,layout))}};
  const copy = emptyLayout();
  if(layout.variableTags){const ids=new Set(variableRows(document).map(row=>row.key));copy.variableTags=Object.fromEntries(Object.entries(layout.variableTags).filter(([id])=>ids.has(id)));}
  if(layout.assetTags){const ids=new Set([...(document.document.assets??[]).map(a=>'artwork:'+a.asset_id),...(document.document.animations??[]).map(a=>'animation:'+a.animation_id),...(document.document.audio_cues??[]).map(a=>'audio:'+a.cue_id),...(layout.fontAssets??[]).map(a=>'font:'+a.id)]);copy.assetTags=Object.fromEntries(Object.entries(layout.assetTags).filter(([key])=>ids.has(key)));}
  if(layout.sheetCategories){const ids=new Set(document.document.assets?.map(asset=>asset.asset_id)??[]);copy.sheetCategories=Object.fromEntries(Object.entries(layout.sheetCategories).filter(([id])=>ids.has(id)));}
  if(layout.transitionJoins)copy.transitionJoins=Object.fromEntries(Object.entries(layout.transitionJoins).filter(([id])=>document.document.scenes.some(s=>s.scene_id===id)).map(([id,w])=>[id,structuredClone(w)]));
  if(layout.logicLayers)copy.logicLayers=Object.fromEntries(document.document.scenes.filter(s=>layout.logicLayers?.[s.scene_id]).map(s=>{
    const settings=structuredClone(layout.logicLayers![s.scene_id]);
    const machineIds=new Set(behaviorScene(s).machine_logic.machines.map(m=>m.machine_id));
    if(settings.stateOwners)settings.stateOwners=Object.fromEntries(Object.entries(settings.stateOwners).filter(([id,owner])=>s.states.some(st=>st.state_id===id)&&machineIds.has(owner)));
    if(settings.machineLayers)settings.machineLayers=Object.fromEntries(Object.entries(settings.machineLayers).filter(([id])=>machineIds.has(id)));
    if(settings.placementMachines)settings.placementMachines=Object.fromEntries(Object.entries(settings.placementMachines).map(([id,owner])=>[id,machineIds.has(owner)?owner:'']));
    if(settings.inputs)settings.inputs=Object.fromEntries(Object.entries(settings.inputs).filter(([id])=>s.states.some(state=>state.state_id===id)));
    if(settings.controls)settings.controls=Object.fromEntries(Object.entries(settings.controls).filter(([id])=>s.states.some(state=>state.state_id===id)));
    settings.routes=Object.fromEntries(Object.entries(settings.routes).filter(([id])=>s.machine_logic.routes.some(r=>r.route_id===id)));
    if(settings.placements)settings.placements=Object.fromEntries(Object.entries(settings.placements).filter(([id])=>id.startsWith('f:')?flowPlacements(s).some(f=>f.flowchart_id===id.slice(2)):id.startsWith('x:')?!!layout.goToDrafts?.[s.scene_id]?.[id.slice(2)]:!!layout.logicWorkspaces?.[s.scene_id]?.actions?.[id.slice(2)]));
    return [s.scene_id,settings];
  }));
  if(layout.placementBackgrounds)copy.placementBackgrounds=Object.fromEntries(Object.entries(layout.placementBackgrounds).filter(([id])=>document.document.scenes.some(s=>s.scene_id===id)));
  if(layout.fontAssets)copy.fontAssets=structuredClone(layout.fontAssets);
  if(layout.bakedTexts)copy.bakedTexts=Object.fromEntries(Object.entries(layout.bakedTexts).filter(([key])=>document.document.scenes.some(s=>s.objects.some(o=>s.scene_id+':'+o.object_id===key))).map(([key,value])=>[key,{...value}]));
  if(layout.logicWorkspaces)copy.logicWorkspaces=Object.fromEntries(Object.entries(layout.logicWorkspaces).filter(([id])=>document.document.scenes.some(s=>s.scene_id===id)).map(([id,w])=>[id,structuredClone(w)]));
  const overview=before?maintainScenePorts(layout.sceneOverview,before,document):layout.sceneOverview;
  const sceneIds=new Set(document.document.scenes.map(s=>s.scene_id));
  if(overview)copy.sceneOverview={positions:Object.fromEntries(Object.entries(overview.positions).filter(([id])=>id==='$entry'||sceneIds.has(id))),ports:Object.fromEntries(Object.entries(overview.ports).filter(([key])=>sceneIds.has(key.split(':')[0])))};
  if(layout.sceneExitNames){const valid=new Set(document.document.scenes.flatMap(s=>(s.scene_exits as {scene_exit_id:string}[]|undefined??[]).map(e=>s.scene_id+':'+e.scene_exit_id)));copy.sceneExitNames=Object.fromEntries(Object.entries(layout.sceneExitNames).filter(([key])=>valid.has(key)));}
  if(layout.goToDrafts)copy.goToDrafts=Object.fromEntries(Object.entries(layout.goToDrafts).filter(([id])=>document.document.scenes.some(s=>s.scene_id===id)).map(([id,rows])=>[id,Object.fromEntries(Object.entries(rows).map(([key,draft])=>[key,{...structuredClone(draft),...(draft.connections?{connections:draft.connections.filter(w=>pendingGoToActive(document.document.scenes.find(s=>s.scene_id===id)!,w))}:{})}]))]));
  if(layout.goToOwners)copy.goToOwners=Object.fromEntries(Object.entries(layout.goToOwners).filter(([id])=>document.document.scenes.some(s=>s.scene_id===id)).map(([id,rows])=>[id,Object.fromEntries(Object.entries(rows).filter(([exit])=>(document.document.scenes.find(s=>s.scene_id===id)?.scene_exits as {scene_exit_id:string}[]|undefined)?.some(e=>e.scene_exit_id===exit)))]));
  if(copy.sceneOverview)for(const [scene,rows]of Object.entries(copy.goToDrafts??{}))for(const id of Object.keys(rows)){const key=scene+':exit:'+scene+':'+id;if(layout.sceneOverview?.ports[key])copy.sceneOverview.ports[key]={...layout.sceneOverview.ports[key]};}
  if(layout.objectNameModes)copy.objectNameModes=Object.fromEntries(Object.entries(layout.objectNameModes).filter(([id])=>sceneIds.has(id)).map(([id,rows])=>[id,structuredClone(rows)]));
  if(layout.mapNames) copy.mapNames = {...layout.mapNames};
  if(layout.artworkSources) copy.artworkSources = cloneArtworkSources(layout.artworkSources);
  for (const scene of document.document.scenes) {
    const old = layout.scenes[scene.scene_id];
    if (!old) continue;
    copy.scenes[scene.scene_id] = {
      ...(old.exitNodes?{exitNodes:Object.fromEntries(Object.entries(old.exitNodes).filter(([id])=>(scene.scene_exits as {scene_exit_id:string}[]|undefined)?.some(e=>e.scene_exit_id===id)))}:{}),
      ...(old.flowChecks ? {flowChecks:Object.fromEntries(Object.entries(old.flowChecks).filter(([id])=>flowPlacements(scene).some(l=>l.flowchart_id===id)))} : {}),
      ...(old.actionDrafts?{actionDrafts:Object.fromEntries(Object.entries(old.actionDrafts).filter(([key])=>scene.machine_logic.routes.some(r=>r.response?.nodes.some(n=>key===r.route_id+":"+n.node_id))))}:{}),
      ...(old.arrowOrders ? {arrowOrders:structuredClone(old.arrowOrders)} : {}),
      ...(old.dataLabelOffsets ? {dataLabelOffsets:structuredClone(old.dataLabelOffsets)} : {}),
      ...(old.wireRoutes ? {wireRoutes:structuredClone(old.wireRoutes)} : {}),
      ...(old.actionPositions ? {actionPositions: structuredClone(old.actionPositions)} : {}),
      ...(old.machineSizes
        ? {
            machineSizes: Object.fromEntries(
              Object.entries(old.machineSizes).filter(([id]) =>
                scene.machine_logic.machines.some((m) => m.machine_id === id),
              ),
            ),
          }
        : {}),
      ...(old.entries
        ? {
            entries: Object.fromEntries(
              Object.entries(old.entries).filter(([id]) =>
                scene.machine_logic.machines.some((m) => m.machine_id === id),
              ),
            ),
          }
        : {}),
      ...(old.exposed
        ? {
            exposed: Object.fromEntries(
              Object.entries(old.exposed).filter(([id]) =>
                scene.states.some((s) => s.state_id === id),
              ),
            ),
          }
        : {}),
      ...(old.connections
        ? {
            connections: Object.fromEntries(
              Object.entries(old.connections).filter(([key, value]) => {
                if (!scene.states.some((s) => s.state_id === value.target))
                  return false;
                const [kind, id] = key.split(":");
                return kind === "entry"
                  ? scene.machine_logic.machines.some(
                      (m) => m.machine_id === id,
                    )
                  // The third segment may be a flow output, not a State. Keep
                  // the pin while its response and target still exist, including
                  // temporarily staged responses; it never creates wiring.
                  : scene.machine_logic.routes.some((r) => r.route_id === id);
              }),
            ),
          }
        : {}),
      ...(old.flows
        ? {
            flows: Object.fromEntries(
              Object.entries(old.flows).filter(([id]) =>
                scene.machine_logic.routes.some(r=>r.route_id===id&&id.startsWith("behavior.")) || flowPlacements(scene).some(
                  (l) => l.flowchart_id === id || (id === l.flowchart_id + ".size" || id.startsWith(l.flowchart_id + ".node.") || id.startsWith(l.flowchart_id + ".socket.") || id.startsWith(l.flowchart_id + ".label.")),
                ),
              ),
            ),
          }
        : {}),
      machines: Object.fromEntries(
        Object.entries(old.machines).filter(([id]) =>
          scene.machine_logic?.machines.some((m) => m.machine_id === id),
        ),
      ),
      states: Object.fromEntries(
        Object.entries(old.states).filter(([id]) =>
          scene.states.some((s) => s.state_id === id),
        ),
      ),
    };
  }
  return copy;
}
export function initializeLayout(
  layout: Layout,
  document: DocumentResult,
): Layout {
  let copy = pruneLayout(layout, document);
  for (const scene of document.document.scenes)
    for (const machine of scene.machine_logic?.machines ?? []) {
      if (!copy.scenes[scene.scene_id]?.machines[machine.machine_id])
        copy = placeMachine(
          copy,
          scene.scene_id,
          machine.machine_id,
          machineFrame(document, scene, copy, machine.machine_id),
        );
    }
  return copy;
}
type Step = { assetEdit?:boolean; visual?: boolean; backendSteps?:number; deletedScene?:string; kind: "layout" | "backend"; before: Layout; after: Layout };
// One chronological history, with backend operations only for semantic steps.
export class EditHistory {
  layout = emptyLayout();
  private steps: Step[] = [];
  private cursor = 0;
  private saved = layoutMetadata(this.layout);
  private savedArtwork:Record<string,string>={};
  reset(layout: Layout) {
    this.layout = cloneLayout(layout);
    this.steps = [];
    this.cursor = 0;
    this.markSaved();
    diagnostics.gauge('history.entries',0);diagnostics.gauge('history.artworkSharing',1);diagnostics.gauge('history.originalArtworkChars',Object.values(this.layout.artworkSources??{}).reduce((n,s)=>n+s.source_base64.length,0));
  }
  markSaved(layout = this.layout) {
    this.saved = layoutMetadata(layout);this.savedArtwork=artworkBytes(layout);
  }
  get dirty() {
    return layoutMetadata(this.layout)!==this.saved||!sameArtwork(this.layout,this.savedArtwork);
  }
  get canUndo() {
    return this.cursor > 0;
  }
  get canRedo() {
    return this.cursor < this.steps.length;
  }
  peek(direction: "undo" | "redo") {
    return this.steps[direction === "undo" ? this.cursor - 1 : this.cursor];
  }
  record(kind: Step["kind"], after: Layout, visual = false, backendSteps=1, deletedScene?:string,assetEdit=false) {
    if (
      kind === "layout" &&
      sameLayout(after,this.layout)
    )
      return;
    diagnostics.measure(`history.${kind}`,()=>{
    this.steps.splice(this.cursor);
    const snapshot=cloneLayout(after,this.layout);
    this.steps.push({
      kind, visual, backendSteps, deletedScene,assetEdit,
      before: cloneLayout(this.layout),
      after: snapshot,
    });
    this.cursor++;
    this.layout = cloneLayout(snapshot);
    diagnostics.gauge('history.entries',this.steps.length);diagnostics.gauge('history.artworkSharing',1);
    diagnostics.gauge('history.originalArtworkChars',Object.values(this.layout.artworkSources??{}).reduce((n,s)=>n+s.source_base64.length,0));
    diagnostics.count(kind==='layout'?'layout.commits':'semantic.historyCommits');
    });
  }
  finish(direction: "undo" | "redo") {
    const step = this.peek(direction);
    if (!step) return;
    this.layout = cloneLayout(
      direction === "undo" ? step.before : step.after,
    );
    this.cursor += direction === "undo" ? -1 : 1;
  }
}

export function setConnectionPort(
  layout: Layout,
  sceneId: string,
  edgeId: string,
  target: string,
  port: StatePort,
): Layout {
  const copy = cloneLayout(layout);
  copy.scenes[sceneId] ??= { machines: {}, states: {} };
  (copy.scenes[sceneId].connections ??= {})[edgeId] = { target, port };
  return copy;
}

export function setActionPositions(layout: Layout, sceneId: string, edgeId: string, fractions: number[]): Layout {
  const copy = cloneLayout(layout);
  copy.scenes[sceneId] ??= { machines: {}, states: {} };
  (copy.scenes[sceneId].actionPositions ??= {})[edgeId] = [...fractions];
  return copy;
}
export function actionFractions(stored: number[] | undefined, count: number): number[] {
  return stored?.length === count ? [...stored] : Array.from({length: count}, (_, i) => (i+1)/(count+1));
}
export function clampActionFraction(fractions: number[], index: number, value: number): number {
  const gap = Math.min(.08, .72 / Math.max(1, fractions.length - 1));
  return Math.max(index === 0 ? .02 : fractions[index-1]+gap,
    Math.min(index === fractions.length-1 ? .98 : fractions[index+1]-gap, value));
}

export function setWireRoute(layout:Layout,sceneId:string,edgeId:string,route:WireLayout|null):Layout{
 const copy=cloneLayout(layout);copy.scenes[sceneId]??={machines:{},states:{}};
 const routes=copy.scenes[sceneId].wireRoutes??={};
 if(route)routes[edgeId]=structuredClone(route);else delete routes[edgeId];
 return copy;
}

// Group placements, never their shared definitions. Wiring wins over geometry.
export function flowHierarchy(document:DocumentResult,scene:Scene,layout:Layout){
  return flowPlacements(scene).map((link,index)=>{
    const machines=scene.machine_logic.machines??[];
    let machineIds=[...new Set(scene.machine_logic.routes.filter(r=>r.response?.nodes.some(n=>n.kind==="call"&&n.flowchart_ref===link.flowchart_id)).map(r=>r.machine_ref))].filter(id=>machines.some(m=>m.machine_id===id));
    const placed=layout.logicLayers?.[scene.scene_id]?.placementMachines?.['f:'+link.flowchart_id];
    if(!machineIds.length&&placed&&machines.some(m=>m.machine_id===placed))machineIds=[placed];
    return {id:link.flowchart_id,machineIds};
  });
}

export function setArrowPlacement(layout:Layout,sceneId:string,edgeId:string,target:string,port:StatePort,order?:string[]):Layout{
 const copy=setConnectionPort(layout,sceneId,edgeId,target,port);
 if(order)(copy.scenes[sceneId].arrowOrders??={})[`${target}:${port}`]=[...order];
 return copy;
}

export function actionInsertion(stored:number[]|undefined,count:number,clicked:number){
 const positions=actionFractions(stored,count);
 let value=Math.max(.02,Math.min(.98,clicked));
 if(positions.some(p=>Math.abs(p-value)<.00001)){
  const at=positions.findIndex(p=>Math.abs(p-value)<.00001),right=positions[at+1]??.98,left=positions[at-1]??.02;
  value=right-value>.00002?Math.min(value+.01,(value+right)/2):Math.max(value-.01,(value+left)/2);
 }
 const index=positions.filter(p=>p<value).length;
 return {index,positions:[...positions.slice(0,index),value,...positions.slice(index)]};
}
export function placeInsertedAction(layout:Layout,scene:Scene,routeId:string,edgeId:string,index:number,clickedPositions:number[],oldCount:number){
 let next=layout;
 const route=behaviorScene(scene).machine_logic.routes.find(r=>r.route_id===routeId)!;
 for(const source of route.from_states){
  const key=actionEdgeForSource(edgeId,source);
  const old=actionFractions(layout.scenes[scene.scene_id]?.actionPositions?.[key],oldCount);
  const positions=key===edgeId?clickedPositions:[...old.slice(0,index),((old[index-1]??.02)+(old[index]??.98))/2,...old.slice(index)];
  next=setActionPositions(next,scene.scene_id,key,positions);
 }
 return next;
}
export function actionEdgeForSource(edgeId:string,source:string){const parts=edgeId.split(':');return edgeId.startsWith('pending-scene:')?[...parts.slice(0,-1),source].join(':'):`${parts[0]}:${parts[1]}:${source}`;}

/** Sort a dropped diamond into execution order; keep coincident drops saveable. */
export function actionDrop(fractions:number[], from:number) {
  if(!Number.isInteger(from)||from<0||from>=fractions.length||fractions.some(f=>!Number.isFinite(f)))throw Error("Invalid action drop.");
  const order=fractions.map((fraction,index)=>({fraction,index})).sort((a,b)=>a.fraction-b.fraction||a.index-b.index);
  const positions=order.map(a=>Math.max(.02,Math.min(.98,a.fraction)));
  const gap=Math.min(.002,.9/Math.max(1,positions.length));
  for(let i=1;i<positions.length;i++)positions[i]=Math.max(positions[i],positions[i-1]+gap);
  if(positions.at(-1)!>.98){positions[positions.length-1]=.98;for(let i=positions.length-2;i>=0;i--)positions[i]=Math.min(positions[i],positions[i+1]-gap);}
  return {to:order.findIndex(a=>a.index===from),fractions:positions};
}

/** Dragging never displaces another diamond. */
export function actionDrag(original:number[], from:number, value:number):number[] {
  if(!Number.isInteger(from)||from<0||from>=original.length||!Number.isFinite(value))throw Error("Invalid action drag.");
  const next=[...original]; next[from]=Math.max(.02,Math.min(.98,value));
  return next;
}

/** Resolve the drop separately from the pointer preview. Reuse existing slots
 * when there is no room; never squeeze the other diamonds together. */
export function actionDragDrop(original:number[], from:number, value:number, pathLength:number, zoom=1):number[] {
  const next=actionDrag(original,from,value);
  const order=next.map((fraction,index)=>({fraction,index})).sort((a,b)=>a.fraction-b.fraction||a.index-b.index);
  const to=order.findIndex(a=>a.index===from);
  const gap=Math.max(52,28/Math.max(.1,zoom))/Math.max(1,pathLength);
  const low=to===0?.02:order[to-1].fraction+gap;
  const high=to===order.length-1?.98:order[to+1].fraction-gap;
  if(low<=high) { next[from]=Math.max(low,Math.min(high,next[from])); return next; }
  // Keep the established positions; change which action occupies each slot on drop.
  const slots=[...original].sort((a,b)=>a-b);
  order.forEach((a,i)=>{next[a.index]=slots[i];});
  return next;
}
