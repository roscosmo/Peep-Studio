const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { behaviorScene } = require('../dist-test/src/DungeonExplorer.js');
const { machineTransitionPaths, arrangeMachineMap } = require('../dist-test/src/machineMap.js');
const { worldReadiness } = require('../dist-test/src/worldAuthoring.js');
const { canBuildProject } = require('../dist-test/src/exportReadiness.js');
const { sharedDefinitions, addSharedState, addSharedEvent, addSharedRoute, replaceSharedDefinition } = require('../dist-test/src/sharedBehavior.js');
const { eventConnections } = require('../dist-test/src/eventConnections.js');
const source = path.join(firmwareRoot, 'examples/authoring/dungeon.peepproj');
function digest(root) {
  return fs.readdirSync(root, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name)).map(e =>
    e.isDirectory() ? [e.name, digest(path.join(root,e.name))] : [e.name, crypto.createHash('sha256').update(fs.readFileSync(path.join(root,e.name))).digest('hex')]);
}
const beforeSource = digest(source), projectPath = copyProject('examples/authoring/dungeon.peepproj');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
let snapshot;
async function call(operation, params = {}) {
  const response = await backend.requestResult(operation, { ...(snapshot && !['service.hello','project.load'].includes(operation) ? { project_revision: snapshot.project_revision } : {}), ...params });
  if (!response.ok) throw new Error(JSON.stringify(response.error));
  const result = response.result;
  if (result.document) snapshot = result;
  return result;
}
(async () => { try {
  const hello = await call('service.hello');
  assert.equal(hello.scene_machines.map_scene.host_editing, true);
  assert.equal(hello.scene_machines.instance_behaviors.host_preview, true);
  await call('project.load', { path: projectPath });
  assert.equal(snapshot.valid, true);
  const original = structuredClone(snapshot.document);
  const first = snapshot.document.scenes[0];
  assert(first.machine_logic.machines.length >= 7);
  assert(eventConnections(first).some(link => link.target.scope !== null));
  let definition = sharedDefinitions(first)[0];
  for (const change of [d => addSharedState(d, d.machine_logic.machines[0].machine_id), addSharedEvent,
    d => addSharedRoute(d, d.states.at(-1).state_id, d.machine_logic.events.at(-1).event_id)]) {
    definition = change(definition);
    await call('project.apply_commands', { commands: [replaceSharedDefinition(snapshot.document.scenes[0], definition)] });
    const accepted = structuredClone(snapshot.document);
    await call('project.undo'); await call('project.redo'); assert.deepEqual(snapshot.document, accepted);
    await call('project.save'); await call('project.load', { path: projectPath }); assert.deepEqual(snapshot.document, accepted);
  }
  await call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: first.scene_id, machine_logic: original.scenes[0].machine_logic }] });
  for (const code of ['TILEMAP_RUNTIME_UNAVAILABLE','INSTANCE_RUNTIME_UNAVAILABLE','MAP_SCENE_RUNTIME_UNAVAILABLE']) assert(snapshot.build_issues.some(i => i.code === code));
  for (const scene of original.scenes) for (const behavior of scene.machine_logic.instance_behaviors.behaviors) {
    const projection = behaviorScene(scene, behavior);
    assert.deepEqual(projection.machine_logic, behavior.machine_logic);
    assert.deepEqual(projection.states, behavior.states);
    machineTransitionPaths(projection); arrangeMachineMap(projection);
  }
  const scene = snapshot.document.scenes[0];
  const logic = structuredClone(scene.machine_logic);
  logic.map_scene.initial_camera.x += 1;
  await call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: scene.scene_id, machine_logic: logic }] });
  assert.deepEqual(snapshot.document.scenes[0].machine_logic.instance_behaviors, scene.machine_logic.instance_behaviors);
  const edited = structuredClone(snapshot.document);
  await call('project.undo'); assert.deepEqual(snapshot.document, original);
  await call('project.redo'); assert.deepEqual(snapshot.document, edited);
  await call('project.save'); await call('project.load', { path: projectPath }); assert.deepEqual(snapshot.document, edited);
  assert.deepEqual(worldReadiness(snapshot.document, hello, 'preview'), []);
  assert.equal(canBuildProject(hello, snapshot), false);
  let preview = await call('project.preview_reset', { scene_id: scene.scene_id });
  const initialFrame = preview.framebuffer;
  async function press(key) {
    preview = await call('project.preview_input', { preview_revision: preview.preview_revision, logical_source: key.startsWith('BUTTON_') ? key : `JOY_${key}` });
    assert.equal(preview.machine_execution.rejection, null);
    return preview;
  }
  const outward = [...Array(4).fill('DOWN'), ...Array(4).fill('RIGHT'), 'DOWN','RIGHT','UP', ...Array(3).fill('RIGHT'), 'UP','RIGHT','UP', ...Array(3).fill('RIGHT'), ...Array(4).fill('DOWN'), 'RIGHT'];
  for (const key of outward) await press(key);
  await press('BUTTON_A');
  assert.equal(preview.instances.find(i => i.instance_id === 'chest').properties.Opened, true);
  assert.notDeepEqual(preview.framebuffer, initialFrame);
  const returning = [...Array(3).fill('UP'),'LEFT','UP',...Array(7).fill('LEFT'),'DOWN','LEFT','LEFT','DOWN','LEFT','LEFT','DOWN'];
  for (const key of returning) await press(key);
  await press('BUTTON_A'); assert.equal(preview.scene.scene_id, 'room_2');
  assert.deepEqual(preview.world.camera, { x: 0, y: 64 });
  assert.equal(preview.instances.find(i => i.instance_id === 'chest').properties.Opened, false);
  await press('BUTTON_B'); assert.equal(preview.scene.scene_id, 'room_2');
  await assert.rejects(() => call('project.build_package'));
  assert.deepEqual(digest(source), beforeSource);
  console.log('Dungeon: projections, edit/undo/redo/save/reload, public input-only chest/room/restart preview, export refusal and unchanged canonical source passed.');
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
