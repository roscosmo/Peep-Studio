const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession.js');
const { projectMapSource } = require('../dist-electron/mapSource.js');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const { mapOwners, setWorldPosition, canBindWorldPosition, worldReadiness } = require('../dist-test/src/worldAuthoring.js');
const { canBuildProject } = require('../dist-test/src/exportReadiness.js');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
const session = new StudioProjectSession((operation, params) => backend.requestResult(operation, params));
const projectPath = copyProject();
let snapshot;
async function call(operation, params = {}) {
  const response = await session.request(operation, { ...(snapshot && !['service.hello','project.load'].includes(operation) ? { project_revision: snapshot.project_revision } : {}), ...params });
  if (!response.ok) throw new Error(JSON.stringify(response.error));
  if (response.result.document) snapshot = response.result;
  return response.result;
}
(async () => {
  try {
    const hello = await call('service.hello');
    await call('project.load', { path: projectPath });
    const source = { type: 'map', orientation: 'orthogonal', width: 2, height: 1, tilewidth: 8, tileheight: 8,
      tilesets: [{ firstgid: 1, tilewidth: 8, tileheight: 8, tilecount: 1, image: 'tiles.png' }],
      layers: [{ id: 1, type: 'tilelayer', width: 2, height: 1, data: [1,0] }, { id: 2, type: 'objectgroup', objects: [
        { id: 42, name: 'Chest', x: 8, y: 0, properties: [{ name: 'open', type: 'bool', value: false }, { name: 'count', type: 'int', value: 1 }, { name: 'label', type: 'string', value: 'Chest' }] }]}] };
    const sourcePath = path.join(projectPath, 'room.tmj'); fs.writeFileSync(sourcePath, JSON.stringify(source));
    assert.equal(await projectMapSource(projectPath, sourcePath), 'room.tmj');
    await assert.rejects(() => projectMapSource(projectPath, __filename), /inside/);
    const original = snapshot.document;
    await call('project.apply_commands', { commands: [{ kind: 'map.import', asset_id: 'world', source_path: 'room.tmj' }] });
    assert.equal(snapshot.document.map_assets.length, 1);
    assert(mapOwners(snapshot.document.map_assets[0]).some(owner => owner.id === 'object:42'));
    assert(!canBuildProject(hello, snapshot)); assert(worldReadiness(snapshot.document, hello, 'preview').length);
    await assert.rejects(() => call('project.preview_reset', { scene_id: snapshot.document.scenes[0].scene_id }), /MAP_PREVIEW_PROFILE|Imported maps/);
    await assert.rejects(() => call('project.build_package'), /TILEMAP_RUNTIME_UNAVAILABLE/);
    await call('project.undo'); assert.deepEqual(snapshot.document, original); await call('project.redo');
    for (const [property_id, value] of [['open', true], ['count', 5], ['label', 'Treasure']]) {
      await call('project.apply_commands', { commands: [{ kind: 'map.property.set', asset_id: 'world', owner_id: 'object:42', property_id, value }] });
    }
    const beforeRejected = snapshot;
    await assert.rejects(() => call('project.apply_commands', { commands: [{ kind: 'map.property.set', asset_id: 'world', owner_id: 'object:42', property_id: 'open', value: 5 }] }));
    assert.equal(snapshot.project_revision, beforeRejected.project_revision);
    const scene = snapshot.document.scenes[0];
    assert(canBindWorldPosition(hello, snapshot.scene_capabilities[scene.scene_id]));
    const sprite = scene.objects.find(object => object.kind === 'sprite');
    await call('project.apply_commands', { commands: [{ kind: 'object.add', scene_id: scene.scene_id, object: { ...sprite, object_id: 'world_probe', display_name: 'World probe' } }] });
    const binding = { object_ref: 'world_probe', asset_id: 'world', entity_ref: 'object:42', offset_x: -2, offset_y: 3 };
    await call('project.apply_commands', { commands: [setWorldPosition(snapshot.document.scenes[0], 'world_probe', binding)] });
    assert.deepEqual(snapshot.document.scenes[0].machine_logic.world_positions, [binding]);
    const bound = snapshot.document;
    await assert.rejects(() => call('project.apply_commands', { commands: [{ kind: 'map.delete', asset_id: 'world' }] }), /WORLD_REFERENCE_INVALID/);
    await call('project.undo'); assert(!snapshot.document.scenes[0].machine_logic.world_positions?.length);
    await call('project.redo'); assert.deepEqual(snapshot.document, bound);
    source.layers[1].objects[0].properties[1].value = 2;
    fs.writeFileSync(sourcePath, JSON.stringify(source));
    await assert.rejects(() => call('project.apply_commands', { commands: [{ kind: 'map.reimport', asset_id: 'world' }] }));
    await call('project.apply_commands', { commands: [{ kind: 'map.property.clear', asset_id: 'world', owner_id: 'object:42', property_id: 'count' }, { kind: 'map.reimport', asset_id: 'world' }] });
    const accepted = snapshot.document;
    await call('project.save'); await call('project.load', { path: projectPath }); assert.deepEqual(snapshot.document, accepted);
    assert(snapshot.world_authoring); assert(!canBuildProject(hello, snapshot));
    console.log('Public map import/property/binding, conflict rollback, reimport, undo/redo, save/reopen and preview/export refusal passed. Disposable copy only.');
  } finally { backend.stop(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
