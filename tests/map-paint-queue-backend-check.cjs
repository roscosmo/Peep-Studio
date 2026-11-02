const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { openDungeonProgressWithBackend } = require('../dist-electron/dungeonProgress');
const { MapPaintQueue } = require('../dist-test/src/mapPaintQueue');
const { firmwareRoot } = require('./backend-paths.cjs');
const backend = new AuthoringSidecar(firmwareRoot), session = new StudioProjectSession((op, params) => backend.requestResult(op, params));
let current;
async function call(op, params = {}) {
  const reply = await session.request(op, { ...(current && !['project.load', 'service.hello'].includes(op) ? { project_revision: current.project_revision } : {}), ...params });
  if (!reply.ok) throw new Error(JSON.stringify(reply.error));
  if (reply.result.document) current = reply.result;
  return reply.result;
}
(async () => { try {
  await call('service.hello');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-paint-queue-'));
  const { path: projectPath } = await openDungeonProgressWithBackend(root, firmwareRoot);
  await call('project.load', { path: projectPath });
  const scene_id = current.document.scenes[0].scene_id;
  await call('studio.map.create', { scene_id, layout_revision: current.studio_layout_revision });
  const asset_id = current.document.map_assets[0].asset_id;
  await new Promise((resolve, reject) => {
    const queue = new MapPaintQueue({ project_revision: current.project_revision, layout_revision: current.studio_layout_revision },
      (job, version) => call('studio.map.edit', { ...job, ...version }), result => { current = result; },
      state => { if (state.error) reject(new Error(state.error)); else if (!state.jobs.length) resolve(); });
    for (const [layer, x, tile] of [[1, 0, 2], [1, 1, 1], [1, 0, 0], [3, 2, 2]])
      queue.add({ asset_id, scene_id, change: { kind: 'stroke', layer, tile, cells: [{ x, y: 0 }] } });
  });
  const map = () => current.document.map_assets[0];
  assert.deepEqual(map().snapshot.layers[0].data.slice(0, 3), [0, 1, 0]);
  assert.equal(map().snapshot.layers[2].data[2], 2);
  await call('project.undo'); assert.equal(map().snapshot.layers[2].data[2], 0);
  await call('project.undo'); assert.equal(map().snapshot.layers[0].data[0], 2);
  await call('project.redo'); await call('project.redo');
  const expected = structuredClone(map());
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(map(), expected);
  console.log('Public paint queue: rapid paint/erase/collision strokes, revision updates, individual Undo/Redo and save/reopen passed.');
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
