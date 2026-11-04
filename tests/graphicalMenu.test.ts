/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GraphicalMenuWorkspace, MenuRuntimeStatus } from "../src/GraphicalMenuWorkspace";
import { MenuGraphicBindingEditor } from "../src/MenuGraphicBindingEditor";
import { MenuInventoryEditor } from "../src/MenuInventoryEditor";
import { MenuComponentFields } from "../src/MenuComponentInspector";
import { newMenuComponent, menuEditCommands, menuCommandSupported, menuAuthoringCommands } from "../src/menuComponent";
import { bindMenuGraphic, canSetMenuOpening, createMenuOpening, withMenuOpening, menuOpeningHandlers, menuPageHierarchy } from "../src/graphicalMenu";
import { canBuildProject } from "../src/exportReadiness";
assert.equal(typeof GraphicalMenuWorkspace, "function");

const menu = newMenuComponent(2);
menu.pages[0].entries = [{ entry_id: "shield", label: "Shield editor name", kind: "choice", draft_ref: "equipment", value: true }];
menu.pages[0].neighbors = { shield: { left: "shield" } };
const cap: any = { source_version: 2, source_versions: [1, 2], host_editing: true, commands: ["scene.menu.set", "scene.menu.scope.set", "scene.menu.binding.upsert"] };
assert(menuCommandSupported({ operations: ["project.apply_commands"], menu_component: cap } as any, { menu_component: cap } as any, "scene.menu.binding.upsert"));
const bound = bindMenuGraphic(menu, { object_ref: "border", page_ref: "root", entry_ref: "shield", when_selected: { visible: true } });
assert.deepEqual(menuEditCommands("main", menu, bound).map(c => c.kind), ["scene.menu.scope.set", "scene.menu.binding.upsert"]);
assert.deepEqual(menu.scope?.objects, []);
assert.throws(() => bindMenuGraphic(newMenuComponent(), { object_ref: "border", page_ref: "root" }), /Legacy/);
const scene: any = { schema_version: 2, scene_id: "main", display_name: "Main", objects: [], states: [{ state_id: "playing", display_name: "Playing" }],
  input_actions: [{ action_id: "b", logical_source: "BUTTON_B" }], machine_logic: { model: "scene_machines_v1", machines: [{ machine_id: "player", display_name: "Player", states: ["playing"], entry_state: "playing", object_writes: [] }], input_receivers: {}, routes: [], events: [] } };
const created = createMenuOpening(scene, menu.menu_id, "player", "playing", "b");
assert.deepEqual(created.commands.map(c => c.kind), ["scene.machines.set", "scene.response.set"]);
assert.deepEqual(scene.machine_logic.routes, []); assert(!menu.open);
assert(canSetMenuOpening(scene, created.route)); assert.equal(withMenuOpening(scene, created.route, "other").response?.nodes[0].kind, "actions");
assert.throws(() => createMenuOpening({ ...scene, machine_logic: { ...scene.machine_logic, input_receivers: { b: "another" } } }, menu.menu_id, "player", "playing", "b"), /another machine/);
assert.equal(menuOpeningHandlers({ ...scene, machine_logic: { ...scene.machine_logic, routes: [created.route] } }, menu.menu_id).length, 1);
const choices = { ...menu, apply_owner: "player", drafts: [{ draft_id: "equipment", source: { variable_scope: "package" as const, variable_ref: "equipped" } }] };
const ownerScene = { ...scene, machine_logic: { ...scene.machine_logic, machines: scene.machine_logic.machines.map((m: any) => ({ ...m, variable_writes: [] })) } };
const ownerCommands: any[] = menuAuthoringCommands(ownerScene, choices);
assert.deepEqual(ownerCommands[0].machine_logic.machines[0].variable_writes, [{ scope: "package", variable_ref: "equipped" }]);
assert.deepEqual(ownerCommands[0].machine_logic.routes, [], "binding an owner creates no handler or forwarding action");
assert.throws(() => menuAuthoringCommands({ ...ownerScene, machine_logic: { ...ownerScene.machine_logic, machines: [...ownerScene.machine_logic.machines, { machine_id: "other", display_name: "Other", variable_writes: [{ scope: "package", variable_ref: "equipped" }] }] } }, choices), /Other/);
assert.deepEqual(menuPageHierarchy({ ...menu, pages: [...menu.pages.map(p => ({ ...p, entries: [{ entry_id: "child", label: "Child", kind: "submenu" as const, page_ref: "child" }] })), { page_id: "orphan", title: "Unlinked", entries: [] }, { page_id: "child", title: "Child", entries: [] }] }).map(r => [r.page.page_id, r.depth, r.unlinked]), [["root", 0, false], ["child", 1, false], ["orphan", 0, true]]);
const statusHtml = renderToStaticMarkup(createElement(MenuRuntimeStatus, { menu: choices, preview: { variables: {}, package_variables: { equipped: false }, menu_component: { visible: true, page_id: "root", selected_entry: "shield", drafts: { equipment: true } } } as any }));
assert(statusHtml.includes("Focused: Shield editor name")); assert(statusHtml.includes("Chosen: Shield editor name")); assert(statusHtml.includes("Applied: false"));
assert(!canSetMenuOpening(scene, { ...created.route, response: { root: "busy", nodes: [{ node_id: "busy", kind: "actions", actions: [{ kind: "play_sfx", cue_ref: "cue" }], next: "stay" }, { node_id: "stay", kind: "return" }] } }));
const inventoryDocument: any = { project: { inventory: { items: [{ item_id: "shield", display_name: "Shield", initial_count: 0, max_count: 1 }] } }, scenes: [scene] };
const html = renderToStaticMarkup(createElement(MenuGraphicBindingEditor, { menu: bound, binding: bound.presentation.kind === "objects" ? bound.presentation.bindings[0] : null!, object: { object_id: "border", kind: "outline_rect", defaults: {} } as any,
  document: inventoryDocument, disabled: false, onChange() {}, onSelectEntry() {} }));
