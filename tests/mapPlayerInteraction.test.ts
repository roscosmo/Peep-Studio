/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { MapAuthoringWorkspace } from "../src/MapAuthoringWorkspace";
import { MapLayerToolbar } from "../src/MapLayerToolbar";
import { MapActorInspector } from "../src/MapActorInspector";
import { mapActors } from "../src/mapActors";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as setup from "../src/mapSetup";
assert.equal(typeof MapAuthoringWorkspace, "function"); // Include the component in the test compilation.

// Exercise the real component callbacks without a browser. Hooks and save completion
// are controlled here; backend persistence is covered by the public-service test.
function hooks() {
  let index = 0;
  const values: any[] = [], refs: any[] = [];
  return { refs, reset: () => { index = 0; }, api: {
    useState(initial: any) { const at = index++; if (!(at in values)) values[at] = typeof initial === "function" ? initial() : initial;
      return [values[at], (next: any) => { values[at] = typeof next === "function" ? next(values[at]) : next; }]; },
    useRef(initial: any) { const ref = { current: initial }; refs.push(ref); return ref; },
    useCallback(callback: any) { return callback; }, useEffect() {}, useLayoutEffect() {},
  } };
}
function load(name: string, overrides: Record<string, any>) {
  const file = path.resolve(__dirname, `../src/${name}.js`), request = createRequire(file), exports = {};
  vm.runInNewContext(fs.readFileSync(file, "utf8"), { exports, require: (id: string) => overrides[id] ?? request(id), Map });
  return exports as any;
}
function elements(tree: any): any[] {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree)) return tree.flatMap(elements);
  return [tree, ...elements(tree.props?.children)];
}
const placeholder = () => null;
for (const gesture of ["click", "repeat"] as const) {
  const state = hooks();
  const map = { asset_id: "map_1", source_path: "assets/studio-maps/map_1/map.json", snapshot: { width: 16, height: 12, tilewidth: 32, tileheight: 32, layers: [{ id: 1, type: "tilelayer", data: [] }, { id: 2, type: "tilelayer", data: [] }, { id: 3, type: "tilelayer", data: [] }, { id: 4, type: "objectgroup", objects: [] }] } };
  const props: any = { scene: { scene_id: "main", display_name: "Main", schema_version: 2, objects: [] }, document: { map_assets: [map] },
    layout: { nodes: {}, paths: {}, worldDraft: { value: { map: { asset: "map_1", backgrounds: [1, 2], collision: 3, objects: 4 } } } },
    disabled: false, service: null, saveContext: { revision: "1:1", ready: true }, onDirty() {}, onEditMap() {}, mapIcon: "", projectPath: "test" };
  const component = load("MapAuthoringWorkspace", { react: state.api,
    "./MapWorkspace": { MapWorkspace: placeholder }, "./MapCreationPalette": { MapCreationPalette: placeholder },
    "./NativeMapInspector": { NativeMapInspector: placeholder }, "./mapSetup": { ...setup, canSetUpMap: () => true },
    "./sceneCapabilities": { supportsObjectCommand: () => true },
    "./useAutomaticEditor": { useAutomaticEditor: (source: any) => ({ value: source, error: "", pending: false,
      edit: (value: any) => { props.layout = { ...props.layout, worldDraft: { value } }; } }) },
  }).MapAuthoringWorkspace;
  const render = () => { state.reset(); return component(props); };
  let canvas = render();
  assert(!elements(canvas.props.inspectorChildren).some(e => e.type?.name === "MapTilePicker"));
  canvas.props.palette.props.onTool("paint"); canvas = render();
  props.painting = true; props.disabled = true; canvas = render();
  assert(canvas.props.paint, "painting stays active while queued strokes save");
  canvas.props.onSelectMap(); canvas = render();
  assert.equal(canvas.props.palette.props.tool, "paint", "a busy paint click must never select the map");
  props.painting = false; props.disabled = false; canvas = render();
  assert(elements(canvas.props.inspectorChildren).some(e => e.type?.name === "MapTilePicker"), "Paint must expose tile selection inside the inspector");
  assert(!canvas.props.palette.props.tilePicker, "tile picker must not be passed to a palette popout");
  const sourceBeforeLayerChange = JSON.stringify(props.layout);
  canvas.props.onSelectLayer(3); canvas = render();
  assert.equal(canvas.props.paint.layer, 3); assert.equal(canvas.props.paint.tile, 2);
  assert(!elements(canvas.props.inspectorChildren).some(e => e.type?.name === "MapTilePicker"), "collision uses its blocking brush");
  assert.equal(JSON.stringify(props.layout), sourceBeforeLayerChange, "choosing a work layer must not change authored content");
  canvas.props.palette.props.onTool("erase"); canvas = render(); assert(canvas.props.paint);
  assert.equal(canvas.props.paint.layer, 3); assert.equal(canvas.props.paint.tile, 0);
  canvas.props.onSelectLayer(2); canvas = render();
  assert.equal(canvas.props.paint.layer, 2); assert.equal(canvas.props.paint.tile, 0);
  canvas.props.onSelectLayer(4); canvas = render();
  assert.equal(canvas.props.activeLayer, 4); assert.equal(canvas.props.palette.props.tool, "select");
  assert.equal(canvas.props.paint, undefined, "Actors selects objects rather than painting tile data");
  canvas.props.onSelectLayer(2); canvas.props.palette.props.onTool("erase"); canvas = render();
  assert(!elements(canvas.props.inspectorChildren).some(e => e.type?.name === "MapTilePicker"));
  const paletteState = hooks();
  const Palette = load("MapCreationPalette", { react: paletteState.api }).MapCreationPalette;
  let palette = Palette(canvas.props.palette.props);
  elements(palette).find(e => e.props?.["aria-label"] === "Map properties").props.onClick(); canvas = render();
  assert.equal(canvas.props.palette.props.tool, "select"); assert.equal(canvas.props.paint, undefined);
  assert(elements(canvas.props.inspectorChildren).some(e => e.type === placeholder && e.props.map === map && e.props.onEdit), "map icon opens dimension properties");
  canvas.props.palette.props.onTool("erase"); canvas = render(); palette = Palette(canvas.props.palette.props);
  palette.props.onKeyDown({ key: "Escape", preventDefault() {}, stopPropagation() {} }); canvas = render();
  assert.equal(canvas.props.palette.props.tool, "erase", "Escape in the palette retains the active tool");
  canvas.props.palette.props.onTool("erase"); canvas = render(); palette = Palette(canvas.props.palette.props);
  let playerButton = elements(palette).find(e => e.props?.["aria-label"] === "Objects palette tool");
  playerButton.props.onClick();
  canvas = render(); assert.equal(canvas.props.paint, undefined); assert(canvas.props.placementActive);
  canvas.props.onPlace({ x: 64, y: 64 });
  canvas = render();
  assert.equal(canvas.props.palette.props.tool, "select"); assert.equal(canvas.props.paint, undefined); assert(!canvas.props.placementActive);
  const first: any = Object.values(props.layout.worldDraft.value.objects)[0];
  const id = first.entityId;
  canvas.props.onSelectMap(); canvas = render(); canvas.props.onSelectEntity(id); canvas = render();
  assert(elements(canvas.props.inspectorChildren).some(e => e.type === "h3" && e.props.children === "Placement"));
  assert(canvas.props.onDeleteSelection, "selecting an unfinished Player must enable deletion");

  // Dispatch the actual SVG target → canvas pointer callbacks, with a zoomed view.
  const viewState = hooks();
  const Workspace = load("MapWorkspace", { react: viewState.api }).MapWorkspace;
  const viewKey = JSON.stringify(["test", "map_1"]);
  const view = Workspace({ ...canvas.props, views: { [viewKey]: { x: -40, y: 50, zoom: 2 } } });
  const target = { focus() {}, setPointerCapture() {}, hasPointerCapture() { return true; }, releasePointerCapture() {} };
  viewState.refs[0].current = target;
  const viewport = elements(view).find(e => e.props?.["aria-label"] === "Map viewport");
  const actor = elements(view).find(e => e.type === "g" && e.props?.onPointerDown);
  assert(actor, "unfinished Player must have an interactive canvas target");
  let stopped = false;
  actor.props.onPointerDown({ button: 0, pointerId: 1, clientX: 100, clientY: 100, stopPropagation() { stopped = true; } });
  assert(stopped, "actor selection must not fall through to map selection");
  viewport.props.onPointerMove({ pointerId: 1, clientX: 166, clientY: 166 });
  viewport.props.onPointerUp({ pointerId: 1, currentTarget: target });
  assert.deepEqual([props.layout.worldDraft.value.objects[first.objectId].x, props.layout.worldDraft.value.objects[first.objectId].y], [96, 96]);
  canvas = render();
  assert(elements(canvas.props.inspectorChildren).some(e => e.type === "button" && e.props.children === "Delete object" && !e.props.disabled));
  // This callback reads the currently selected actor; a new render mirrors commit.
  const keyView = Workspace(canvas.props);
  const keyCanvas = elements(keyView).find(e => e.props?.["aria-label"] === "Map viewport");
  keyCanvas.props.onKeyDown({ key: "Delete", repeat: false, preventDefault() {}, stopPropagation() {} });
  assert(props.layout.worldDraft.value.objects[first.objectId], "canvas Delete must not remove an old Player selection behind the active layer");
  void canvas.props.onDeleteEntities([id]);
  assert(!props.layout.worldDraft.value.objects[first.objectId]);
  canvas = render();
  canvas.props.palette.props.onTool("player"); canvas = render();
  canvas.props.onPlace({ x: 32, y: 32 }); canvas = render();
  const second: any = Object.values(props.layout.worldDraft.value.objects)[0];
  canvas.props.palette.props.onTool("player"); canvas = render();
  canvas.props.onPlace({ x: 128, y: 32 }); canvas = render();
  assert.equal(Object.keys(props.layout.worldDraft.value.objects).length, 2, "incomplete objects never block another placement");
  canvas.props.onSelectEntity(second.entityId); canvas = render();
  assert.equal(canvas.props.selectedEntity, second.entityId);
  canvas.props.onDeleteSelection(); canvas = render();
  assert.equal(Object.keys(props.layout.worldDraft.value.objects).length, 1);
  assert.equal(props.scene.machine_logic, undefined, "placing/deleting objects never manufactures gameplay");
  // An old saved project can still name a deleted map. The actual asset lookup,
  // not that stale string, determines whether the creation tool is available.
  let creations = 0;
  props.document = { map_assets: [] };
  props.onNewMap = async () => { creations++; };
  canvas = render();
  palette = Palette(canvas.props.palette.props);
  const newMapButton = elements(palette).find(e => e.props?.["aria-label"] === "New map");
  assert(newMapButton && !newMapButton.props.disabled);
  newMapButton.props.onClick();
  assert.equal(creations, 1, "missing bound asset must not disable New map");
  console.log(`Map Player ${gesture}: leave erase, place, select, drag at zoom and Delete passed.`);
}

