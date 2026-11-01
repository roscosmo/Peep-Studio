// Explicit working-copy preparation, never a runtime or source migration.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { StudioProjectSession } = require('../dist-electron/studioProjectSession');
const { arrangedMachineMapLayout } = require('../dist-test/src/machineMapLayout');
const { arrangeFlowchart } = require('../dist-test/src/flowchartPresentation');
const { movedFlowchartLayout } = require('../dist-test/src/flowchartWorkspaceLayout');
const { firmwareRoot } = require('./backend-paths.cjs');
const source = path.join(firmwareRoot, 'examples/authoring/dungeon.peepproj');
const destination = path.resolve(process.argv[2] || path.join(__dirname, '../authoring/Dungeon authoring.peepproj'));
if (fs.existsSync(destination)) throw new Error(`Refusing to overwrite ${destination}. Choose a new working-copy name.`);
const backend = new AuthoringSidecar(firmwareRoot, () => {});
const session = new StudioProjectSession((op, params) => backend.requestResult(op, params));
let snapshot;
async function call(op, params = {}) {
  const response = await session.request(op, { ...(snapshot && op !== 'project.load' ? { project_revision: snapshot.project_revision } : {}), ...params });
  assert(response.ok, JSON.stringify(response.error)); if (response.result.document) snapshot = response.result; return response.result;
}
(async () => { try {
  await call('service.hello');
  await call('project.load', { path: source });
  assert(snapshot.document.scenes.every(s => s.machine_logic.instance_behaviors.bridges.length === 0 && s.machine_logic.map_scene.camera?.mode === 'follow'), 'Canonical source is not migrated.');
  const original = structuredClone(snapshot.document);
  fs.mkdirSync(path.dirname(destination), { recursive: true }); fs.cpSync(source, destination, { recursive: true, errorOnExist: true, force: false });
  await call('project.load', { path: destination });
  for (const scene of snapshot.document.scenes) {
    let layout = arrangedMachineMapLayout(scene);
    for (const chart of scene.machine_logic.flowcharts ?? []) layout = movedFlowchartLayout(layout, arrangeFlowchart(chart, scene));
    await call('studio.layout.set', { scene_id: scene.scene_id, layout_revision: snapshot.studio_layout_revision ?? 0, layout });
  }
  await call('project.save'); await call('project.load', { path: destination });
  assert.deepEqual(snapshot.document, original, 'Layout preparation must not rewrite authored rules');
  console.log(`Prepared ${destination}\nSource preserved; both Scenes arranged; flowchart layouts saved. Open this path in Studio.`);
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
