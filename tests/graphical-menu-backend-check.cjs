// Build the exercise from an empty project through public operations and Studio's
// ordinary draft/map helpers. No canonical source or private fixture compiler.
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { ScopePreviewConsumer } = require('../dist-test/src/scopePreviewConsumer');
const { synchronizeDrafts } = require('../dist-test/src/synchronizeDrafts');
const { newMenuComponent, menuEditCommands, menuCommandSupported } = require('../dist-test/src/menuComponent');
const { bindMenuGraphic, createMenuOpening, menuPageSetupCommands, menuGraphicCreation } = require('../dist-test/src/graphicalMenu');
const { newPlayer, worldSetupCommands } = require('../dist-test/src/mapSetup');
const { canBuildProject } = require('../dist-test/src/exportReadiness');
const { supportsObjectCommand } = require('../dist-test/src/sceneCapabilities');
const { firmwareRoot } = require('./backend-paths.cjs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { GraphicalMenuWorkspace } = require('../dist-test/src/GraphicalMenuWorkspace');
const { MenuComponentFields } = require('../dist-test/src/MenuComponentInspector');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
const session = new StudioProjectSession((op, p) => backend.requestResult(op, p));
let snapshot, hello, preview;
const consumer = new ScopePreviewConsumer(async (op, p) => {
  const r = await session.request(op, p); assert(r.ok, `${op}: ${JSON.stringify(r.error)}`);
  if (r.result.document) snapshot = r.result; return r.result;
}, { async play() {}, async stop() { return true; } });
async function call(op, p = {}) {
  const r = await consumer.request(op, { ...(snapshot && !['service.hello', 'project.create', 'project.load'].includes(op) ? { project_revision: snapshot.project_revision } : {}), ...p });
  if (r.scope_input) preview = r; return r;
}
const scene = () => snapshot.document.scenes[0];
const edit = commands => call('project.apply_commands', { commands });
async function sync(menu) {
  const id = scene().scene_id;
  snapshot = await synchronizeDrafts(snapshot, id, { ...(snapshot.studio_layout?.scenes[id] ?? { nodes: {}, paths: {} }), menuDraft: { value: menu } }, {
    apply: p => call('project.apply_commands', p), layout: p => call('studio.layout.set', p), supports: (p, kind) => supportsObjectCommand(hello, p.scene_capabilities[id], kind),
  });
}
const accepted = () => assert(!snapshot.studio_layout?.scenes[scene().scene_id]?.menuDraft, snapshot.studio_layout?.scenes[scene().scene_id]?.menuDraft?.problem);
const press = async source => { await call('project.preview_input', { logical_source: source, event_kind: 'press' }); await call('project.preview_input', { logical_source: source, event_kind: 'release' }); };
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-graphical-menu-')), projectPath = path.join(root, 'Menu authoring.peepproj');
(async () => { try {
  hello = await call('service.hello'); assert(hello.menu_component.source_versions.includes(2));
  await call('project.create', { path: projectPath, scene_schema_version: 2 });
  const id = scene().scene_id;
  await call('studio.map.create', { project_revision: snapshot.project_revision, layout_revision: snapshot.studio_layout_revision, scene_id: id });
  const map = snapshot.document.map_assets[0], attachment = snapshot.studio_layout.scenes[id].mapAttachment;
  // Import simple artwork through the same asset operation used by Assets.
  await edit([{ kind: 'asset.upsert', asset: { asset_id: 'test_icons', asset_type: 'masked_1bpp', source_format: 'png', source_path: path.posix.join(path.posix.dirname(map.source_path), 'tiles-32.png'), frames: [
    { frame_id: 'sword_icon', pivot_x: 0, pivot_y: 0, source_rect: { x: 0, y: 0, width: 16, height: 16 } },
    { frame_id: 'shield_icon', pivot_x: 0, pivot_y: 0, source_rect: { x: 32, y: 0, width: 16, height: 16 } },
  ] } }]);
  const player = { ...newPlayer(scene(), map), x: 32, y: 32, artwork: 'frame:sword_icon', follow: false };
  await edit(worldSetupCommands(snapshot.document, scene(), { map: attachment, player }));
  const machineId = scene().machine_logic.machines[0].machine_id, playing = scene().machine_logic.machines[0].entry_state;
  for (const [name, x, frame] of [['Shield pickup', 64, 'shield_icon'], ['Potion pickup', 96, 'sword_icon']]) {
    await edit(worldSetupCommands(snapshot.document, scene(), { map: attachment, player: { ...newPlayer(scene(), map), name, x, y: 32, owner: machineId, artwork: `frame:${frame}`, follow: false } }));
  }
  const shieldPickup = scene().objects.find(o => o.display_name === 'Shield pickup').object_id, potionPickup = scene().objects.find(o => o.display_name === 'Potion pickup').object_id;
  let logic = structuredClone(scene().machine_logic);
  for (const key of ['up', 'down', 'left', 'right', 'a', 'b']) logic.input_receivers[key] = machineId;
  // Pickups are non-blocking; they still have authored world positions.
  logic.map_scene.occupancy = logic.map_scene.occupancy.filter(o => o.entity_ref === `object:${player.entityId}`);
  await edit([
    { kind: 'package_variable.add', variable: { variable_id: 'shield_equipped', value_type: 'bool', initial: false } },
    ...Object.entries({ up: 'JOY_UP', down: 'JOY_DOWN', left: 'JOY_LEFT', right: 'JOY_RIGHT', a: 'BUTTON_A', b: 'BUTTON_B' }).map(([action_id, logical_source]) => ({ kind: 'input_action.add', scene_id: id, input_action: { action_id, logical_source, event_kind: 'press' } })),
    { kind: 'scene.machines.set', scene_id: id, machine_logic: logic },
    { kind: 'project.inventory.configure', inventory_id: 'inventory', reset_on_restart: true, reset_variables: ['shield_equipped'] },
    { kind: 'project.inventory.item.upsert', item: { item_id: 'shield', display_name: 'Shield', initial_count: 0, max_count: 1 } },
    { kind: 'project.inventory.item.upsert', item: { item_id: 'potion', display_name: 'Potion', initial_count: 0, max_count: 99 } },
    { kind: 'scene.pickup.upsert', scene_id: id, pickup: { pickup_id: 'shield', object_ref: shieldPickup, collector_ref: player.objectId, item_ref: 'shield', quantity: 1 } },
    { kind: 'scene.pickup.upsert', scene_id: id, pickup: { pickup_id: 'potion', object_ref: potionPickup, collector_ref: player.objectId, item_ref: 'potion', quantity: 3 } },
  ]);
  await edit(menuPageSetupCommands(scene()));
  let menu = newMenuComponent(2); await sync(menu);
  assert(snapshot.studio_layout.scenes[id].menuDraft, 'unfinished menu is retained, not auto-wired');
  const decoration = { object_id: 'draft_decoration', display_name: 'Page decoration', kind: 'line', layer: 'UI', z_order: 0, width: 140, height: 1, defaults: { x: 14, y: 8, visible: true } };
  const firstGraphic = menuGraphicCreation(scene(), menu, [{ kind: 'object.add', scene_id: id, object: decoration }], { object_ref: decoration.object_id, page_ref: 'root' });
  await call('project.apply_commands', { commands: firstGraphic.commands, studio_layout_edit: { scene_id: id, layout_revision: snapshot.studio_layout_revision,
    layout: { ...snapshot.studio_layout.scenes[id], menuDraft: { value: firstGraphic.menuDraft } } } });
  assert(scene().objects.some(o => o.object_id === decoration.object_id));
  await call('project.undo'); assert(!scene().objects.some(o => o.object_id === decoration.object_id));
  assert.deepEqual(snapshot.studio_layout.scenes[id].menuDraft.value, menu, 'one Undo removes both graphic and draft binding');
  await call('project.redo'); menu = structuredClone(snapshot.studio_layout.scenes[id].menuDraft.value);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(snapshot.studio_layout.scenes[id].menuDraft.value, menu);
  menu.input_map = { previous: ['up', 'left'], next: ['down', 'right'], activate: ['a'], back: ['b'] };
  menu.apply_owner = machineId; menu.drafts = [{ draft_id: 'equipment', source: { variable_scope: 'package', variable_ref: 'shield_equipped' } }];
  menu.pages = [{ page_id: 'root', title: 'Menu', entries: [
    { entry_id: 'equipment', label: 'Equipment', kind: 'submenu', page_ref: 'equipment' },
    { entry_id: 'items', label: 'Items', kind: 'submenu', page_ref: 'items' },
    { entry_id: 'apply', label: 'Apply', kind: 'action', operation: 'confirm' },
    { entry_id: 'cancel', label: 'Cancel', kind: 'action', operation: 'cancel' },
  ] }, { page_id: 'equipment', title: 'Equipment', initial_draft: 'equipment', choice_mode: 'highlight', choice_result: 'stay', neighbors: { sword: { right: 'shield' }, shield: { left: 'sword' } }, entries: [
    { entry_id: 'sword', label: 'Sword', kind: 'choice', draft_ref: 'equipment', value: false },
    { entry_id: 'shield', label: 'Shield', kind: 'choice', draft_ref: 'equipment', value: true, inventory_item_ref: 'shield', enabled_when: { kind: 'inventory.compare', item_ref: 'shield', operator: 'ge', value: 1 } },
  ] }, { page_id: 'items', title: 'Items', entries: [{ entry_id: 'potion', label: 'Potion', kind: 'inventory', inventory_item_ref: 'potion' }] }];
  await sync(menu); accepted();
  assert(scene().machine_logic.machines[0].variable_writes.some(w => w.scope === 'package' && w.variable_ref === 'shield_equipped'), 'choosing the Apply owner declares its unclaimed variable in the same public transaction');
  const graphics = [], additions = [];
  function graphic(objectId, page, entry, kind, x, y, extra = {}, overrides = {}) {
    const object = { object_id: objectId, display_name: objectId, kind, width: kind === 'outline_rect' ? 24 : 16, height: kind === 'outline_rect' ? 24 : 16, layer: 'UI', z_order: graphics.length + 1, defaults: { x, y, visible: !objectId.includes('focus') && !objectId.includes('chosen'), ...(kind === 'sprite' ? { visual_ref: objectId.includes('shield') ? 'shield_icon' : 'sword_icon' } : {}) }, ...extra };
    additions.push({ kind: 'object.add', scene_id: id, object }); graphics.push(object);
    menu = bindMenuGraphic(menu, { object_ref: objectId, page_ref: page, ...(entry ? { entry_ref: entry } : {}), ...overrides });
  }
  graphic('page_background', 'equipment', null, 'outline_rect', 4, 4, { width: 160, height: 136 });
  for (const [entry, x] of [['sword', 24], ['shield', 88]]) {
    graphic(`${entry}_icon`, 'equipment', entry, 'sprite', x, 32);
    graphic(`${entry}_focus`, 'equipment', entry, 'outline_rect', x - 4, 28, {}, { when_selected: { visible: true } });
    graphic(`${entry}_chosen`, 'equipment', entry, 'filled_rect', x + 6, 58, { width: 4, height: 4 }, { when_chosen: { visible: true } });
  }
  graphic('potion_icon', 'items', 'potion', 'sprite', 24, 32);
  graphic('potion_count', 'items', 'potion', 'text', 48, 32, { text: '0', font_id: 'peepshow.system.8x8.basic.v1', scale: 1, alignment: 'left' }, { quantity_item_ref: 'potion' });
  for (const [i, entry] of menu.pages[0].entries.entries()) graphic(`root_${entry.entry_id}`, 'root', entry.entry_id, 'text', 16, 16 + i * 24, { width: 120, height: 8, text: entry.label, font_id: 'peepshow.system.8x8.basic.v1', scale: 1, alignment: 'left' }, { when_selected: { inverted: true } });
  await edit(additions);
  await edit([{ kind: 'animation.upsert', animation: { animation_id: 'decoration_blink', frame_refs: ['sword_icon', 'shield_icon'], frame_duration_ms: [200, 200], loop_policy: 'loop' } },
    { kind: 'object.add', scene_id: id, object: { object_id: 'animated_decoration', display_name: 'Animated decoration', kind: 'sprite', layer: 'UI', z_order: 20, width: 16, height: 16, defaults: { x: 128, y: 100, visible: true, visual_ref: 'sword_icon' } } },
    { kind: 'object.bind_animation', scene_id: id, object_id: 'animated_decoration', animation_ref: 'decoration_blink' }]);
  menu = bindMenuGraphic(menu, { object_ref: 'animated_decoration', page_ref: 'equipment' });
  const bindingCommands = menuEditCommands(id, scene().menu_component, menu);
  assert(bindingCommands.some(c => c.kind === 'scene.menu.scope.set')); assert(bindingCommands.some(c => c.kind === 'scene.menu.binding.upsert'));
  await sync(menu); accepted();
  // Editing appearance and position does not infer directional links.
  const neighbors = structuredClone(menu.pages[1].neighbors);
  await edit([{ kind: 'object.set_defaults', scene_id: id, object_id: 'shield_icon', properties: { x: 100 } }]);
  assert.deepEqual(scene().menu_component.pages[1].neighbors, neighbors);
  await call('project.undo'); assert.equal(scene().objects.find(o => o.object_id === 'shield_icon').defaults.x, 88);
  await call('project.redo'); assert.equal(scene().objects.find(o => o.object_id === 'shield_icon').defaults.x, 100);
  await edit(createMenuOpening(scene(), menu.menu_id, machineId, playing, 'b').commands);
  assert(!scene().menu_component.open); assert.equal(scene().machine_logic.routes.length, 1);
  const opening = structuredClone(scene().machine_logic.routes[0]);
  await call('project.undo'); assert.equal(scene().machine_logic.routes.length, 0); await call('project.redo');
  const restart = await edit([{ kind: 'scene.restart.add', scene_id: id }]);
  const exit = restart.applied_commands[0].scene_exit;
  logic = structuredClone(scene().machine_logic);
  logic.machines[0].states.push('caught');
  logic.destinations = [{ destination_id: 'step_right', entity_ref: `object:${player.entityId}`, cell: { kind: 'adjacent', direction: 'right' }, include_actors: true }];
  await edit([{ kind: 'state.add', scene_id: id, state: { state_id: 'caught', display_name: 'Caught', object_overrides: [] } }, { kind: 'scene.machines.set', scene_id: id, machine_logic: logic },
    { kind: 'scene.response.set', scene_id: id, route: { route_id: 'test_caught', machine_ref: machineId, event_ref: 'a', from_states: [playing], response: { root: 'caught', nodes: [{ node_id: 'caught', kind: 'return', target_state: 'caught' }] } } },
    { kind: 'scene.response.set', scene_id: id, route: { route_id: 'restart', machine_ref: machineId, event_ref: 'b', from_states: ['caught'], response: { root: 'restart', nodes: [{ node_id: 'restart', kind: 'return', target_scene: id, scene_exit_ref: exit.scene_exit_id }] } } },
    { kind: 'scene.response.set', scene_id: id, route: { route_id: 'move_right', machine_ref: machineId, event_ref: 'right', from_states: [playing], response: { root: 'clear', nodes: [
    { node_id: 'clear', kind: 'decision', label: 'Right cell clear', condition: { kind: 'destination.clear', destination_ref: 'step_right' }, when_true: { label: 'Clear', next: 'move' }, when_false: { label: 'Blocked', next: 'stay' } },
    { node_id: 'move', kind: 'actions', actions: [{ kind: 'destination.move', destination_ref: 'step_right' }], next: 'stay' }, { node_id: 'stay', kind: 'return' },
  ] } } }]);
  const saved = structuredClone(snapshot.document);
  await call('project.save'); await call('project.load', { path: projectPath }); assert.deepEqual(snapshot.document, saved);
  console.log('From-empty authoring: graphics, ownership/bindings, inventory, explicit opening, undo/redo and save/reopen passed.');
  await call('project.preview_reset', { scene_id: id });
  await press('BUTTON_B'); await press('BUTTON_A');
  assert.equal(preview.menu_component.page_id, 'equipment'); assert.equal(preview.menu_component.selected_entry, 'sword');
  const firstFrame = preview.framebuffer.data_base64;
  await call('project.preview_advance', { elapsed_ms: 220 }); assert.notEqual(preview.framebuffer.data_base64, firstFrame, 'ordinary animation plays on the page');
  assert(preview.menu_component.rows.every(r => r.entry_id !== 'shield' || !r.enabled), 'uncollected Shield cannot be selected');
  await press('BUTTON_B'); await press('BUTTON_B');
  await press('JOY_RIGHT'); await press('JOY_RIGHT');
  await press('BUTTON_B'); await press('BUTTON_A'); await press('JOY_RIGHT');
  assert.equal(preview.menu_component.selected_entry, 'shield'); assert.equal(preview.menu_component.drafts.equipment, false, 'focus is not chosen');
  await press('BUTTON_A'); assert.equal(preview.menu_component.drafts.equipment, true); assert.equal(preview.package_variables.shield_equipped, false, 'chosen is not applied');
  const object = id => preview.objects.find(o => o.object_id === id);
  assert(object('shield_focus').effective.visible); assert(object('shield_chosen').effective.visible);
  await call('project.preview_suspend'); await call('project.preview_resume'); assert.equal(preview.menu_component.selected_entry, 'shield');
  await press('BUTTON_B'); await press('BUTTON_B'); assert.equal(preview.package_variables.shield_equipped, false, 'Cancel leaves gameplay value');
  await press('BUTTON_B'); await press('BUTTON_A'); assert.equal(preview.menu_component.drafts.equipment, false, 'reopening restores applied value');
  await press('JOY_RIGHT'); await press('BUTTON_A'); await press('BUTTON_B'); await press('JOY_DOWN'); await press('BUTTON_A');
  assert.equal(preview.menu_component.page_id, 'items'); assert.equal(object('potion_count').effective.text, '3');
  await press('BUTTON_B'); await press('JOY_DOWN'); await press('BUTTON_A');
  assert.equal(preview.package_variables.shield_equipped, true); assert.equal(preview.scope_menu.open, false);
  await press('BUTTON_B'); await press('BUTTON_A'); assert.equal(preview.menu_component.selected_entry, 'shield');
  await press('BUTTON_B'); await press('BUTTON_B'); await press('BUTTON_A');
  assert.equal(preview.machines.find(m => m.machine_id === machineId).state_id, 'caught'); await press('BUTTON_B');
  assert.equal(preview.machines.find(m => m.machine_id === machineId).state_id, playing); assert.equal(preview.scope_menu.open, false, 'B in Caught restarts, not opens');
  assert.equal(preview.package_variables.shield_equipped, false, 'authored restart resets equipment');
  assert.deepEqual(scene().machine_logic.routes.find(r => r.route_id === opening.route_id), opening);
  const readiness = await call('project.validate');
  assert(canBuildProject(hello, snapshot), JSON.stringify(snapshot.build_issues ?? readiness.build_issues));
  const built = await call('project.build_package'); assert(built);
  console.log(`Public preview: collection, availability, focus/chosen/applied, quantity, Apply/Cancel, reopening and interruption passed. Public export passed. Test project: ${projectPath}`);
  // Separate read-only compatibility check of the current reference; never used
  // to construct the from-empty exercise above.
  await call('project.load', { path: path.join(firmwareRoot, 'examples/authoring/dungeon.peepproj') });
  let pages = 0;
  for (const s of snapshot.document.scenes) for (const page of s.menu_component.pages) {
    const props = { scene: s, document: snapshot.document, value: s.menu_component, disabled: false, selection: { kind: 'page', pageId: page.page_id },
      onSelect() {}, onChange() {}, onApply: async () => true, supports: () => true, fields: null };
    const markup = renderToStaticMarkup(React.createElement(GraphicalMenuWorkspace, props));
    assert(markup.includes('device canvas')); assert(!markup.includes('menu-page-card'));
    for (const entry of page.entries) renderToStaticMarkup(React.createElement(MenuComponentFields, { ...props, capability: snapshot.scene_capabilities[s.scene_id].menu_component,
      propertiesOnly: true, selection: { kind: 'entry', pageId: page.page_id, entryId: entry.entry_id } }));
    pages++;
  }
  console.log(`Current canonical reference: ${pages} graphical pages and their entry inspectors rendered headlessly. Interactive layout/audio acceptance remains manual.`);
} finally { backend.stop(); } })().catch(e => { console.error(e); process.exitCode = 1; });
