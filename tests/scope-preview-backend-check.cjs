const assert = require('node:assert/strict');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { ScopePreviewConsumer } = require('../dist-test/src/scopePreviewConsumer.js');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
const voices = new Set(); let played = 0, stopped = 0, state, project;
const consumer = new ScopePreviewConsumer(async (op, params) => {
  const response = await backend.requestResult(op, params);
  assert(response.ok, `${op}: ${JSON.stringify(response.error)}`);
  return response.result;
}, {
  async play(command, wav) { assert(wav.length); played++; voices.add(command.audio_scope); },
  async stop(scopes) { scopes.forEach(scope => voices.delete(scope)); stopped++; return true; },
});
async function call(op, params = {}) {
  const result = await consumer.request(op, { ...(project && op !== 'project.load' ? { project_revision: project.project_revision } : {}),
    ...(state && op.startsWith('project.preview_') && op !== 'project.preview_reset' ? { preview_revision: state.preview_revision } : {}), ...params });
  if (result.document) project = result;
  if (result.scope_input) state = result;
  return result;
}
async function press(source) { await call('project.preview_input', { logical_source: source, event_kind: 'press' }); await call('project.preview_input', { logical_source: source, event_kind: 'release' }); }
(async () => { try {
  await call('service.hello'); const path = copyProject('examples/authoring/dungeon.peepproj');
  await call('project.load', { path });
  const original = structuredClone(project.document.scenes[0].machine_logic);
  await call('project.preview_reset', { scene_id: 'room_1' });
  await press('JOY_RIGHT'); await press('BUTTON_B'); assert.equal(state.scope_menu.open, true);
  const gameplay = structuredClone([state.world.camera, state.instances, state.scope_timing.gameplay.elapsed_ms]);
  await press('JOY_DOWN'); await call('project.preview_advance', { elapsed_ms: 250 });
  assert.deepEqual([state.world.camera, state.instances, state.scope_timing.gameplay.elapsed_ms], gameplay);
  await call('project.preview_suspend'); await call('project.preview_resume'); assert.equal(state.scope_menu.open, true);
  await press('BUTTON_A'); assert.equal(state.scope_menu.open, false);
  const equipment = structuredClone(state.package_variables);
  assert.equal(equipment.shield_equipped, true);
  await press('BUTTON_B'); await press('JOY_UP'); await press('BUTTON_B');
  assert.equal(state.scope_menu.open, false); assert.deepEqual(state.package_variables, equipment);
  // Start at the authored spawn and exercise the backend's complete route.
  await call('project.preview_reset', { scene_id: 'room_1' });
  await press('BUTTON_B'); await press('JOY_DOWN'); await press('BUTTON_A');
  const outward = [...Array(4).fill('DOWN'), ...Array(4).fill('RIGHT'), 'DOWN','RIGHT','UP', ...Array(3).fill('RIGHT'), 'UP','RIGHT','UP', ...Array(3).fill('RIGHT'), ...Array(4).fill('DOWN'), 'RIGHT'];
  for (const direction of outward) await press(`JOY_${direction}`);
  await press('BUTTON_A');
  assert.equal(state.instances.find(i => i.instance_id === 'chest').properties.Opened, true);
  await press('BUTTON_B'); assert.equal(state.scope_menu.open, true); await press('BUTTON_B');
  const returning = [...Array(3).fill('UP'), 'LEFT','UP', ...Array(7).fill('LEFT'), 'DOWN','LEFT','LEFT','DOWN','LEFT','LEFT','DOWN'];
  for (const direction of returning) await press(`JOY_${direction}`);
  await press('BUTTON_A'); assert.equal(state.scene.scene_id, 'room_2'); assert.equal(state.package_variables.shield_equipped, true);
  await call('project.preview_reset', { scene_id: 'room_1' });
  await press('BUTTON_B'); await press('JOY_DOWN'); await press('BUTTON_A');
  for (const direction of [...Array(4).fill('DOWN'), ...Array(5).fill('RIGHT')]) await press(`JOY_${direction}`);
  assert(state.object_effects?.length); await press('BUTTON_B');
  assert.equal(state.scope_menu.open, false); assert.equal(state.package_variables.shield_equipped, true);
  assert(played > 0); assert(stopped > 0);
  const edited = structuredClone(original); edited.machines.find(m => m.machine_id === 'pause_menu').display_name = 'Equipment menu';
  edited.execution_scopes.menu.input_receivers.down.event_ref = 'menu_sword';
  edited.routes.find(r => r.route_id === 'menu_confirm').actions[0].disposition = 'cancel';
  await call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: 'room_1', machine_logic: edited }] });
  assert.deepEqual(project.document.scenes[0].machine_logic, edited);
  await call('project.undo'); assert.deepEqual(project.document.scenes[0].machine_logic, original);
  await call('project.redo'); await call('project.save'); await call('project.load', { path });
  assert.deepEqual(project.document.scenes[0].machine_logic, edited);
  await call('project.preview_reset', { scene_id: 'room_1' }); await press('BUTTON_B'); assert.equal(state.scope_menu.open, true);
  await call('project.preview_suspend'); assert.equal(voices.size, 0);
  console.log(`Complete dungeon: menu/Confirm/Cancel, gameplay freeze, shell suspend/resume, chest/room change, caught restart, equipment persistence and edit/undo/redo/save/reopen/Run passed (${played} simulated audio plays). This is protocol coverage, not audible or GUI acceptance.`);
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
