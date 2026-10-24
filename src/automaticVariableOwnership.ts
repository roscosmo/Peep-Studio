import type { SceneDocument, StateAction, CallableFlowchart } from "./types";

// Author declarations with the action, without taking another writer's resources.
// The backend still validates the complete executable result.
export function automaticVariableOwnership(scene: SceneDocument, ownerId: string, actions: StateAction[], chart?: CallableFlowchart): SceneDocument {
  const logic = scene.machine_logic!;
  const charts = chart ? [...(logic.flowcharts ?? []).filter(item => item.flowchart_id !== chart.flowchart_id), chart] : logic.flowcharts ?? [];
  if (!actions.some(action => action.kind === "set_variable" && action.variable_ref))
    return chart ? { ...scene, machine_logic: { ...logic, flowcharts: charts } } : scene;
  const owners = [...logic.machines.map(item => ({ id: item.machine_id, name: item.display_name, chart: false, writes: item.variable_writes })),
    ...charts.map(item => ({ id: item.flowchart_id, name: item.display_name, chart: true, writes: item.variable_writes }))];
  const owner = owners.find(item => item.id === ownerId && item.chart === !!chart);
  if (!owner) throw new Error("The action's owning machine or flowchart no longer exists.");
  const writes = [...owner.writes];
  for (const action of actions) {
    if (action.kind !== "set_variable" || !action.variable_ref) continue;
    const scope = action.variable_scope ?? "scene", variable = String(action.variable_ref);
    const other = owners.find(item => item !== owner && item.writes.some(write => write.scope === scope && write.variable_ref === variable));
    if (other) throw new Error(`${scope === "package" ? "Project" : "Scene"}: ${variable} is already written by ${other.name}. Ownership was not changed.`);
    if (!writes.some(write => write.scope === scope && write.variable_ref === variable)) writes.push({ scope, variable_ref: variable });
  }
  return { ...scene, machine_logic: { ...logic,
    machines: logic.machines.map(item => !chart && item.machine_id === ownerId ? { ...item, variable_writes: writes } : item),
    ...(chart ? { flowcharts: charts.map(item => item.flowchart_id === ownerId ? { ...item, variable_writes: writes } : item) } : {}),
  } };
}
