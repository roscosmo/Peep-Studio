import { useState } from "react";
import { flowVariables } from "./FlowchartFields";
import { variableActionSlots, variableWriter, type VariableActionDraft } from "./machineActionAuthoring";
import type { SceneDocument, ProjectDocument, SceneMachineRoute } from "./types";

export function MachineActionCreator({ scene, document, route, index, disabled, onCreate, onCancel }: {
  scene: SceneDocument; document: ProjectDocument; route: SceneMachineRoute; index: number; disabled: boolean;
  onCreate: (draft: VariableActionDraft) => Promise<boolean>; onCancel: () => void;
}) {
  const variables = flowVariables(scene, document);
  const first = variables[0];
  const [draft, setDraft] = useState<VariableActionDraft>({ scope: first?.variable_scope ?? "scene", variable: first?.variable_id ?? "",
    operation: "assign", value: first?.initial ?? 0, index, assignWriter: false });
  return <MachineActionForm scene={scene} document={document} route={route} draft={draft} disabled={disabled} onChange={setDraft}
    onCreate={() => void onCreate(draft).then(ok => { if (ok) onCancel(); })} onCancel={onCancel} />;
}
export function MachineActionForm({ scene, document, route, draft, disabled, onChange, onCreate, onCancel }: {
  scene: SceneDocument; document: ProjectDocument; route: SceneMachineRoute; draft: VariableActionDraft; disabled: boolean;
  onChange: (draft: VariableActionDraft) => void; onCreate: () => void; onCancel: () => void;
}) {
  const variables = flowVariables(scene, document);
  const variable = variables.find(item => item.variable_scope === draft.scope && item.variable_id === draft.variable);
  const writer = variableWriter(scene, draft.scope, draft.variable);
  const machine = scene.machine_logic!.machines.find(item => item.machine_id === route.machine_ref)!;
  const slots = variableActionSlots(scene, route) ?? 0;
  const validValue = variable?.value_type === "bool" ? typeof draft.value === "boolean" && draft.operation === "assign"
    : typeof draft.value === "number" && Number.isInteger(draft.value) && draft.value >= -2147483648 && draft.value <= 2147483647;
  const owned = writer?.kind === "machine" && writer.id === machine.machine_id;
  const blocked = disabled || !variable || !validValue || (!!writer && !owned) || (!writer && !draft.assignWriter);
  return <div className="machine-action-creator">
    <h4>Add variable action</h4>
    {!variables.length && <p>Create a variable in the Variables workspace first.</p>}
    <label>Variable<select aria-label="Action variable" value={`${draft.scope}:${draft.variable}`} disabled={disabled} onChange={event => {
      const next = variables.find(item => `${item.variable_scope}:${item.variable_id}` === event.target.value)!;
      onChange({ ...draft, scope: next.variable_scope, variable: next.variable_id, value: next.initial, operation: "assign", assignWriter: false });
    }}>{variables.map(item => <option key={`${item.variable_scope}:${item.variable_id}`} value={`${item.variable_scope}:${item.variable_id}`}>{item.variable_scope}: {item.variable_id}</option>)}</select></label>
    <label>Operation<select aria-label="Action operation" value={draft.operation} disabled={disabled} onChange={event => onChange({ ...draft, operation: event.target.value as "assign" | "add" })}>
      <option value="assign">Set</option><option value="add" disabled={variable?.value_type === "bool"}>Add</option>
    </select></label>
    <label>Value{variable?.value_type === "bool" ? <input aria-label="Action Boolean value" type="checkbox" disabled={disabled} checked={draft.value === true} onChange={event => onChange({ ...draft, value: event.target.checked })} />
      : <input aria-label="Action numeric value" type="number" step={1} disabled={disabled} value={typeof draft.value === "number" ? draft.value : 0} onChange={event => onChange({ ...draft, value: Number(event.target.value) })} />}</label>
    <label>Order<select aria-label="Action position" value={draft.index} disabled={disabled} onChange={event => onChange({ ...draft, index: Number(event.target.value) })}>
      {Array.from({ length: slots + 1 }, (_, i) => <option key={i} value={i}>{i < slots ? `Before action ${i + 1}` : "At end of this path segment"}</option>)}
    </select></label>
    {writer ? <p>{owned ? `Writer: ${writer.name}` : `Owned by ${writer.name}. Ownership will not be reassigned.`}</p>
      : variable && <label><input aria-label="Assign variable writer" type="checkbox" disabled={disabled} checked={draft.assignWriter} onChange={event => onChange({ ...draft, assignWriter: event.target.checked })} />Allow {machine.display_name} to write this variable</label>}
    <p>Before a check: runs even if the check rejects. On an outcome: runs only on that path. Shared paths affect every caller.</p>
    <button className="button primary" aria-label="Create variable action" disabled={blocked} onClick={onCreate}>Create action</button>
    <button className="button secondary" disabled={disabled} onClick={onCancel}>Cancel</button>
  </div>;
}
