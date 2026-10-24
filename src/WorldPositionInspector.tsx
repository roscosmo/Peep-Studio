import { useState } from "react";
import type { ProjectDocument, SceneDocument } from "./types";
import { mapOwners, setWorldPosition, type WorldPositionBinding } from "./worldAuthoring";

export function WorldPositionInspector({ document, scene, objectId, disabled, onApply }: { document: ProjectDocument; scene: SceneDocument; objectId: string; disabled: boolean;
  onApply: (commands: Record<string, unknown>[]) => Promise<void> }) {
  const [error, setError] = useState("");
  const binding = scene.machine_logic?.world_positions?.find(item => item.object_ref === objectId);
  const entities = (document.map_assets ?? []).flatMap(map => mapOwners(map).filter(owner => owner.id.startsWith("object:")).map(owner => ({ key: JSON.stringify([map.asset_id, owner.id]), asset: map.asset_id, owner: owner.id, label: `${map.source_path} / ${owner.name} (${owner.id})` })));
  const update = async (next: WorldPositionBinding | null) => { setError(""); try { await onApply([setWorldPosition(scene, objectId, next)]); } catch (error) { setError(String(error)); } };
  return <section className="inspector-section"><h3>World position</h3>
    <label>Entity<select disabled={disabled} value={binding ? JSON.stringify([binding.asset_id, binding.entity_ref]) : ""} onChange={event => {
      const entity = entities.find(item => item.key === event.target.value);
      void update(entity ? { object_ref: objectId, asset_id: entity.asset, entity_ref: entity.owner, offset_x: binding?.offset_x ?? 0, offset_y: binding?.offset_y ?? 0 } : null);
    }}><option value="">Screen-relative (no binding)</option>{entities.map(entity => <option key={entity.key} value={entity.key}>{entity.label}</option>)}</select></label>
    {binding && (["offset_x", "offset_y"] as const).map(axis => <label key={axis}>{axis === "offset_x" ? "Horizontal offset" : "Vertical offset"}<input key={binding[axis]} type="number" step={1} disabled={disabled} defaultValue={binding[axis]}
      onBlur={event => { if (event.target.value !== "" && Number.isInteger(Number(event.target.value)) && Number(event.target.value) !== binding[axis]) void update({ ...binding, [axis]: Number(event.target.value) }); }} /></label>)}
    <small>Position = entity − camera + offset. Binding owns both axes; the backend checks conflicting writers and State overrides. This does not add collision or behavior.</small>
    {error && <p role="alert">{error}</p>}
  </section>;
}
