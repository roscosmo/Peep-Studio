import type { SceneDocument, StateAction } from "./types";
import { ActionDraftSelect } from "./actionDraft";
export const worldActionNames: Record<string, string> = {
  "world.set": "Set world property", "world.add": "Add to world property",
  "world.copy": "Copy world property", "world.subtract": "Subtract world property",
  "world.min": "Limit property maximum", "world.max": "Limit property minimum",
};
type Reference = { reference_id: string; semantic?: string; target: { value_type: string; property_id?: string }; writer?: { id: string } };
export function WorldActionFields({ scene, action, owner, disabled, onChange }: {
  scene: SceneDocument; action: StateAction; owner?: string; disabled: boolean; onChange: (action: StateAction) => void;
}) {
  const references = (scene.machine_logic?.world_references ?? []) as Reference[];
  const compatible = (r: Reference) => r.semantic !== "facing" && (action.kind === "world.set" || r.target.value_type === "int32");
  const target = references.find(r => r.reference_id === action.reference_ref);
  const name = (r: Reference) => r.target.property_id || r.reference_id.replaceAll("_", " ");
  return <fieldset disabled={disabled}>
    <label>Property<ActionDraftSelect aria-label="World property" value={action.reference_ref} onChange={e => {
      const next = references.find(r => r.reference_id === e.target.value)!;
      onChange({ ...action, reference_ref: next.reference_id, ...(action.kind === "world.set" ? { value: next.target.value_type === "bool" ? false : 0 } : {}) });
    }}>{references.filter(r => compatible(r) && (r.writer?.id === owner || r.reference_id === action.reference_ref)).map(r => <option key={r.reference_id} value={r.reference_id}>{name(r)}</option>)}</ActionDraftSelect></label>
    {action.kind === "world.copy" || action.kind === "world.subtract"
      ? <label>Source<ActionDraftSelect aria-label="Source property" value={action.source_ref} onChange={e => onChange({ ...action, source_ref: e.target.value })}>{references.filter(r => r.target.value_type === "int32").map(r => <option key={r.reference_id} value={r.reference_id}>{name(r)}</option>)}</ActionDraftSelect></label>
      : target?.target.value_type === "bool"
        ? <label><input type="checkbox" checked={action.value === true} onChange={e => onChange({ ...action, value: e.target.checked })} />Value</label>
        : <label>Value<input type="number" step={1} value={Number(action.value ?? 0)} onChange={e => { if (e.target.value && Number.isInteger(Number(e.target.value))) onChange({ ...action, value: Number(e.target.value) }); }} /></label>}
    {target && <small>Binding: {target.reference_id}</small>}
  </fieldset>;
}
