import type { SceneDocument, StateAction } from "./types";
import { ActionDraftSelect } from "./actionDraft";
import { destinationLabel, entityLabel } from "./spatialAuthoring";
export function SpatialActionFields({ scene, action, disabled, onChange }: { scene: SceneDocument; action: StateAction; disabled: boolean; onChange: (a: StateAction) => void }) {
  const facing = scene.machine_logic?.world_references?.filter(r => r.semantic === "facing") ?? [];
  const actors = (scene.machine_logic?.map_scene?.occupancy ?? []) as Array<{ entity_ref: string }>;
  return <fieldset disabled={disabled}>
    {action.kind === "destination.move" ? <><label>Checked destination<ActionDraftSelect aria-label="Destination" value={action.destination_ref} onChange={e => onChange({ ...action, destination_ref: e.target.value })}>{scene.machine_logic?.destinations?.map(d => <option key={d.destination_id} value={d.destination_id}>{destinationLabel(scene, d.destination_id)}</option>)}</ActionDraftSelect></label><small>The same destination must pass a Clear check earlier on this path. Configure its object and cell in Scene components.</small></>
      : <>{action.kind === "interact_ahead" && <label>Object<ActionDraftSelect aria-label="Object" value={action.entity_ref} onChange={e => onChange({ ...action, entity_ref: e.target.value, facing_ref: "" })}>{actors.map(a => <option key={a.entity_ref} value={a.entity_ref}>{entityLabel(scene, a.entity_ref)}</option>)}</ActionDraftSelect></label>}
        <label>Facing binding<ActionDraftSelect aria-label="Facing" value={action.kind === "facing.set" ? action.reference_ref : action.facing_ref} onChange={e => onChange({ ...action, [action.kind === "facing.set" ? "reference_ref" : "facing_ref"]: e.target.value })}>{facing.map(r => <option key={String(r.reference_id)} value={String(r.reference_id)}>{entityLabel(scene, String((r.target as { owner_id: string }).owner_id))} · Facing</option>)}</ActionDraftSelect></label>
        {action.kind === "facing.set" && <label>Direction<ActionDraftSelect aria-label="Direction" value={action.direction} onChange={e => onChange({ ...action, direction: e.target.value })}>{["up", "down", "left", "right"].map(d => <option key={d} value={d}>{d[0].toUpperCase() + d.slice(1)}</option>)}</ActionDraftSelect></label>}
        {action.kind === "interact_ahead" && <small>Queries the declared interaction targets. Approach and eligibility are independent of visibility and collision. No eligible target: no action, unless an explicit no-target event is authored.</small>}
      </>}
  </fieldset>;
}
