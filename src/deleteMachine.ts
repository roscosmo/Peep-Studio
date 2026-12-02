import type { SceneDocument } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import { mapSetup } from "./mapSetup";

export function deleteMachineEdit(scene: SceneDocument, layout: SceneLayout, id: string) {
  const source = scene.machine_logic;
  const machine = source?.machines.find(m => m.machine_id === id);
  if (!source || !machine) throw new Error("Select the machine to delete.");
  if (source.machines.length === 1) throw new Error("The backend cannot yet keep this Scene's map and object bindings without at least one machine. Nothing was deleted. Safe removal of the last machine needs a public backend operation.");
  if (machine.states.includes(scene.entry_state ?? "")) throw new Error("This machine owns the Scene's entry State. Choose another Scene entry before deleting it. Nothing was deleted.");
  const owned = source.world_references?.filter(r => (r.writer as {kind?: string; id?: string})?.kind === "machine" && (r.writer as {id?: string}).id === id) ?? [];
  if (owned.length) throw new Error(`This machine still controls ${owned.map(r => r.reference_id).join(", ")}. Reassign those properties before deleting it. Nothing was deleted.`);
  const logic = structuredClone(source);
  logic.machines = logic.machines.filter(m => m.machine_id !== id);
  logic.routes = logic.routes.filter(r => r.machine_ref !== id);
  logic.input_receivers = Object.fromEntries(Object.entries(logic.input_receivers).filter(([, owner]) => owner !== id));
  logic.timer_receivers = Object.fromEntries(Object.entries(logic.timer_receivers).filter(([, owner]) => owner !== id));
  if (logic.layout) delete logic.layout[id];
  if (logic.scene_activated?.machine_ref === id) delete logic.scene_activated;
  if (logic.time_reconcile?.machine_ref === id) delete logic.time_reconcile;
  if (logic.execution_scopes) for (const scope of [logic.execution_scopes.gameplay, logic.execution_scopes.menu]) scope.machines = scope.machines.filter(ref => ref !== id);
  const nextLayout = { ...layout, ...(source.map_scene && !layout.mapAttachment ? { mapAttachment: mapSetup(scene) } : {}) };
  return { layout: nextLayout, commands: [
    { kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: logic },
    ...machine.states.map(state_id => ({ kind: "state.delete", scene_id: scene.scene_id, state_id })),
  ] };
}
