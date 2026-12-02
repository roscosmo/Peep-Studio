const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { STUDIO_LAYOUT_FILE } = require('../dist-electron/studioLayout');
const { newProjectParameters } = require('../dist-test/src/projectCreation');
const { attachMapCommand } = require('../dist-test/src/sceneMapAttachment');
const { firmwareRoot } = require('./backend-paths.cjs');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
const calls = [];
const session = new StudioProjectSession((operation, params) => {
  calls.push({ operation, params: structuredClone(params) });
  return backend.requestResult(operation, params);
});
const root = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'studio-map-names-')), 'Names.peepproj');
let current;
async function call(operation, params = {}) {
  const response = await session.request(operation, {
    ...(current && operation !== 'project.load' ? { project_revision: current.project_revision } : {}),
    ...(current && operation.startsWith('studio.') ? { layout_revision: current.studio_layout_revision } : {}), ...params,
  });
  assert(response.ok, JSON.stringify(response));
  if (response.result.document) current = response.result;
  return response.result;
}
function files(root) {
  return Object.fromEntries(fs.readdirSync(root, { withFileTypes: true }).flatMap(entry => {
    const p = path.join(root, entry.name);
    return entry.isDirectory() ? Object.entries(files(p)).map(([name, bytes]) => [entry.name + '/' + name, bytes])
      : [[entry.name, fs.readFileSync(p).toString('base64')]];
  }));
}
(async () => { try {
  const hello = await call('service.hello');
  await call('project.create', newProjectParameters(root, hello));
  const initial = structuredClone(current.document), disk = files(root);
  await call('studio.map.create', { name: 'Dungeon floor', dimensions: { width: 8, height: 6, tileWidth: 16, tileHeight: 16 } });
  assert.equal(current.studio_layout.mapNames.map_1, 'Dungeon floor');
  assert.equal(current.document.map_assets[0].asset_id, 'map_1');
  assert.deepEqual(files(root), disk, 'creation remains unsaved');
  const createRequest = calls.find(c => c.operation === 'project.apply_commands').params;
  assert.deepEqual(Object.keys(createRequest).sort(), ['commands', 'project_revision']);
  assert(!JSON.stringify(createRequest).includes('Dungeon floor'), 'editor name never sent to PeepOS');
  await call('project.undo');
  assert.deepEqual(current.document, initial); assert.equal(current.studio_layout.mapNames, undefined);
  await call('project.redo'); assert.equal(current.studio_layout.mapNames.map_1, 'Dungeon floor');
  await call('project.apply_commands', { commands: [attachMapCommand(current.document.scenes[0], current.document.map_assets[0], hello.authoring_foundation.native_layers)] });
  await call('project.save');
  const attached = structuredClone(current.document), savedDisk = files(root), count = calls.length, revision = current.project_revision;
  await call('studio.map.rename', { asset_id: 'map_1', name: '  Entrance hall  ' });
  assert.equal(calls.length, count, 'rename makes no backend calls');
  assert.equal(current.project_revision, revision); assert.equal(current.studio_layout_only, true); assert.equal(current.dirty, true);
  assert.equal(current.studio_layout.mapNames.map_1, 'Entrance hall');
  assert.deepEqual(current.document, attached, 'names never alter map tiles, Scene bindings, objects or machines');
  assert.deepEqual(files(root), savedDisk, 'rename never autosaves');
  await call('project.undo'); assert.equal(current.studio_layout.mapNames.map_1, 'Dungeon floor'); assert.equal(current.dirty, false);
  await call('project.redo'); assert.equal(current.studio_layout.mapNames.map_1, 'Entrance hall');
  const layoutRevision = current.studio_layout_revision;
  for (const params of [
    { asset_id: 'map_1', name: '' }, { asset_id: 'missing', name: 'Oops' },
    { asset_id: 'map_1', name: 'Oops', layout_revision: layoutRevision - 1 },
  ]) {
    const rejected = await session.request('studio.map.rename', { project_revision: revision, layout_revision: layoutRevision, ...params });
    assert.equal(rejected.ok, false);
  }
  await call('project.save');
  const namedDisk = files(root);
  for (const name of Object.keys(savedDisk).filter(name => name !== STUDIO_LAYOUT_FILE)) assert.equal(namedDisk[name], savedDisk[name], `rename preserves ${name}`);
  await call('project.load', { path: root });
  assert.equal(current.studio_layout.mapNames.map_1, 'Entrance hall'); assert.equal(current.dirty, false); assert.deepEqual(current.document, attached);
  await call('studio.map.rename', { asset_id: 'map_1', name: 'Unsaved name' });
  await call('project.load', { path: root }); assert.equal(current.studio_layout.mapNames.map_1, 'Entrance hall', 'discard/reopen uses saved name');
  await call('project.apply_commands', { commands: [{ kind: 'map.delete', asset_id: 'map_1' }] });
  assert.equal(current.studio_layout.mapNames.map_1, undefined);
  await call('project.undo'); assert.equal(current.studio_layout.mapNames.map_1, 'Entrance hall'); assert.deepEqual(current.document, attached);
  await call('project.redo');
  await call('studio.map.create', { name: 'New map', dimensions: { width: 2, height: 2, tileWidth: 16, tileHeight: 16 } });
  assert.equal(current.studio_layout.mapNames.map_1, 'New map', 'reused ID does not inherit deleted name');
  const good = structuredClone(current);
  const bad = await session.request('studio.map.create', { project_revision: current.project_revision, layout_revision: current.studio_layout_revision,
    name: 'Rejected map', dimensions: { width: 0, height: 2, tileWidth: 16, tileHeight: 16 } });
  assert.equal(bad.ok, false);
  await call('studio.map.rename', { asset_id: 'map_1', name: 'New map' });
  assert.deepEqual(current.document, good.document); assert.deepEqual(current.studio_layout, good.studio_layout); assert.equal(current.studio_layout_revision, good.studio_layout_revision);
  console.log('Map names: named creation in one undo step, no OS name calls, attachment/source preservation, rename undo/redo, no autosave, save/reopen, deletion/reused IDs and rejected transaction rollback passed.');
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
