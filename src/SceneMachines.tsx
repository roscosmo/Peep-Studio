import { useEffect, useMemo, useState } from "react";
import { GitBranch, Plus, Save, Trash2 } from "lucide-react";
import { FlowchartCanvas } from "./Flowcharts";
import { FlowchartActions, WriteOwnership } from "./FlowchartFields";
import { MachineSchedules } from "./MachineSchedules";
import { incompatibleTimerActions, machineFeatureControls, type MachineFeatureControls } from "./machineFeatures";
import { newFlowchart, nodePosition } from "./flowchartModel";
import { addSceneActivation, canExitMachineRoute, machineLifetimeControls, type MachineLifetimeControls } from "./machineLifetime";
import type { SceneSelection } from "./SceneInspection";
import type {
  EventBinding,
  InputAction,
  PreviewSnapshot,
  SceneDocument,
  SceneMachineDeclaration,
  SceneMachineLogic,
  SceneMachineRoute,
  SceneMachinesCapability,
  StateAction,
  CallableFlowchart,
  ProjectDocument,
} from "./types";

const GROUP_WIDTH = 248;
const GROUP_GAP = 72;
const GROUP_TOP = 118;
const STATE_TOP = 76;
const STATE_STEP = 58;

function stateName(scene: SceneDocument, stateId: string): string {
  return scene.states?.find(state => state.state_id === stateId)?.display_name ?? stateId;
}

function eventName(scene: SceneDocument, logic: SceneMachineLogic, eventId: string): string {
  return logic.events.find(event => event.event_id === eventId)?.display_name
    ?? scene.input_actions?.find(action => action.action_id === eventId)?.logical_source.replace("BUTTON_", "")
    ?? scene.event_bindings?.find(binding => binding.binding_id === eventId)?.event_type.replace("time.", "")
    ?? eventId;
}

function sentEvents(route: SceneMachineRoute): Array<{ machine: string; event: string }> {
  const actions = route.actions ?? route.outcomes?.flatMap(outcome => outcome.actions) ?? [];
  return actions.flatMap(action => action.kind === "send_event" && action.machine_ref && action.event_ref
    ? [{ machine: action.machine_ref, event: action.event_ref }]
    : []);
}

