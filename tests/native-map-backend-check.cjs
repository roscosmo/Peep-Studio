const { deleteMachineEdit } = require('../dist-test/src/deleteMachine');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { openDungeonProgress } = require('../dist-electron/dungeonProgress');
const { synchronizeDrafts } = require('../dist-test/src/synchronizeDrafts');
const { newPlayer, supportsWorldSetupCommand, deletePlacedPlayerCommands } = require('../dist-test/src/mapSetup');
const { mapAttachmentLayout } = require('../dist-test/src/mapAttachment');
const { nativeTilesPng } = require('../dist-electron/nativeMaps');
const { fillCells } = require('../dist-test/src/nativeMapTools');
const { createMachineCommands } = require('../dist-test/src/machineAuthoring');
const { firmwareRoot } = require('./backend-paths.cjs');
const backend = new AuthoringSidecar(firmwareRoot, () => {});
let rejectNextPaint = false;
let rejectNextMapDelete = false;
const session = new StudioProjectSession((op, params) => {
  if (rejectNextMapDelete && op === 'project.apply_commands' && params.commands?.some(c => c.kind === 'map.delete')) {
    rejectNextMapDelete = false;
    return Promise.resolve({ ok: false, error: { code: 'TEST_REJECTION', message: 'Injected map deletion rejection' } });
  }
  if (rejectNextPaint && op === 'project.apply_commands' && params.commands?.some(c => c.kind === 'map.reimport')) {
    rejectNextPaint = false;
    return Promise.resolve({ ok: false, error: { code: 'TEST_REJECTION', message: 'Injected backend rejection' } });
  }
  return backend.requestResult(op, params);
});
const studioRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-native-map-'));
// This suite covers existing legacy projects. The API114 shortcut has its own
// standalone-map-backend-check suite and must not turn these fixtures incremental.
const openLegacyProgress = root => openDungeonProgress(root, async path => {
  const result = await backend.requestResult('project.create', { path, scene_schema_version: 2 });
  if (!result.ok) throw Error(JSON.stringify(result.error));
});
let current, hello, projectPath;
async function call(op, params = {}) {
  const response = await session.request(op, { ...(current && !['service.hello', 'project.create', 'project.load'].includes(op) ? { project_revision: current.project_revision } : {}), ...params });
  if (!response.ok) throw new Error(JSON.stringify(response.error));
  if (response.result.document) current = response.result;
  return response.result;
}
const scene = () => current.document.scenes[0];
const map = () => current.document.map_assets[0];
const params = () => ({ project_revision: current.project_revision, layout_revision: current.studio_layout_revision, scene_id: scene().scene_id });
async function edit(change) { return call('studio.map.edit', { ...params(), asset_id: map().asset_id, change }); }
function sourceMatches() { assert.deepEqual(JSON.parse(fs.readFileSync(path.join(projectPath, map().source_path))), map().snapshot); }
(async () => { try {
  hello = await call('service.hello');
  const opened = await openLegacyProgress(studioRoot);
  projectPath = opened.path; assert(opened.created);
  await call('project.load', { path: projectPath });
  assert.equal(current.document.map_assets?.length ?? 0, 0);
  assert.equal(scene().objects.length, 0); assert(!scene().machine_logic);
  const reopened = await openDungeonProgress(studioRoot, () => { throw Error('Existing progress must never be recreated'); });
  assert.equal(reopened.path, projectPath); assert(!reopened.created);
  await call('studio.map.create', params());
  assert.equal(map().snapshot.width, 16); assert.equal(map().snapshot.layers.length, 4);
  assert.equal(scene().objects.length, 0); assert(!scene().machine_logic);
  assert.deepEqual(current.studio_layout.scenes[scene().scene_id].mapAttachment, { asset: map().asset_id, backgrounds: [1, 2], collision: 3, objects: 4 });
  sourceMatches();
  await call('project.undo'); assert.equal(current.document.map_assets?.length ?? 0, 0);
  await call('project.redo'); sourceMatches();
  await edit({ kind: 'stroke', layer: 1, tile: 2, cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 15, y: 11 }] });
  const painted = structuredClone(map().snapshot);
  await call('project.undo'); assert.equal(map().snapshot.layers[0].data[0], 0); sourceMatches();
  await call('project.redo'); assert.deepEqual(map().snapshot, painted); sourceMatches();
  await assert.rejects(edit({ kind: 'resize', width: 8, height: 8, tileSize: 32 }), /remove painted cells/);
  assert.deepEqual(map().snapshot, painted); sourceMatches();
  await edit({ kind: 'resize', width: 20, height: 16, tileSize: 32 });
  assert.equal(map().snapshot.layers[0].data[11 * 20 + 15], 2); sourceMatches();
  await edit({ kind: 'stroke', layer: 3, tile: 2, cells: [{ x: 5, y: 5 }] });
  assert.equal(map().snapshot.layers[2].data[105], 2);
  await edit({ kind: 'stroke', layer: 3, tile: 0, cells: [{ x: 5, y: 5 }] });
  assert.equal(map().snapshot.layers[2].data[105], 0);
  const saved = structuredClone(current.document);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(current.document, saved); sourceMatches();
  // An unfinished Player is still ordinary authoring data: delete and undo it
  // without introducing artwork, objects or runtime machines.
  const draftMap = structuredClone(current.studio_layout.scenes[scene().scene_id].mapAttachment);
  async function syncSetup(value) {
    const sceneId = scene().scene_id;
    current = await synchronizeDrafts(current, sceneId, { ...current.studio_layout.scenes[sceneId], worldDraft: { value: value.player ? { map: value.map, objects: { [value.player.objectId]: value.player } } : value } }, {
      apply: p => call('project.apply_commands', p), layout: p => call('studio.layout.set', p),
      supports: (s, kind) => supportsWorldSetupCommand(hello, s.scene_capabilities[sceneId], kind),
    });
  }
  await syncSetup({ map: draftMap, player: { ...newPlayer(scene(), map()), x: 64, y: 64 } });
  assert(current.studio_layout.scenes[scene().scene_id].worldDraft.value.objects);
  const firstObject = Object.values(current.studio_layout.scenes[scene().scene_id].worldDraft.value.objects)[0];
  const secondObject = { ...firstObject, objectId: 'object_2', entityId: 2, name: 'Second', x: 96 };
  await syncSetup({ map: draftMap, objects: { [firstObject.objectId]: firstObject, object_2: secondObject } });
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.equal(Object.keys(current.studio_layout.scenes[scene().scene_id].worldDraft.value.objects).length, 2);
  assert(!scene().machine_logic, 'unconfigured objects must not create machines');
  await syncSetup({ map: draftMap, objects: { object_2: { ...secondObject, x: 128 } } });
  const thirdObject = { ...secondObject, objectId: 'object_3', entityId: 3, name: 'Third' };
  await syncSetup({ map: draftMap, objects: { object_2: { ...secondObject, x: 128 }, object_3: thirdObject } });
  await call('project.undo');
  assert.equal(Object.keys(current.studio_layout.scenes[scene().scene_id].worldDraft.value.objects).length, 1);
  await call('project.redo'); await call('project.save'); await call('project.load', { path: projectPath });
  assert.equal(current.studio_layout.scenes[scene().scene_id].worldDraft.value.objects.object_2.x, 128);
  assert(!scene().machine_logic);
  console.log('Multiple incomplete objects: independent move/delete/replacement, undo/redo, save/reopen, no implicit machines passed.');
  await syncSetup({ map: draftMap });
  assert(!current.studio_layout.scenes[scene().scene_id].worldDraft);
  await call('project.undo'); assert(current.studio_layout.scenes[scene().scene_id].worldDraft.value.objects);
  await call('project.redo'); assert(!current.studio_layout.scenes[scene().scene_id].worldDraft);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert(!current.studio_layout.scenes[scene().scene_id].worldDraft);
  assert(!scene().objects.length); assert(!scene().machine_logic);
  assert.deepEqual(current.studio_layout.scenes[scene().scene_id].mapAttachment, draftMap);
  const stale = await session.request('studio.map.edit', { ...params(), project_revision: -1, asset_id: map().asset_id, change: { kind: 'stroke', layer: 1, tile: 0, cells: [{ x: 0, y: 0 }] } });
  assert(!stale.ok); sourceMatches();
  rejectNextPaint = true;
  await assert.rejects(edit({ kind: 'stroke', layer: 1, tile: 0, cells: [{ x: 0, y: 0 }] }), /Injected backend rejection/);
  assert.deepEqual(current.document, saved); sourceMatches();
  // A test sprite from the generated paint atlas; no canonical dungeon source is copied.
  await call('project.apply_commands', { commands: [{ kind: 'asset.upsert', asset: { asset_id: 'player_art', asset_type: 'masked_1bpp', source_format: 'png',
    source_path: path.posix.join(path.posix.dirname(map().source_path), 'tiles-32.png'),
    frames: [{ frame_id: 'player_frame', pivot_x: 0, pivot_y: 0, source_rect: { x: 32, y: 0, width: 32, height: 32 } }] } }] });
  const value = { map: structuredClone(current.studio_layout.scenes[scene().scene_id].mapAttachment) };
  value.player = { ...newPlayer(scene(), map()), owner: "new", x: 64, y: 64, artwork: 'frame:player_frame', follow: true };
  const id = scene().scene_id;
  current = await synchronizeDrafts(current, id, { ...current.studio_layout.scenes[id], worldDraft: { value: value.player ? { map: value.map, objects: { [value.player.objectId]: value.player } } : value } }, {
    apply: p => call('project.apply_commands', p), layout: p => call('studio.layout.set', p),
    supports: (s, kind) => supportsWorldSetupCommand(hello, s.scene_capabilities[id], kind),
  });
  assert(!current.studio_layout.scenes[id].worldDraft, current.studio_layout.scenes[id].worldDraft?.problem);
  assert.deepEqual(scene().machine_logic.routes, []);
  await edit({ kind: 'resize', width: 20, height: 16, tileSize: 16 });
  assert.equal(scene().machine_logic.map_scene.cell_width, 16); sourceMatches();
  await call('project.undo'); assert.equal(scene().machine_logic.map_scene.cell_width, 32); sourceMatches();
  const protectedMap = structuredClone(scene().machine_logic.map_scene);
  const protectedObjects = structuredClone(scene().objects);
  const spare = createMachineCommands(scene(), current.document, 'Disposable test machine', { x: 100, y: 100 });
  await call('project.apply_commands', { commands: spare.commands });
  const removal = deleteMachineEdit(scene(), current.studio_layout.scenes[scene().scene_id], spare.machineId);
  await call('project.apply_commands', { commands: removal.commands, studio_layout_edit: { scene_id: scene().scene_id, layout_revision: current.studio_layout_revision, layout: removal.layout } });
  assert.deepEqual(scene().machine_logic.map_scene, protectedMap);
  assert.deepEqual(scene().objects, protectedObjects);
  await call('project.undo'); assert(scene().machine_logic.machines.some(m => m.machine_id === spare.machineId));
  await call('project.redo'); assert(!scene().machine_logic.machines.some(m => m.machine_id === spare.machineId));
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(scene().machine_logic.map_scene, protectedMap);
  assert.deepEqual(scene().objects, protectedObjects);
  assert(current.studio_layout.scenes[scene().scene_id].mapAttachment);
  assert.throws(() => deleteMachineEdit(scene(), current.studio_layout.scenes[scene().scene_id], scene().machine_logic.machines[0].machine_id), /at least one machine/);
  console.log('Selected machine deletion: public transaction, independent map attachment, preserved objects, undo/redo and save/reopen passed.');
  const complete = structuredClone(current.document);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(current.document, complete);
  const preview = await call('project.preview_reset', { scene_id: id });
  assert.equal(preview.machine_execution?.rejection, null); assert(preview.world); assert(preview.framebuffer);
  assert(preview.objects.some(o => o.object_id === value.player.objectId));
  await syncSetup({ map: value.map, objects: { [value.player.objectId]: { ...value.player, x: 96 } }, deleted: [value.player.objectId] });
  assert.equal(scene().objects.length, 0);
  assert.equal(scene().machine_logic.machines.length, complete.scenes[0].machine_logic.machines.length);
  assert.deepEqual(map().snapshot, complete.map_assets[0].snapshot);
  const deleted = structuredClone(current.document);
  await call('project.undo'); assert.deepEqual(current.document, complete);
  await call('project.redo'); assert.deepEqual(current.document, deleted);
  await call('project.save'); await call('project.load', { path: projectPath }); assert.deepEqual(current.document, deleted);
  console.log('Configured Player deletion, undo/redo, map/machine preservation and save/reopen passed.');
  // Import-and-attach is one history transaction, including an unfinished binding.
  fs.mkdirSync(path.join(projectPath, 'imported'));
  fs.copyFileSync(path.join(projectPath, map().source_path), path.join(projectPath, 'imported/room.json'));
  fs.copyFileSync(path.join(projectPath, path.dirname(map().source_path), 'tiles-32.png'), path.join(projectPath, 'imported/tiles-32.png'));
  const beforeImport = structuredClone(current.document), beforeLayout = structuredClone(current.studio_layout);
  const attachment = mapAttachmentLayout(current.studio_layout.scenes[id], scene(), 'imported_room');
  await call('project.apply_commands', { commands: [{ kind: 'map.import', asset_id: 'imported_room', source_path: 'imported/room.json' }],
    studio_layout_edit: { scene_id: id, layout_revision: current.studio_layout_revision, layout: attachment } });
  assert(current.document.map_assets.some(m => m.asset_id === 'imported_room'));
  assert.equal(current.studio_layout.scenes[id].worldDraft.value.map.asset, 'imported_room');
  await call('project.undo'); assert.deepEqual(current.document, beforeImport); assert.deepEqual(current.studio_layout, beforeLayout);
  await call('project.redo');
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.equal(current.studio_layout.scenes[id].worldDraft.value.map.asset, 'imported_room');
  console.log('Direct import + attachment: atomic undo/redo and unfinished save/reopen passed.');
  // Map attachment must also apply to a real Scene machine while a new Player
  // remains incomplete. The rejected Player must not roll back the terrain.
  const incomplete = { ...newPlayer(scene(), current.document.map_assets[1]), x: 64, y: 64 };
  await syncSetup({ map: { ...draftMap, asset: 'imported_room' }, player: incomplete });
  assert.equal(scene().machine_logic.map_scene.asset_ref, 'imported_room');
  assert.deepEqual(current.studio_layout.scenes[id].worldDraft.value.objects[incomplete.objectId], incomplete);
  assert.match(current.studio_layout.scenes[id].worldDraft.problem, /artwork|machine/);
  assert.equal(scene().objects.length, 0);
  await call('project.undo'); assert.equal(scene().machine_logic.map_scene.asset_ref, draftMap.asset);
  await call('project.redo'); assert.equal(scene().machine_logic.map_scene.asset_ref, 'imported_room');
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.equal(scene().machine_logic.map_scene.asset_ref, 'imported_room');
  assert.deepEqual(current.studio_layout.scenes[id].worldDraft.value.objects[incomplete.objectId], incomplete);
  console.log('Independent map-only public transaction with incomplete Player, undo/redo and reopen passed.');
  // Reproduce the user's saved progress: native 16px terrain + a Player without
  // artwork, then attach imported 32px terrain. No gameplay machine exists yet.
  const importedSourceRoot = projectPath;
  projectPath = path.join(studioRoot, 'map-only.peepproj');
  await call('project.create', { path: projectPath, scene_schema_version: 2 });
  await call('studio.map.create', params());
  await edit({ kind: 'resize', width: 32, height: 24, tileSize: 16 });
  const originalMap = structuredClone(current.studio_layout.scenes[scene().scene_id].mapAttachment);
  const draftPlayer = { ...newPlayer(scene(), map()), x: 208, y: 224 };
  await syncSetup({ map: originalMap, player: draftPlayer });
  fs.mkdirSync(path.join(projectPath, 'imported'));
  for (const name of ['room.json', 'tiles-32.png'])
    fs.copyFileSync(path.join(importedSourceRoot, 'imported', name), path.join(projectPath, 'imported', name));
  await call('project.apply_commands', { commands: [{ kind: 'map.import', asset_id: 'terrain', source_path: 'imported/room.json' }] });
  const replacement = { ...originalMap, asset: 'terrain' };
  const oldLayout = structuredClone(current.studio_layout);
  await syncSetup({ map: replacement, player: draftPlayer });
  const sid = scene().scene_id;
  assert.deepEqual(current.studio_layout.scenes[sid].mapAttachment, replacement);
  assert.deepEqual(current.studio_layout.scenes[sid].worldDraft.value.objects[draftPlayer.objectId], draftPlayer);
  assert.equal(current.document.map_assets.find(m => m.asset_id === 'terrain').snapshot.tilewidth, 32);
  assert.equal(current.document.map_assets.find(m => m.asset_id === originalMap.asset).snapshot.tilewidth, 16);
  assert(!scene().machine_logic); assert.equal(scene().objects.length, 0);
  await call('project.undo'); assert.deepEqual(current.studio_layout, oldLayout);
  await call('project.redo');
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(current.studio_layout.scenes[sid].mapAttachment, replacement);
  assert.deepEqual(current.studio_layout.scenes[sid].worldDraft.value.objects[draftPlayer.objectId], draftPlayer);
  const blockedDraft = await session.request('project.preview_reset', { project_revision: current.project_revision, scene_id: sid });
  assert(!blockedDraft.ok, 'the unfinished Player must still be diagnosed at Run');
  await syncSetup({ map: replacement });
  assert(!current.studio_layout.scenes[sid].worldDraft);
  assert.deepEqual(current.studio_layout.scenes[sid].mapAttachment, replacement);
  assert(!scene().machine_logic, 'removing the unfinished Player must not remove terrain or invent logic');
  console.log('16px → 32px attachment without Player artwork/machines: preservation, undo/redo, save/reopen and Run blocking passed.');
  projectPath = path.join(studioRoot, 'spritesheets.peepproj');
  await call('project.create', { path: projectPath, scene_schema_version: 2 });
  await call('studio.map.create', params());
  await edit({ kind: 'resize', width: 20, height: 16, tileSize: 16 });
  await edit({ kind: 'stroke', layer: 1, tile: 1, cells: [{ x: 1, y: 1 }] });
  const beforeSheet = structuredClone(current.document);
  const sheetImage = { png: nativeTilesPng(32), width: 64, height: 32, name: 'Test terrain.png' };
  const addSheet = () => call('studio.map.add_sheet', { ...params(), asset_id: map().asset_id, image: sheetImage });
  rejectNextPaint = true;
  await assert.rejects(addSheet(), /Injected backend rejection/);
  assert.deepEqual(current.document, beforeSheet); sourceMatches();
  await addSheet();
  const sheet = map().snapshot.tilesets[1];
  assert.equal(sheet.name, 'Test terrain.png'); assert.equal(sheet.tilecount, 8);
  assert.equal(map().snapshot.layers[0].data[21], 1, 'adding a sheet preserves existing paint');
  const afterSheet = structuredClone(current.document);
  await call('project.undo'); assert.deepEqual(current.document, beforeSheet); sourceMatches();
  await call('project.redo'); assert.deepEqual(current.document, afterSheet); sourceMatches();
  const unchangedRevision = current.project_revision;
  await addSheet(); assert.equal(current.project_revision, unchangedRevision, 'same image import is a no-op');
  await edit({ kind: 'stroke', layer: 2, tile: sheet.firstgid + 7, cells: [{ x: 2, y: 2 }] });
  assert.equal(map().snapshot.layers[1].data[42], 10);
  await call('project.undo'); assert.equal(map().snapshot.layers[1].data[42], 0);
  await call('project.redo'); assert.equal(map().snapshot.layers[1].data[42], 10);
  await edit({ kind: 'resize', width: 24, height: 20, tileSize: 16 });
  assert.deepEqual(map().snapshot.tilesets[1], sheet);
  assert.equal(map().snapshot.layers[1].data[50], 10);
  const sheetDocument = structuredClone(current.document);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(current.document, sheetDocument); sourceMatches();
  assert.deepEqual(fs.readFileSync(path.join(projectPath, path.dirname(map().source_path), sheet.image)), sheetImage.png);
  // Explicit test authoring of an ordinary machine enables public preview; the
  // sheet/paint tools themselves did not create any actors or gameplay logic.
  assert(!scene().machine_logic); assert.equal(scene().objects.length, 0);
  const attachmentOnly = structuredClone(current.studio_layout.scenes[scene().scene_id].mapAttachment);
  const worldMachine = createMachineCommands(scene(), current.document, 'World', { x: 0, y: 0 });
  await call('project.apply_commands', { commands: worldMachine.commands });
  await syncSetup({ map: attachmentOnly });
  const terrainPreview = await session.request('project.preview_reset', { project_revision: current.project_revision, scene_id: scene().scene_id });
  assert(!terrainPreview.ok); assert.match(terrainPreview.error.message, /requires exactly one map asset/, 'record the current backend gap for terrain without world bindings');
  await call('project.apply_commands', { commands: [{ kind: 'asset.upsert', asset: { asset_id: 'test_player', asset_type: 'masked_1bpp', source_format: 'png',
    source_path: path.posix.join(path.posix.dirname(map().source_path), 'tiles-16.png'),
    frames: [{ frame_id: 'test_player_frame', pivot_x: 0, pivot_y: 0, source_rect: { x: 0, y: 0, width: 16, height: 16 } }] } }] });
  await syncSetup({ map: attachmentOnly, player: { ...newPlayer(scene(), map()), owner: worldMachine.machineId, x: 96, y: 96, artwork: 'frame:test_player_frame' } });
  const paintedPreview = await call('project.preview_reset', { scene_id: scene().scene_id });
  assert.equal(paintedPreview.machine_execution?.rejection, null);
  await edit({ kind: 'stroke', layer: 2, tile: 0, cells: [{ x: 2, y: 2 }] });
  const erasedPreview = await call('project.preview_reset', { scene_id: scene().scene_id });
  assert.notDeepEqual(erasedPreview.framebuffer, paintedPreview.framebuffer, 'public preview must draw the selected sheet tile, not merely accept its record');
  console.log('Spritesheet import, last-row tile painting, source rollback, duplicate import, undo/redo, resize, save/reopen and public rendered preview passed.');
  // Import through ordinary Assets exactly once, then select that asset for paint.
  fs.writeFileSync(path.join(projectPath, 'assets/library_sheet.png'), sheetImage.png);
  const libraryAsset = { asset_id: 'library_sheet', display_name: 'Library terrain', asset_type: 'masked_1bpp', source_format: 'png', source_path: 'assets/library_sheet.png',
    frames: Array.from({ length: 8 }, (_, i) => ({ frame_id: `library_tile_${i}`, pivot_x: 0, pivot_y: 0,
      source_rect: { x: i % 4 * 16, y: Math.floor(i / 4) * 16, width: 16, height: 16 } })) };
  await call('project.apply_commands', { commands: [{ kind: 'asset.upsert', asset: libraryAsset }] });
  const beforeLibrary = structuredClone(current.document);
  const filesBefore = fs.readdirSync(path.join(projectPath, path.dirname(map().source_path))).sort();
  const useAsset = () => call('studio.map.use_asset', { ...params(), asset_id: map().asset_id, sprite_asset_id: 'library_sheet' });
  rejectNextPaint = true;
  await assert.rejects(useAsset(), /Injected backend rejection/);
  assert.deepEqual(current.document, beforeLibrary); sourceMatches();
  await useAsset();
  const sharedSheet = map().snapshot.tilesets.at(-1);
  assert.equal(sharedSheet.name, 'studio.asset:library_sheet');
  assert.deepEqual(fs.readFileSync(path.join(projectPath, path.dirname(map().source_path), sharedSheet.image)), sheetImage.png);
  assert.deepEqual(current.document.assets, beforeLibrary.assets, 'using a sheet must not import or alter Assets again');
  assert.deepEqual(fs.readdirSync(path.join(projectPath, path.dirname(map().source_path))).sort(), filesBefore, 'identical converted content reuses the existing generated dependency');
  const afterLibrary = structuredClone(current.document);
  await call('project.undo'); assert.deepEqual(current.document, beforeLibrary); sourceMatches();
  await call('project.redo'); assert.deepEqual(current.document, afterLibrary); sourceMatches();
  const linkedRevision = current.project_revision;
  await useAsset(); assert.equal(current.project_revision, linkedRevision, 'selecting a linked asset must not create another tileset');
  await edit({ kind: 'stroke', layer: 2, tile: sharedSheet.firstgid + 7, cells: [{ x: 2, y: 2 }] });
  const libraryPreview = await call('project.preview_reset', { scene_id: scene().scene_id });
  assert.deepEqual(libraryPreview.framebuffer, paintedPreview.framebuffer, 'Assets reference must render the same converted pixels');
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(current.document.assets, beforeLibrary.assets);
  assert.equal(map().snapshot.tilesets.at(-1).name, 'studio.asset:library_sheet');
  assert.equal(map().snapshot.layers[1].data[50], sharedSheet.firstgid + 7);
  console.log('Assets → map tile selection: no duplicate import/image, rejection rollback, undo/redo, save/reopen and equivalent rendered preview passed.');
  {
    const beforeStamp = structuredClone(map().snapshot);
    const cells = [{ x: 4, y: 4, tile: sharedSheet.firstgid }, { x: 5, y: 4, tile: sharedSheet.firstgid + 1 },
      { x: 4, y: 5, tile: sharedSheet.firstgid + 4 }, { x: 5, y: 5, tile: sharedSheet.firstgid + 5 }];
    await edit({ kind: 'stroke', layer: 2, tile: sharedSheet.firstgid, cells });
    const stamped = structuredClone(map().snapshot);
    for (const cell of cells) assert.equal(stamped.layers[1].data[cell.y * stamped.width + cell.x], cell.tile);
    await call('project.undo'); assert.deepEqual(map().snapshot, beforeStamp); sourceMatches();
    await call('project.redo'); assert.deepEqual(map().snapshot, stamped); sourceMatches();
    await call('project.save'); await call('project.load', { path: projectPath });
    assert.deepEqual(map().snapshot, stamped); sourceMatches();
    console.log('Multi-tile stamp: one public transaction/undo step, tile arrangement, redo and save/reopen passed.');
  }
  {
    const beforeFill = structuredClone(map().snapshot);
    const cells = fillCells(beforeFill.layers[1].data, beforeFill.width, beforeFill.height, { x: 0, y: 0 }, sharedSheet.firstgid);
    assert(cells.length > 1);
    await edit({ kind: 'stroke', layer: 2, tile: sharedSheet.firstgid, cells });
    const filled = structuredClone(map().snapshot);
    for (const cell of cells) assert.equal(filled.layers[1].data[cell.y * filled.width + cell.x], cell.tile);
    assert.deepEqual(filled.layers[0], beforeFill.layers[0]);
    assert.deepEqual(filled.layers[2], beforeFill.layers[2]);
    await call('project.undo'); assert.deepEqual(map().snapshot, beforeFill); sourceMatches();
    await call('project.redo'); assert.deepEqual(map().snapshot, filled); sourceMatches();
    await call('project.save'); await call('project.load', { path: projectPath });
    assert.deepEqual(map().snapshot, filled); sourceMatches();
    console.log('Bucket fill: one public undo/redo step, layer isolation and save/reopen passed.');
  }
  {
    const png = nativeTilesPng(256); // 512 x 256: 512 ordinary 16px tiles.
    const sourcePath = 'assets/large-library-sheet.png';
    fs.writeFileSync(path.join(projectPath, sourcePath), png);
    const frames = Array.from({ length: 512 }, (_, i) => ({ frame_id: `large_sheet.tile_${i}`,
      source_rect: { x: i % 32 * 16, y: Math.floor(i / 32) * 16, width: 16, height: 16 }, pivot_x: 0, pivot_y: 0 }));
    assert(hello.asset_library.maximum_frames_per_asset >= frames.length);
    await call('project.apply_commands', { commands: [{ kind: 'asset.upsert', asset: {
      asset_id: 'large_sheet', asset_type: 'masked_1bpp', source_format: 'png', source_path: sourcePath, frames } }] });
    await call('studio.map.use_asset', { ...params(), asset_id: map().asset_id, sprite_asset_id: 'large_sheet' });
    const linked = map().snapshot.tilesets.find(t => t.name === 'studio.asset:large_sheet');
    assert.equal(linked.tilecount, 512);
    await edit({ kind: 'stroke', layer: 2, tile: linked.firstgid + 511, cells: [{ x: 3, y: 3 }] });
    await call('project.save'); await call('project.load', { path: projectPath });
    assert.equal(current.document.assets.find(a => a.asset_id === 'large_sheet').frames.length, 512);
    assert.equal(map().snapshot.layers[1].data[3 * map().snapshot.width + 3], linked.firstgid + 511);
    assert.deepEqual(fs.readFileSync(path.join(projectPath, sourcePath)), png);
    await call('project.preview_reset', { scene_id: scene().scene_id });
    console.log('Large library sheet: 512 frames imported once, selectable map tiles including the last tile, complete source save/reopen and public preview passed.');
  }
  // Exercise deletion with a retained unfinished Player, just like the progress
  // project, without changing the user's project or removing runtime references.
  {
  const lifecycleRoot = path.join(studioRoot, 'map-lifecycle');
  fs.mkdirSync(lifecycleRoot);
  projectPath = (await openLegacyProgress(lifecycleRoot)).path;
  await call('project.load', { path: projectPath });
  await call('studio.map.create', params());
  const deletedMap = structuredClone(map());
  const draftPlayer = { ...newPlayer(scene(), map()), x: 32, y: 128 };
  await syncSetup({ map: current.studio_layout.scenes[scene().scene_id].mapAttachment, player: draftPlayer });
  const beforeDelete = structuredClone(current.studio_layout);
  await assert.rejects(call('studio.map.create', params()), /already has a map/);
  rejectNextMapDelete = true;
  await assert.rejects(call('project.apply_commands', { commands: [{ kind: 'map.delete', asset_id: deletedMap.asset_id }] }), /Injected map deletion rejection/);
  assert.deepEqual(current.studio_layout, beforeDelete);
  await call('project.apply_commands', { commands: [{ kind: 'map.delete', asset_id: deletedMap.asset_id }] });
  const afterDelete = structuredClone(current.studio_layout);
  const sceneLayout = () => current.studio_layout.scenes[scene().scene_id];
  assert.equal(current.document.map_assets.length, 0);
  assert(!sceneLayout().mapAttachment);
  assert.equal(sceneLayout().worldDraft.value.map.asset, '');
  assert.deepEqual(sceneLayout().worldDraft.value.objects[draftPlayer.objectId], draftPlayer);
  await call('project.undo');
  assert.deepEqual(current.studio_layout, beforeDelete); assert.deepEqual(map(), deletedMap); sourceMatches();
  await call('project.redo');
  assert.deepEqual(current.studio_layout, afterDelete); assert.equal(current.document.map_assets.length, 0);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(current.studio_layout, afterDelete);
  await call('studio.map.create', params());
  assert.notEqual(map().asset_id, deletedMap.asset_id, 'retained source files are never overwritten');
  assert.equal(sceneLayout().worldDraft.value.map.asset, map().asset_id);
  assert.equal(sceneLayout().mapAttachment.asset, map().asset_id);
  assert.deepEqual(sceneLayout().worldDraft.value.objects[draftPlayer.objectId], draftPlayer);
  assert(!sceneLayout().worldDraft.problem, 'old missing-map diagnostic must not survive replacement');
  const replacement = structuredClone(current.document), replacementLayout = structuredClone(current.studio_layout);
  await call('project.undo'); assert.equal(current.document.map_assets.length, 0); assert.deepEqual(current.studio_layout, afterDelete);
  await call('project.redo'); assert.deepEqual(current.document, replacement); assert.deepEqual(current.studio_layout, replacementLayout); sourceMatches();
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(current.studio_layout, replacementLayout);
  // Reproduce a legacy saved broken binding by deleting through the backend only.
  const legacyDelete = await backend.requestResult('project.apply_commands', { project_revision: current.project_revision, commands: [{ kind: 'map.delete', asset_id: map().asset_id }] });
  assert(legacyDelete.ok, JSON.stringify(legacyDelete));
  const legacySave = await backend.requestResult('project.save', { project_revision: legacyDelete.result.project_revision });
  assert(legacySave.ok, JSON.stringify(legacySave));
  const legacyLayoutText = fs.readFileSync(path.join(projectPath, '.peep-studio-layout.json'), 'utf8');
  await call('project.load', { path: projectPath });
  assert.equal(current.document.map_assets.length, 0);
  assert(!sceneLayout().mapAttachment, 'reopening removes the stale attachment immediately');
  assert.equal(sceneLayout().worldDraft.value.map.asset, '', 'no missing-map warning remains after reopening');
  assert.deepEqual(sceneLayout().worldDraft.value.objects[draftPlayer.objectId], draftPlayer);
  assert(current.dirty, 'the recovered editor metadata must be saved normally');
  assert.equal(fs.readFileSync(path.join(projectPath, '.peep-studio-layout.json'), 'utf8'), legacyLayoutText, 'loading never overwrites the saved metadata');
  await call('project.save'); await call('project.load', { path: projectPath });
  assert(!sceneLayout().mapAttachment);
  assert.equal(sceneLayout().worldDraft.value.map.asset, '');
  assert.deepEqual(sceneLayout().worldDraft.value.objects[draftPlayer.objectId], draftPlayer);
  await call('studio.map.create', params());
  assert.equal(sceneLayout().worldDraft.value.map.asset, map().asset_id);
  assert.deepEqual(sceneLayout().worldDraft.value.objects[draftPlayer.objectId], draftPlayer);
  await call('project.save'); await call('project.load', { path: projectPath });
  assert.equal(sceneLayout().mapAttachment.asset, map().asset_id); sourceMatches();
  console.log('Map delete → replace: rejection rollback, retained Player, atomic undo/redo, save/reopen and legacy dangling-binding recovery passed.');
  }
  console.log(`API${hello.service_api_version}: empty progress project → native map → paint/collision/resize → Player → save/reopen → public preview passed. Undo/redo, source restoration and stale edits passed.`);
  console.log(`Disposable test project: ${projectPath}`);
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
