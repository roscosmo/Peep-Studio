import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { menuEditCommands, newMenuComponent, newMenuPage, newMenuEntry, moveMenuEntry, menuCommandSupported, componentMenuActionKinds, type MenuComponentCapability } from "../src/menuComponent";
import { MenuComponentFields } from "../src/MenuComponentInspector";
import { MenuPagesWorkspace } from "../src/MenuPagesWorkspace";
import { FlowchartActions } from "../src/FlowchartFields";
import { MenuNavigationContext } from "../src/MenuNavigationContext";
import { newActionDraft, actionDraftIssue } from "../src/actionDraft";
import { parseStudioLayout } from "../electron/studioLayout";
import { authoringProblems } from "../src/AuthoringProblems";
import { ScopePreviewConsumer } from "../src/scopePreviewConsumer";
import type { SceneDocument, ProjectDocument, ServiceHello, SceneCapabilities, SceneMachineRoute } from "../src/types";

const menu = newMenuComponent();
assert.equal(menu.open, undefined, "new components do not intercept input outside the State graph"); assert.deepEqual(menu.input_map, { previous: [], next: [], activate: [], back: [] });
const child = newMenuPage(menu), entry = newMenuEntry(menu.pages[0], "submenu");
assert.equal(entry.kind === "submenu" && entry.page_ref, "", "placing a submenu must not guess its destination");
const linked = { ...menu, pages: [{ ...menu.pages[0], entries: [{ ...entry, kind: "submenu" as const, page_ref: child.page_id }] }, child] };
const commands = menuEditCommands("room", menu, linked);
assert.deepEqual(commands.map(c => c.kind), ["scene.menu.entry.upsert", "scene.menu.page.upsert"]);
assert(commands.every(c => String(c.kind).startsWith("scene.menu.")), "component authoring cannot generate machine edits");
const page = { ...child, entries: Array.from({ length: 4 }, (_, i) => ({ entry_id: `e${i}`, label: `Entry ${i}`, kind: "action" as const, operation: "cancel" as const })) };
const moved = moveMenuEntry(page, "e3", -1);
const moveCommands = menuEditCommands("room", { ...menu, pages: [page] }, { ...menu, pages: [moved] });
assert(moveCommands.length > 0 && moveCommands.every(c => c.kind === "scene.menu.entry.move"));
assert.deepEqual(page.entries.map(e => e.entry_id), ["e0", "e1", "e2", "e3"]);
const renamed = { ...page, entries: page.entries.map((e, i) => i ? e : { ...e, label: "Renamed" }) };
assert.deepEqual(menuEditCommands("room", { ...menu, pages: [page] }, { ...menu, pages: [renamed] }), [{ kind: "scene.menu.entry.upsert", scene_id: "room", page_id: page.page_id, entry: renamed.entries[0] }]);
const layout = { version: 1 as const, scenes: { room: { nodes: {}, paths: {}, menuDraft: { value: linked } } } };
assert.deepEqual(parseStudioLayout(layout), layout);
assert.equal(authoringProblems({ scenes: [{ scene_id: "room" } as SceneDocument] }, layout)[0].id, "menu-component");
assert.deepEqual(parseStudioLayout({ version: 1, scenes: { room: { nodes: {}, paths: {}, menuDraft: { value: null } } } }).scenes.room.menuDraft?.value, null);
const cap = { source_version: 1, host_editing: true, commands: ["scene.menu.set"], entry_kinds: ["choice", "submenu", "action"], action_operations: ["confirm", "cancel"], choice_modes: ["highlight", "stage_on_navigation"], choice_results: ["stay", "back", "confirm"], source_limits: { pages: 32, entries: 256, entries_per_page: 64, depth: 8, drafts: 16, label_characters: 96, visible_rows: 24 } } as MenuComponentCapability;
assert(menuCommandSupported({ operations: ["project.apply_commands"], menu_component: cap } as ServiceHello, { menu_component: cap } as SceneCapabilities, "scene.menu.set"));
assert(!menuCommandSupported({ operations: ["project.apply_commands"], menu_component: cap } as ServiceHello, { menu_component: { ...cap, host_editing: false } } as SceneCapabilities, "scene.menu.set"));
const scene = { scene_id: "room", input_actions: [{ action_id: "back", logical_source: "BUTTON_B" }], machine_logic: { machines: [], routes: [], events: [] } } as unknown as SceneDocument;
const before = structuredClone(linked);
const html = renderToStaticMarkup(createElement(MenuComponentFields, { value: linked, scene, document: {} as ProjectDocument, capability: cap, disabled: false, onChange() {}, preview: {
  menu_id: linked.menu_id, visible: true, page_id: child.page_id, title: "Live child", stack: [menu.root_page, child.page_id], selected_entry: "live", scroll_offset: 2, visible_entry_count: 5, can_scroll_previous: true, can_scroll_next: true, drafts: { selection: true }, rows: [{ entry_id: "live", label: "Actual row", enabled: true, selected: true, chosen: true, disabled_reason: null }],
} }));
for (const label of ["Add page", "Add submenu entry", "Add choice", "Shared controls and opening", "Variable owner", "Staged choice", "Actual row", "Opening is connected in States"]) assert(html.includes(label), label);
assert.deepEqual(linked, before, "preview snapshot must not alter authored page/selection");
const explicit = { ...cap, opening: { action_kind: "menu.open", target_field: "menu_ref", placement: "ordinary_machine_root_route", sole_route_action: true, state_or_scene_change: false, flow_or_queued_event: false, legacy_input_binding: true } };
const route = { route_id: "open", event_ref: "back", machine_ref: "player", from_states: ["playing"], guards: [], actions: [] } as SceneMachineRoute;
assert.deepEqual(componentMenuActionKinds(explicit, scene, route), ["menu.open"]);
for (const invalid of [{ ...route, event_ref: "queued" }, { ...route, target_state: "playing" }, { ...route, target_scene: "room" }, { ...route, outcomes: [] }, { ...route, actions: [{ kind: "play_sfx" }] }]) assert.deepEqual(componentMenuActionKinds(explicit, scene, invalid), []);
assert.deepEqual(componentMenuActionKinds(cap, scene, route), []);
assert.deepEqual(newActionDraft("menu.open"), { kind: "menu.open", menu_ref: "" });
assert.match(actionDraftIssue(newActionDraft("menu.open")!)!, /Menu component/);
assert.equal(actionDraftIssue({ kind: "menu.open", hide_world: true }), undefined, "legacy scoped actions remain unchanged");
const workspace = renderToStaticMarkup(createElement(MenuPagesWorkspace, { value: linked, scene, capability: explicit, disabled: false, selection: { kind: "menu" }, onSelect() {}, onChange() {} }));
for (const label of ["Menu settings", "Add page", "Open page New page", "+ Choice", "+ Submenu", "not connected yet"]) assert(workspace.includes(label), label);
const entryProperties = renderToStaticMarkup(createElement(MenuComponentFields, { value: linked, scene, document: {} as ProjectDocument, capability: explicit, disabled: false, onChange() {}, propertiesOnly: true, selection: { kind: "entry", pageId: menu.root_page, entryId: entry.entry_id } }));
assert(entryProperties.includes("Submenu page")); assert(!entryProperties.includes("Shared controls and opening")); assert(!entryProperties.includes("Add page"));
const actionHtml = renderToStaticMarkup(createElement(MenuNavigationContext.Provider, { value() {} }, createElement(FlowchartActions, { actions: [{ kind: "menu.open", menu_ref: menu.menu_id }], scene: { ...scene, menu_component: linked }, document: {} as ProjectDocument, kinds: ["menu.open"], disabled: false, limit: 8, onChange() {} })));
assert(actionHtml.includes("Edit Menu pages")); assert(!actionHtml.includes("Hide gameplay objects"));