export function SceneMachinesGraph({ scene, document, preview, selection, onSelect, children, canEditCharts = false, chartLimit = 0, onApplyCharts }: {
  document?: ProjectDocument;
  canEditCharts?: boolean; chartLimit?: number;
  onApplyCharts?: (charts: CallableFlowchart[]) => Promise<boolean>;
  children?: import("react").ReactNode;
  scene: SceneDocument;
  preview: PreviewSnapshot | null;
  selection: SceneSelection;
  onSelect: (selection: SceneSelection) => void;
}) {
  const logic = scene.machine_logic;
  if (!logic) return null;
  const ordered = [...logic.machines].sort((left, right) => {
    const lx = logic.layout?.[left.machine_id]?.x ?? logic.machines.indexOf(left) * 350;
    const rx = logic.layout?.[right.machine_id]?.x ?? logic.machines.indexOf(right) * 350;
    return lx - rx;
  });
  const positions = new Map(ordered.map((machine, index) => [machine.machine_id, {
    x: 56 + index * (GROUP_WIDTH + GROUP_GAP), y: GROUP_TOP,
  }]));
  const canvasWidth = Math.max(980, 112 + ordered.length * GROUP_WIDTH + Math.max(0, ordered.length - 1) * GROUP_GAP,
    ...(logic.flowcharts ?? []).flatMap(chart => chart.nodes.map(node => nodePosition(chart, node).x + 310)));
  const maxStates = Math.max(1, ...ordered.map(machine => machine.states.length));
  const chartTop = Math.max(620, ...ordered.map(machine => GROUP_TOP + 170 + machine.states.length * STATE_STEP + logic.routes.filter(route => route.machine_ref === machine.machine_id).length * 55));
  let nextChartY = chartTop;
  const chartPositions = new Map((logic.flowcharts ?? []).map(chart => {
    const y = nextChartY;
    nextChartY += Math.max(220, ...chart.nodes.map(node => nodePosition(chart, node).y + 120)) + 72;
    return [chart.flowchart_id, y];
  }));
  const canvasHeight = Math.max(590, GROUP_TOP + 150 + maxStates * STATE_STEP, nextChartY + 24);
  const active = new Map((preview?.scene.scene_id === scene.scene_id ? preview.machines ?? [] : [])
    .map(machine => [machine.machine_id, machine.state_id]));
  const machineRoutes = logic.routes.filter(route => route.machine_ref !== null);
  const scheduleRoutes = logic.routes.filter(route => route.machine_ref === null);

  return <div className="machine-graph-scroll" onClick={() => onSelect({ kind: "scene" })}>
    {children}
    <div className="machine-graph-canvas" style={{ width: canvasWidth, height: canvasHeight }}>
      <svg className="machine-graph-wires" width={canvasWidth} height={canvasHeight} aria-hidden="true">
        <defs>
          <marker id="machine-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" /></marker>
          <marker id="message-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" /></marker>
        </defs>
        {machineRoutes.flatMap(route => {
          const machine = logic.machines.find(item => item.machine_id === route.machine_ref);
          const position = route.machine_ref ? positions.get(route.machine_ref) : undefined;
          if (!machine || !position) return [];
          const targets = route.outcomes?.flatMap(outcome => outcome.target_state ? [{ target: outcome.target_state, weight: outcome.weight }] : [])
            ?? (route.target_state ? [{ target: route.target_state, weight: undefined }] : []);
          return route.from_states.flatMap(source => targets.map((target, index) => {
            const sourceIndex = machine.states.indexOf(source);
            const targetIndex = machine.states.indexOf(target.target);
            if (sourceIndex < 0 || targetIndex < 0) return null;
            const x = position.x + GROUP_WIDTH - 35;
            const sy = position.y + STATE_TOP + sourceIndex * STATE_STEP + 18;
            const ty = position.y + STATE_TOP + targetIndex * STATE_STEP + 18;
            const bend = x + 20 + Math.abs(targetIndex - sourceIndex) * 8 + index * 5;
            return <path key={`${route.route_id}-${source}-${target.target}-${index}`} className="machine-transition-wire"
              d={`M ${x} ${sy} C ${bend} ${sy}, ${bend} ${ty}, ${x} ${ty}`} markerEnd="url(#machine-arrow)" />;
          }));
        })}
        {machineRoutes.flatMap(route => {
          const source = route.machine_ref ? positions.get(route.machine_ref) : undefined;
          if (!source) return [];
          return sentEvents(route).map((sent, index) => {
            const target = positions.get(sent.machine);
            if (!target) return null;
            const sx = source.x + GROUP_WIDTH / 2;
            const tx = target.x + GROUP_WIDTH / 2;
            const sy = source.y + 34;
            const ty = target.y + 34;
            const lift = 52 + index * 10;
            return <g key={`${route.route_id}-${sent.machine}-${sent.event}-${index}`}>
              <path className="machine-message-wire" d={`M ${sx} ${sy} C ${sx} ${lift}, ${tx} ${lift}, ${tx} ${ty}`} markerEnd="url(#message-arrow)" />
              <text className="machine-wire-label" x={(sx + tx) / 2} y={lift - 4}>{eventName(scene, logic, sent.event)}</text>
            </g>;
          });
        })}
        {scheduleRoutes.flatMap((route, routeIndex) => sentEvents(route).map((sent, index) => {
          const target = positions.get(sent.machine);
          if (!target) return null;
          const sx = 112 + routeIndex * 170;
          const sy = 58;
          const tx = target.x + GROUP_WIDTH / 2;
          const ty = target.y;
          return <path key={`${route.route_id}-${sent.machine}-${index}`} className="machine-schedule-wire"
            d={`M ${sx} ${sy} C ${sx} 88, ${tx} 82, ${tx} ${ty}`} markerEnd="url(#message-arrow)" />;
        }))}
        {logic.routes.flatMap(route => (route.actions ?? route.outcomes?.flatMap(outcome => outcome.actions) ?? []).flatMap((action, index) => {
          if (action.kind !== "run_flowchart" || !action.flowchart_ref) return [];
          const targetY = chartPositions.get(action.flowchart_ref);
          const source = route.machine_ref ? positions.get(route.machine_ref) : { x: 28, y: 22 };
          if (targetY === undefined || !source) return [];
          const sx = source.x + 12; const sy = source.y + 25;
          return <path key={`call-${route.route_id}-${index}`} className="machine-call-wire" d={`M ${sx} ${sy} H ${20 + index * 6} V ${targetY + 20} H 50`}><title>Call / return: {eventName(scene, logic, route.event_ref)}</title></path>;
        }))}
        {(logic.flowcharts ?? []).flatMap(chart => chart.nodes.flatMap(node => node.kind !== "actions" ? [] : node.actions.flatMap((action, index) => {
          if (action.kind !== "send_event" || !action.machine_ref) return [];
          const target = positions.get(action.machine_ref); if (!target) return [];
          const source = nodePosition(chart, node);
          const sx = source.x + 250; const sy = chartPositions.get(chart.flowchart_id)! + source.y + 37;
          const tx = target.x + GROUP_WIDTH; const ty = target.y + 34; const rail = canvasWidth - 12 - index * 6;
          return <path key={`chart-send-${chart.flowchart_id}-${node.node_id}-${index}`} className="machine-message-wire" d={`M ${sx} ${sy} H ${rail} V ${ty} H ${tx}`} markerEnd="url(#message-arrow)"><title>Send {eventName(scene, logic, action.event_ref ?? "")} to {logic.machines.find(machine => machine.machine_id === action.machine_ref)?.display_name}</title></path>;
        })))}
      </svg>

      {scheduleRoutes.map((route, index) => <button key={route.route_id} type="button"
        className={`machine-schedule-node ${selection.kind === "machineRoute" && selection.id === route.route_id ? "selected" : ""}`}
        style={{ left: 28 + index * 170, top: 22 }} onClick={event => { event.stopPropagation(); onSelect({ kind: "machineRoute", id: route.route_id }); }}>
        <span>Scheduled check</span><small>{eventName(scene, logic, route.event_ref)}</small>
      </button>)}
      {logic.scene_activated && <button className="machine-schedule-node machine-activation-node" style={{ left: 28 + scheduleRoutes.length * 170, top: 22 }} type="button"
        title="Runs after restored/default selections, not on shell Resume" onClick={event => {
          event.stopPropagation(); const route = logic.routes.find(item => item.machine_ref === logic.scene_activated!.machine_ref && item.event_ref === logic.scene_activated!.event_ref);
          onSelect(route ? { kind: "machineRoute", id: route.route_id } : { kind: "scene" });
        }}><span>Scene Activated</span><small>{logic.machines.find(machine => machine.machine_id === logic.scene_activated!.machine_ref)?.display_name}</small></button>}

      {ordered.map(machine => {
        const position = positions.get(machine.machine_id)!;
        const routes = machineRoutes.filter(route => route.machine_ref === machine.machine_id);
        return <section key={machine.machine_id}
          className={`machine-group ${selection.kind === "machine" && selection.id === machine.machine_id ? "selected" : ""}`}
          style={{ left: position.x, top: position.y, width: GROUP_WIDTH, minHeight: 132 + machine.states.length * STATE_STEP }}
          onClick={event => { event.stopPropagation(); onSelect({ kind: "machine", id: machine.machine_id }); }}>
          <header><GitBranch size={18} /><span><strong>{machine.display_name}</strong><small>{active.get(machine.machine_id) ? "Running" : "Behavior machine"}</small></span></header>
          <div className="machine-state-stack">
            {machine.states.map(stateId => <button key={stateId} type="button"
              className={`machine-state-node ${active.get(machine.machine_id) === stateId ? "runtime-active" : ""} ${selection.kind === "state" && selection.id === stateId ? "selected" : ""}`}
              onClick={event => { event.stopPropagation(); onSelect({ kind: "state", id: stateId }); }}>
              <span>{stateName(scene, stateId)}</span>{machine.entry_state === stateId && <small>Initial</small>}
            </button>)}
          </div>
          <div className="machine-route-list">
            {routes.map(route => {
              const weighted = route.outcomes !== undefined;
              const remainder = weighted ? 100 - route.outcomes!.reduce((sum, outcome) => sum + outcome.weight, 0) : 0;
              return <button key={route.route_id} type="button"
                className={selection.kind === "machineRoute" && selection.id === route.route_id ? "selected" : ""}
                onClick={event => { event.stopPropagation(); onSelect({ kind: "machineRoute", id: route.route_id }); }}>
                <span>{eventName(scene, logic, route.event_ref)}</span>
                <small>{weighted ? `${route.outcomes!.map(outcome => `${outcome.weight}%`).join(" + ")}${remainder > 0 ? `; otherwise no change` : ""}`
                  : route.target_scene ? `Scene: ${document?.scenes?.find(item => item.scene_id === route.target_scene)?.display_name ?? "Scene exit"}`
                  : route.target_state ? `→ ${stateName(scene, route.target_state)}` : sentEvents(route).length > 0 ? "Sends event" : "No state change"}</small>
              </button>;
            })}
          </div>
        </section>;
      })}
      {(canEditCharts || (logic.flowcharts?.length ?? 0) > 0) && <div className="flowchart-toolbar" style={{ top: chartTop - 48 }}><strong>Flowcharts</strong><button className="icon-button" title="Add flowchart" disabled={!canEditCharts || (logic.flowcharts?.length ?? 0) >= chartLimit} onClick={event => {
        event.stopPropagation(); const chart = newFlowchart();
        void onApplyCharts?.([...(logic.flowcharts ?? []), chart]).then(ok => { if (ok) onSelect({ kind: "flowchart", id: chart.flowchart_id }); });
      }}><Plus size={22} /></button><span className="logic-connection-key"><i className="transition-key" />Transition <i className="send-key" />Send <i className="call-key" />Call / return</span></div>}
      {(logic.flowcharts ?? []).map(chart => <div key={chart.flowchart_id} style={{ position: "absolute", left: 50, top: chartPositions.get(chart.flowchart_id) }}>
        <FlowchartCanvas chart={chart} scene={scene} document={document} selection={selection} preview={preview} onSelect={onSelect} disabled={!canEditCharts}
          onMove={next => { void onApplyCharts?.(logic.flowcharts!.map(item => item.flowchart_id === next.flowchart_id ? next : item)); }} />
      </div>)}
    </div>
  </div>;
}

