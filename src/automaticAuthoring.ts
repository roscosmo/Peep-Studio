import type { SceneDocument } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import { applyCheckSketch } from "./checkSketch";
import { applyRouteActionDraft } from "./routeActionDraft";
import { actionDraftIssue } from "./actionDraft";

// Compose existing commands; the shared backend alone decides whether they are
// executable. No retry loop, guessed links or editor-side runtime evaluation.
export function automaticAuthoring(scene: SceneDocument, layout: SceneLayout, removedCharts: string[] = []) {
  let current = scene;
  const commands: Record<string, unknown>[] = [];
  const synced = structuredClone(layout);
  const drafts = Object.entries(layout.checks ?? {});
  const definitions = drafts.filter(([, draft]) => draft.definitionOnly);
  if (definitions.length || removedCharts.length) {
    const flowcharts = [...(scene.machine_logic?.flowcharts ?? []).filter(chart => !removedCharts.includes(chart.flowchart_id) && !definitions.some(([id]) => id === chart.flowchart_id)), ...definitions.map(([, draft]) => draft.chart)];
    commands.push({ kind: flowcharts.length ? "scene.flowcharts.set" : "scene.flowcharts.clear", scene_id: scene.scene_id, ...(flowcharts.length ? { flowcharts } : {}) });
    current = { ...current, machine_logic: { ...current.machine_logic!, flowcharts } };
  }
  try {
    for (const [id, draft] of drafts) {
      const missing = draft.chart.nodes.flatMap(node => node.kind === "actions" ? node.actions : []).map(actionDraftIssue).find(Boolean);
      if (missing) throw new Error(missing);
      if (!draft.definitionOnly) {
        const result = draft.routeId ? { commands: applyRouteActionDraft(current, layout, id), routeId: draft.routeId } : applyCheckSketch(current, draft);
        commands.push(...result.commands);
        for (const command of result.commands as Record<string, unknown>[]) {
          if (command.kind === "scene.machines.set") current = { ...current, machine_logic: command.machine_logic as SceneDocument["machine_logic"] };
          if (command.kind === "input_action.add") current = { ...current, input_actions: [...(current.input_actions ?? []), command.input_action as NonNullable<SceneDocument["input_actions"]>[number]] };
        }
        if (!draft.routeId) {
          const point = synced.nodes[`sketch:${id}`]; delete synced.nodes[`sketch:${id}`];
          if (point) synced.nodes[`decision:${result.routeId}:state:${draft.source!.state}:0`] = point;
        }
      }
      delete synced.checks?.[id];
    }
    return { commands, synced, issue: "" };
  } catch (error) {
    return { commands: [], synced: layout, issue: error instanceof Error ? error.message : String(error) };
  }
}
