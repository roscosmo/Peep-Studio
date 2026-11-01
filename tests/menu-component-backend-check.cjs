const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { ScopePreviewConsumer } = require('../dist-test/src/scopePreviewConsumer');
const { synchronizeDrafts } = require('../dist-test/src/synchronizeDrafts');
const { menuEditCommands, newMenuComponent, newMenuPage, newMenuEntry, moveMenuEntry, menuCommandSupported } = require('../dist-test/src/menuComponent');
const { createMachineCommands } = require('../dist-test/src/machineAuthoring');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
const session = new StudioProjectSession((op, params) => backend.requestResult(op, params));
let snapshot, preview, hello, sounds = 0, stops = 0;
const consumer = new ScopePreviewConsumer(async (op, params) => {
  const response = await session.request(op, params); assert(response.ok, `${op}: ${JSON.stringify(response.error)}`);
  if (response.result.document) snapshot = response.result;
  return response.result;
}, { async play(command, wav) { assert.equal(command.audio_scope, 'menu'); assert(wav.length); sounds++; }, async stop() { stops++; return true; } });
async function call(op, params = {}) {
  const result = await consumer.request(op, { ...(snapshot && !['project.load', 'project.create', 'service.hello'].includes(op) ? { project_revision: snapshot.project_revision } : {}), ...params });
  if (result.scope_input) preview = result;
  return result;
}
const scene = id => snapshot.document.scenes.find(s => s.scene_id === id);
const withoutMenu = s => { const { menu_component, ...rest } = s; return rest; };
const gameplayState = p => { const { visibility, ...world } = p.world; return [world, p.instances, p.scope_timing.gameplay.elapsed_ms]; };
async function sync(id, value) {
  snapshot = await synchronizeDrafts(snapshot, id, { ...(snapshot.studio_layout?.scenes[id] ?? { nodes: {}, paths: {} }), menuDraft: { value } }, {
    apply: p => call('project.apply_commands', p), layout: p => call('studio.layout.set', p),
    supports: (p, kind) => menuCommandSupported(hello, p.scene_capabilities[id], kind),
  });
}
async function press(source) {
  await call('project.preview_input', { logical_source: source, event_kind: 'press' });
  await call('project.preview_input', { logical_source: source, event_kind: 'release' });
}
function accepted(id) { assert(!snapshot.studio_layout?.scenes[id]?.menuDraft, snapshot.studio_layout?.scenes[id]?.menuDraft?.problem); }