function generatedId(prefix: string, existing: string[]): string {
  let index = 1;
  while (existing.includes(`${prefix}_${index}`)) index += 1;
  return `${prefix}_${index}`;
}

function ActionRows({ actions, logic, disabled, onChange }: {
  actions: StateAction[]; logic: SceneMachineLogic; disabled: boolean; onChange: (actions: StateAction[]) => void;
}) {
  return <div className="machine-action-list">
    {actions.map((action, index) => <div className="machine-action-row" key={index}>
      {action.kind === "send_event" ? <>
        <span>Send</span>
        <select value={action.machine_ref ?? ""} disabled={disabled} onChange={event => {
          const machine = event.target.value;
          const next = [...actions]; next[index] = { ...action, machine_ref: machine }; onChange(next);
        }}>{logic.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</select>
        <select value={action.event_ref ?? ""} disabled={disabled} onChange={event => {
          const next = [...actions]; next[index] = { ...action, event_ref: event.target.value }; onChange(next);
        }}>{logic.events.map(item => <option key={item.event_id} value={item.event_id}>{item.display_name}</option>)}</select>
      </> : <span>{action.kind.replaceAll("_", " ")}{action.timer_ref ? `: ${action.timer_ref}` : ""}</span>}
      <button className="icon-button danger" type="button" disabled={disabled} title="Delete effect" onClick={() => onChange(actions.filter((_item, i) => i !== index))}><Trash2 size={13} /></button>
    </div>)}
    <button className="button secondary" type="button" disabled={disabled || logic.events.length === 0 || logic.machines.length === 0}
      onClick={() => onChange([...actions, { kind: "send_event", machine_ref: logic.machines[0]!.machine_id, event_ref: logic.events[0]!.event_id }])}>
      <Plus size={13} /> Send event
    </button>
  </div>;
}

export function SceneMachinesInspector({ scene, document, capability, selection, disabled, onApply, onClear, canCallCharts = false, lifetime = machineLifetimeControls(null), features = machineFeatureControls(), onSelect, onCreateExit, onSetPreviewLocalTime }: {
  onSetPreviewLocalTime?: (value: string) => Promise<boolean>;
  features?: MachineFeatureControls;
  lifetime?: MachineLifetimeControls;
  onSelect?: (selection: SceneSelection) => void;
  onCreateExit?: (targetScene: string) => Promise<void>;
  document: ProjectDocument; canCallCharts?: boolean;
  scene: SceneDocument;
  capability: SceneMachinesCapability;
  selection: SceneSelection;
  disabled: boolean;
  onApply: (logic: SceneMachineLogic, bindings?: EventBinding[]) => Promise<boolean>;
  onClear: () => Promise<boolean>;
}) {
  const source = scene.machine_logic!;
  const [draft, setDraft] = useState(source);
  const [bindings, setBindings] = useState(scene.event_bindings ?? []);
  const [previewTime, setPreviewTime] = useState("");
  const [dirty, setDirty] = useState(false);
  const timerConflicts = incompatibleTimerActions({ ...scene, machine_logic: draft, event_bindings: bindings });
  useEffect(() => { setDraft(source); setBindings(scene.event_bindings ?? []); setDirty(false); }, [source, scene.event_bindings]);
  const selectedMachine = selection.kind === "machine" ? draft.machines.find(machine => machine.machine_id === selection.id) : undefined;
  const selectedRoute = selection.kind === "machineRoute" ? draft.routes.find(route => route.route_id === selection.id) : undefined;
  const updateMachine = (machineId: string, change: Partial<SceneMachineDeclaration>) => {
    setDraft(current => ({ ...current, machines: current.machines.map(machine => machine.machine_id === machineId ? { ...machine, ...change } : machine) }));
    setDirty(true);
  };
  const updateRoute = (routeId: string, change: Partial<SceneMachineRoute>) => {
    setDraft(current => ({ ...current, routes: current.routes.map(route => route.route_id === routeId ? { ...route, ...change } : route) }));
    setDirty(true);
  };
  const eventOptions = useMemo(() => [
    ...(scene.input_actions ?? []).map(action => ({ id: action.action_id, name: action.logical_source.replace("BUTTON_", "") })),
    ...bindings.map((binding, i) => ({ id: binding.binding_id, name: `${binding.event_type.replace("time.", "")} ${i + 1}` })),
    ...draft.events.map(event => ({ id: event.event_id, name: event.display_name })),
  ], [draft.events, bindings, scene.input_actions]);

  return <section className="inspector-section machine-inspector">
    <h3><GitBranch size={14} /> Behavior machines</h3>
    <p className="audio-import-warning">{capability.export && capability.export_profile
      ? "Development-restricted export; project readiness required."
      : "Host preview only. The selected backend does not yet support public machine export."}</p>
    <label className="text-field">Random seed<input type="number" min={1} max={4294967295} value={draft.seed} disabled={disabled}
      onChange={event => { setDraft({ ...draft, seed: Number(event.target.value) }); setDirty(true); }} /></label>

    {selectedMachine ? <>
      <h4>{selectedMachine.display_name}</h4>
      <label className="text-field">Name<input value={selectedMachine.display_name} disabled={disabled}
        onChange={event => updateMachine(selectedMachine.machine_id, { display_name: event.target.value })} /></label>
      <label className="select-field">Initial state<select value={selectedMachine.entry_state} disabled={disabled}
        onChange={event => updateMachine(selectedMachine.machine_id, { entry_state: event.target.value })}>
        {selectedMachine.states.map(stateId => <option key={stateId} value={stateId}>{stateName(scene, stateId)}</option>)}
      </select></label>
      {(lifetime.retainState || selectedMachine.retain_state !== undefined) && <label className="toggle-field" title="Remember only this machine's state across scene visits in the current session. Scene variables, timers and animations start fresh; Reset clears retention.">
        <input aria-label="Retain State" type="checkbox" checked={selectedMachine.retain_state ?? false} disabled={disabled || !lifetime.retainState}
          onChange={event => updateMachine(selectedMachine.machine_id, { retain_state: event.target.checked })} /> Retain State
      </label>}
      <dl className="inspector-list"><div><dt>States</dt><dd>{selectedMachine.states.length}</dd></div>
        <div><dt>Owned properties</dt><dd>{selectedMachine.object_writes.reduce((sum, write) => sum + write.properties.length, 0)}</dd></div></dl>
      {(features.sceneInversion || selectedMachine.scene_writes?.includes("inversion")) && <label>Scene inversion ownership
        <input aria-label="Scene inversion ownership" type="checkbox" checked={selectedMachine.scene_writes?.includes("inversion") ?? false}
          disabled={disabled || !features.sceneInversion || draft.machines.some(machine => machine.machine_id !== selectedMachine.machine_id && machine.scene_writes?.includes("inversion"))}
          onChange={event => updateMachine(selectedMachine.machine_id, { scene_writes: event.target.checked
            ? [...(selectedMachine.scene_writes ?? []), "inversion"] : selectedMachine.scene_writes?.filter(property => property !== "inversion") })} />
      </label>}
      <WriteOwnership controls={features} scene={{ ...scene, machine_logic: draft }} document={document} ownerId={selectedMachine.machine_id} value={selectedMachine} disabled={disabled}
        onChange={writes => updateMachine(selectedMachine.machine_id, writes)} />
      {(features.effects || selectedMachine.effect_writes?.length) && <fieldset disabled={disabled || !features.effects}><legend>Effect ownership</legend>{scene.objects?.filter(object => object.kind === "sprite").map((object, i) => {
        const owner = draft.machines.find(machine => machine.machine_id !== selectedMachine.machine_id && machine.effect_writes?.includes(object.object_id));
        const owned = selectedMachine.effect_writes?.includes(object.object_id) ?? false;
        return <label key={object.object_id} title={owner ? `Effects owned by ${owner.display_name}` : undefined}><input aria-label={`Effect ownership ${object.display_name || `Sprite ${i + 1}`}`} type="checkbox" checked={owned} disabled={!!owner} onChange={event => updateMachine(selectedMachine.machine_id, { effect_writes: event.target.checked ? [...(selectedMachine.effect_writes ?? []), object.object_id] : selectedMachine.effect_writes?.filter(id => id !== object.object_id) })} />{object.display_name || `Sprite ${i + 1}`}{owner ? ` (${owner.display_name})` : ""}</label>;
      })}</fieldset>}
    </> : selectedRoute ? <MachineRouteEditor scene={{ ...scene, event_bindings: bindings }} document={document} capability={capability} features={features} lifetime={lifetime} canCallCharts={canCallCharts} logic={draft} route={selectedRoute} eventOptions={eventOptions}
      disabled={disabled} onChange={change => updateRoute(selectedRoute.route_id, change)}
      onDelete={() => { setDraft({ ...draft, routes: draft.routes.filter(route => route.route_id !== selectedRoute.route_id) }); setDirty(true); }} /> : <>
      <h4>Machines</h4>
      <div className="machine-summary-list">{draft.machines.map(machine => <div key={machine.machine_id}><strong>{machine.display_name}</strong><span>{machine.states.length} states</span></div>)}</div>
      {(lifetime.sceneActivated || draft.scene_activated) && <fieldset className="machine-activation-editor"><legend>Scene Activated</legend>
        <label className="toggle-field" title="Runs after restored and initial machine states are established. Shell Resume does not run it again.">
          <input aria-label="Scene Activated" type="checkbox" checked={!!draft.scene_activated} disabled={disabled || !lifetime.sceneActivated || !draft.machines.length || (!draft.scene_activated && (draft.events.length >= capability.maximum_events || draft.routes.length >= capability.maximum_routes))}
            onChange={event => { if (event.target.checked) setDraft(addSceneActivation(draft)); else { const { scene_activated, ...rest } = draft; setDraft(rest); } setDirty(true); }} /> Enabled
        </label>
        {draft.scene_activated && <>
          <label className="select-field">Recipient<select aria-label="Activation recipient" disabled={disabled || !lifetime.sceneActivated} value={draft.scene_activated.machine_ref} onChange={event => { setDraft({ ...draft, scene_activated: { ...draft.scene_activated!, machine_ref: event.target.value } }); setDirty(true); }}>
            {draft.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
          </select></label>
          <label className="select-field">Event<select aria-label="Activation event" disabled={disabled || !lifetime.sceneActivated} value={draft.scene_activated.event_ref} onChange={event => { setDraft({ ...draft, scene_activated: { ...draft.scene_activated!, event_ref: event.target.value } }); setDirty(true); }}>
            {draft.events.map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}
          </select></label>
          {draft.routes.filter(route => route.machine_ref === draft.scene_activated!.machine_ref && route.event_ref === draft.scene_activated!.event_ref).map(route => <button key={route.route_id} className="button secondary" disabled={disabled || !onSelect} onClick={() => onSelect?.({ kind: "machineRoute", id: route.route_id })}>Edit handler</button>)}
        </>}
      </fieldset>}
      {lifetime.sceneExits && onCreateExit && <label className="select-field">New scene exit<select aria-label="New scene exit" value="" disabled={disabled || dirty} onChange={event => { if (event.target.value) void onCreateExit(event.target.value); }}>
        <option value="">Choose destination...</option>{document.scenes?.filter(item => item.scene_id !== scene.scene_id && item.machine_logic).map(item => <option key={item.scene_id} value={item.scene_id}>{item.display_name}</option>)}
      </select></label>}
      <h4>Named events</h4>
      {(features.time || draft.time_reconcile) && <fieldset disabled={disabled || !features.time?.commands.includes("scene.machines.set") || features.time.reconciliation_field !== "time_reconcile"}><legend>Local-time reconciliation</legend>
        <label><input aria-label="Time reconciliation enabled" type="checkbox" checked={!!draft.time_reconcile}
          disabled={!draft.time_reconcile && (!draft.machines.length || !draft.events.length)} onChange={event => {
            if (event.target.checked) setDraft({ ...draft, time_reconcile: { machine_ref: draft.machines[0]!.machine_id, event_ref: draft.events[0]!.event_id } });
            else { const { time_reconcile, ...rest } = draft; setDraft(rest); }
            setDirty(true);
          }} />Check on clock changes and shell resume</label>
        {draft.time_reconcile && <>
          <label>Machine<select aria-label="Reconciliation machine" value={draft.time_reconcile.machine_ref} onChange={event => { setDraft({ ...draft, time_reconcile: { ...draft.time_reconcile!, machine_ref: event.target.value } }); setDirty(true); }}>
            {draft.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
          </select></label>
          <label>Event<select aria-label="Reconciliation event" value={draft.time_reconcile.event_ref} onChange={event => { setDraft({ ...draft, time_reconcile: { ...draft.time_reconcile!, event_ref: event.target.value } }); setDirty(true); }}>
            {draft.events.map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}
          </select></label>
        </>}
        <small>Requires a local-time condition in this Scene. This sends an authored event; fresh-entry checks use Scene activation separately.</small>
      </fieldset>}
      {draft.events.map((event, index) => <div className="machine-event-row" key={event.event_id}>
        <input value={event.display_name} disabled={disabled} aria-label="Event name" onChange={change => {
          const events = [...draft.events]; events[index] = { ...event, display_name: change.target.value }; setDraft({ ...draft, events }); setDirty(true);
        }} />
        <button className="icon-button danger" type="button" disabled={disabled || draft.time_reconcile?.event_ref === event.event_id || draft.scene_activated?.event_ref === event.event_id || draft.routes.some(route => route.event_ref === event.event_id
          || sentEvents(route).some(sent => sent.event === event.event_id)
          || [...(route.actions ?? []), ...(route.outcomes ?? []).flatMap(outcome => outcome.actions)].some(action => action.completion?.event_ref === event.event_id))} title="Delete event" onClick={() => {
            setDraft({ ...draft, events: draft.events.filter(item => item.event_id !== event.event_id) }); setDirty(true);
          }}><Trash2 size={13} /></button>
      </div>)}
      <button className="button secondary" type="button" disabled={disabled || draft.events.length >= capability.maximum_events} onClick={() => {
        const id = generatedId("event", draft.events.map(event => event.event_id));
        setDraft({ ...draft, events: [...draft.events, { event_id: id, display_name: "New event" }] }); setDirty(true);
      }}><Plus size={13} /> Event</button>
      <h4>Input receivers</h4>
      {(scene.input_actions ?? []).map(action => <label className="select-field" key={action.action_id}>{action.logical_source.replace("BUTTON_", "")}
        <select value={draft.input_receivers[action.action_id] ?? ""} disabled={disabled} onChange={event => {
          setDraft({ ...draft, input_receivers: { ...draft.input_receivers, [action.action_id]: event.target.value } }); setDirty(true);
        }}>{draft.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</select></label>)}
      <h4>Schedules</h4>
      <MachineSchedules bindings={bindings} logic={draft} features={features} disabled={disabled} onChange={(nextBindings, logic) => { setBindings(nextBindings); setDraft(logic); setDirty(true); }} />
      {features.calendar && bindings.some(binding => binding.event_type === "time.local_schedule") && <div className="machine-preview-clock">
        <label>Simulated local time<input aria-label="Simulated local time" type="datetime-local" step={1} min="2000-01-01T00:00:00" max="2099-12-31T23:59:59" value={previewTime} disabled={disabled || !onSetPreviewLocalTime} onChange={event => setPreviewTime(event.target.value)} /></label>
        <button className="button secondary" disabled={disabled || !previewTime || !onSetPreviewLocalTime} onClick={() => void onSetPreviewLocalTime?.(previewTime)}>Set simulated time</button>
      </div>}
      <button className="button secondary" type="button" disabled={disabled || draft.routes.length >= capability.maximum_routes || eventOptions.length === 0}
        onClick={() => {
          const machine = draft.machines[0]; if (!machine) return;
          const id = generatedId("route", draft.routes.map(route => route.route_id));
          setDraft({ ...draft, routes: [...draft.routes, { route_id: id, machine_ref: machine.machine_id, event_ref: eventOptions[0]!.id,
            from_states: [machine.entry_state], guards: [], actions: [] }] }); setDirty(true);
        }}><Plus size={13} /> Transition</button>
    </>}

    <div className="machine-inspector-actions">
      {timerConflicts.length > 0 && <div role="alert"><strong>Resolve timer references before applying</strong>{timerConflicts.map((issue, index) => <div key={index}><p>{issue.label}</p>{issue.routeId && onSelect && <button className="button secondary" onClick={() => onSelect({ kind: "machineRoute", id: issue.routeId! })}>Edit transition</button>}</div>)}</div>}
      <button className="button secondary" type="button" disabled={disabled} onClick={() => void onClear()}><Trash2 size={13} /> Remove machines</button>
      <button className="button primary" type="button" disabled={disabled || !dirty || timerConflicts.length > 0} onClick={() => { if (!timerConflicts.length) void onApply(draft, bindings).then(ok => { if (ok) setDirty(false); }); }}><Save size={13} /> Apply</button>
    </div>
  </section>;
}

function MachineRouteEditor({ scene, document, capability, lifetime, features, canCallCharts, logic, route, eventOptions, disabled, onChange, onDelete }: {
  features: MachineFeatureControls;
  lifetime: MachineLifetimeControls;
  document: ProjectDocument; capability: SceneMachinesCapability; canCallCharts: boolean;
  scene: SceneDocument; logic: SceneMachineLogic; route: SceneMachineRoute; eventOptions: Array<{ id: string; name: string }>;
  disabled: boolean; onChange: (change: Partial<SceneMachineRoute>) => void; onDelete: () => void;
}) {
  const machine = route.machine_ref ? logic.machines.find(item => item.machine_id === route.machine_ref) : undefined;
  const states = machine?.states ?? [];
  const weighted = route.outcomes !== undefined;
  const exiting = route.scene_exit_ref !== undefined || route.target_scene !== undefined;
  const canExit = canExitMachineRoute(logic, route, lifetime);
  return <div className="machine-route-editor">
    <div className="variable-row-heading"><strong>Transition</strong><button className="icon-button danger" type="button" disabled={disabled} onClick={onDelete}><Trash2 size={13} /></button></div>
    <label className="select-field">Machine<select value={route.machine_ref ?? "__scene__"} disabled={disabled} onChange={event => {
      const ref = event.target.value === "__scene__" ? null : event.target.value;
      const nextMachine = ref ? logic.machines.find(item => item.machine_id === ref) : undefined;
      onChange({ machine_ref: ref, from_states: nextMachine ? [nextMachine.entry_state] : [], target_state: undefined, outcomes: undefined, target_scene: undefined, scene_exit_ref: undefined, actions: [] });
    }}><option value="__scene__">Scene schedule</option>{logic.machines.map(item => <option key={item.machine_id} value={item.machine_id}>{item.display_name}</option>)}</select></label>
    <label className="select-field">Event<select value={route.event_ref} disabled={disabled} onChange={event => onChange({ event_ref: event.target.value })}>
      {eventOptions.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
    </select></label>
    {machine && <fieldset className="machine-state-checks"><legend>When in</legend>{states.map(stateId => <label key={stateId}>
      <input type="checkbox" checked={route.from_states.includes(stateId)} disabled={disabled} onChange={event => onChange({
        from_states: event.target.checked ? [...route.from_states, stateId] : route.from_states.filter(item => item !== stateId),
      })} /> {stateName(scene, stateId)}</label>)}</fieldset>}
    {machine && !exiting && <label className="toggle-field"><input type="checkbox" checked={weighted} disabled={disabled} onChange={event => {
      if (event.target.checked) onChange({ outcomes: [{ weight: 50, actions: [], target_state: states[0] }], actions: undefined, target_state: undefined });
      else onChange({ outcomes: undefined, actions: [], target_state: undefined });
    }} /> Weighted outcomes</label>}
    {weighted ? <>{route.outcomes!.map((outcome, index) => <div className="machine-outcome-row" key={index}>
      <label>Chance<input type="number" min={1} max={100} value={outcome.weight} disabled={disabled} onChange={event => {
        const outcomes = [...route.outcomes!]; outcomes[index] = { ...outcome, weight: Number(event.target.value) }; onChange({ outcomes });
      }} /></label>
      <label>Then<select value={outcome.target_state ?? ""} disabled={disabled} onChange={event => {
        const outcomes = [...route.outcomes!]; outcomes[index] = { ...outcome, target_state: event.target.value || undefined }; onChange({ outcomes });
      }}><option value="">No state change</option>{states.map(stateId => <option key={stateId} value={stateId}>{stateName(scene, stateId)}</option>)}</select></label>
      <FlowchartActions actions={outcome.actions} scene={{ ...scene, machine_logic: logic }} document={document}
        controls={features} ownerId={machine?.machine_id}
        effects={machine ? features.effects : undefined} effectOwner={machine?.machine_id}
        kinds={[...capability.action_kinds.filter(kind => kind !== "run_flowchart"), ...(canCallCharts ? ["run_flowchart"] : [])]} disabled={disabled} limit={8}
        onChange={actions => { const outcomes = [...route.outcomes!]; outcomes[index] = { ...outcome, actions }; onChange({ outcomes }); }} />
    </div>)}<p className="field-help">Otherwise: no change ({Math.max(0, 100 - route.outcomes!.reduce((sum, item) => sum + item.weight, 0))}%)</p></>
      : machine && <label className="select-field">Then<select aria-label="Transition destination" value={route.scene_exit_ref ? `exit:${route.scene_exit_ref}` : route.target_scene ? `scene:${route.target_scene}` : route.target_state ? `state:${route.target_state}` : ""} disabled={disabled} onChange={event => {
        const value = event.target.value;
        const exit = scene.scene_exits?.find(item => `exit:${item.scene_exit_id}` === value);
        onChange(exit ? { target_state: undefined, target_scene: exit.target_scene, scene_exit_ref: exit.scene_exit_id }
          : { target_state: value.startsWith("state:") ? value.slice(6) : undefined, target_scene: value.startsWith("scene:") ? value.slice(6) : undefined, scene_exit_ref: undefined });
      }}><option value="">Stay in current state</option>{states.map(stateId => <option key={stateId} value={`state:${stateId}`}>{stateName(scene, stateId)}</option>)}
        {(scene.scene_exits ?? []).map(exit => <option key={exit.scene_exit_id} value={`exit:${exit.scene_exit_id}`} disabled={!canExit}>Scene: {document.scenes?.find(item => item.scene_id === exit.target_scene)?.display_name ?? exit.display_name}</option>)}
        {route.target_scene && !route.scene_exit_ref && <option value={`scene:${route.target_scene}`} disabled={!canExit}>Scene: {document.scenes?.find(item => item.scene_id === route.target_scene)?.display_name ?? route.target_scene}</option>}
      </select></label>}
    {!weighted && <><h4>Effects</h4><FlowchartActions actions={route.actions ?? []} scene={{ ...scene, machine_logic: logic }} document={document}
      controls={features} ownerId={machine?.machine_id}
      effects={machine ? features.effects : undefined} effectOwner={machine?.machine_id}
      kinds={exiting ? lifetime.exitActionKinds : [...capability.action_kinds.filter(kind => kind !== "run_flowchart"), ...(canCallCharts ? ["run_flowchart"] : [])]} disabled={disabled} limit={exiting ? lifetime.exitActionLimit : 8} onChange={actions => onChange({ actions })} /></>}
  </div>;
}
