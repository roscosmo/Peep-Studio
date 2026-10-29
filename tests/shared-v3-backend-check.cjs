const assert = require('node:assert/strict');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { eventConnections } = require('../dist-test/src/eventConnections.js');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
let snapshot;
async function call(op, params = {}) {
  const response = await backend.requestResult(op, { ...(snapshot && !['service.hello','project.load'].includes(op) ? { project_revision: snapshot.project_revision } : {}), ...params });
  assert(response.ok, JSON.stringify(response.error)); if (response.result.document) snapshot = response.result; return response.result;
}
(async () => { try {
  const hello = await call('service.hello'); assert(hello.scene_machines.instance_behaviors.source_versions.includes(3));
  const path = copyProject('examples/authoring/dungeon.peepproj'); await call('project.load', { path });
  const scene = snapshot.document.scenes[0], original = structuredClone(scene.machine_logic);
  const links = eventConnections(scene).filter(l => l.source.id === 'report_caught' && l.target.scope === null);
  assert.deepEqual(links.map(l => l.source.instanceId), ['patrol','patrol_b']);
  const change = async logic => call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: scene.scene_id, machine_logic: logic }] });
  for (const edit of [
    logic => { logic.instance_behaviors.instances.find(i => i.instance_id === 'patrol_b').target.owner_id = 'object:4'; },
    logic => { logic.instance_behaviors.behaviors.find(b => b.behavior_id === 'patrol').machine_logic.routes.find(r => r.route_id === 'report_caught').guards[0].value = false; },
    logic => { logic.instance_behaviors.outgoing = logic.instance_behaviors.outgoing.filter(o => o.instance_ref !== 'patrol_b'); }
  ]) {
    const next = structuredClone(original); edit(next); await change(next);
    assert.deepEqual(snapshot.document.scenes[0].machine_logic, next);
    await call('project.undo'); assert.deepEqual(snapshot.document.scenes[0].machine_logic, original);
    await call('project.redo'); await call('project.save'); await call('project.load', { path });
    assert.deepEqual(snapshot.document.scenes[0].machine_logic, next); await change(original);
  }
  const preview = await call('project.preview_reset', { scene_id: scene.scene_id });
  assert.equal(preview.machine_execution.rejection, null);
  console.log('Shared v3 public binding/adjacency/outgoing transactions, undo/redo/save/reopen and restored preview passed.');
} finally { backend.stop(); } })().catch(e => { console.error(e); process.exitCode = 1; });
