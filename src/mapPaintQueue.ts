import type { ProjectDocument, ProjectCommandResult } from "./types";
import type { NativeMapChange } from "../electron/nativeMaps";
import type { MapLayer } from "./mapViewModel";
export type PaintJob = { asset_id: string; scene_id?: string; change: Extract<NativeMapChange, { kind: "stroke" }> };
export type PaintQueueState = { jobs: PaintJob[]; error: string };
export class MapPaintQueue {
  private jobs: PaintJob[] = [];
  private error = "";
  private running = false;
  constructor(private version: { project_revision: number; layout_revision: number },
    private send: (job: PaintJob, version: { project_revision: number; layout_revision: number }) => Promise<ProjectCommandResult>,
    private accept: (result: ProjectCommandResult) => void,
    private changed: (state: PaintQueueState) => void) {}
  get pending() { return this.jobs.length > 0; }
  private publish() { this.changed({ jobs: [...this.jobs], error: this.error }); }
  add(job: PaintJob) { this.jobs.push(structuredClone(job)); this.publish(); void this.flush(); }
  retry() { if (this.running) return; this.error = ""; this.publish(); void this.flush(); }
  private async flush() {
    if (this.running || this.error) return;
    this.running = true;
    try {
      while (this.jobs.length) {
        const result = await this.send(this.jobs[0], this.version);
        this.version = { project_revision: result.project_revision, layout_revision: result.studio_layout_revision ?? 0 };
        this.accept(result); this.jobs.shift(); this.publish();
      }
    } catch (error) { this.error = error instanceof Error ? error.message : String(error); this.publish(); }
    finally { this.running = false; }
  }
}
// Pending strokes are a display overlay; the authoritative document is untouched.
export function pendingPaintDocument(document: ProjectDocument, jobs: PaintJob[]): ProjectDocument {
  if (!jobs.length) return document;
  return { ...document, map_assets: document.map_assets?.map(map => {
    const edits = jobs.filter(job => job.asset_id === map.asset_id);
    if (!edits.length) return map;
    return { ...map, snapshot: { ...map.snapshot, layers: (map.snapshot.layers as MapLayer[]).map(layer => {
      const strokes = edits.filter(job => job.change.layer === layer.id);
      if (!strokes.length || !layer.data) return layer;
      const data = [...layer.data];
      for (const { change } of strokes) for (const cell of change.cells) data[cell.y * (layer.width ?? map.snapshot.width) + cell.x] = cell.tile ?? change.tile;
      return { ...layer, data };
    }) } };
  }) };
}
