import { useState } from "react";
import { FlowchartCondition, flowVariables, initialPredicate } from "./FlowchartFields";
import { canInsertCheck, type CheckDraft } from "./machineCheckAuthoring";
import type { ProjectDocument, SceneDocument, SceneMachineRoute } from "./types";

export function MachineCheckCreator({ scene, document, route, disabled, maxDepth, onCreate, initiallyOpen = false, actionIndex = 0, onCancel }: {
  initiallyOpen?: boolean; actionIndex?: number; onCancel?: () => void;
  scene: SceneDocument; document: ProjectDocument; route: SceneMachineRoute; disabled: boolean; maxDepth: number;
  onCreate: (routeId: string, draft: CheckDraft) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const first = flowVariables(scene, document)[0];
  const [draft, setDraft] = useState<CheckDraft>({ name: "New check", whenTrue: route.target_state ?? "", otherwise: "", actionIndex,
    condition: first ? { variable_scope: first.variable_scope, variable_ref: first.variable_id, operator: "eq", value: first.initial } : initialPredicate(scene) });
  if (!canInsertCheck(scene, route)) return null;
  return <div className="machine-check-creator">
    {!open ? <button className="button secondary" disabled={disabled} onClick={() => setOpen(true)}>Insert conditional check</button>
      : <MachineCheckForm scene={scene} document={document} route={route} disabled={disabled} maxDepth={maxDepth} draft={draft} onChange={setDraft}
        onCreate={() => void onCreate(route.route_id, draft).then(ok => { if (ok) { setOpen(false); onCancel?.(); } })} onCancel={() => { setOpen(false); onCancel?.(); }} />}
  </div>;
}

export function MachineCheckForm({ scene, document, route, disabled, maxDepth, draft, onChange, onCreate, onCancel }: {
  scene: SceneDocument; document: ProjectDocument; route: SceneMachineRoute; disabled: boolean; maxDepth: number;
  draft: CheckDraft; onChange: (draft: CheckDraft) => void; onCreate: () => void; onCancel: () => void;
}) {
  const machine = scene.machine_logic!.machines.find(item => item.machine_id === route.machine_ref)!;
  return <>
      <h4>Insert conditional check</h4>
      <p>The input will run this check instead of going directly to its current destination.</p>
      {!!route.actions?.length && <label>Order<select aria-label="Check action position" value={draft.actionIndex ?? 0} disabled={disabled}
        onChange={event => onChange({ ...draft, actionIndex: Number(event.target.value) })}>
        {Array.from({ length: route.actions.length + 1 }, (_, index) => <option key={index} value={index}>{index === route.actions!.length ? "After all actions" : `Before action ${index + 1}`}</option>)}
      </select></label>}
      <label>Name<input aria-label="Check name" maxLength={96} disabled={disabled} value={draft.name} onChange={event => onChange({ ...draft, name: event.target.value })} /></label>
      {!flowVariables(scene, document).length && <p>Create a variable in the Variables workspace to check its value here.</p>}
      <FlowchartCondition scene={scene} document={document} value={draft.condition} maxDepth={maxDepth} disabled={disabled} onChange={condition => onChange({ ...draft, condition })} />
      {(["whenTrue", "otherwise"] as const).map(key => <label className="select-field" key={key}>{key === "whenTrue" ? "When true" : "Otherwise"}
        <select aria-label={`Check ${key} destination`} disabled={disabled} value={draft[key]} onChange={event => onChange({ ...draft, [key]: event.target.value })}>
          {key === "otherwise" && <option value="">No transition (rejected)</option>}
          {machine.states.map(id => <option key={id} value={id}>{scene.states?.find(state => state.state_id === id)?.display_name ?? id}</option>)}
        </select></label>)}
      <small>No transition leaves the current State active and skips later actions. Connecting to the source State is an explicit transition, not rejection. Earlier actions still run.</small>
      <button className="button primary" aria-label="Create check and connections" disabled={disabled || !draft.name.trim()} onClick={onCreate}>Create check and connections</button>
      <button className="button secondary" disabled={disabled} onClick={onCancel}>Cancel</button>
    </>;
}
