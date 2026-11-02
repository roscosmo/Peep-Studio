import assert from "node:assert/strict";
import { MapPaintQueue, pendingPaintDocument, type PaintQueueState, type PaintJob } from "../src/mapPaintQueue";
import type { ProjectCommandResult, ProjectDocument } from "../src/types";
const job = (tile: number, layer = 1): PaintJob => ({ asset_id: 'map', scene_id: 'main', change: { kind: 'stroke', layer, tile, cells: [{ x: 1, y: 0 }] } });
const document = { map_assets: [{ asset_id: 'map', snapshot: { width: 2, height: 1, layers: [{ id: 1, data: [0, 0] }, { id: 2, data: [0, 0] }] } }] } as unknown as ProjectDocument;
async function run() {
  let state: PaintQueueState = { jobs: [], error: '' };
  const requests: any[] = [], applied: number[] = [];
  const queue = new MapPaintQueue({ project_revision: 1, layout_revision: 2 }, (edit, version) => new Promise((resolve, reject) => requests.push({ edit, version, resolve, reject })),
    result => applied.push(result.project_revision), next => { state = next; });
  queue.add(job(4)); queue.add(job(5)); queue.add(job(6, 2));
  assert.equal(requests.length, 1, 'slow save does not dispatch subsequent strokes with stale revisions');
  assert.equal(state.jobs.length, 3, 'all clicks accepted while first save is pending');
  const visible = pendingPaintDocument(document, state.jobs);
  assert.deepEqual((visible.map_assets![0].snapshot.layers as any[]).map(l => l.data), [[0, 5], [0, 6]]);
  assert.deepEqual((document.map_assets![0].snapshot.layers as any[]).map(l => l.data), [[0, 0], [0, 0]]);
  const tick = () => new Promise(resolve => setImmediate(resolve));
  requests[0].resolve({ project_revision: 7, studio_layout_revision: 8 } as ProjectCommandResult); await tick();
  assert.deepEqual(requests[1].version, { project_revision: 7, layout_revision: 8 });
  requests[1].reject(new Error('Storage unavailable')); await tick();
  assert.equal(state.jobs.length, 2); assert.match(state.error, /Storage/); assert.equal(requests.length, 2);
  queue.add(job(0)); assert.equal(requests.length, 2, 'failed writes are retained without hidden retries');
  queue.retry(); assert.equal(requests.length, 3);
  for (let i = 2; i < 5; i++) { requests[i].resolve({ project_revision: 10 + i, studio_layout_revision: 20 + i }); await tick(); }
  assert.equal(queue.pending, false); assert.equal(state.jobs.length, 0); assert.equal(state.error, '');
  assert.deepEqual(applied, [7, 12, 13, 14]);
  console.log('Paint queue: rapid strokes, optimistic layers, ordered revisions, retained failures, explicit retry and source isolation passed.');
}
void run().catch(error => { console.error(error); process.exitCode = 1; });
