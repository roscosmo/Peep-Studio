import type { CanonicalCapabilities, SceneDocument } from "./types";

export function canEditCollision(capability?: CanonicalCapabilities["collision_queries"]) {
  return capability?.host_editing === true && capability.guard_kind === "collision.compare"
    && capability.commands.includes("scene.flowcharts.set") && capability.comparisons.includes("eq") && capability.comparisons.includes("ne");
}
export function collisionQueryLabel(scene: SceneDocument, id: string) {
  const query = scene.machine_logic?.collision_queries?.find(q => q.query_id === id);
  if (!query) return `${id || "Choose query…"} (unresolved)`;
  const actor = scene.objects?.find(o => o.object_id === query.entity_ref)?.display_name || query.entity_ref;
  return `${actor} · ${query.direction} · Include actors: ${query.include_actors ? "Yes" : "No"}`;
}
export function CollisionCondition({ scene, value, disabled, onChange, onRemove }: {
  scene: SceneDocument; value: Record<string, unknown>; disabled: boolean;
  onChange: (next: Record<string, unknown>) => void; onRemove: () => void;
}) {
  const known = (value.operator === "eq" || value.operator === "ne") && typeof value.value === "boolean";
  const blocked = value.operator === "eq" ? value.value : !value.value;
  return <fieldset><legend>Cell collision</legend>
    <label>Actor / direction<select aria-label="Collision query" disabled={disabled} value={String(value.query_ref ?? "")} onChange={e => onChange({ ...value, query_ref: e.target.value })}>
      <option value="">Choose query…</option>
      {!!value.query_ref && !scene.machine_logic?.collision_queries?.some(q => q.query_id === value.query_ref) && <option value={String(value.query_ref)}>{String(value.query_ref)} (unresolved)</option>}
      {scene.machine_logic?.collision_queries?.map(q => <option key={q.query_id} value={q.query_id}>{collisionQueryLabel(scene, q.query_id)}</option>)}
    </select></label>
    <label>Required result<select aria-label="Cell result" disabled={disabled} value={known ? String(blocked) : ""} onChange={e => onChange({ ...value, operator: "eq", value: e.target.value === "true" })}>
      {!known && <option value="">Unsupported comparison (preserved)</option>}<option value="true">Blocked</option><option value="false">Clear</option>
    </select></label>
    <small>Map edges are blocked. Evaluation errors stop the operation; they do not mean clear.</small>
    <button disabled={disabled} onClick={onRemove}>Remove collision condition</button>
  </fieldset>;
}
