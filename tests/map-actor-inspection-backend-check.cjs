const assert = require('node:assert/strict');
const React = require('react'), { renderToString } = require('react-dom/server');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { copyProject, firmwareRoot } = require('./backend-paths.cjs');
const { mapActors } = require('../dist-test/src/mapActors');
const { MapActorInspector } = require('../dist-test/src/MapActorInspector');
const { MapWorkspace } = require('../dist-test/src/MapWorkspace');
const backend = new AuthoringSidecar(firmwareRoot);
(async () => { try {
  const hello = await backend.requestResult('service.hello', {});
  assert.equal(hello.ok, true);
  const projectPath = copyProject('examples/authoring/dungeon.peepproj');
  const loaded = await backend.requestResult('project.load', { path: projectPath });
  assert.equal(loaded.ok, true, JSON.stringify(loaded.error));
  const document = loaded.result.document, before = JSON.stringify(document);
  let count = 0;
  for (const scene of document.scenes) {
    const map = document.map_assets.find(m => m.asset_id === scene.machine_logic.map_scene.asset_ref);
    const actors = mapActors(map, scene), bound = actors.filter(a => a.bindings.length);
    assert.deepEqual(bound.flatMap(a => a.bindings.map(b => b.object.object_id)).sort(),
      ['player', 'door', 'chest', 'patrol', 'patrol_b', 'potion', 'shield'].sort());
    for (const actor of bound) {
      const inspector = renderToString(React.createElement(MapActorInspector, { actor, scene, document }));
      assert(inspector.includes(actor.label));
      assert(inspector.includes(actor.entityRef));
      assert(!inspector.includes('Missing Scene object'));
      const canvas = renderToString(React.createElement(MapWorkspace, { scene, document, projectPath, selectedEntity: actor.id, onSelectEntity() {} }));
      assert(canvas.includes(`aria-label="Selected actor: ${actor.label}"`));
      assert.equal((canvas.match(/data-map-entity=/g) || []).length, actors.length);
      count++;
    }
    const unused = actors.find(a => a.id === 8);
    assert.equal(unused.bindings.length, 0, 'legacy imported Patrol B marker is not the bound instance');
    assert(renderToString(React.createElement(MapActorInspector, { actor: unused, scene, document })).includes('Unbound map marker'));
  }
  assert.equal(JSON.stringify(document), before, 'Inspection preserves every authored field');
  console.log(`${count} bound actors across both canonical rooms resolve to selectable map entities, selection outlines and object inspectors; unbound markers remain distinct; no source changes.`);
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
