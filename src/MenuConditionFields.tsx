import type { ProjectDocument, SceneDocument } from "./types";
import type { MenuCondition, MenuPredicate } from "./menuComponent";
import { presentationVariables } from "./presentationBindings";
import { ActionDraftSelect } from "./actionDraft";

const empty = (): MenuPredicate => ({ machine_ref: "", state_ref: "" });
export function MenuConditionFields({ value, scene, document, onChange, depth = 1 }: {
  value: MenuCondition; scene: SceneDocument; document: ProjectDocument; onChange: (next: MenuCondition) => void; depth?: number;
}) {
  const mode = typeof value === "boolean" ? value ? "always" : "never" : "kind" in value ? "inventory" : "machine_ref" in value ? "state" : "variable_ref" in value ? "variable" : "all" in value ? "all" : "any" in value ? "any" : "not";
  const variables = presentationVariables(document, scene);
  const children = typeof value === "boolean" ? [] : "all" in value ? value.all : "any" in value ? value.any : "not" in value ? [value.not] : [];
  const updateChildren = (items: MenuPredicate[]) => onChange(mode === "all" ? { all: items } : mode === "any" ? { any: items } : { not: items[0] });
  return <div className="menu-condition-fields">
    <select aria-label="Condition type" value={mode} onChange={e => onChange(e.target.value === "always" ? true : e.target.value === "never" ? false
      : e.target.value === "state" ? empty() : e.target.value === "variable" ? { variable_scope: "package", variable_ref: "", operator: "eq", value: false }
      : e.target.value === "inventory" ? { kind: "inventory.compare", item_ref: "", operator: "ge", value: 1 }
      : e.target.value === "not" ? { not: empty() } : e.target.value === "all" ? { all: [empty(), empty()] } : { any: [empty(), empty()] })}>
      {depth === 1 && <><option value="always">Always</option><option value="never">Never</option></>}
      <option value="state">Machine is in State</option><option value="variable">Variable comparison</option>
      <option value="inventory">Inventory item count</option>
      <option value="all" disabled={depth >= 8}>All conditions</option><option value="any" disabled={depth >= 8}>Any condition</option><option value="not" disabled={depth >= 8}>Not</option>
    </select>
    {typeof value !== "boolean" && "kind" in value && <>
      <ActionDraftSelect aria-label="Inventory item" value={value.item_ref} onChange={e => onChange({ ...value, item_ref: e.target.value })}>{document.project?.inventory?.items.map(item => <option key={item.item_id} value={item.item_id}>{item.display_name}</option>)}</ActionDraftSelect>
      <select aria-label="Count comparison" value={value.operator} onChange={e => onChange({ ...value, operator: e.target.value })}>{Object.entries({ ge: "At least", gt: "More than", eq: "Exactly", ne: "Not", le: "At most", lt: "Less than" }).map(([op, label]) => <option key={op} value={op}>{label}</option>)}</select>
      <input aria-label="Item count" type="number" min={0} max={65535} value={value.value} onChange={e => onChange({ ...value, value: Number(e.target.value) })} />
    </>}
    {typeof value !== "boolean" && "machine_ref" in value && <>
      <ActionDraftSelect aria-label="Condition machine" value={value.machine_ref} onChange={e => onChange({ ...value, machine_ref: e.target.value, state_ref: "" })}>{scene.machine_logic?.machines.map(m => <option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}</ActionDraftSelect>
      <ActionDraftSelect aria-label="Condition State" value={value.state_ref} onChange={e => onChange({ ...value, state_ref: e.target.value })}>{scene.machine_logic?.machines.find(m => m.machine_id === value.machine_ref)?.states.map(id => <option key={id} value={id}>{scene.states?.find(s => s.state_id === id)?.display_name ?? id}</option>)}</ActionDraftSelect>
    </>}
    {typeof value !== "boolean" && "variable_ref" in value && <>
      <ActionDraftSelect aria-label="Condition variable" value={`${value.variable_scope}:${value.variable_ref}`} onChange={e => { const v = variables.find(v => `${v.variable_scope}:${v.variable_id}` === e.target.value)!; onChange({ variable_scope: v.variable_scope, variable_ref: v.variable_id, operator: "eq", value: v.value_type === "bool" ? false : 0 }); }}>{variables.map(v => <option key={`${v.variable_scope}:${v.variable_id}`} value={`${v.variable_scope}:${v.variable_id}`}>{v.variable_scope === "package" ? "Project" : "Scene"}: {v.variable_id}</option>)}</ActionDraftSelect>
      <select aria-label="Comparison" value={value.operator} onChange={e => onChange({ ...value, operator: e.target.value })}>{(typeof value.value === "boolean" ? ["eq", "ne"] : ["eq", "ne", "lt", "le", "gt", "ge"]).map(op => <option key={op} value={op}>{{ eq: "Equals", ne: "Does not equal", lt: "Less than", le: "At most", gt: "Greater than", ge: "At least" }[op]}</option>)}</select>
      {typeof value.value === "boolean" ? <label><input type="checkbox" checked={value.value} onChange={e => onChange({ ...value, value: e.target.checked })} />Value</label> : <input aria-label="Comparison value" type="number" value={value.value} onChange={e => { if (e.target.value && Number.isInteger(Number(e.target.value))) onChange({ ...value, value: Number(e.target.value) }); }} />}
    </>}
    {children.map((child, i) => <fieldset key={i}><MenuConditionFields value={child} scene={scene} document={document} depth={depth + 1} onChange={next => updateChildren(children.map((c, n) => n === i ? next as MenuPredicate : c))} />
      {mode !== "not" && <button disabled={children.length <= 2} onClick={() => updateChildren(children.filter((_, n) => n !== i))}>Remove condition</button>}</fieldset>)}
    {children.length > 0 && mode !== "not" && <button disabled={children.length >= 8} onClick={() => updateChildren([...children, empty()])}>Add condition</button>}
  </div>;
}
