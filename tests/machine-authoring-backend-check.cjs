const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession.js');
const { firmwareRoot } = require('./backend-paths.cjs');
const { createMachineCommands, createMachineStateCommands, connectMachineInputCommands, canAuthorMachines, canEnableMachineVariables, machineInputConnection, connectedInputLayout } = require('../dist-test/src/machineAuthoring.js');
let session;
const backend = new AuthoringSidecar(firmwareRoot, () => session?.reset());
session = new StudioProjectSession((operation, params) => backend.requestResult(operation, params));
let revision, layoutRevision;
async function call(operation, params = {}) {
  const response = await session.request(operation, { ...(revision === undefined || ['service.hello', 'project.create', 'project.load'].includes(operation) ? {} : { project_revision: revision }), ...params });
  if (!response.ok) throw new Error(JSON.stringify(response.error));
  revision = response.result.project_revision ?? revision;
  layoutRevision = response.result.studio_layout_revision ?? layoutRevision;
  return response.result;
}
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-from-scratch-'));
const projectPath = path.join(root, 'authoring.peepproj');
(async () => {
  try {
    const hello = await call('service.hello');
    const blank = await call('project.create', { path: projectPath, scene_schema_version: 2 });
    let result = blank, scene = blank.document.scenes[0];
    assert(canAuthorMachines(hello, blank.scene_capabilities[scene.scene_id]));
    assert(!canAuthorMachines({ ...hello, scene_machines: { ...hello.scene_machines, host_editing: false } }, blank.scene_capabilities[scene.scene_id]));
    assert(!canAuthorMachines(hello, { ...blank.scene_capabilities[scene.scene_id], supported_commands: [] }));
    assert(canEnableMachineVariables(hello, blank.document));
    const first = createMachineCommands(scene, blank.document, 'My machine', { x: 40, y: 40 });
    result = await call('project.apply_commands', { commands: first.commands });
    assert(result.valid);
    assert.deepEqual((await call('project.undo')).document, blank.document, 'first machine and scoped opt-in undo together');
    assert.deepEqual((await call('project.redo')).document, result.document);
    scene = result.document.scenes[0];
    const second = createMachineStateCommands(scene, first.machineId, 'Second', { x: 540, y: 130 });
    const beforeState = result.document;
    result = await call('project.apply_commands', { commands: second.commands }); assert(result.valid);
    assert.deepEqual((await call('project.undo')).document, beforeState, 'State and membership undo together');
    assert.deepEqual((await call('project.redo')).document, result.document);
    scene = result.document.scenes[0];
    const beforeConnection = result.document;
    const connection = machineInputConnection(scene, { source: `state:${first.stateId}`, target: `state:${second.stateId}`,
      sourceHandle: 'new-physical-trigger:BUTTON_A', targetHandle: 'entry-bottom-right:bottom' });
    const forward = connectMachineInputCommands(scene, connection, 'press', true);
    const cornerLayout = connectedInputLayout({ nodes: {}, paths: {} }, connection, forward.routeId);
    result = await call('project.apply_commands', { commands: forward.commands,
      studio_layout_edit: { scene_id: scene.scene_id, layout_revision: layoutRevision, layout: cornerLayout } }); assert(result.valid);
    const undoneConnection = await call('project.undo');
    assert.deepEqual(undoneConnection.document, beforeConnection, 'input receiver and transition undo together');
    assert.equal(undoneConnection.studio_layout.scenes[scene.scene_id], undefined, 'the chosen corner undoes with the connection');
    const redoneConnection = await call('project.redo');
    assert.deepEqual(redoneConnection.document, result.document);
    assert.deepEqual(redoneConnection.studio_layout.scenes[scene.scene_id], cornerLayout);
    scene = result.document.scenes[0];
    const back = connectMachineInputCommands(scene, { sourceState: second.stateId, targetState: first.stateId, source: 'BUTTON_B' }, 'press', true);
    result = await call('project.apply_commands', { commands: back.commands }); assert(result.valid);
    scene = result.document.scenes[0];
    let preview = await call('project.preview_reset', { scene_id: scene.scene_id });
    assert.equal(preview.machines[0].state_id, first.stateId);
    preview = await call('project.preview_input', { preview_revision: preview.preview_revision, logical_source: 'BUTTON_A' });
    assert.equal(preview.machines[0].state_id, second.stateId);
    preview = await call('project.preview_input', { preview_revision: preview.preview_revision, logical_source: 'BUTTON_B' });
    assert.equal(preview.machines[0].state_id, first.stateId);
    const other = createMachineCommands(scene, result.document, 'Other machine', { x: 1000, y: 40 });
    result = await call('project.apply_commands', { commands: other.commands }); assert(result.valid);
    scene = result.document.scenes[0];
    assert.throws(() => connectMachineInputCommands(scene, { sourceState: other.stateId, targetState: other.stateId, source: 'BUTTON_A' }, 'press', true), /another machine/);
    const bad = [{ kind: 'state.add', scene_id: scene.scene_id, state: { state_id: 'unowned', display_name: 'Invalid', object_overrides: [] } }];
    await assert.rejects(() => call('project.apply_commands', { commands: bad }), /MACHINE|owner|State|state/);
    await call('project.save');
    const reopened = await call('project.load', { path: projectPath });
    assert.deepEqual(reopened.document, result.document, 'rejected partial edit leaves the project intact');
    assert.deepEqual(reopened.studio_layout.scenes[scene.scene_id], cornerLayout, 'drop corner survives save/reopen');
    await assert.rejects(() => call('project.build_package'), /PACKAGE_NOT_READY.*object table count\/size is invalid/,
      'a logic-only project with no visual objects is not device-export ready');
    console.log('From-scratch authoring: creation, two-State input transitions, second machine, atomic history, failed-edit rollback and save/reopen passed');
    console.log('Empty visual-object table: host preview works; device export remains blocked by the backend.');
    console.log('Fresh temporary project only; no canonical data copied or edited. Headless preview, not GUI or hardware evidence.');
  } finally { backend.stop(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