{
  const props: any = { scene: { scene_id: "main", display_name: "Main", objects: [] }, projectPath: "remember-paint",
    document: { assets: [], map_assets: [{ asset_id: "map_1", source_path: "assets/studio-maps/map_1/map.json", snapshot: {
      width: 8, height: 8, tilewidth: 16, tileheight: 16, layers: [], tilesets: [{ firstgid: 3, columns: 4, tilecount: 8,
        tilewidth: 16, tileheight: 16, image: "tiles.png", imagewidth: 64, imageheight: 32 }] } }] },
    layout: { nodes: {}, paths: {}, mapAttachment: { asset: "map_1", backgrounds: [1, 2], collision: 3, objects: 4 } },
    disabled: false, service: null, saveContext: { revision: "1:1", ready: true }, onDirty() {}, onEditMap() {}, mapIcon: "" };
  const mount = () => {
    const state = hooks();
    const Workspace = load("MapAuthoringWorkspace", { react: state.api,
      "./mapSetup": { ...setup, canSetUpMap: () => true },
      "./useAutomaticEditor": { useAutomaticEditor: (source: any) => ({ value: source, error: "", pending: false }) },
    }).MapAuthoringWorkspace;
    return () => { state.reset(); return Workspace(props); };
  };
  const picker = (canvas: any) => elements(canvas.props.inspectorChildren).find(e => e.type?.name === "MapTilePicker");
  const source = JSON.stringify(props);
  let render = mount(), canvas = render();
  canvas.props.palette.props.onTool("paint"); canvas = render();
  picker(canvas).props.onSheetChange("map:3"); canvas = render();
  picker(canvas).props.onStamp({ width: 2, height: 2, tiles: [4, 5, 8, 9] });
  render = mount(); canvas = render(); // Leave and remount the whole Map workspace.
  canvas.props.palette.props.onTool("fill"); canvas = render();
  assert.equal(picker(canvas).props.chosenSheet, "map:3");
  assert.equal(canvas.props.paint.tile, 4);
  assert.equal(canvas.props.paint.fill, true);
  assert.deepEqual(JSON.parse(JSON.stringify(canvas.props.paint.stamp.tiles)), [4, 5, 8, 9]);
  canvas.props.palette.props.onTool("erase"); canvas = render();
  canvas.props.palette.props.onTool("paint"); canvas = render();
  assert.equal(picker(canvas).props.chosenSheet, "map:3");
  assert.equal(canvas.props.paint.tile, 4);
  assert.equal(JSON.stringify(props), source, "remembering tools never edits the project source");
  props.document.map_assets[0].snapshot.tilesets = [];
  canvas = render();
  assert.equal(canvas.props.paint.tile, 2); assert.equal(canvas.props.paint.stamp, undefined, "removed artwork cannot leave an invalid stamp active");
  console.log("Paint selection: workspace remount, paint/bucket/erase switching, preserved source and stale artwork fallback passed.");
}