async function negotiation() {
  const calls: Array<{ op: string; p: Record<string, unknown> }> = [];
  const consumer = new ScopePreviewConsumer(async (op, p) => {
    calls.push({ op, p });
    if (op === "service.hello") return { menu_component: { preview_adapter: { version: 1, host_preview: true } } };
    if (op === "project.load") return { document: { scenes: [{ menu_component: menu }] } };
    return { project_revision: 1, preview_revision: 1, scope_input: { generation: 1 }, scope_audio: { epochs: {}, admission: {} }, scope_menu: { pending: null } };
  }, { async play() {}, async stop() { return true; } });
  await consumer.request("service.hello", {}); await consumer.request("project.load", {}); await consumer.request("project.preview_reset", {});
  assert.deepEqual(calls.find(c => c.op === "project.preview_reset")?.p.scope_host, { version: 1 });
  assert.deepEqual(calls.find(c => c.op === "project.preview_input_snapshot")?.p.held_sources, []);
  await consumer.request("project.preview_input", { logical_source: "BUTTON_B", event_kind: "press" });
  assert.equal(calls.find(c => c.op === "project.preview_input")?.p.focus_generation, 1);
  const unsupported = new ScopePreviewConsumer(async op => op === "project.load" ? { document: { scenes: [{ menu_component: menu }] } } : {}, { async play() {}, async stop() { return true; } });
  await unsupported.request("project.load", {}); await assert.rejects(unsupported.request("project.preview_reset", {}), /required menu preview adapter/);
  console.log("Menu component: target-free creation, page/entry commands, incomplete persistence, discovery, source/runtime separation and adapter negotiation passed.");
}
void negotiation().catch(e => { console.error(e); process.exitCode = 1; });
