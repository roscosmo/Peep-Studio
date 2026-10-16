const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const { arrangeMachineMap, machineMapArrangeCommands, machineMapPositions, machineMapMoveCommands, newMachineTriggerCommands, activeMachineStates,
  machineSharedRoutes, stateCardRoutes, machineHandlerPresentation, machineMapGroupBounds, machineRouteSources, machineTransitionTargets, machineTransitionPaths, machinePathReturnStates } = require('../dist-test/src/machineMap.js');
const { machineMapEdges } = require('../dist-test/src/MachineMapView.js');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
function hashes(root) {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(root, entry.name);
    return entry.isDirectory() ? hashes(file).map(([name, hash]) => [entry.name + '/' + name, hash]) : [[entry.name, digest(fs.readFileSync(file))]];
  }).sort(([a], [b]) => a.localeCompare(b));
}
const source = path.join(firmwareRoot, 'examples/authoring/virtual_pet.peepproj');
const before = hashes(source);
let fixture = copyProject();
const service = new AuthoringSidecar(firmwareRoot);
let revision;
async function call(operation, params = {}) {
  const result = await service.request(operation, { ...(revision === undefined || ['service.hello', 'project.load'].includes(operation) ? {} : { project_revision: revision }), ...params });
  revision = result.project_revision ?? revision;
  return result;
}
async function buildHash() {
  return digest(Buffer.from((await call('project.build_package')).package.blob_base64, 'base64'));
}
(async () => {
  try {
    const hello = await call('service.hello');
    const original = await call('project.load', { path: fixture });
    const scene = original.document.scenes.find(item => item.machine_logic);
    const originalScene = structuredClone(scene);
    const inputShared = machineSharedRoutes(scene, 'input');
    assert.deepEqual(inputShared.map(route => route.route_id), ['check_time', 'morning', 'bedtime']);
    assert.deepEqual(inputShared.map(route => machineHandlerPresentation(scene, route).kind), ['Named event', 'Schedule', 'Schedule']);
    const paths = machineTransitionPaths(scene);
    const mapEdges = machineMapEdges(scene, { kind: 'scene' }, () => {}, false);
    assert.equal(mapEdges.length, paths.length + paths.reduce((sum, path) => sum + (machinePathReturnStates(path).length > 1 ? machinePathReturnStates(path).length : 0), 0));
    assert(mapEdges.every(edge => edge.type === 'stateTransition'), 'State, timer and event paths all use the original transition-action renderer');
    for (const path of paths) {
      const edge = mapEdges.find(edge => edge.id === path.id);
      assert.deepEqual(edge.data.actions, path.actions);
      assert.deepEqual(edge.data.guards, path.route.guards);
      const returns = machinePathReturnStates(path);
      assert.equal(edge.target, path.targetState ? `state:${path.targetState}` : path.targetScene ? `end:${path.id}` : returns.length === 1 ? `state:${returns[0]}` : `return:${path.id}`);
      if (returns.length > 1) {
        const continuations = mapEdges.filter(item => item.source === edge.target);
        assert.deepEqual(continuations.map(item => item.target), returns.map(state => `state:${state}`));
        assert(continuations.every(item => item.data.actions.length === 0 && item.data.guards.length === 0), 'return lines do not duplicate transition actions');
      }
    }
    const needCheck = mapEdges.find(edge => edge.source === 'handler:need_check');
    assert.deepEqual(needCheck.data.actions.map(action => action.kind), ['run_flowchart', 'send_event']);
    assert(needCheck.target.startsWith('return:'), 'Need Check continues back to applicable States, with its actions drawn once');
    assert(!mapEdges.some(edge => edge.target.startsWith('end:')), 'the canonical Scene has no terminal response arms');
    for (const machine of scene.machine_logic.machines) {
      const shared = machineSharedRoutes(scene, machine.machine_id);
      for (const state of machine.states) {
        const outputs = stateCardRoutes(scene, state);
        assert(outputs.every(route => !shared.includes(route)), 'shared handlers are absent from every applicable State card');
        const authored = scene.machine_logic.routes.filter(route => route.machine_ref === machine.machine_id && route.from_states.includes(state));
        assert.deepEqual(new Set([...outputs, ...shared.filter(route => route.from_states.includes(state))]), new Set(authored), 'every authored handler remains represented with its original scope');
      }
      for (const route of shared) {
        assert.equal(machineRouteSources(scene, route).length, 1, 'one transition origin per shared route, not per State');
        assert.equal(machineRouteSources(scene, route)[0].node, `handler:${route.route_id}`);
        if (!route.target_state && !route.outcomes) assert.deepEqual(machineTransitionTargets(route), [], 'no fake transitions for action-only shared handlers');
      }
    }
    const capability = original.scene_capabilities[scene.scene_id];
    assert(capability.scene_machines.machine_layout);
    assert(capability.supported_commands.includes('editor.state_graph.set_node_position'));
    const baselineHash = await buildHash();
    const arrangement = arrangeMachineMap(scene);
    for (const machine of scene.machine_logic.machines) {
      const bounds = machineMapGroupBounds(scene, machine.machine_id, arrangement);
      assert.equal(bounds.handlers.length, machineSharedRoutes(scene, machine.machine_id).length);
      for (const handler of bounds.handlers) {
        assert(handler.position.x + 300 <= bounds.width && handler.position.y + 280 <= bounds.height);
      }
      const endIds = new Set(bounds.ends.map(end => `end:${end.path.id}`));
      for (const path of paths.filter(path => path.route.machine_ref === machine.machine_id && path.targetScene)) assert(endIds.has(`end:${path.id}`));
      const returnIds = new Set(bounds.returns.map(point => `return:${point.path.id}`));
      for (const path of paths.filter(path => path.route.machine_ref === machine.machine_id && machinePathReturnStates(path).length > 1)) assert(returnIds.has(`return:${path.id}`));
      assert.equal(bounds.ends.length, 0);
      for (const end of bounds.ends) assert(end.position.x + 110 <= bounds.width && end.position.y + 55 <= bounds.height);
    }
    assert.deepEqual(scene, originalScene, 'projection and lane layout leave the canonical document unchanged');
    const arrangeCommands = machineMapArrangeCommands(scene, arrangement);
    assert(arrangeCommands.length <= hello.state_scene_graph.command_batch_maximum);
    const arranged = await call('project.apply_commands', { commands: arrangeCommands });
    assert(arranged.valid);
    const arrangedScene = arranged.document.scenes.find(item => item.scene_id === scene.scene_id);
    assert.deepEqual(arrangedScene, { ...scene, machine_logic: { ...scene.machine_logic, layout: arrangement.machines } }, 'Arrange changes no machine semantics or State records');
    assert.deepEqual(arranged.document.project.editor.state_graph.scenes[scene.scene_id].nodes, arrangement.states);
    assert.equal(await buildHash(), baselineHash, 'Arrange preserves exported package bytes');
    assert.deepEqual((await call('project.undo')).document, original.document, 'one undo restores the entire previous layout');
    assert.deepEqual((await call('project.redo')).document, arranged.document);
    await call('project.save');
    assert.deepEqual((await call('project.load', { path: fixture })).document, arranged.document);
    // Use a fresh disposable fixture to keep the existing movement/history assertions independent.
    fixture = copyProject();
    await call('project.load', { path: fixture });
    const machine = scene.machine_logic.machines[0];
    let positions = machineMapPositions(scene, original.document.project.editor);
    let preview = await call('project.preview_reset', { scene_id: scene.scene_id });
    assert.equal(Object.keys(activeMachineStates(scene, preview)).length, scene.machine_logic.machines.length);
    const commands = machineMapMoveCommands(scene, positions, 'machine', machine.machine_id, { x: -140, y: 240 });
    assert(commands.length <= hello.state_scene_graph.command_batch_maximum);
    let changed = await call('project.apply_commands', { commands });
    assert(changed.valid);
    const changedScene = changed.document.scenes.find(item => item.scene_id === scene.scene_id);
    assert.deepEqual(changedScene, { ...scene, machine_logic: { ...scene.machine_logic, layout: {
      ...scene.machine_logic.layout, [machine.machine_id]: { x: -140, y: 240 },
    } } }, 'Group movement preserves every unrepresented machine/State field');
    positions = machineMapPositions(changedScene, changed.document.project.editor);
    assert.equal(positions.machines[machine.machine_id].x, -140);
    for (const stateId of machine.states) assert(changed.document.project.editor.state_graph.scenes[scene.scene_id].nodes[stateId]);
    await assert.rejects(() => call('project.preview_advance', { preview_revision: preview.preview_revision, elapsed_ms: 1 }), /PREVIEW/,
      'Backend invalidates preview on layout edits; Studio must not show a stale active State or replay inputs');
    assert.equal(await buildHash(), baselineHash, 'Layout does not change public package bytes');
    assert.deepEqual((await call('project.undo')).document, original.document);
    assert.deepEqual((await call('project.redo')).document, changed.document);
    await call('project.save');
    assert.deepEqual((await call('project.load', { path: fixture })).document, changed.document);

    changed = await call('project.apply_commands', { commands: machineMapMoveCommands(changedScene, positions, 'state', machine.states[0], { x: 920, y: -70 }) });
    assert.deepEqual(changed.document.scenes, original.document.scenes.map(item => item.scene_id === scene.scene_id ? changedScene : item));
    assert.deepEqual(changed.document.project.editor.state_graph.scenes[scene.scene_id].nodes[machine.states[0]], { x: 920, y: -70 });
    assert.equal(await buildHash(), baselineHash);
    await call('project.save');
    assert.deepEqual((await call('project.load', { path: fixture })).document, changed.document);

    const unusedSource = hello.state_scene_presentation.logical_inputs.find(source => source.startsWith('BUTTON_')
      && !scene.input_actions.some(action => action.logical_source === source && (action.event_kind ?? 'press') === 'press'));
    assert(unusedSource, 'Canonical fixture has an unused physical button for authoring test');
    const trigger = newMachineTriggerCommands(changedScene, machine.states[0], { source: unusedSource, eventKind: 'press' }, true);
    const added = await call('project.apply_commands', { commands: trigger.commands });
    assert(added.valid);
    const addedScene = added.document.scenes.find(item => item.scene_id === scene.scene_id);
    assert(addedScene.machine_logic.routes.some(route => route.route_id === trigger.routeId));
    assert.deepEqual(addedScene.machine_logic.routes.slice(0, -1), scene.machine_logic.routes);
    assert.deepEqual(addedScene.states, scene.states);
    await call('project.save');
    assert.deepEqual((await call('project.load', { path: fixture })).document, added.document);
    preview = await call('project.preview_reset', { scene_id: scene.scene_id });
    const activeBefore = activeMachineStates(addedScene, preview);
    preview = await call('project.preview_input', { preview_revision: preview.preview_revision, logical_source: unusedSource });
    assert.deepEqual(activeMachineStates(addedScene, preview), activeBefore, 'New handler has no implicit State transition');
    console.log('Machine map backend: transition-action paths, timer/event projection, Arrange map, group/State layout, undo/redo, save/reopen, byte-identical export and new input authoring passed');
    console.log('Confirmed backend limitation: project layout edits invalidate preview; no automatic reset or replay is valid');
  } finally {
    service.stop();
    assert.deepEqual(hashes(source), before, 'PeepOS-owned canonical project must remain unchanged');
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