// Exercise the visible layer buttons through the workspace's real visibility state.
{
  const state = hooks(), Workspace = load("MapWorkspace", { react: state.api }).MapWorkspace;
  const layers = [
    { id: 1, type: "tilelayer", name: "Background 1", data: [1] },
    { id: 2, type: "tilelayer", name: "Background 2", data: [0] },
    { id: 3, type: "tilelayer", name: "Collision", data: [2] },
    { id: 4, type: "objectgroup", name: "Actors", objects: [] },
  ];
  const document = { map_assets: [{ asset_id: "map_1", source_path: "map.json", snapshot: { width: 1, height: 1, tilewidth: 32, tileheight: 32, layers } }] };
  const before = JSON.stringify(document);
  let selected = 1;
  const props: any = { document, projectPath: "test", assetId: "map_1", scene: { machine_logic: { map_scene: { asset_ref: "map_1", collision_layer: 3, object_layer: 4 } } },
    paint: { layer: 1, tile: 2 }, placementMarker: { id: 1, x: 0, y: 0, label: "Player", pending: true },
    onSelectLayer: (id: number) => { selected = id; } };
  const render = () => { state.reset(); return Workspace({ ...props, activeLayer: selected }); };
  let view = render();
  const toolbar = () => elements(view).find(e => e.type === MapLayerToolbar);
  const button = (label: string) => elements(MapLayerToolbar(toolbar().props)).find(e => e.props?.["aria-label"] === label);
  button("Hide Background 1").props.onClick(); view = render();
  assert.equal(selected, 1, "visibility never switches the editing layer");
  assert.equal(button("Edit Background 1").props["aria-pressed"], true);
  assert.equal(toolbar().props.hidden[1], true);
  assert(!elements(view).some(e => e.type === "title" && e.props.children === "Background 1"));
  // A hidden edit target must not accept an invisible paint stroke.
  elements(view).find(e => e.props?.["aria-label"] === "Map viewport").props.onPointerDown({ button: 0 });
  button("Edit Background 1").props.onClick(); view = render();
  assert.equal(toolbar().props.hidden[1], false, "selecting a hidden layer reveals it");
  button("Edit Collision").props.onClick(); view = render();
  assert.equal(selected, 3); assert.equal(toolbar().props.hidden[1], false);
  button("Hide Objects").props.onClick(); view = render();
  assert(!elements(view).some(e => e.type === "text" && Array.isArray(e.props.children) && e.props.children[0] === "Player"), "hidden actors also hide the selection marker");
  button("Show referenced object artwork").props.onClick(); view = render();
  assert.equal(toolbar().props.showArtwork, false);
  assert.equal(selected, 3);
  assert.equal(JSON.stringify(document), before, "layer toolbar changes only editor view state");
  console.log("Map layer toolbar: independent editing/visibility, reveal-on-select, hidden paint/actors and artwork toggle passed.");
}

