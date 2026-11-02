const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { openDungeonProgressWithBackend } = require('../dist-electron/dungeonProgress');
const { nativeTilesPng } = require('../dist-electron/nativeMaps');
const { spriteAssetDeleteCommand, canDeleteSpriteAsset } = require('../dist-test/src/SpriteAssetDelete');
const { firmwareRoot } = require('./backend-paths.cjs');
const backend = new AuthoringSidecar(firmwareRoot);
const session = new StudioProjectSession((op, params) => backend.requestResult(op, params));
const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-sprite-delete-'));
let current;
async function call(op, params = {}) {
  const response = await session.request(op, { ...(current && !['service.hello', 'project.load'].includes(op) ? { project_revision: current.project_revision } : {}), ...params });
  if (!response.ok) throw new Error(JSON.stringify(response.error));
  if (response.result.document) current = response.result;
  return response.result;
}
(async () => { try {
  assert(canDeleteSpriteAsset(await call('service.hello')), 'fresh discovery must expose deletion');
  const { path: projectPath } = await openDungeonProgressWithBackend(testRoot, firmwareRoot);
  await call('project.load', { path: projectPath });
  const png = nativeTilesPng(32);
  const sourcePath = path.join(projectPath, 'assets', 'sheet.png');
  fs.mkdirSync(path.dirname(sourcePath), { recursive: true });
  fs.writeFileSync(sourcePath, png);
  const asset = { asset_id: 'test_sheet', display_name: 'Bad import', asset_type: 'masked_1bpp', source_format: 'png', source_path: 'assets/sheet.png',
    frames: Array.from({ length: 8 }, (_, i) => ({ frame_id: `sheet_${i}`, pivot_x: 0, pivot_y: 0,
      source_rect: { x: i % 4 * 16, y: Math.floor(i / 4) * 16, width: 16, height: 16 } })) };
  await call('project.apply_commands', { commands: [{ kind: 'asset.upsert', asset }] });
  const sceneId = current.document.scenes[0].scene_id;
  const params = () => ({ layout_revision: current.studio_layout_revision, scene_id: sceneId });
  const map = () => current.document.map_assets[0];
  await call('studio.map.create', params());
  await call('studio.map.edit', { ...params(), asset_id: map().asset_id, change: { kind: 'resize', width: 16, height: 12, tileSize: 16 } });
  await call('studio.map.use_asset', { ...params(), asset_id: map().asset_id, sprite_asset_id: asset.asset_id });
  const sheet = map().snapshot.tilesets.at(-1);
  await call('studio.map.edit', { ...params(), asset_id: map().asset_id,
    change: { kind: 'stroke', layer: 1, tile: sheet.firstgid + 7, cells: [{ x: 3, y: 2 }] } });
  await call('project.save');
  const before = structuredClone(current.document);
  const remove = () => call('project.apply_commands', { commands: [spriteAssetDeleteCommand(asset, current.document, current.studio_layout.scenes)] });
  await remove();
  assert(!current.document.assets.some(a => a.asset_id === asset.asset_id));
  assert.equal(current.document.compiled_asset_frames.length, 0);
  assert.deepEqual(current.document.map_assets, before.map_assets);
  assert(current.can_undo);
  await call('project.undo'); assert.deepEqual(current.document, before);
  await call('project.redo'); assert(!current.document.assets.some(a => a.asset_id === asset.asset_id));
  await call('project.save'); await call('project.load', { path: projectPath });
  assert(!current.document.assets.some(a => a.asset_id === asset.asset_id));
  assert.deepEqual(current.document.map_assets, before.map_assets);
  assert.deepEqual(fs.readFileSync(sourcePath), png, 'source image stays available for Undo; no destructive file deletion');
  assert.deepEqual(fs.readFileSync(path.join(projectPath, path.dirname(map().source_path), sheet.image)), png);
  assert.equal(map().snapshot.layers[0].data[2 * 16 + 3], sheet.firstgid + 7);
  // Backend also refuses stale deletes and rejects referenced assets atomically.
  await call('project.apply_commands', { commands: [{ kind: 'asset.upsert', asset }] });
  const staleRevision = current.project_revision;
  await call('project.apply_commands', { commands: [{ kind: 'animation.upsert', animation: {
    animation_id: 'used_sheet', frame_refs: ['sheet_0', 'sheet_1'], frame_duration_ms: [100, 100], loop_policy: 'loop',
  } }] });
  const protectedDocument = structuredClone(current.document);
  await assert.rejects(call('project.apply_commands', { project_revision: staleRevision, commands: [{ kind: 'asset.delete', asset_id: asset.asset_id }] }));
  await assert.rejects(call('project.apply_commands', { commands: [{ kind: 'asset.delete', asset_id: asset.asset_id }] }), /ASSET_IN_USE/);
  assert.deepEqual(current.document, protectedDocument);
  console.log('Spritesheet deletion: public discovery, delete/undo/redo/save/reopen, preserved painted tiles, stale revision and animation-in-use rejection passed.');
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
