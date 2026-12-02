import { useEffect, useState } from "react";
import type { SceneDocument, SceneMachineDeclaration } from "./types";

export function assignUnassignedState(scene: SceneDocument, stateId: string, machineId: string) {
  const machines = scene.machine_logic?.machines ?? [];
  const machine = machines.find(item => item.machine_id === machineId);
  if (!machine || !scene.states?.some(state => state.state_id === stateId)) throw new Error("Choose an existing State and machine.");
  if (machines.some(item => item.states.includes(stateId))) throw new Error("This State already belongs to a machine.");
  return { kind: "scene.machine.set", scene_id: scene.scene_id, machine: { ...machine, states: [...machine.states, stateId] } };
}

export function IncrementalStateTools({ scene, selection, disabled, reversible = false, issues = [], onLocateIssue, onRenameMachine, onApply }: {
  onRenameMachine?: (machine: SceneMachineDeclaration, name: string) => Promise<boolean>;
  issues?: Array<{code: string; path: string; message: string}>;
  onLocateIssue?: (path: string) => void;
  reversible?: boolean;
  scene: SceneDocument; selection: { kind: string; id?: string }; disabled: boolean;
  onApply: (commands: Record<string, unknown>[]) => Promise<boolean>;
}) {
  const [error, setError] = useState("");
  const machines = scene.machine_logic?.machines ?? [];
  const state = selection.kind === "state" ? scene.states?.find(item => item.state_id === selection.id) : undefined;
  const owner = state ? machines.find(machine => machine.states.includes(state.state_id)) : undefined;
  const machine = selection.kind === "machine" ? machines.find(item => item.machine_id === selection.id) : owner;
  const [machineName, setMachineName] = useState(machine?.display_name ?? "");
  useEffect(() => setMachineName(machine?.display_name ?? ""), [machine?.machine_id, machine?.display_name]);
  const apply = async (make: () => Record<string, unknown>[]) => {
    setError(""); try { await onApply(make()); } catch (e) { setError(String(e)); }
  };
  const remove = () => apply(() => [{ kind: "state.delete", scene_id: scene.scene_id, state_id: state!.state_id }]);
  const disconnect = () => apply(() => [{ kind: "state.set_entry", scene_id: scene.scene_id, state_id: null }]);
  const removeMachine = () => {
    if (machine) void apply(() => [{ kind: "scene.machine.remove", scene_id: scene.scene_id, machine_id: machine.machine_id }]);
  };
  useEffect(() => {
    if (disabled || !reversible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !["Delete", "Backspace"].includes(event.key)
        || (event.target instanceof Element && event.target.closest("input,textarea,select,button,[contenteditable='true']"))) return;
      if (!state && selection.kind !== "sceneEntry" && selection.kind !== "machine") return;
      event.preventDefault();
      if (state) void remove(); else if (selection.kind === "machine") removeMachine(); else if (scene.entry_state) void disconnect();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return <section className="inspector-section" aria-label="State and machine authoring">
    {state && <><h3>{state.display_name}</h3>
      <label>Machine<select aria-label="State machine membership" disabled={disabled || !!owner} value={owner?.machine_id ?? ""}
        onChange={event => { const id = event.target.value; if (id) void apply(() => [assignUnassignedState(scene, state.state_id, id)]); }}>
        <option value="">Unassigned</option>{machines.map(item => <option key={item.machine_id} value={item.machine_id}>{item.display_name}</option>)}
      </select></label>
      {!owner && !machines.length && <p>Create a machine using the palette, then assign this State here.</p>}
      <button disabled={disabled || !reversible} onClick={() => void remove()}>Delete State</button>
    </>}
    {machine && <><h3>{machine.display_name}</h3>
      <label>Name<input aria-label="Machine name" value={machineName} maxLength={96} disabled={disabled}
        onChange={event => setMachineName(event.target.value)} onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }}
        onBlur={() => { const name = machineName.trim(); if (name && name !== machine.display_name) void onRenameMachine?.(machine, name); else setMachineName(machine.display_name); }} /></label>
      <label>Machine entry<select aria-label="Machine entry State" value={machine.entry_state ?? ""} disabled={disabled}
        onChange={event => { const id = event.target.value; void apply(() => [{ kind: "scene.machine.set", scene_id: scene.scene_id, machine: { ...machine, entry_state: id || null } }]); }}>
        <option value="">Not connected</option>{machine.states.map(id => <option key={id} value={id}>{scene.states?.find(s => s.state_id === id)?.display_name ?? id}</option>)}
      </select></label>
      <button disabled={disabled} title="Delete this machine and its owned States. Undo restores them. Maps and objects remain." onClick={removeMachine}>Delete machine</button>
    </>}
    <label>Scene entry<select aria-label="Scene entry State" value={scene.entry_state ?? ""} disabled={disabled}
      onChange={event => { const id = event.target.value; void apply(() => [{ kind: "state.set_entry", scene_id: scene.scene_id, state_id: id || null }]); }}>
      <option value="" disabled={!reversible}>Not connected</option>
      {(scene.states ?? []).map(item => <option key={item.state_id} value={item.state_id}>{item.display_name}</option>)}
    </select></label>
    {scene.entry_state && <button disabled={disabled || !reversible} onClick={() => void disconnect()}>Disconnect entry</button>}
    {!reversible && <p>Restart Studio with API117 to enable State deletion and entry disconnection.</p>}
    {!!issues.length && <details><summary>References needing repair · {issues.length}</summary>{issues.map((issue, index) => <div key={index}>
      <button onClick={() => onLocateIssue?.(issue.path)}>{issue.message}</button><small>{issue.path}</small>
    </div>)}</details>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
