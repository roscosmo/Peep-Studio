import type { ProjectLoadResult, ProjectCommandResult, ProjectHistoryResult, CallableFlowchart } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import { automaticAuthoring } from "./automaticAuthoring";
import { automaticVariableOwnership } from "./automaticVariableOwnership";
import { triggerCommands } from "./triggerSketch";

export type AuthoringSnapshot = ProjectLoadResult | ProjectCommandResult | ProjectHistoryResult;
type IO = {
  apply: (params: Record<string, unknown>) => Promise<ProjectCommandResult & { studio_sync_error?: string }>;
  layout: (params: { project_revision: number; layout_revision: number; scene_id: string; layout: SceneLayout }) => Promise<ProjectHistoryResult>;
  supports: (snapshot: AuthoringSnapshot, kind: string) => boolean;
};

// A finite pass over the drafts present at the start. Each candidate is submitted
// at most once, using only backend-accepted results as the base for the next one.
export async function synchronizeDrafts(initial: AuthoringSnapshot, sceneId: string, requested: SceneLayout, io: IO, removedCharts: string[] = []) {
  let snapshot = initial, layout = structuredClone(requested);
  let storageFailure = false;
  const submit = async (commands: Record<string, unknown>[], candidate: SceneLayout) => {
    if (commands.some(command => !io.supports(snapshot, String(command.kind)))) throw new Error("The backend does not advertise the commands needed for this edit.");
    const result = await io.apply({ project_revision: snapshot.project_revision, commands,
      studio_layout_edit: { scene_id: sceneId, layout_revision: snapshot.studio_layout_revision ?? 0, layout: candidate }, studio_draft_edit: layout })
      .catch(error => { storageFailure = true; throw error; });
    snapshot = result;
    if (result.studio_sync_error) throw new Error(result.studio_sync_error);
    layout = candidate;
  };
  if (requested.scopeDraft) {
    const draft = requested.scopeDraft;
    try {
      const scene = snapshot.document!.scenes!.find(item => item.scene_id === sceneId)!;
      const { scopeDraft, ...candidate } = layout;
      await submit([{ kind: "scene.machines.set", scene_id: sceneId,
        machine_logic: { ...scene.machine_logic!, execution_scopes: draft.value } }], candidate);
    } catch (error) {
      if (storageFailure) throw error;
      layout = { ...layout, scopeDraft: { ...draft, problem: (error instanceof Error ? error.message : String(error)).slice(0, 16384) } };
    }
  }
  if (removedCharts.length) {
    const scene = snapshot.document!.scenes!.find(item => item.scene_id === sceneId)!;
    const sync = automaticAuthoring(scene, { ...layout, checks: {} }, removedCharts);
    await submit(sync.commands, layout);
  }
  for (const [id, draft] of Object.entries(requested.triggers ?? {}).filter(([, draft]) => draft.pending)) {
    try {
      const scene = snapshot.document!.scenes!.find(item => item.scene_id === sceneId)!;
      const commands = triggerCommands(scene, id, draft);
      const { problem, ...clean } = draft;
      await submit(commands, { ...layout, triggers: { ...layout.triggers, [id]: { ...clean, pending: false } } });
    } catch (error) {
      if (storageFailure) throw error;
      layout = { ...layout, triggers: { ...layout.triggers, [id]: { ...draft, problem: String(error instanceof Error ? error.message : error).slice(0, 16384) } } };
    }
  }
  for (const id of Object.keys(requested.checks ?? {})) {
    const draft = layout.checks![id];
    try {
      let scene = snapshot.document!.scenes!.find(item => item.scene_id === sceneId)!;
      let ownedDraft = draft;
      if (draft.definitionOnly) {
        scene = automaticVariableOwnership(scene, id, draft.chart.nodes.flatMap(node => node.kind === "actions" ? node.actions : []), draft.chart as CallableFlowchart);
        ownedDraft = { ...draft, chart: scene.machine_logic!.flowcharts!.find(chart => chart.flowchart_id === id)! };
      }
      const sync = automaticAuthoring(scene, { ...layout, checks: { [id]: ownedDraft } });
      if (sync.issue) throw new Error(sync.issue);
      const checks = { ...layout.checks }; delete checks[id];
      await submit(sync.commands, { ...sync.synced, checks });
    } catch (error) {
      if (storageFailure) throw error;
      // Transport/storage errors must not be disguised as semantic diagnostics.
      // apply() rejection aborts at the caller; semantic rejections are returned
      // by StudioProjectSession with the draft retained.
      const problem = (error instanceof Error ? error.message : String(error)).slice(0, 16384);
      layout = { ...layout, checks: { ...layout.checks, [id]: { ...draft, problem } } };
    }
  }
  if (JSON.stringify(layout) !== JSON.stringify(snapshot.studio_layout?.scenes[sceneId])) {
    snapshot = await io.layout({ project_revision: snapshot.project_revision, layout_revision: snapshot.studio_layout_revision ?? 0, scene_id: sceneId, layout });
  }
  return { ...snapshot, studio_layout_only: snapshot.project_revision === initial.project_revision };
}
