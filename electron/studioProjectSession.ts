import path from "node:path";
import { emptyStudioLayout, parseStudioLayout, readStudioLayout, writeStudioLayout, type StudioLayout } from "./studioLayout.js";

type Result = { ok: true; result: any } | { ok: false; error: { code: string; message: string; details?: unknown } };
type History = { kind: "backend"; before?: StudioLayout; after?: StudioLayout } | { kind: "layout"; before: StudioLayout; after: StudioLayout };
type IO = { read: typeof readStudioLayout; write: typeof writeStudioLayout };
const fail = (message: string): Result => ({ ok: false, error: { code: "STUDIO_LAYOUT_ERROR", message } });

// Studio coordinates history, but never interprets or rewrites executable logic.
// Backend revision numbers remain backend-owned; layout has a separate revision.
export class StudioProjectSession {
  private root: string | null = null;
  private snapshot: any = null;
  private layout = emptyStudioLayout();
  private saved = JSON.stringify(this.layout);
  private revision = 0;
  private undo: History[] = [];
  private redo: History[] = [];
  private queue: Promise<unknown> = Promise.resolve();
  private epoch = 0;
  constructor(private backend: (operation: string, params: Record<string, unknown>) => Promise<Result>,
    private io: IO = { read: readStudioLayout, write: writeStudioLayout }) {}

