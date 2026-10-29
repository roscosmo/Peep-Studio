const assert = require('node:assert/strict');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { sharedPreview, sharedScene, sharedDefinitions } = require('../dist-test/src/sharedBehavior.js');
const { activeMachineStates } = require('../dist-test/src/machineMap.js');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
let snapshot;
async function call(op, params = {}) {
  const r = await backend.requestResult(op, { ...(snapshot && !['service.hello','project.load'].includes(op) ? { project_revision: snapshot.project_revision } : {}), ...params });
  assert(r.ok, JSON.stringify(r.error)); if (r.result.document) snapshot = r.result; return r.result;
}
(async () => { try {
  const hello = await call('service.hello'); assert(hello.scene_machines.collision_queries.host_editing);
  const path = copyProject('examples/authoring/dungeon.peepproj'); await call('project.load', { path });
  const scene = snapshot.document.scenes[0], original = structuredClone(scene.machine_logic.flowcharts);
  const charts = structuredClone(original), chart = charts.find(c => c.flowchart_id === 'try_player_move');
  const guard = chart.nodes.find(n => n.kind === 'decision').branches[0].world_guards.find(g => g.kind === 'collision.compare');
  guard.value = true;
  await call('project.apply_commands', { commands: [{ kind: 'scene.flowcharts.set', scene_id: scene.scene_id, flowcharts: charts }] });
  assert.deepEqual(snapshot.document.scenes[0].machine_logic.flowcharts, charts);
  await call('project.undo'); assert.deepEqual(snapshot.document.scenes[0].machine_logic.flowcharts, original);
  await call('project.redo'); await call('project.save'); await call('project.load', { path });
  assert.deepEqual(snapshot.document.scenes[0].machine_logic.flowcharts, charts);
  assert.deepEqual(snapshot.document.scenes[0].machine_logic.collision_queries, scene.machine_logic.collision_queries);
  assert.deepEqual(snapshot.document.scenes[0].machine_logic.instance_behaviors, scene.machine_logic.instance_behaviors);
  await call('project.apply_commands', { commands: [{ kind: 'scene.flowcharts.set', scene_id: scene.scene_id, flowcharts: original }] });
  const preview = await call('project.preview_reset', { scene_id: scene.scene_id });
  const definition = sharedDefinitions(scene).find(d => d.behavior_id === 'patrol');
  for (const id of ['patrol','patrol_b']) {
    const instance = preview.instances.find(i => i.instance_id === id); assert(instance);
    const states = activeMachineStates(sharedScene(scene, definition), sharedPreview(scene, definition, preview, id));
    assert.equal(states.self, instance.state_id);
  }
  console.log('Public collision edit/undo/redo/save/reopen and both patrol snapshot projections passed (disposable copy).');
} finally { backend.stop(); } })().catch(e => { console.error(e); process.exitCode = 1; });
