import { useState } from "react";
import { Boxes } from "lucide-react";
import { SceneToolIcon } from "./SceneInspection";
import type { SceneMachineDeclaration } from "./types";

export function MachineCreationPalette({ machines, selectedMachine, disabled, canAddMachine, onMachine, onState }: {
  machines: SceneMachineDeclaration[]; selectedMachine?: string; disabled: boolean; canAddMachine: boolean;
  onMachine: (name: string) => Promise<boolean>; onState: (machine: string, name: string) => Promise<boolean>;
}) {
  const [tool, setTool] = useState<"machine" | "state" | null>(null);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const canSubmit = !disabled && !!name.trim() && (tool === "machine" ? canAddMachine : machines.some(machine => machine.machine_id === owner));
  const choose = (value: "machine" | "state") => { setTool(value); setName(""); setOwner(selectedMachine ?? machines[0]?.machine_id ?? ""); };
  return <div className="machine-creation-palette">
    <div className="scene-flow-tool-palette" role="toolbar" aria-label="Machine authoring tools">
      <button type="button" title="New machine" aria-label="New machine" disabled={disabled || !canAddMachine} onClick={() => choose("machine")}><Boxes size={24} /></button>
      <button type="button" title="Add state" aria-label="Add state" disabled={disabled || !machines.length} onClick={() => choose("state")}><SceneToolIcon name="newState" className="graph-panel-button-icon" /></button>
    </div>
    {tool && <form className="scene-flow-tool-popover" onSubmit={event => {
      event.preventDefault(); if (!canSubmit) return;
      void (tool === "machine" ? onMachine(name) : onState(owner, name)).then(ok => { if (ok) setTool(null); });
    }}>
      <strong>{tool === "machine" ? "New machine" : "Add State"}</strong>
      {tool === "state" && <label>Machine<select aria-label="New State machine" value={owner} disabled={disabled} onChange={event => setOwner(event.target.value)}>
        {machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
      </select></label>}
      <label>Name<input autoFocus aria-label={tool === "machine" ? "New machine name" : "New State name"} maxLength={96} value={name} disabled={disabled} onChange={event => setName(event.target.value)} /></label>
      {tool === "machine" && <small>Includes an initial Start State.</small>}
      <button type="submit" disabled={!canSubmit}>Create</button>
      <button type="button" disabled={disabled} onClick={() => setTool(null)}>Cancel</button>
    </form>}
  </div>;
}