{
  const state = hooks(); let stateCalls = 0;
  const Picker = load("MapTilePicker", { react: { ...state.api,
    useState(initial: any) { return state.api.useState(stateCalls++ === 1 ? "data:image/png;base64,test" : initial); },
  } }).MapTilePicker;
  const sheet = { firstgid: 3, columns: 4, tilecount: 8, tilewidth: 16, tileheight: 16, image: "tiles.png", imagewidth: 64, imageheight: 32 };
  const props: any = { map: { asset_id: "map_1", source_path: "map.json", snapshot: { tilewidth: 16, tileheight: 16, tilesets: [sheet] } },
    assets: [], projectPath: "test", tile: 3, disabled: false,
    onTile: (tile: number) => { props.tile = tile; props.stamp = undefined; },
    onStamp: (stamp: any) => { props.stamp = stamp; props.tile = stamp.tiles[0]; },
  };
  const render = () => { state.reset(); stateCalls = 0; return Picker(props); };
  const svg = elements(render()).find(e => e.type === "svg");
  const target = { focus() {}, setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 128, height: 64 }) };
  const pointer = (x: number, y: number) => ({ button: 0, pointerId: 1, clientX: x, clientY: y, currentTarget: target, preventDefault() {} });
  svg.props.onPointerDown(pointer(40, 8));
  svg.props.onPointerMove(pointer(80, 40));
  svg.props.onPointerUp(pointer(80, 40));
  assert.deepEqual(JSON.parse(JSON.stringify(props.stamp)), { width: 2, height: 2, tiles: [4, 5, 8, 9] });
  const selected = elements(render()).find(e => e.type === "rect");
  assert.equal(selected.props.width, 32); assert.equal(selected.props.height, 32);
  // Reverse dragging must select the same arrangement, not reverse the pixels.
  svg.props.onPointerDown(pointer(80, 40)); svg.props.onPointerUp(pointer(40, 8));
  assert.deepEqual(JSON.parse(JSON.stringify(props.stamp.tiles)), [4, 5, 8, 9]);
  const single = elements(render()).find(e => e.type === "svg");
  single.props.onPointerDown(pointer(8, 8)); single.props.onPointerUp(pointer(8, 8));
  assert.equal(props.stamp.width, 1); assert.equal(props.stamp.height, 1);
  console.log("Spritesheet pointer selection: forward/reverse rectangle, selection outline and return to a single tile passed.");
}