(async () => { try {
  hello = await call('service.hello'); assert.equal(hello.menu_component.status, 'host_preview_opt_in');
  const copy = copyProject('examples/authoring/dungeon.peepproj'); await call('project.load', { path: copy });
  for (const s of snapshot.document.scenes) {
    assert(s.menu_component); assert(!s.machine_logic.execution_scopes);
    assert(!s.machine_logic.machines.some(m => m.machine_id === 'pause_menu'));
  }
  const id = 'room_1', original = structuredClone(scene(id).menu_component), gameplay = structuredClone(withoutMenu(scene(id)));
  const unfinished = { ...original, pages: [...original.pages, newMenuPage(original)] };
  await sync(id, unfinished); assert(snapshot.studio_layout.scenes[id].menuDraft.problem);
  await call('project.save'); await call('project.load', { path: copy });
  assert.deepEqual(snapshot.studio_layout.scenes[id].menuDraft.value, unfinished);
  assert.deepEqual(scene(id).menu_component, original);
  const blocked = await session.request('project.preview_reset', { project_revision: snapshot.project_revision, scene_id: id, scope_host: { version: 1 } });
  assert(!blocked.ok); assert.match(blocked.error.message, /Preview blocked/);
  // Explicitly connect the new page from the existing root. No graph is generated.
  const addedPage = { ...unfinished.pages.at(-1), entries: [{ entry_id: 'cancel', label: 'Resume', kind: 'action', operation: 'cancel' }] };
  const parent = original.pages.find(p => p.page_id === original.root_page);
  let menu = { ...original, pages: [...original.pages.map(p => p.page_id === parent.page_id ? { ...p, entries: [...p.entries, { entry_id: 'new_page', label: 'New page', kind: 'submenu', page_ref: addedPage.page_id }] } : p), addedPage] };
  await sync(id, menu); accepted(id);
  assert.deepEqual(withoutMenu(scene(id)), gameplay, 'parent page must not change the gameplay graph');
  const extra = newMenuPage(menu), extraEntry = newMenuEntry(extra, 'choice');
  extra.entries.push({ ...extraEntry, label: 'Practice', draft_ref: 'equipment', value: false });
  menu = { ...menu, pages: [...menu.pages.map(p => p.page_id === parent.page_id ? { ...p, entries: [...p.entries, { entry_id: 'extras', kind: 'submenu', label: 'Extras', page_ref: extra.page_id }] } : p), extra] };
  await sync(id, menu); accepted(id);
  const renamed = { ...menu, pages: menu.pages.map(p => p.page_id === extra.page_id ? { ...p, entries: p.entries.map(e => ({ ...e, label: 'Practice Sword' })) } : p) };
  assert.deepEqual(menuEditCommands(id, menu, renamed).map(c => c.kind), ['scene.menu.entry.upsert']);
  await sync(id, renamed); accepted(id);
  await call('project.undo'); assert.deepEqual(scene(id).menu_component, menu);
  await call('project.redo'); assert.deepEqual(scene(id).menu_component, renamed);
  menu = { ...renamed, pages: renamed.pages.map(p => p.page_id === parent.page_id ? moveMenuEntry(p, 'extras', -1) : p) };
  assert(menuEditCommands(id, renamed, menu).every(c => c.kind === 'scene.menu.entry.move'));
  await sync(id, menu); accepted(id);
  menu = { ...menu, input_map: { ...menu.input_map, next: ['down'] } };
  await sync(id, menu); accepted(id); await call('project.save'); await call('project.load', { path: copy });
  assert.deepEqual(scene(id).menu_component, menu); assert.deepEqual(withoutMenu(scene(id)), gameplay);
  await call('project.preview_reset', { scene_id: id }); await press('BUTTON_B');
  assert.equal(preview.menu_component.page_id, parent.page_id);
  const equipment = structuredClone(preview.package_variables), world = structuredClone(gameplayState(preview));
  let count = sounds; await press('JOY_UP'); assert.equal(sounds, count, 'clamped unchanged selection is silent');
  await press('BUTTON_A'); assert.equal(preview.menu_component.page_id, 'equipment');
  assert(sounds > count, 'successful page navigation plays its cue');
  await press('JOY_DOWN'); assert.equal(preview.menu_component.selected_entry, 'shield'); assert.equal(preview.menu_component.drafts.equipment, false);
  await press('BUTTON_A'); assert.equal(preview.menu_component.drafts.equipment, true);
  count = sounds; await press('JOY_DOWN'); assert.equal(sounds, count);
  const saved = structuredClone(preview.menu_component);
  await call('project.preview_suspend'); await call('project.preview_resume'); assert.deepEqual(preview.menu_component, saved);
  await press('BUTTON_B'); assert.equal(preview.menu_component.page_id, parent.page_id); assert.equal(preview.menu_component.selected_entry, 'equipment'); assert.equal(preview.menu_component.drafts.equipment, true);
  await press('BUTTON_B'); assert.equal(preview.scope_menu.open, false); assert.deepEqual(preview.package_variables, equipment);
  assert.deepEqual(gameplayState(preview), world, 'menu navigation cannot consume a gameplay turn');
  await press('BUTTON_B'); await press('BUTTON_A'); await press('JOY_DOWN'); await press('BUTTON_A'); await press('BUTTON_B'); await press('JOY_DOWN'); await press('BUTTON_A');
  assert.equal(preview.scope_menu.open, false); assert.equal(preview.package_variables.shield_equipped, true);
  assert(stops > 0);
  await sync(id, original); accepted(id); await call('project.save'); await call('project.load', { path: copy });
  assert.deepEqual(scene(id).menu_component, original); assert.deepEqual(withoutMenu(scene(id)), gameplay);

  // Construct an unrelated non-map menu from no component, using the same helpers.
  const blank = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'studio-menu-component-')), 'new.peepproj');
  await call('project.create', { path: blank, scene_schema_version: 2 });
  const blankId = snapshot.document.scenes[0].scene_id;
  const machine = createMachineCommands(scene(blankId), snapshot.document, 'Equipment owner', { x: 0, y: 0 });
  await call('project.apply_commands', { commands: machine.commands });
  const logic = structuredClone(scene(blankId).machine_logic);
  logic.machines[0].variable_writes = [{ scope: 'package', variable_ref: 'equipped' }];
  for (const key of ['previous', 'next', 'activate', 'back']) logic.input_receivers[key] = machine.machineId;
  await call('project.apply_commands', { commands: [
    { kind: 'package_variable.add', variable: { variable_id: 'equipped', value_type: 'int32', initial: 0, minimum: 0, maximum: 7 } },
    ...Object.entries({ previous: 'JOY_UP', next: 'JOY_DOWN', activate: 'BUTTON_A', back: 'BUTTON_B' }).map(([action_id, logical_source]) => ({ kind: 'input_action.add', scene_id: blankId, input_action: { action_id, logical_source } })),
    { kind: 'scene.machines.set', scene_id: blankId, machine_logic: logic },
  ] });
  const blankGameplay = structuredClone(withoutMenu(scene(blankId)));
  const draft = newMenuComponent(); await sync(blankId, draft); assert(snapshot.studio_layout.scenes[blankId].menuDraft);
  draft.input_map = { previous: ['previous'], next: ['next'], activate: ['activate'], back: ['back'] };
  await sync(blankId, draft); accepted(blankId);
  draft.apply_owner = machine.machineId; draft.drafts = [{ draft_id: 'equipment', source: { variable_scope: 'package', variable_ref: 'equipped' } }];
  draft.pages[0].initial_draft = 'equipment'; draft.pages[0].choice_result = 'confirm'; draft.pages[0].choice_mode = 'stage_on_navigation';
  for (let i = 0; i < 8; i++) draft.pages[0].entries.push({ entry_id: `weapon_${i}`, label: `Weapon ${i}`, kind: 'choice', draft_ref: 'equipment', value: i });
  await sync(blankId, draft); accepted(blankId); await call('project.save'); await call('project.load', { path: blank });
  assert.deepEqual(withoutMenu(scene(blankId)), blankGameplay); assert.equal(scene(blankId).machine_logic.routes.length, 0);
  const opening = { route_id: 'open_menu', machine_ref: machine.machineId, event_ref: 'back', from_states: [scene(blankId).machine_logic.machines[0].entry_state], guards: [], actions: [{ kind: 'menu.open', menu_ref: draft.menu_id }] };
  await call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: blankId, machine_logic: { ...scene(blankId).machine_logic, routes: [opening] } }] });
  await call('project.undo'); assert.equal(scene(blankId).machine_logic.routes.length, 0);
  await call('project.redo'); await call('project.save'); await call('project.load', { path: blank });
  assert.deepEqual(scene(blankId).machine_logic.routes, [opening]);
  await call('project.preview_reset', { scene_id: blankId }); await press('BUTTON_B');
  for (let i = 0; i < 6; i++) await press('JOY_DOWN');
  assert.equal(preview.menu_component.selected_entry, 'weapon_6'); assert(preview.menu_component.scroll_offset > 0);
  await press('BUTTON_A'); assert.equal(preview.package_variables.equipped, 6);
  const beforeRestart = structuredClone(scene(blankId));
  const restartResult = await call('project.apply_commands', { commands: [{ kind: 'scene.restart.add', scene_id: blankId }] });
  const restartExit = restartResult.applied_commands[0].scene_exit;
  assert.equal(restartExit.target_scene, blankId); assert.deepEqual(scene(blankId).machine_logic, beforeRestart.machine_logic, 'restart creation must remain unwired');
  await call('project.undo'); assert.deepEqual(scene(blankId), beforeRestart);
  await call('project.redo'); await call('project.save'); await call('project.load', { path: blank });
  assert(scene(blankId).scene_exits.some(e => e.scene_exit_id === restartExit.scene_exit_id));
  await call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: blankId, machine_logic: { ...scene(blankId).machine_logic, routes: [opening, { ...opening, route_id: 'restart', event_ref: 'activate', actions: [], scene_exit_ref: restartExit.scene_exit_id, target_scene: blankId }] } }] });
  await call('project.preview_reset', { scene_id: blankId }); await press('BUTTON_A');
  assert.equal(preview.scene.scene_id, blankId); assert.equal(preview.scope_menu.open, false);
  await call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: blankId, machine_logic: { ...scene(blankId).machine_logic, routes: [] } }] });
  await sync(blankId, null); accepted(blankId); assert(!scene(blankId).menu_component);
  await call('project.undo'); assert.deepEqual(scene(blankId).menu_component, draft);
  console.log('Menu component acceptance passed: canonical reload, draft recovery, add/rename/reorder choice, submenu, binding change, undo/redo/save/reopen, staged Confirm/Cancel, parent restoration, shell resume, silent clamping, and blank non-map construction with scrolling. No navigation graph generated; audio consumer is simulated.');
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
