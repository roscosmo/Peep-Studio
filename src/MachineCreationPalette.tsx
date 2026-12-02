import { useState } from "react";
import { Boxes, CalendarClock, Network } from "lucide-react";
import type { TriggerSketch } from "../electron/studioLayout";
import { triggerNames } from "./triggerSketch";
import { SceneToolIcon } from "./SceneInspection";
import type { SceneMachineDeclaration } from "./types";

export function MachineCreationPalette({ machines, selectedMachine, disabled, canAddMachine, onMachine, onState, onPlaceMachine, onPlaceState, stateSelected = false, machineSelected = false, hasExecutionScopes = false, canAddCheck = false, canAddAction = false, onAction, actionSelected = false, triggerKinds = [], onTrigger }: {
  onPlaceState?: () => void; stateSelected?: boolean;
  onPlaceMachine?: () => void; machineSelected?: boolean;
  hasExecutionScopes?: boolean;
  triggerKinds?: TriggerSketch["kind"][]; onTrigger?: (kind: TriggerSketch["kind"]) => void;
  onAction?: () => void; actionSelected?: boolean;
  canAddAction?: boolean;
  canAddCheck?: boolean;
  machines: SceneMachineDeclaration[]; selectedMachine?: string; disabled: boolean; canAddMachine: boolean;
  onMachine: (name: string, scope?: "gameplay" | "menu") => Promise<boolean>; onState: (machine: string, name: string) => Promise<boolean>;
}) {
  const [tool, setTool] = useState<"machine" | "state" | null>(null);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [scope, setScope] = useState<"" | "gameplay" | "menu">("");
  const canSubmit = !disabled && !!name.trim() && (tool === "machine" ? canAddMachine && (!hasExecutionScopes || !!scope) : machines.some(machine => machine.machine_id === owner));
  const choose = (value: "machine" | "state") => { setTool(value); setName(""); setScope(""); setOwner(selectedMachine ?? machines[0]?.machine_id ?? ""); };
  return <div className="machine-creation-palette">
    <div className="scene-flow-tool-palette" role="toolbar" aria-label="Machine authoring tools">
      {triggerKinds.map(kind => <button key={kind} type="button" title={`Place ${triggerNames[kind]}`} aria-label={`Place ${triggerNames[kind]}`} disabled={disabled} draggable={!disabled}
        onClick={() => onTrigger?.(kind)} onDragStart={event => { event.dataTransfer.setData("application/x-peep-trigger", kind); event.dataTransfer.effectAllowed = "copy"; }}>
        {kind === "event" ? <Network size={24} /> : kind === "time.local_schedule" ? <CalendarClock size={24} /> : <SceneToolIcon name={kind === "time.scene_elapsed" ? "sceneTimer" : "stateTimer"} className="graph-panel-button-icon" />}
      </button>)}
      <button type="button" title="Action: drag onto a transition, or select then click the line." aria-label="Action palette tool" aria-pressed={actionSelected} onClick={onAction} disabled={disabled || !canAddAction}
        draggable={!disabled && canAddAction} onDragStart={event => { event.dataTransfer.setData("application/x-peep-action", "variable"); event.dataTransfer.effectAllowed = "copy"; }}>
        <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><polygon points="13,1 25,12 13,23 1,12" fill="#e7eeea" stroke="#759ac5" strokeWidth="2" /></svg>
      </button>
      <button type="button" title="New machine: select, then click the canvas" aria-label="New machine" aria-pressed={machineSelected} disabled={disabled || !canAddMachine}
        draggable={!!onPlaceMachine && !disabled && canAddMachine} onDragStart={event => event.dataTransfer.setData("application/x-peep-machine", "machine")}
        onClick={() => onPlaceMachine ? onPlaceMachine() : choose("machine")}><Boxes size={24} /></button>
      <button type="button" title="Add state" aria-label="Add state" aria-pressed={stateSelected} disabled={disabled || !machines.length} onClick={() => onPlaceState ? onPlaceState() : choose("state")}><SceneToolIcon name="newState" className="graph-panel-button-icon" /></button>
      <button type="button" title="Drag a check onto empty canvas, then connect and edit it. Temporary artwork." aria-label="Conditional check palette tool" disabled={disabled || !canAddCheck}
        draggable={!disabled && canAddCheck} onDragStart={event => { event.dataTransfer.setData("application/x-peep-check", "check"); event.dataTransfer.effectAllowed = "copy"; }}>
        <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><polygon points="7,2 19,2 25,12 19,22 7,22 1,12" fill="#dbeaff" stroke="#759ac5" strokeWidth="2" /></svg>
      </button>
    </div>
    {tool && <form className="scene-flow-tool-popover" onSubmit={event => {
      event.preventDefault(); if (!canSubmit) return;
      void (tool === "machine" ? onMachine(name, scope || undefined) : onState(owner, name)).then(ok => { if (ok) setTool(null); });
    }}>
      <strong>{tool === "machine" ? "New machine" : "Add State"}</strong>
      {tool === "state" && <label>Machine<select aria-label="New State machine" value={owner} disabled={disabled} onChange={event => setOwner(event.target.value)}>
        {machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
      </select></label>}
      <label>Name<input autoFocus aria-label={tool === "machine" ? "New machine name" : "New State name"} maxLength={96} value={name} disabled={disabled} onChange={event => setName(event.target.value)} /></label>
      {tool === "machine" && hasExecutionScopes && <label>Group<select aria-label="New machine group" value={scope} onChange={event => setScope(event.target.value as "" | "gameplay" | "menu")} disabled={disabled}>
        <option value="">Choose group…</option><option value="gameplay">Gameplay</option><option value="menu">Menu</option>
      </select></label>}
      <button type="submit" disabled={!canSubmit}>Create</button>
      <button type="button" disabled={disabled} onClick={() => setTool(null)}>Cancel</button>
    </form>}
  </div>;
}