{
  const state = hooks(), refs: any[] = [];
  let refIndex = 0, stateIndex = 0, effects: any[] = [], layouts: any[] = [], wheel: any;
  const Picker = load("MapTilePicker", { react: { ...state.api,
    useRef(initial: any) { return refs[refIndex++] ?? (refs[refIndex - 1] = { current: initial }); },
    useState(initial: any) { return state.api.useState(stateIndex++ === 1 ? "data:image/png;base64,test" : initial); },
    useEffect(effect: any) { effects.push(effect); }, useLayoutEffect(effect: any) { layouts.push(effect); },
  } }).MapTilePicker;
  const props: any = { map: { asset_id: "sheet-zoom", source_path: "map.json", snapshot: { tilewidth: 16, tileheight: 16,
    tilesets: [{ firstgid: 3, columns: 32, tilecount: 1024, tilewidth: 16, tileheight: 16, image: "sheet.png", imagewidth: 512, imageheight: 512 }] } },
    projectPath: "test", tile: 3, assets: [], disabled: false,
    onTile(tile: number) { props.tile = tile; }, onStamp(stamp: any) { props.stamp = stamp; } };
  const render = () => { state.reset(); refIndex = 0; stateIndex = 0; effects = []; layouts = []; return Picker(props); };
  let tree = render();
  const container: any = { clientWidth: 256, clientHeight: 256, clientLeft: 0, clientTop: 0, scrollLeft: 100, scrollTop: 100,
    getBoundingClientRect: () => ({ left: 10, top: 20 }), addEventListener: (_: string, listener: any) => { wheel = listener; }, removeEventListener() {} };
  elements(tree).find(e => e.props?.className === "map-tile-sheet-scroll").props.ref.current = container;
  effects[1](); // Install the real non-passive wheel listener on the scroll area.
  let prevented = false, stopped = false;
  wheel({ deltaY: -120, deltaMode: 0, timeStamp: 100, clientX: 60, clientY: 80,
    preventDefault() { prevented = true; }, stopPropagation() { stopped = true; } });
  tree = render(); layouts.forEach(effect => effect());
  assert(prevented && stopped, "sheet zoom never scrolls the inspector or the map canvas");
  let svg = elements(tree).find(e => e.type === "svg");
  assert.equal(svg.props.width, 1536, "wheel advances 200% to 300%");
  assert.equal(container.scrollLeft, 175); assert.equal(container.scrollTop, 180);
  const target = { focus() {}, setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1536, height: 1536 }) };
  const pointer = (x: number, y: number) => ({ button: 0, pointerId: 1, clientX: x, clientY: y, currentTarget: target, preventDefault() {} });
  svg.props.onPointerDown(pointer(50, 1)); svg.props.onPointerUp(pointer(100, 50));
  assert.deepEqual(JSON.parse(JSON.stringify(props.stamp)), { width: 2, height: 2, tiles: [4, 5, 36, 37] }, "zoom preserves source-sheet tile selection");
  tree = render();
  elements(tree).find(e => e.type === "button" && e.props.children === "Fit width").props.onClick();
  tree = render(); layouts.forEach(effect => effect());
  svg = elements(tree).find(e => e.type === "svg");
  assert.equal(svg.props.width, 256); assert.equal(svg.props.style.imageRendering, "auto");
  assert.equal(container.scrollLeft, 0); assert.equal(container.scrollTop, 0);
  elements(tree).find(e => e.props?.["aria-label"] === "Spritesheet actual size").props.onClick();
  tree = render();
  assert.equal(elements(tree).find(e => e.type === "svg").props.width, 512);
  assert.equal(elements(tree).find(e => e.type === "svg").props.style.imageRendering, "pixelated");
  console.log("Spritesheet zoom: real wheel handler, pointer anchoring, group selection at 300%, Fit width and actual-size reset passed.");
}

