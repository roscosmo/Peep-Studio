import { mapAttachmentPending } from "./mapAttachmentStatus.js";
import { incrementalMapCommands } from "./incrementalMaps.js";
import path from "node:path";
import { prepareNativeMap, editNativeMap, addNativeMapSheet, useNativeMapSprite, isNativeMap, writeNativeMap, syncNativeMaps, type NativeMapChange, type MapSheetImage } from "./nativeMaps.js";
import { emptyStudioLayout, parseStudioLayout, readStudioLayout, writeStudioLayout, withMapName, type StudioLayout } from "./studioLayout.js";
import { detachDeletedMaps, detachMissingMaps } from "./mapLayoutLifecycle.js";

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
    if (operation === "studio.map.rename") {
      if (!this.root || !this.snapshot || params.project_revision !== this.snapshot.project_revision || params.layout_revision !== this.revision)
        return fail("Map name edit is stale; use the current project.");
      if (typeof params.asset_id !== "string" || !this.snapshot.document.map_assets?.some((map: any) => map.asset_id === params.asset_id))
        return fail("The selected map no longer exists.");
      const next = withMapName(this.layout, params.asset_id, params.name);
      if (JSON.stringify(next) !== JSON.stringify(this.layout)) {
        this.push({ kind: "layout", before: this.layout, after: next });
        this.layout = next; this.revision++;
      }
      return { ok: true, result: this.decorated(this.snapshot, true) };
    }
    if (operation === "studio.map.create" || operation === "studio.map.edit" || operation === "studio.map.add_sheet" || operation === "studio.map.use_asset") {
      if (!this.root || !this.snapshot || params.project_revision !== this.snapshot.project_revision || params.layout_revision !== this.revision)
        return fail("Map edit is stale; use the current project.");
      if (this.snapshot.document.project?.authoring_mode === "incremental_v1") {
        const hello = await this.backend("service.hello", {});
        const commands = await incrementalMapCommands(this.root, this.snapshot.document, operation, params, hello.ok ? hello.result.authoring_foundation?.native_map_update : undefined);
        if (!hello.ok || commands.some(command => !hello.result.authoring_foundation?.commands?.includes(command.kind)))
          return fail("The backend does not expose this independent map operation.");
        return this.run("project.apply_commands", { project_revision: this.snapshot.project_revision, commands,
          ...(operation === "studio.map.create" && params.name !== undefined ? { studio_map_name_edit: {
            asset_id: commands[0].asset_id, name: params.name, layout_revision: this.revision,
          } } : {}),
        }, epoch);
      }
      const scene = this.snapshot.document.scenes.find((s: any) => s.scene_id === params.scene_id);
      if (!scene || scene.schema_version !== 2) return fail("Select an authoring Scene.");
      const hello = await this.backend("service.hello", {});
      const command = operation === "studio.map.create" ? "map.import" : "map.reimport";
      if (!hello.ok || !hello.result.tiled_import?.commands?.includes(command)) return fail("The backend does not expose this map edit.");
      if (epoch !== this.epoch) return fail("Project session changed.");
      if (operation === "studio.map.create") {
        const layout = this.layout.scenes[scene.scene_id] ?? { nodes: {}, paths: {} };
        const draftMap = layout.worldDraft?.value.map as { asset?: string } | undefined;
        const attachedIds = [layout.mapAttachment?.asset, draftMap?.asset];
        if (scene.machine_logic?.map_scene || this.snapshot.document.map_assets?.some((m: any) => attachedIds.includes(m.asset_id)))
          return fail("This Scene already has a map.");
        const map = await prepareNativeMap(this.root, this.snapshot.document);
        const attachment = { asset: map.asset_id, backgrounds: [1, 2], collision: 3, objects: 4 };
        return this.run("project.apply_commands", {
          project_revision: this.snapshot.project_revision,
          commands: [{ kind: "map.import", asset_id: map.asset_id, source_path: map.source_path }],
          studio_layout_edit: { scene_id: scene.scene_id, layout_revision: this.revision,
            layout: { ...layout, mapAttachment: attachment,
              ...(layout.worldDraft ? { worldDraft: { value: { ...layout.worldDraft.value, map: attachment } } } : {}) } },
        }, epoch);
      }
      const map = this.snapshot.document.map_assets?.find((m: any) => m.asset_id === params.asset_id);
      if (!isNativeMap(map)) return fail("Select a map created in Studio.");
      const sprite = this.snapshot.document.assets?.find((a: any) => a.asset_id === params.sprite_asset_id);
      if (operation === "studio.map.use_asset" && !sprite) return fail("Choose a spritesheet from this project's Assets.");
      const updated = operation === "studio.map.use_asset" ? await useNativeMapSprite(this.root, map, sprite)
        : operation === "studio.map.add_sheet"
        ? await addNativeMapSheet(this.root, map, params.image as MapSheetImage)
        : { ...map, snapshot: editNativeMap(map.snapshot, params.change as NativeMapChange) };
      if (updated === map) return { ok: true, result: this.decorated(this.snapshot) };
      const commands: Record<string, unknown>[] = [{ kind: "map.reimport", asset_id: map.asset_id }];
      for (const bound of this.snapshot.document.scenes) {
        const logic = bound.machine_logic;
        if (logic?.map_scene?.asset_ref === map.asset_id && updated.snapshot.tilewidth !== map.snapshot.tilewidth)
          commands.push({ kind: "scene.machines.set", scene_id: bound.scene_id, machine_logic: { ...logic,
            map_scene: { ...logic.map_scene, cell_width: updated.snapshot.tilewidth, cell_height: updated.snapshot.tileheight } } });
      }
      await writeNativeMap(this.root, updated);
      try { return await this.run("project.apply_commands", { project_revision: this.snapshot.project_revision, commands }, epoch); }
      finally { if (epoch === this.epoch && this.root) await syncNativeMaps(this.root, this.snapshot.document); }
    }
    if ((operation.startsWith("project.preview_") || operation === "project.build_package") && Object.entries(this.layout.scenes).some(([id, scene]) => mapAttachmentPending(scene.mapAttachment, this.snapshot?.document?.scenes?.find((s: any) => s.scene_id === id)?.machine_logic?.map_scene) || scene.worldDraft || scene.menuDraft || scene.spatialDraft || scene.sharedDraft || scene.scopeDraft || Object.keys(scene.checks ?? {}).length || Object.values(scene.triggers ?? {}).some(draft => draft.pending)))
      return fail("Preview blocked: finish the incomplete authoring edits first. Your edits are retained; older logic will not be run.");
    if (operation === "studio.layout.set") {
      if (!this.snapshot || !this.root || params.project_revision !== this.snapshot.project_revision
        || params.layout_revision !== this.revision) return fail("Layout edit is stale; use the current project");
      const sceneId = params.scene_id;
      if (typeof sceneId !== "string" || !this.snapshot.document?.scenes?.some((s: any) => s.scene_id === sceneId && (s.machine_logic || s.schema_version === 2))) return fail("Select an authoring Scene");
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
    const { studio_layout_edit: layoutEdit, studio_draft_edit: draftEdit, studio_map_name_edit: mapNameEdit, ...backendParams } = params;
    let fallbackLayout: StudioLayout | undefined;
    let authoredLayout: StudioLayout | undefined;
    if (layoutEdit !== undefined) {
      if (operation !== "project.apply_commands" || !this.snapshot || params.project_revision !== this.snapshot.project_revision
        || !layoutEdit || typeof layoutEdit !== "object" || Array.isArray(layoutEdit)) return fail("Invalid combined authoring edit");
      const edit = layoutEdit as Record<string, unknown>;
      if (Object.keys(edit).some(key => !["scene_id", "layout_revision", "layout"].includes(key))
        || edit.layout_revision !== this.revision || typeof edit.scene_id !== "string"
        || !this.snapshot.document?.scenes?.some((scene: any) => scene.scene_id === edit.scene_id && (scene.machine_logic || scene.schema_version === 2))) return fail("Combined layout edit is stale or has no authoring Scene");
      authoredLayout = parseStudioLayout({ ...this.layout, scenes: { ...this.layout.scenes, [edit.scene_id]: edit.layout } });
      if (draftEdit !== undefined) fallbackLayout = parseStudioLayout({ ...this.layout, scenes: { ...this.layout.scenes, [edit.scene_id]: draftEdit } });
    }
    if (draftEdit !== undefined && !authoredLayout) return fail("A draft requires a revision-checked authoring edit");
    if (mapNameEdit !== undefined) {
      const edit = mapNameEdit as Record<string, unknown>;
      if (operation !== "project.apply_commands" || !this.snapshot || params.project_revision !== this.snapshot.project_revision
        || !edit || edit.layout_revision !== this.revision || typeof edit.asset_id !== "string"
        || !Array.isArray(backendParams.commands) || !backendParams.commands.some((command: any) => command.kind === "map.create" && command.asset_id === edit.asset_id))
        return fail("Map creation name is stale or has no matching map.");
      authoredLayout = withMapName(authoredLayout ?? this.layout, edit.asset_id, edit.name);
    }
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
    if (operation === "project.apply_commands" && result?.document && Array.isArray(backendParams.commands)) {
      const remaining = new Set((result.document.map_assets ?? []).map((map: any) => map.asset_id));
      const deleted = new Set<string>(backendParams.commands
        .filter((command: any) => command.kind === "map.delete" && typeof command.asset_id === "string" && !remaining.has(command.asset_id))
        .map((command: any) => command.asset_id));
      const base = authoredLayout ?? this.layout;
      const detached = detachDeletedMaps(base, deleted);
      if (detached !== base) authoredLayout = detached;
      if ([...deleted].some(id => (authoredLayout ?? this.layout).mapNames?.[id] !== undefined)) {
        const mapNames = { ...(authoredLayout ?? this.layout).mapNames };
        for (const id of deleted) delete mapNames[id];
        authoredLayout = { ...(authoredLayout ?? this.layout), mapNames };
      }
    }
    if (loading) {
      this.root = nextRoot; this.layout = nextLayout ?? emptyStudioLayout();
      this.saved = JSON.stringify(this.layout); this.undo = []; this.redo = []; this.revision++;
      // Keep the disk baseline for normal Save/conflict checks. Recovery changes
      // only editor references, retains Player drafts and never rewrites runtime logic.
      if (Array.isArray(result?.document?.map_assets)) {
        this.layout = detachMissingMaps(this.layout, new Set<string>(result.document.map_assets.map((map: any) => map.asset_id)));
      }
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
    if (result?.document !== undefined && result?.project_revision !== undefined) {
      this.snapshot = result;
      // The accepted source is authoritative, including after undo/reopen.
      if (this.root && result.document.project?.authoring_mode !== "incremental_v1") await syncNativeMaps(this.root, result.document);
    }
    if (operation === "project.save" && this.root && JSON.stringify(this.layout) !== this.saved) {
      if (JSON.stringify(await this.io.read(this.root)) !== this.saved) throw new Error("The Studio layout file changed on disk. Reopen or resolve that change before saving; it has not been overwritten.");
      await this.io.write(this.root, this.layout);
      this.saved = JSON.stringify(this.layout);
    }
    return result?.document !== undefined ? { ok: true, result: this.decorated(result) } : response;
  }
}
