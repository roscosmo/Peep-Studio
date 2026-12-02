import type { ProjectDocument } from "./types";
import { mapAttachmentPending } from "../electron/mapAttachmentStatus";
import type { StudioLayout } from "../electron/studioLayout";

export function authoringProblems(document: ProjectDocument | null | undefined, layout: StudioLayout | undefined) {
  return Object.entries(layout?.scenes ?? {}).flatMap(([sceneId, sceneLayout]) => {
    const scene = document?.scenes?.find(item => item.scene_id === sceneId);
    const definitions = sceneLayout.sharedDraft?.value.behaviors as Array<{ behavior_id: string }> | undefined;
    const sharedProblems = sceneLayout.sharedDraft ? [{ sceneId, id: `behavior-events:${definitions?.[0]?.behavior_id ?? ""}`, label: `${scene?.display_name ?? sceneId}: Behavior events and connections`, problem: sceneLayout.sharedDraft.problem ?? "Complete the behavior events and connections." }] : [];
    if (sceneLayout.worldDraft) sharedProblems.push({ sceneId, id: "map-setup", label: `${scene?.display_name ?? sceneId}: Objects and map`, problem: sceneLayout.worldDraft.problem ?? "Some objects need artwork or a controlling machine before Run." });
    else if (mapAttachmentPending(sceneLayout.mapAttachment, scene?.machine_logic?.map_scene)) sharedProblems.push({ sceneId, id: "map-setup", label: `${scene?.display_name ?? sceneId}: Map`, problem: "The map is attached and saved. Run needs a Scene machine; add one in States, then save to synchronize the runtime binding." });
    if (sceneLayout.spatialDraft) sharedProblems.push({ sceneId, id: "scene-components", label: `${scene?.display_name ?? sceneId}: Scene components`, problem: sceneLayout.spatialDraft.problem ?? "Complete the Scene component bindings." });
    if (sceneLayout.menuDraft) sharedProblems.push({ sceneId, id: "menu-component", label: `${scene?.display_name ?? sceneId}: Menu component`, problem: sceneLayout.menuDraft.problem ?? "Complete the menu pages, controls and choice bindings." });
    return [...sharedProblems, ...(sceneLayout.scopeDraft ? [{ sceneId, id: "menu-setup", label: `${scene?.display_name ?? sceneId}: Gameplay and menu`, problem: sceneLayout.scopeDraft.problem ?? "Assign gameplay/menu members and complete the menu connections." }] : []), ...Object.entries(sceneLayout.triggers ?? {}).filter(([, draft]) => draft.pending).map(([id, draft]) => ({ sceneId, id,
      label: `${scene?.display_name ?? sceneId}: ${draft.name || "New trigger"}`, problem: draft.problem ?? "Configure this trigger." })), ...Object.entries(sceneLayout.checks ?? {}).map(([id, draft]) => {
      const route = scene?.machine_logic?.routes.find(item => item.route_id === draft.routeId);
      const input = scene?.input_actions?.find(item => item.action_id === route?.event_ref);
      const states = route?.from_states.map(id => scene?.states?.find(state => state.state_id === id)?.display_name ?? id).join(", ");
      const label = route ? `${states} → ${input?.logical_source ?? route.event_ref} → Transition actions` : draft.chart.display_name;
      return { sceneId, id, label: `${scene?.display_name ?? sceneId}: ${label}`, problem: draft.problem ?? "Pending validation. Save the project to check this edit." };
    })];
  });
}

export function AuthoringProblems({ document, layout, onLocate }: { document: ProjectDocument | null | undefined; layout: StudioLayout | undefined; onLocate: (sceneId: string, id: string) => void }) {
  const problems = authoringProblems(document, layout);
  if (!problems.length) return null;
  return <details className="inspector-section"><summary>Run / build blocked · {problems.length} item{problems.length === 1 ? "" : "s"}</summary>
    {problems.map(item => <div key={`${item.sceneId}:${item.id}`}><button type="button" className="button secondary" onClick={() => onLocate(item.sceneId, item.id)}>{item.label}</button><p>{item.problem}</p></div>)}
  </details>;
}
