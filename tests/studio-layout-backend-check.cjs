const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession.js');
const { STUDIO_LAYOUT_FILE } = require('../dist-electron/studioLayout.js');
const { initializeWorkingCopyLayout, arrangedMachineMapLayout } = require('../dist-test/src/machineMapLayout.js');
const { machineSharedRoutes, machineSharedCardSize } = require('../dist-test/src/machineMap.js');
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
let session;
const backend = new AuthoringSidecar(firmwareRoot, () => session?.reset());
session = new StudioProjectSession((operation, params) => backend.requestResult(operation, params));
let revision, layoutRevision;
async function call(operation, params = {}) {
  const response = await session.request(operation, { ...(revision === undefined || ['service.hello', 'project.load'].includes(operation) ? {} : { project_revision: revision }), ...params });
  if (!response.ok) throw new Error(JSON.stringify(response.error));
  revision = response.result.project_revision ?? revision;
  layoutRevision = response.result.studio_layout_revision ?? layoutRevision;
  return response.result;
}
(async () => {
  try {
    await call('service.hello');
    const original = await call('project.load', { path: fixture });
    const scene = original.document.scenes.find(item => item.machine_logic);
    const semanticRevision = revision;
    const baselineHash = digest(Buffer.from((await call('project.build_package')).package.blob_base64, 'base64'));
    let preview = await call('project.preview_reset', { scene_id: scene.scene_id });
    const layout = { nodes: {
      [`flowchart:${scene.machine_logic.flowcharts[0].flowchart_id}`]: { x: 1400, y: 200 },
      [`flowchart-node:${scene.machine_logic.flowcharts[0].flowchart_id}:${scene.machine_logic.flowcharts[0].root}`]: { x: 200, y: 100 },
      'handler:need_check': { x: -250, y: 400 }, 'handler:morning': { x: 150, y: 650 },
      'handler:check_time': { x: 450, y: 380 }, 'end:example': { x: 1000, y: 100 },
    }, paths: { example: { signature: 'presentation only', rails: [{ axis: 'x', value: 700 }], tokenPositions: { actions: [0.3, 0.7] },
      targetHandle: 'entry-bottom-right', targetSide: 'bottom' } },
      frames: { 'machine:hunger': { width: 1800, height: 1200 } },
      checks: { draft_check: { chart: { flowchart_id: 'draft_check', display_name: 'Unconnected check', root: '', variable_writes: [], object_writes: [], nodes: [{ node_id: 'unwired', kind: 'actions', actions: [], next: '' }, { node_id: 'pass', kind: 'return' }, { node_id: 'reject', kind: 'return' }] } } } };
    layout.checks.route_draft = { routeId: scene.machine_logic.routes[0].route_id,
      chart: { flowchart_id: 'route_draft', display_name: 'Transition actions', root: 'actions', variable_writes: [], object_writes: [],
        nodes: [{ node_id: 'actions', kind: 'actions', actions: [{ kind: 'studio.unconfigured' }], next: '' }] } };
    const updated = await call('studio.layout.set', { layout_revision: layoutRevision, scene_id: scene.scene_id, layout });
    assert.equal(revision, semanticRevision, 'layout never changes backend project revision');
    assert(updated.studio_layout_only && updated.dirty && updated.can_undo);
    assert.deepEqual(updated.document, original.document, 'no executable or service-owned field changed');
    await assert.rejects(() => call('project.preview_advance', { preview_revision: preview.preview_revision, elapsed_ms: 10 }), /Preview blocked/);
    const saved = await call('project.save'); assert(!saved.dirty);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(fixture, STUDIO_LAYOUT_FILE), 'utf8')).scenes[scene.scene_id], layout);
    assert.equal(digest(Buffer.from((await call('project.build_package')).package.blob_base64, 'base64')), baselineHash);
    const movedLayout = structuredClone(layout);
    movedLayout.nodes['state:layout-test'] = { x: 1300, y: -200 };
    movedLayout.paths.example.targetHandle = 'entry-top-left';
    movedLayout.paths.example.targetSide = 'left';
    const moved = await call('studio.layout.set', { layout_revision: layoutRevision, scene_id: scene.scene_id, layout: movedLayout });
    assert.equal(revision, semanticRevision);
    assert.deepEqual(moved.document, original.document, 'combined position/corner move is layout only');
    const moveUndo = await call('project.undo');
    assert.deepEqual(moveUndo.studio_layout.scenes[scene.scene_id], layout, 'one undo restores both position and corner');
    const moveRedo = await call('project.redo');
    assert.deepEqual(moveRedo.studio_layout.scenes[scene.scene_id], movedLayout, 'one redo restores the whole move');
    await call('project.save');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(fixture, STUDIO_LAYOUT_FILE), 'utf8')).scenes[scene.scene_id], movedLayout);
    await call('project.undo');
    await call('project.save');
    const state = scene.states[0];
    await call('project.apply_commands', { commands: [{ kind: 'state.rename', scene_id: scene.scene_id, state_id: state.state_id, display_name: 'Layout history test' }] });
    const semanticUndo = await call('project.undo'); assert(!semanticUndo.studio_layout_only);
    assert.deepEqual(semanticUndo.document, original.document);
    await assert.rejects(() => call('project.preview_reset', { scene_id: scene.scene_id }), /Preview blocked/);
    const layoutUndo = await call('project.undo'); assert(layoutUndo.studio_layout_only && layoutUndo.dirty);
    assert.equal(layoutUndo.studio_layout.scenes[scene.scene_id], undefined);
    preview = await call('project.preview_reset', { scene_id: scene.scene_id });
    const layoutRedo = await call('project.redo'); assert(layoutRedo.studio_layout_only && !layoutRedo.dirty);
    assert.deepEqual(layoutRedo.studio_layout.scenes[scene.scene_id], layout);
    await assert.rejects(() => call('project.preview_advance', { preview_revision: preview.preview_revision, elapsed_ms: 10 }), /Preview blocked/);
    await call('project.save');
    const reopened = await call('project.load', { path: fixture });
    assert.deepEqual(reopened.studio_layout.scenes[scene.scene_id], layout);
    assert.deepEqual(reopened.document, original.document);
    const destination = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'studio-layout-save-as-')), 'copy.peepproj');
    fs.cpSync(fixture, destination, { recursive: true });
    const copied = await call('project.load', { path: destination });
    assert.deepEqual(copied.studio_layout, reopened.studio_layout);
    assert(!copied.dirty && !copied.can_undo && !copied.can_redo);
    assert.equal(digest(Buffer.from((await call('project.build_package')).package.blob_base64, 'base64')), baselineHash);
    backend.stop();
    await call('service.hello');
    const restarted = await call('project.load', { path: destination });
    assert.deepEqual(restarted.studio_layout, reopened.studio_layout);
    // Exercise the exact initialization helper used only by Open Canonical Pet.
    const freshCopy = copyProject();
    const fresh = await call('project.load', { path: freshCopy });
    const initialized = await initializeWorkingCopyLayout(fresh,
      params => call('studio.layout.set', params), revision => call('project.save', { project_revision: revision }));
    assert.equal(initialized.project_revision, fresh.project_revision);
    assert.deepEqual(initialized.document, fresh.document, 'initial layout never rewrites source layout or runtime semantics');
    assert.equal(initialized.dirty, false, 'initial layout is saved with the fresh disposable copy');
    const initialSceneLayout = initialized.studio_layout.scenes[scene.scene_id];
    assert.deepEqual(initialSceneLayout, arrangedMachineMapLayout(scene));
    for (const machine of scene.machine_logic.machines) {
      const stateLeft = Math.min(...machine.states.map(id => initialSceneLayout.nodes[`state:${id}`].x));
      for (const route of machineSharedRoutes(scene, machine.machine_id)) {
        assert(initialSceneLayout.nodes[`handler:${route.route_id}`].x + machineSharedCardSize(scene, route).width < stateLeft,
          'fresh canonical copy puts timer/event cards and diamonds left of all States');
      }
    }
    assert.equal(await buildCopyHash(), baselineHash);
    const firstReopen = await call('project.load', { path: freshCopy });
    assert.deepEqual(firstReopen.studio_layout, initialized.studio_layout);
    const custom = structuredClone(initialSceneLayout);
    const decisionId = Object.keys(custom.nodes).find(id => id.startsWith('decision:'));
    assert(decisionId, 'canonical decisions have persistent Studio positions');
    custom.nodes[decisionId].x += 77;
    await call('studio.layout.set', { layout_revision: layoutRevision, scene_id: scene.scene_id, layout: custom });
    await call('project.save');
    const customReopen = await call('project.load', { path: freshCopy });
    const unchanged = await initializeWorkingCopyLayout(customReopen,
      () => { throw new Error('Saved layout must not be rearranged'); },
      () => { throw new Error('Unchanged saved layout must not be saved again'); });
    assert.deepEqual(unchanged.studio_layout.scenes[scene.scene_id], custom);
    console.log('Fresh canonical copy: saved left-to-right initialization, reopen and custom-layout preservation passed');
    console.log('Studio layout backend: layout-only edits and undo/redo preserve preview; mixed history, save/reopen, Save As and restart passed');
    console.log(`Canonical package unchanged: ${baselineHash}; PeepOS source unchanged; no GUI or hardware verification`);
  } finally {
    backend.stop();
    assert.deepEqual(hashes(source), before);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

async function buildCopyHash() {
  return digest(Buffer.from((await call('project.build_package')).package.blob_base64, 'base64'));
}