{
  const state = hooks(), Workspace = load("MapWorkspace", { react: state.api }).MapWorkspace;
  const commits: any[] = [];
  const target = { focus() {}, setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {},
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, height: 400 }) };
  const props: any = { document: { map_assets: [{ asset_id: "map_1", source_path: "map.json", snapshot: { width: 8, height: 8, tilewidth: 16, tileheight: 16,
    layers: [{ id: 1, type: "tilelayer", width: 8, height: 8, data: Array(64).fill(0) }] } }] }, assetId: "map_1", projectPath: "test",
    views: { [JSON.stringify(["test", "map_1"])]: { x: -40, y: 50, zoom: 2 } },
    paint: { layer: 1, tile: 4, stamp: { width: 2, height: 2, tiles: [4, 5, 8, 9] } }, onPaint: async (cells: any[]) => { commits.push(cells); },
  };
  const view = Workspace(props); state.refs[0].current = target;
  const viewport = elements(view).find(e => e.props?.["aria-label"] === "Map viewport");
  const pointer = (x: number, y: number) => ({ button: 0, pointerId: 1, clientX: 10 - 40 + (x * 16 + 1) * 2,
    clientY: 20 + 50 + (y * 16 + 1) * 2, currentTarget: target, preventDefault() {} });
  viewport.props.onPointerDown(pointer(2, 2));
  viewport.props.onPointerMove(pointer(3, 2)); // Still within the first stamp footprint.
  viewport.props.onPointerMove(pointer(4, 2));
  viewport.props.onPointerUp(pointer(4, 2));
  assert.equal(commits.length, 1, "the full drag is one paint transaction");
  assert.deepEqual(JSON.parse(JSON.stringify(commits[0])), [
    { x: 2, y: 2, tile: 4 }, { x: 3, y: 2, tile: 5 }, { x: 2, y: 3, tile: 8 }, { x: 3, y: 3, tile: 9 },
    { x: 4, y: 2, tile: 4 }, { x: 5, y: 2, tile: 5 }, { x: 4, y: 3, tile: 8 }, { x: 5, y: 3, tile: 9 },
  ]);
  viewport.props.onPointerDown(pointer(7, 7)); viewport.props.onPointerUp(pointer(7, 7));
  assert.deepEqual(JSON.parse(JSON.stringify(commits[1])), [{ x: 7, y: 7, tile: 4 }]);
  viewport.props.onPointerDown(pointer(0, 0)); viewport.props.onPointerCancel(); viewport.props.onPointerUp(pointer(0, 0));
  assert.equal(commits.length, 2, "cancelled stamps never commit");
  let prevented = false, stopped = false;
  viewport.props.onPointerDown(pointer(0, 0));
  viewport.props.onKeyDown({ key: "Escape", currentTarget: target, preventDefault() { prevented = true; }, stopPropagation() { stopped = true; } });
  viewport.props.onPointerUp(pointer(0, 0));
  assert.equal(commits.length, 2, "Escape abandons the stroke");
  assert(prevented && stopped, "Escape cannot reach the project-selection shortcut");
  viewport.props.onPointerDown(pointer(0, 0)); viewport.props.onPointerUp(pointer(0, 0));
  assert.equal(commits.length, 3, "the same brush remains usable after Escape");
  console.log("Map stamp pointer workflow: zoom/pan coordinates, non-overlapping group drag, single commit, boundary clipping and cancel passed.");
}

