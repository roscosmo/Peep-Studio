const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { canBuildProject } = require('../dist-test/src/exportReadiness.js');
const { supportsObjectCommand, canPreviewSceneObjects, supportsSceneConnection } = require('../dist-test/src/sceneCapabilities.js');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
function hashes(root) {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(root, entry.name);
    return entry.isDirectory() ? hashes(file).map(([name, hash]) => [entry.name + '/' + name, hash]) : [[entry.name, digest(fs.readFileSync(file))]];
  }).sort(([a], [b]) => a.localeCompare(b));
}
const source = path.join(firmwareRoot, 'examples/authoring/virtual_pet.peepproj');
const before = hashes(source);
const fixture = copyProject();
const disconnects = [];
const service = new AuthoringSidecar(firmwareRoot, reason => disconnects.push(reason));
let revision;
async function call(operation, params = {}) {
  const result = await service.request(operation, { ...(revision === undefined || ['service.hello', 'project.load'].includes(operation) ? {} : { project_revision: revision }), ...params })
    .catch(error => { throw new Error(`${operation}: ${error.message}`); });
  revision = result.project_revision ?? revision;
  return result;
}
async function build() {
  const result = await call('project.build_package');
  const bytes = Buffer.from(result.package.blob_base64, 'base64');
  return { bytes: bytes.length, sha256: digest(bytes) };
}
(async () => {
  try {
    const hello = await call('service.hello');
    let loaded = await call('project.load', { path: fixture });
    assert(loaded.valid);
    assert.deepEqual(loaded.build_issues, []);
    const scene = loaded.document.scenes.find(scene => scene.scene_id === loaded.summary.entry_scene);
    const cap = loaded.scene_capabilities[scene.scene_id];
    assert(supportsObjectCommand(hello, cap, 'object.set_defaults'));
    assert(canPreviewSceneObjects(hello, cap));
    assert(supportsSceneConnection(hello, cap, 'scene_exit.add'));
    assert(canBuildProject(hello, loaded));
    for (const feature of ['bound_text', 'selector_variable_comparison']) {
      assert(!canBuildProject({ ...hello, package_export: { ...hello.package_export, machine_profile: { ...hello.package_export.machine_profile, [feature]: undefined } } }, loaded), `${feature}: package profile required`);
      assert(!canBuildProject({ ...hello, scene_machines: { ...hello.scene_machines, export_profile: { ...hello.scene_machines.export_profile, [feature]: undefined } } }, loaded), `${feature}: machine profile required`);
    }
    for (const feature of ['object_clips', 'scene_inversion', 'local_time_conditions', 'time_reconciliation', 'random_delay_timers']) {
      assert(!canBuildProject({ ...hello, package_export: { ...hello.package_export, machine_profile: { ...hello.package_export.machine_profile, [feature]: false } } }, loaded), `${feature}: host editing must not grant device export`);
    }
    const hostOnly = { ...hello, scene_machines: { ...hello.scene_machines, runtime: false, export: false } };
    assert(canPreviewSceneObjects(hostOnly, cap));
    assert(supportsObjectCommand(hostOnly, cap, 'object.set_defaults'));
    assert(!canBuildProject(hostOnly, loaded));
    assert(!canBuildProject({ ...hello, package_export: { ...hello.package_export, machine_profile: undefined } }, loaded));
    assert(!canBuildProject({ ...hello, package_export: { ...hello.package_export, machine_profile: { ...hello.package_export.machine_profile, profile_revision: -1 } } }, loaded));
    const baseline = await build();
    assert.deepEqual(baseline, { bytes: 94664, sha256: 'b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7' });
    const original = structuredClone(loaded.document);
    const renamedLogic = structuredClone(scene.machine_logic);
    renamedLogic.machines[0].display_name += ' test';
    const machineEdit = await call('project.apply_commands', { commands: [{ kind: 'scene.machines.set', scene_id: scene.scene_id, machine_logic: renamedLogic }] });
    const metadataExpected = structuredClone(original);
    metadataExpected.scenes.find(s => s.scene_id === scene.scene_id).machine_logic = renamedLogic;
    assert.deepEqual(machineEdit.document, metadataExpected, 'Machine edits preserve reconciliation, clip and inversion records');
    const charts = structuredClone(renamedLogic.flowcharts);
    charts[0].display_name += ' test';
    const chartEdit = await call('project.apply_commands', { commands: [{ kind: 'scene.flowcharts.set', scene_id: scene.scene_id, flowcharts: charts }] });
    metadataExpected.scenes.find(s => s.scene_id === scene.scene_id).machine_logic.flowcharts = charts;
    assert.deepEqual(chartEdit.document, metadataExpected, 'Flowchart edits preserve local-time predicates and all newer action fields');
    await call('project.undo');
    assert.deepEqual((await call('project.undo')).document, original);
    const object = scene.objects[0];
    const oldRevision = revision;
    const changed = await call('project.apply_commands', { commands: [{ kind: 'object.set_defaults', scene_id: scene.scene_id, object_id: object.object_id, properties: { visible: !object.defaults.visible } }] });
    const expected = structuredClone(original);
    expected.scenes.find(s => s.scene_id === scene.scene_id).objects[0].defaults.visible = !object.defaults.visible;
    assert.deepEqual(changed.document, expected, 'Placement edit must preserve all other fields');
    await assert.rejects(() => call('project.apply_commands', { project_revision: oldRevision, commands: [{ kind: 'scene.rename', scene_id: scene.scene_id, display_name: 'Stale' }] }), /STALE/);
    assert.deepEqual((await call('project.undo')).document, original);
    assert.deepEqual((await call('project.redo')).document, expected);
    await call('project.save');
    loaded = await call('project.load', { path: fixture });
    assert.deepEqual(loaded.document, expected);
    await call('project.apply_commands', { commands: [{ kind: 'object.set_defaults', scene_id: scene.scene_id, object_id: object.object_id, properties: { visible: object.defaults.visible } }] });
    await call('project.save');
    assert.deepEqual(await build(), baseline);
    let preview = await call('project.preview_reset', { scene_id: scene.scene_id });
    assert.equal(preview.framebuffer.width, 168);
    assert.equal(preview.framebuffer.height, 144);
    preview = await call('project.preview_input', { preview_revision: preview.preview_revision, logical_source: 'JOY_RIGHT' });
    assert.equal(preview.machines.find(m => m.machine_id === 'input').state_id, 'menu_play');
    preview = await call('project.preview_reset', { scene_id: scene.scene_id });
    const otherStates = preview.machines.filter(m => m.machine_id !== 'input').map(m => [m.machine_id, m.state_id, m.activation]);
    for (const [logical_source, state] of [['JOY_DOWN', 'menu_status'], ['BUTTON_A', 'status']]) {
      preview = await call('project.preview_input', { preview_revision: preview.preview_revision, logical_source });
      assert.equal(preview.scene.scene_id, scene.scene_id);
      assert.equal(preview.machines.find(m => m.machine_id === 'input').state_id, state);
      assert.deepEqual(preview.machines.filter(m => m.machine_id !== 'input').map(m => [m.machine_id, m.state_id, m.activation]), otherStates);
    }
    assert.equal(preview.objects.find(o => o.object_id === 'status_care_value').effective.text, '0');
    assert.equal(preview.objects.find(o => o.object_id === 'status_hunger_hearts').effective.visual_ref, 'hearts.4');
    preview = await call('project.preview_advance', { preview_revision: preview.preview_revision, elapsed_ms: 600000 });
    assert.equal(preview.machines.find(m => m.machine_id === 'input').state_id, 'status');
    assert(preview.package_variables.hunger > 0, 'Timers actually update pet variables while Status remains selected');
    preview = await call('project.preview_input', { preview_revision: preview.preview_revision, logical_source: 'BUTTON_B' });
    assert.equal(preview.machines.find(m => m.machine_id === 'input').state_id, 'menu_status');
    assert.equal(preview.scene.scene_id, scene.scene_id);
    service.stop();
    assert.equal(disconnects.length, 1);
    await assert.rejects(() => call('project.validate'), /BACKEND_DISCONNECTED/);
    const fresh = await call('service.hello');
    assert.equal(fresh.scene_machines.export_profile.profile_id, hello.scene_machines.export_profile.profile_id);
    await assert.rejects(() => call('project.validate'), /PROJECT/);
    loaded = await call('project.load', { path: fixture });
    assert(canBuildProject(fresh, loaded));
    assert.deepEqual(await build(), baseline);
    assert.deepEqual(hashes(source), before, 'PeepOS canonical source must remain byte-for-byte unchanged');
    console.log(JSON.stringify({ api: fresh.service_api_version, profile: fresh.scene_machines.export_profile.profile_revision,
      ...baseline, placement: true, historyAndPersistence: true, unknownFieldsPreserved: true, staleEditRejected: true,
      machineAndFlowchartFieldsPreserved: true, restartRediscovered: true, hostOnlyExportBlocked: true, sourceUnchanged: true, fixture }, null, 2));
  } finally { service.stop(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