  reset() {
    this.epoch++; this.root = null; this.snapshot = null;
    this.layout = emptyStudioLayout(); this.saved = JSON.stringify(this.layout);
    this.revision++; this.undo = []; this.redo = [];
  }
  private push(item: History) {
    this.undo.push(item);
    this.undo = this.undo.slice(-32);
    this.redo = [];
  }
  private decorated(result: any, layoutOnly = false) {
    return { ...result, studio_layout: this.layout, studio_layout_revision: this.revision,
      studio_layout_only: layoutOnly, studio_undo_kind: this.undo.at(-1)?.kind, studio_redo_kind: this.redo.at(-1)?.kind,
      dirty: result.dirty || JSON.stringify(this.layout) !== this.saved,
      can_undo: this.undo.length > 0, can_redo: this.redo.length > 0 };
  }
  request(operation: string, params: Record<string, unknown>): Promise<Result> {
    const epoch = this.epoch;
    const job = this.queue.then(async () => {
      if (epoch !== this.epoch) return fail("Project session changed; reload the saved project");
      try { return await this.run(operation, params, epoch); }
      catch (error) { return fail(error instanceof Error ? error.message : String(error)); }
    });
    this.queue = job.catch(() => {});
    return job;
  }
  private async run(operation: string, params: Record<string, unknown>, epoch: number): Promise<Result> {
    if ((operation.startsWith("project.preview_") || operation === "project.build_package") && Object.values(this.layout.scenes).some(scene => scene.scopeDraft || Object.keys(scene.checks ?? {}).length || Object.values(scene.triggers ?? {}).some(draft => draft.pending)))
      return fail("Preview blocked: finish the incomplete authoring edits first. Your edits are retained; older logic will not be run.");
    if (operation === "studio.layout.set") {
      if (!this.snapshot || !this.root || params.project_revision !== this.snapshot.project_revision
        || params.layout_revision !== this.revision) return fail("Layout edit is stale; use the current project");
      const sceneId = params.scene_id;
      if (typeof sceneId !== "string" || !this.snapshot.document?.scenes?.some((s: any) => s.scene_id === sceneId && s.machine_logic)) return fail("Select a machine Scene");
      const next = parseStudioLayout({ ...this.layout, scenes: { ...this.layout.scenes, [sceneId]: params.layout } });
      if (JSON.stringify(next) !== JSON.stringify(this.layout)) {
        this.push({ kind: "layout", before: this.layout, after: next });
        this.layout = next; this.revision++;
      }
      return { ok: true, result: this.decorated(this.snapshot, true) };
    }
    const loading = operation === "project.load" || operation === "project.create";
    // Read before replacing the current session. Invalid/future files are never silently discarded.
    const nextRoot = loading && typeof params.path === "string" ? path.resolve(params.path) : null;
    const nextLayout = nextRoot ? await this.io.read(nextRoot) : null;
    const historyStack = operation === "project.undo" ? this.undo : operation === "project.redo" ? this.redo : null;
    const item = historyStack?.at(-1);
    if (historyStack) {
      if (!this.snapshot || params.project_revision !== this.snapshot.project_revision) return fail("History request is stale");
      if (!item) return fail("No edit to undo or redo");
      if (item.kind === "layout") {
        this.layout = operation === "project.undo" ? item.before : item.after;
        historyStack.pop(); (operation === "project.undo" ? this.redo : this.undo).push(item);
        this.revision++;
        return { ok: true, result: this.decorated(this.snapshot, true) };
      }
    }
    // A connection gesture can author logic and choose its diagram corner in one
    // undo step. Strip this Studio-only envelope before calling the backend.
    const { studio_layout_edit: layoutEdit, studio_draft_edit: draftEdit, ...backendParams } = params;
    let fallbackLayout: StudioLayout | undefined;
    let authoredLayout: StudioLayout | undefined;
    if (layoutEdit !== undefined) {
      if (operation !== "project.apply_commands" || !this.snapshot || params.project_revision !== this.snapshot.project_revision
        || !layoutEdit || typeof layoutEdit !== "object" || Array.isArray(layoutEdit)) return fail("Invalid combined authoring edit");
      const edit = layoutEdit as Record<string, unknown>;
      if (Object.keys(edit).some(key => !["scene_id", "layout_revision", "layout"].includes(key))
        || edit.layout_revision !== this.revision || typeof edit.scene_id !== "string"
        || !this.snapshot.document?.scenes?.some((scene: any) => scene.scene_id === edit.scene_id && scene.machine_logic)) return fail("Combined layout edit is stale or has no machine Scene");
      authoredLayout = parseStudioLayout({ ...this.layout, scenes: { ...this.layout.scenes, [edit.scene_id]: edit.layout } });
      if (draftEdit !== undefined) fallbackLayout = parseStudioLayout({ ...this.layout, scenes: { ...this.layout.scenes, [edit.scene_id]: draftEdit } });
    }
    if (draftEdit !== undefined && !authoredLayout) return fail("A draft requires a revision-checked authoring edit");
    const response = await this.backend(operation, backendParams);
    if (epoch !== this.epoch) return fail("Backend session changed; reload the saved project");
    if (!response.ok) {
      if (!fallbackLayout) return response;
      if (JSON.stringify(fallbackLayout) !== JSON.stringify(this.layout)) {
        this.push({ kind: "layout", before: this.layout, after: fallbackLayout });
        this.layout = fallbackLayout; this.revision++;
      }
      return { ok: true, result: { ...this.decorated(this.snapshot, true), studio_sync_error: response.error.message } };
    }
    const result = response.result;
    if (loading) {
      this.root = nextRoot; this.layout = nextLayout ?? emptyStudioLayout();
      this.saved = JSON.stringify(this.layout); this.undo = []; this.redo = []; this.revision++;
    } else if (historyStack && item) {
      historyStack.pop(); (operation === "project.undo" ? this.redo : this.undo).push(item);
      const restored = operation === "project.undo" ? item.before : item.after;
      if (restored) { this.layout = restored; this.revision++; }
    } else if (this.snapshot && result?.document && result.project_revision !== this.snapshot.project_revision && result.can_undo) {
      this.push({ kind: "backend", ...(authoredLayout ? { before: this.layout, after: authoredLayout } : {}) });
      if (authoredLayout) { this.layout = authoredLayout; this.revision++; }
    } else if (authoredLayout && JSON.stringify(authoredLayout) !== JSON.stringify(this.layout)) {
      this.push({ kind: "layout", before: this.layout, after: authoredLayout });
      this.layout = authoredLayout; this.revision++;
    }
    if (result?.document !== undefined && result?.project_revision !== undefined) this.snapshot = result;
    if (operation === "project.save" && this.root && JSON.stringify(this.layout) !== this.saved) {
      if (JSON.stringify(await this.io.read(this.root)) !== this.saved) throw new Error("The Studio layout file changed on disk. Reopen or resolve that change before saving; it has not been overwritten.");
      await this.io.write(this.root, this.layout);
      this.saved = JSON.stringify(this.layout);
    }
    return result?.document !== undefined ? { ok: true, result: this.decorated(result) } : response;
  }
}