{
  const state = hooks(), Workspace = load("MapWorkspace", { react: state.api }).MapWorkspace;
  const props: any = { document: { map_assets: [{ asset_id: "map_1", source_path: "map.json", snapshot: {
    width: 8, height: 8, tilewidth: 16, tileheight: 16, layers: [{ id: 1, type: "tilelayer", data: Array(64).fill(0) }] } }] },
    assetId: "map_1", projectPath: "hover", views: { [JSON.stringify(["hover", "map_1"])]: { x: 0, y: 0, zoom: 2 } }, paint: { layer: 1, tile: 7 } };
  const render = () => { state.reset(); return Workspace(props); };
  const preview = (tree: any) => elements(tree).find(e => e.props?.["aria-label"] === "Tile stamp preview");
  let tree = render();
  elements(tree).find(e => e.props?.["aria-label"] === "Map viewport").props.onPointerMove({ pointerId: 1, clientX: 65, clientY: 97,
    currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0 }) } });
  tree = render();
  assert.equal(preview(tree).props.x, 32); assert.equal(preview(tree).props.y, 48);
  assert.equal(preview(tree).props.width, 16);
  const artwork = elements(preview(tree)).find(e => e.props?.columns === 1);
  assert.deepEqual(JSON.parse(JSON.stringify(artwork.props.data)), [7]);
  props.paint.tile = 9; tree = render();
  assert.equal(elements(preview(tree)).find(e => e.props?.columns === 1).props.data[0], 9);
  props.paint.tile = 0; assert(!preview(render()), "erase must not display tile artwork");
  console.log("Single-tile hover preview: selected artwork, zoomed cell position, brush changes and erase exclusion passed.");
}

{
  const state = hooks(), Workspace = load("MapWorkspace", { react: state.api }).MapWorkspace;
  const commits: any[] = [];
  const target = { focus() {}, getBoundingClientRect: () => ({ left: 10, top: 20 }) };
  const terrain = [0, 0, 2, 0, 2, 0, 2, 2, 0];
  const props: any = { document: { map_assets: [{ asset_id: "map_1", source_path: "map.json", snapshot: { width: 3, height: 3, tilewidth: 16, tileheight: 16,
    layers: [{ id: 1, type: "tilelayer", data: Array(9).fill(8) }, { id: 2, type: "tilelayer", data: terrain }] } }] },
    assetId: "map_1", projectPath: "fill-test", views: { [JSON.stringify(["fill-test", "map_1"])]: { x: -40, y: 50, zoom: 2 } },
    paint: { layer: 2, tile: 7, fill: true }, onPaint: async (cells: any[]) => { commits.push(cells); } };
  const view = Workspace(props);
  const viewport = elements(view).find(e => e.props?.["aria-label"] === "Map viewport");
  const pointer = { button: 0, pointerId: 1, clientX: 10 - 40 + 2, clientY: 20 + 50 + 2, currentTarget: target, preventDefault() {} };
  viewport.props.onPointerDown(pointer);
  viewport.props.onPointerDown(pointer); // Save is still pending: don't duplicate the fill.
  assert.equal(commits.length, 1);
  assert.deepEqual(commits[0].map((c: any) => c.y * 3 + c.x).sort(), [0, 1, 3]);
  assert.deepEqual(terrain, [0, 0, 2, 0, 2, 0, 2, 2, 0]);
  console.log("Bucket pointer: zoom/pan, selected layer and one transaction while pending passed.");
}

