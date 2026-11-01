const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { synchronizeDrafts } = require('../dist-test/src/synchronizeDrafts');
const { canSetUpMap, newPlayer, placedPlayer, supportsWorldSetupCommand } = require('../dist-test/src/mapSetup');
const { firmwareRoot } = require('./backend-paths.cjs');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
const session = new StudioProjectSession((op, params) => backend.requestResult(op, params));
const projectPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'studio-map-setup-')), 'test.peepproj');
let snapshot, hello;
async function call(op, params = {}) {
  const result = await session.request(op, { ...(snapshot && !['service.hello', 'project.create', 'project.load'].includes(op) ? { project_revision: snapshot.project_revision } : {}), ...params });
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  if (result.result.document) snapshot = result.result;
  return result.result;
}
const scene = () => snapshot.document.scenes[0];
async function sync(value) {
  const id = scene().scene_id;
  snapshot = await synchronizeDrafts(snapshot, id, { ...(snapshot.studio_layout?.scenes[id] ?? { nodes: {}, paths: {} }), worldDraft: { value } }, {
    apply: p => call('project.apply_commands', p), layout: p => call('studio.layout.set', p),
    supports: (s, kind) => supportsWorldSetupCommand(hello, s.scene_capabilities[id], kind),
  });
}
function accepted() { assert(!snapshot.studio_layout?.scenes[scene().scene_id]?.worldDraft, snapshot.studio_layout?.scenes[scene().scene_id]?.worldDraft?.problem); }
(async () => { try {
  hello = await call('service.hello');
  await call('project.create', { path: projectPath, scene_schema_version: 2 });
  assert(canSetUpMap(hello, snapshot.scene_capabilities[scene().scene_id]));
  const raw = path.join(firmwareRoot, 'examples/authoring/dungeon.peepproj');
  // Only raw media. No project, scene, machine or authored graph is copied.
  fs.copyFileSync(path.join(raw, 'map.tmj'), path.join(projectPath, 'map.tmj'));
  fs.copyFileSync(path.join(raw, 'canvas.png'), path.join(projectPath, 'canvas.png'));
  fs.mkdirSync(path.join(projectPath, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(raw, 'assets/player-D1234-U1234-R1234-L1234.png'), path.join(projectPath, 'assets/player.png'));
  await call('project.apply_commands', { commands: [
    { kind: 'map.import', asset_id: 'world', source_path: 'map.tmj' },
    { kind: 'asset.upsert', asset: { asset_id: 'player_art', asset_type: 'masked_1bpp', source_format: 'png', source_path: 'assets/player.png',
      frames: [{ frame_id: 'player_frame', pivot_x: 0, pivot_y: 0, source_rect: { x: 0, y: 0, width: 32, height: 32 } }] } },
  ] });
  let value = { map: { asset: 'world', backgrounds: [0, 0], collision: 0, objects: 0 } };
  await sync(value);
  assert(snapshot.studio_layout.scenes[scene().scene_id].worldDraft);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(snapshot.studio_layout.scenes[scene().scene_id].worldDraft.value, value);
  assert(!scene().machine_logic, 'incomplete attachment must not invent a machine');
  const blocked = await session.request('project.preview_reset', { project_revision: snapshot.project_revision, scene_id: scene().scene_id });
  assert(!blocked.ok); assert.match(blocked.error.message, /incomplete/);
  value.map = { asset: 'world', backgrounds: [1, 2], collision: 3, objects: 4 };
  await sync(value);
  const map = snapshot.document.map_assets[0];
  value.player = newPlayer(scene(), map);
  value.player.x = 64; value.player.y = 64;
  await sync(value);
  assert.match(snapshot.studio_layout.scenes[scene().scene_id].worldDraft.problem, /artwork/);
  assert(!scene().objects.length, 'no placeholder object is applied to make a draft executable');
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(snapshot.studio_layout.scenes[scene().scene_id].worldDraft.value, value);
  value.player.artwork = 'frame:player_frame'; value.player.follow = true;
  await sync(value); accepted();
  assert.equal(scene().objects.length, 1); assert.equal(scene().machine_logic.machines.length, 1);
  assert.deepEqual(scene().machine_logic.routes, []); assert.deepEqual(scene().machine_logic.input_receivers, {});
  assert.equal(scene().machine_logic.map_scene.occupancy.length, 1);
  assert.equal(scene().machine_logic.world_references.length, 3);
  assert.equal(scene().machine_logic.map_scene.local_entities[0].x, 64);
  const created = structuredClone(snapshot.document);
  await call('project.undo'); assert(!scene().objects.length); assert(snapshot.studio_layout.scenes[scene().scene_id].worldDraft);
  await call('project.redo'); assert.deepEqual(snapshot.document, created); accepted();
  value.player = { ...placedPlayer(scene(), value.player.objectId), x: 96, y: 128, facing: 0 };
  await sync(value); accepted();
  const moved = structuredClone(snapshot.document);
  await call('project.undo'); assert.deepEqual(snapshot.document, created);
  await call('project.redo'); assert.deepEqual(snapshot.document, moved);
  await call('project.save'); await call('project.load', { path: projectPath }); assert.deepEqual(snapshot.document, moved);
  const preview = await call('project.preview_reset', { scene_id: scene().scene_id });
  assert.equal(preview.machine_execution?.rejection, null);
  assert(preview.world, 'public preview must execute the map world');
  assert(preview.framebuffer, 'public preview must draw a frame');
  const rendered = preview.objects.find(o => o.object_id === value.player.objectId);
  assert(rendered, 'the placed Player must be in the preview object list');
  assert.equal(rendered.effective.x + preview.world.camera.x, 96);
  assert.equal(rendered.effective.y + preview.world.camera.y, 128);
  console.log(`Public API${hello.service_api_version}: Player rendered at authored world position with Follow camera.`);
  // Test backend semantic rejection retention separately from incomplete fields.
  const bad = structuredClone(value); bad.player.facing = 99;
  await sync(bad); assert(snapshot.studio_layout.scenes[scene().scene_id].worldDraft.problem);
  assert.deepEqual(snapshot.document, moved, 'rejected edit must not partially alter the source');
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.equal(snapshot.studio_layout.scenes[scene().scene_id].worldDraft.value.player.facing, 99);
  await sync(value); accepted();
  console.log('Map + Player: from-empty draft retention, atomic creation, move, undo/redo, save/reopen, public preview and rejected-edit retention passed.');
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
