import type { ReactNode } from "react";
import { logicWorkspaceScene } from "./logicWorkspace";
import { Boxes, ChevronRight, Clock, GitBranch, Network, Variable } from "lucide-react";
import type { SceneSelection } from "./SceneInspection";
import type { EventBinding, PreviewSnapshot, SceneDocument } from "./types";

export function MachineSceneHierarchy({ scene, selection, preview, collapsedIds, onToggle, onLogic,
  onVariables, onObjects, renderTimer, objects, emulatorIcon, onShared }: {
  onShared?: (behavior: string, instance?: string) => void;
  scene: SceneDocument; selection: SceneSelection | null; preview: PreviewSnapshot | null;
  collapsedIds: string[]; onToggle: (id: string) => void;
  onLogic: (selection: SceneSelection) => void; onVariables: () => void; onObjects: () => void;
  renderTimer: (binding: EventBinding, index: number) => ReactNode;
  objects: ReactNode; emulatorIcon: string;
}) {
  const logic = logicWorkspaceScene(scene).machine_logic!;
  const active = new Map((preview?.scene.scene_id === scene.scene_id ? preview.machines ?? [] : [])
    .map(machine => [machine.machine_id, machine.state_id]));
  const timers = (scene.event_bindings ?? []).filter(binding =>
    ["time.scene_elapsed", "time.state_entry_elapsed", "time.local_schedule"].includes(binding.event_type));
  const charts = logic.flowcharts ?? [];
  const branch = (key: string, name: string, count: number, icon: ReactNode, onOpen: () => void, children: ReactNode) => {
    const id = `${scene.scene_id}:${key}`;
    const expanded = !collapsedIds.includes(id);
    return <section className="hierarchy-branch" data-hierarchy-group={key}>
      <div className="hierarchy-branch-row">
        <button className="hierarchy-disclosure-control" type="button" aria-expanded={expanded}
          aria-label={`${expanded ? "Collapse" : "Expand"} ${name}`} title={`${expanded ? "Collapse" : "Expand"} ${name}`}
          onClick={() => onToggle(id)}><ChevronRight className={expanded ? "expanded" : ""} size={14} aria-hidden="true" /></button>
        <button className="hierarchy-branch-select" type="button" onClick={onOpen} onDoubleClick={() => onToggle(id)}>
          {icon}<span><strong>{name}</strong></span><code>{count}</code>
        </button>
      </div>
      {expanded && <div className="hierarchy-nested-branches">{children}</div>}
    </section>;
  };
  const stateIcon = <img className="studio-ui-icon" src="/ui-icons/state.png" alt="" aria-hidden="true" />;
  const openLogic = () => onLogic({ kind: "scene" });
  return <div className="machine-scene-hierarchy">
    {branch("logic", "Logic", logic.machines.length + charts.length, <Network size={24} />, openLogic, <>
      {branch("machines", "Machines", logic.machines.length, stateIcon, openLogic,
        logic.machines.map(machine => {
          const selected = selection?.kind === "machine" && selection.id === machine.machine_id;
          const id = `${scene.scene_id}:machine:${machine.machine_id}`;
          const expanded = !collapsedIds.includes(id);
          return <section className="hierarchy-branch" key={machine.machine_id} data-machine-id={machine.machine_id}>
            <div className="hierarchy-branch-row">
              <button className="hierarchy-disclosure-control" type="button" aria-expanded={expanded}
                aria-label={`${expanded ? "Collapse" : "Expand"} ${machine.display_name}`}
                onClick={() => onToggle(id)}><ChevronRight className={expanded ? "expanded" : ""} size={14} aria-hidden="true" /></button>
              <button className={`hierarchy-branch-select ${selected ? "selected" : ""}`} type="button"
                title={machine.display_name}
                onClick={() => onLogic({ kind: "machine", id: machine.machine_id })} onDoubleClick={() => onToggle(id)}>
                {stateIcon}<span><strong>{machine.display_name}</strong></span><code>{machine.states.length}</code>
              </button>
            </div>
            {expanded && <div className="hierarchy-nested-branches">{machine.states.map(stateId => {
              const state = scene.states?.find(item => item.state_id === stateId);
              if (!state) return null;
              const running = active.get(machine.machine_id) === stateId;
              return <div className="hierarchy-branch-row" key={stateId}>
                <span className="hierarchy-disclosure-spacer" />
                <button className={`hierarchy-branch-select ${selection?.kind === "state" && selection.id === stateId ? "selected" : ""}`}
                  type="button" aria-current={running ? "step" : undefined} title={`${state.display_name}${running ? " - Emulator active" : ""}`}
                  onClick={() => onLogic({ kind: "state", id: stateId })}>
                  <span className="hierarchy-state-icon">{stateIcon}{running && <img className="hierarchy-runtime-indicator" src={emulatorIcon} alt="Emulator active" />}</span>
                  <span><strong>{state.display_name}</strong></span>
                </button>
              </div>;
            })}</div>}
          </section>;
        }))}
      {branch("flowcharts", "Flowcharts", charts.length, <GitBranch size={24} />, openLogic,
        charts.map(chart => <div className="hierarchy-branch-row" key={chart.flowchart_id}>
          <span className="hierarchy-disclosure-spacer" />
          <button className={`hierarchy-branch-select ${selection?.kind === "flowchart" && selection.id === chart.flowchart_id ? "selected" : ""}`}
            title={chart.display_name}
            type="button" onClick={() => onLogic({ kind: "flowchart", id: chart.flowchart_id })}>
            <GitBranch size={24} /><span><strong>{chart.display_name}</strong></span><code>{chart.nodes.length}</code>
          </button>
        </div>))}
      {onShared && branch("shared", "Shared definitions", logic.instance_behaviors?.behaviors.length ?? 0, <Boxes size={24} />, openLogic,
        logic.instance_behaviors?.behaviors.map(def => <div key={String(def.behavior_id)}>
          <button className="hierarchy-branch-select" onClick={() => onShared(String(def.behavior_id))}>{stateIcon}<strong>{(def.machine_logic as SceneDocument["machine_logic"])?.machines[0]?.display_name ?? String(def.behavior_id)}</strong></button>
          {logic.instance_behaviors?.instances.filter(i => i.behavior_ref === def.behavior_id).map(i => <button className="scene-reference-row" key={String(i.instance_id)} onClick={() => onShared(String(def.behavior_id), String(i.instance_id))}>Instance: {String(i.instance_id)}</button>)}
        </div>))}
    </>)}
    {branch("timers", "Timers", timers.length, <Clock size={24} />, openLogic, timers.map(renderTimer))}
    {branch("variables", "Scene Variables", scene.variables?.length ?? 0, <Variable size={24} />, onVariables,
      scene.variables?.map(variable => <button key={variable.variable_id} className="scene-reference-row" type="button" onClick={onVariables}>
        <Variable size={24} /><span><strong>{variable.variable_id}</strong></span>
      </button>))}
    {branch("objects", "Objects", scene.objects?.length ?? 0, <Boxes size={24} />, onObjects, objects)}
  </div>;
}