// Imported actors and local actors without Player/facing metadata remain inspectable.
for (const native of [false, true]) {
  const map: any = { asset_id: "world", source_path: native ? "assets/studio-maps/world/map.json" : "world.tmj", edits: [], snapshot: {
    width: 12, height: 10, tilewidth: 32, tileheight: 32, layers: [
      ...[1, 2, 3].map(id => ({ id, type: "tilelayer", data: [] })),
      { id: 4, type: "objectgroup", name: "Actors", x: 1, offsety: 4, objects: [
        { id: 2, name: "player_spawn", x: 32, y: 32 }, { id: 3, name: "chest", x: 64, y: 32 },
        { id: 8, name: "patrol_b", x: 96, y: 32 },
      ] },
    ],
  } };
  const scene: any = { scene_id: "room", display_name: "Room", objects: ["player", "chest", "patrol_b"].map(object_id => ({
    object_id, kind: "sprite", width: 32, height: 32, z_order: 1, defaults: { visual_ref: "art", visible: true, x: 0, y: 0 },
  })), machine_logic: {
    machines: [], routes: [], world_positions: [2, 3, 9].map((id, i) => ({ asset_id: "world", entity_ref: `object:${id}`,
      object_ref: ["player", "chest", "patrol_b"][i], offset_x: 0, offset_y: 0 })),
    map_scene: { asset_ref: "world", object_layer: 4, collision_layer: 3, background_layers: [1, 2],
      local_entities: [{ id: 9, name: "Patrol B", x: 128, y: 36, width: 32, height: 32, properties: [] }] },
  } };
  const document: any = { scenes: [scene], map_assets: [map], compiled_asset_frames: [{ frame_id: "art", width: 32, height: 32 }] };
  const before = JSON.stringify(document), authorState = hooks();
  let writes = 0;
  const Authoring = load("MapAuthoringWorkspace", { react: authorState.api, "./mapSetup": { ...setup, canSetUpMap: () => false },
    "./useAutomaticEditor": { useAutomaticEditor: (source: any) => ({ value: source, error: "", pending: false, edit() { writes++; } }) },
  }).MapAuthoringWorkspace;
  const props: any = { document, scene, projectPath: "actor-inspection", layout: { nodes: {}, paths: {} }, service: null,
    disabled: true, saveContext: { revision: "1", ready: false }, onDirty() {}, mapIcon: "" };
  const renderAuthor = () => { authorState.reset(); return Authoring(props); };
  let canvas = renderAuthor();
  const viewState = hooks(), Workspace = load("MapWorkspace", { react: viewState.api }).MapWorkspace;
  const renderMap = () => { viewState.reset(); return Workspace(canvas.props); };
  for (const artwork of [true, false, true]) {
    let view = renderMap();
    elements(view).find(e => e.type === MapLayerToolbar).props.onArtwork(artwork);
    for (const id of [2, 3, 9, 8]) {
      view = renderMap(); let stopped = false;
      elements(view).find(e => e.props?.["data-map-entity"] === id).props.onPointerDown({ button: 0, stopPropagation() { stopped = true; } });
      assert(stopped, "actor click cannot fall through to map selection");
      canvas = renderAuthor(); view = renderMap();
      assert.equal(canvas.props.selectedEntity, id);
      const inspector = elements(canvas.props.inspectorChildren).find(e => e.type === MapActorInspector);
      assert.equal(inspector?.props.actor.id, id, "the actual actor reaches the inspector even without editing capabilities");
      assert(elements(view).some(e => e.props?.["aria-label"] === `Selected object: ${inspector.props.actor.label}`));
      const text = renderToStaticMarkup(createElement(MapActorInspector, inspector.props));
      assert.equal(text.includes("Unbound map marker"), id === 8);
      assert.equal(writes, 0, "selection and artwork toggling must not author any data");
    }
  }
  const actors = mapActors(map, scene);
  assert.deepEqual(actors.find(a => a.id === 2) && [actors[0].x, actors[0].y], [64, 36], "imported layer offsets are included");
  assert.deepEqual([actors.find(a => a.id === 9)!.x, actors.find(a => a.id === 9)!.y], [128, 36], "local placements are already in world coordinates");
  assert.equal(mapActors({ ...map, asset_id: "unrelated" }, scene).some(a => a.bindings.length || a.local), false, "entity IDs alone cannot link across map assets");
  canvas.props.onSelectMap(); canvas = renderAuthor();
  assert.equal(canvas.props.selectedEntity, undefined, "map selection clears the actor highlight");
  if (native) {
    canvas.props.onSelectLayer(4); canvas = renderAuthor();
    const selection = elements(renderMap()).find(e => e.type?.name === "MapBoxSelection");
    assert.equal(selection.props.disabled, false, "inspection does not require mutation capabilities");
    assert.equal(selection.props.items.length, 4, "native actor-layer selection includes imported and unbound entities");
    assert(selection.props.items.every((item: any) => item.movable === false && item.deletable === false));
  }
  assert.equal(JSON.stringify(document), before);
  console.log(`${native ? "Native" : "Imported"} map actor inspection: artwork on/off, all sources, missing edit capability, unbound markers and immutable selection passed.`);
}