for (const text of ["Page decoration", "Focused", "Chosen", "Unavailable"]) assert(html.includes(text), text);
const fields = renderToStaticMarkup(createElement(MenuComponentFields, { value: menu, scene, document: inventoryDocument, capability: cap, disabled: false, onChange() {} }));
assert(!fields.includes("List presentation")); assert(fields.includes("Entry name (editor only)") === false, "page selection has no entry properties");

function hooks() { let index = 0; const values: any[] = []; return { reset() { index = 0; }, api: {
  useState(initial: any) { const at = index++; if (!(at in values)) values[at] = typeof initial === "function" ? initial() : initial; return [values[at], (next: any) => { values[at] = typeof next === "function" ? next(values[at]) : next; }]; },
  useRef(initial: any) { const at = index++; if (!(at in values)) values[at] = { current: initial }; return values[at]; }, useEffect() {},
} }; }
function load(name: string, overrides: Record<string, any>) { const file = path.resolve(__dirname, `../src/${name}.js`), request = createRequire(file), exports = {};
  vm.runInNewContext(fs.readFileSync(file, "utf8"), { exports, require: (id: string) => overrides[id] ?? request(id), structuredClone }); return exports as any;
}
function elements(tree: any): any[] { return !tree || typeof tree !== "object" ? [] : Array.isArray(tree) ? tree.flatMap(elements) : [tree, ...elements(tree.props?.children)]; }
const flush = () => new Promise(resolve => setImmediate(resolve));
async function callbacks() {
  const state = hooks(), applied: any[] = [];
  const props: any = { value: structuredClone(menu), scene: structuredClone(scene), document: inventoryDocument, disabled: false, selection: { kind: "page", pageId: "root" }, supports: () => true, fields: null, inspectorTarget: {},
    onSelect(s: any) { props.selection = s; }, onChange(m: any) { props.value = m; }, async onApply(commands: any[], menuDraft?: any) { applied.push(...commands); for (const c of commands) {
      if (c.kind === "object.add") props.scene.objects.push(c.object);
      if (c.kind === "object.set_defaults") Object.assign(props.scene.objects.find((o: any) => o.object_id === c.object_id).defaults, c.properties);
      if (c.kind === "object.delete") props.scene.objects = props.scene.objects.filter((o: any) => o.object_id !== c.object_id);
      if (c.kind === "scene.menu.binding.remove") props.scene.menu_component.presentation.bindings = props.scene.menu_component.presentation.bindings.filter((b: any) => b.object_ref !== c.object_ref);
      if (c.kind === "scene.menu.scope.set") props.scene.menu_component.scope = c.scope;
      if (c.kind === "scene.menu.binding.upsert") props.scene.menu_component.presentation.bindings.push(c.binding);
    } if (menuDraft) props.value = menuDraft; else if (props.scene.menu_component) props.value = structuredClone(props.scene.menu_component); return true; } };
  const component = load("GraphicalMenuWorkspace", { react: state.api, "react-dom": { createPortal: (content: any) => content } }).GraphicalMenuWorkspace;
  const render = () => { state.reset(); const tree = component(props); const canvas = elements(tree).find(e => e.props?.className?.startsWith("menu-device-canvas")); canvas.props.ref.current = { getBoundingClientRect: () => ({ left: 0, top: 0 }) }; return tree; };
  const tool = (name: string) => elements(render()).find(e => e.props?.["aria-label"] === name);
  tool("Add rectangle").props.onClick();
  let canvas = elements(render()).find(e => e.props?.className?.startsWith("menu-device-canvas"));
  const event = (x: number, y: number) => ({ button: 0, pointerId: 1, clientX: x * 3, clientY: y * 3, preventDefault() {}, currentTarget: { setPointerCapture() {}, focus() {} } });
  canvas.props.onPointerDown(event(20, 25)); canvas.props.onPointerUp(event(43, 48)); await flush();
  assert.equal(applied[0].kind, "object.add"); assert.equal(props.scene.objects[0].width, 24);
  assert.equal(props.value.presentation.bindings[0].entry_ref, undefined, "placing decoration does not create a selectable entry or invent a binding");
  let binding = elements(render()).find(e => e.type?.name === "MenuGraphicBindingEditor");
  assert(binding); binding.props.onChange({ ...binding.props.binding, entry_ref: "shield", when_selected: { visible: true } });
  assert.equal(props.value.presentation.bindings[0].entry_ref, "shield");
  const beforeNeighbors = structuredClone(props.value.pages[0].neighbors);
  let object = elements(render()).find(e => e.props?.className?.startsWith("menu-page-object"));
  object.props.onPointerDown(event(21, 26)); canvas = elements(render()).find(e => e.props?.className?.startsWith("menu-device-canvas"));
  canvas.props.onPointerDown(event(21, 26)); canvas.props.onPointerUp(event(31, 36)); await flush();
  assert.equal(applied.at(-1).kind, "object.set_defaults"); assert.equal(props.scene.objects[0].defaults.x, 30);
  assert.deepEqual(props.value.pages[0].neighbors, beforeNeighbors, "moving a graphic never rewrites navigation");
  elements(render()).find(e => e.type === "select" && e.props.value === "normal").props.onChange({ target: { value: "focused" } });
  const beforeAppearance = applied.length;
  object = elements(render()).find(e => e.props?.className?.startsWith("menu-page-object")); object.props.onPointerDown(event(31, 36));
  canvas = elements(render()).find(e => e.props?.className?.startsWith("menu-device-canvas")); canvas.props.onPointerUp(event(34, 38)); await flush();
  assert.equal(applied.length, beforeAppearance, "dragging in focused audition edits the binding, not normal object coordinates");
  assert.equal(props.value.presentation.bindings[0].when_selected.x, 33); assert.equal(props.scene.objects[0].defaults.x, 30);
  // Remove a bound object atomically, preserving the page and entry.
  props.scene.menu_component = structuredClone(props.value);
  const objectInspector = elements(render()).find(e => e.type?.name === "SceneObjectInspector");
  const n = applied.length; await objectInspector.props.onApply([{ kind: "object.delete", scene_id: "main", object_id: props.scene.objects[0].object_id }]);
  assert.deepEqual(applied.slice(n).map(c => c.kind), ["scene.menu.binding.remove", "scene.menu.scope.set", "object.delete"]);
  assert.equal(props.value.presentation.bindings.length, 0); assert.equal(props.value.pages[0].entries.length, 1);
  // The catalog creator uses public inventory operations, not hidden variables.
  const invState = hooks(), invCalls: any[] = [];
  const inv = load("MenuInventoryEditor", { react: invState.api }).MenuInventoryEditor;
  const invProps = { document: { scenes: [scene] }, disabled: false, onApply: async (commands: any[]) => { invCalls.push(...commands); return true; } };
  const invRender = () => { invState.reset(); return inv(invProps); };
  elements(invRender()).find(e => e.props?.["aria-label"] === "New inventory item name").props.onChange({ target: { value: "Potion" } });
  await elements(invRender()).find(e => e.type === "button" && e.props.children === "Add item").props.onClick();
  assert.deepEqual(invCalls.map(c => c.kind), ["project.inventory.configure", "project.inventory.item.upsert"]);
  const service: any = { operations: ["project.build_package"], package_export: { container_versions: [2], map_profile: { profile_id: "maps", export: true, status: "development_restricted", build_operation: "project.build_package", readiness_operation: "project.validate", readiness_field: "build_issues", execution_model: "scene_machines_v1", container_version: 2 } } };
  const project: any = { valid: true, build_issues: [], document: { scenes: [{ scene_id: "main", machine_logic: { map_scene: {} } }] }, scene_capabilities: { main: { execution_model: "scene_machines_v1", egg_export: true, export_ready: true, export_readiness_scope: "whole_project", export_profile_id: "maps" } } };
  assert(canBuildProject(service, project)); assert(!canBuildProject(service, { ...project, build_issues: [{ code: "BLOCKED" }] }));
  assert(!canBuildProject(service, { ...project, scene_capabilities: {} }));
  console.log("Graphical Menu: public bindings, metadata-only labels, real placement/drag/delete callbacks, inventory creation, explicit opening and authoritative map readiness passed.");
}
void callbacks().catch(e => { console.error(e); process.exitCode = 1; });
