import { useEffect, useMemo, useState } from "react";
import { GitBranch, Plus, Save, Trash2 } from "lucide-react";
import { FlowchartActions, WriteOwnership } from "./FlowchartFields";
import { MachineSchedules } from "./MachineSchedules";
import { menuActionKinds } from "./menuAuthoring";
import { EventResponseInspector } from "./EventResponseView";
import { withMenuOpening } from "./graphicalMenu";
import { deleteMachineEdit } from "./deleteMachine";
import { WorkspaceErrorBoundary } from "./WorkspaceErrorBoundary";
import { componentMenuActionKinds, type MenuComponentCapability } from "./menuComponent";
import { incompatibleTimerActions, machineFeatureControls, type MachineFeatureControls } from "./machineFeatures";
import { addSceneActivation, canExitMachineRoute, machineLifetimeControls, type MachineLifetimeControls } from "./machineLifetime";
import type { SceneSelection } from "./SceneInspection";
import type {
  EventBinding,
  SceneDocument,
  SceneMachineDeclaration,
  SceneMachineLogic,
  SceneMachineRoute,
  SceneMachinesCapability,
  StateAction,
  ProjectDocument,
} from "./types";

function stateName(scene: SceneDocument, stateId: string): string {
  return scene.states?.find(state => state.state_id === stateId)?.display_name ?? stateId;
}

function sentEvents(route: SceneMachineRoute): Array<{ machine: string; event: string }> {
  const actions = route.actions ?? route.outcomes?.flatMap(outcome => outcome.actions) ?? [];
  return actions.flatMap(action => action.kind === "send_event" && action.machine_ref && action.event_ref
    ? [{ machine: action.machine_ref, event: action.event_ref }]
    : []);
}

export { MachineMap as SceneMachinesGraph } from "./MachineMapView";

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

export function SceneMachinesInspector(props: Parameters<typeof SceneMachinesInspectorContent>[0]) {
  return <WorkspaceErrorBoundary resetKey={props.scene}><SceneMachinesInspectorContent {...props} /></WorkspaceErrorBoundary>;
}
function SceneMachinesInspectorContent({ scene, document, capability, menuCapability, selection, disabled, onApply, onClear, canCallCharts = false, lifetime = machineLifetimeControls(null), features = machineFeatureControls(), onSelect, onCreateExit, onCreateRestart, onSetPreviewLocalTime }: {
  onCreateRestart?: () => Promise<void>;
  menuCapability?: MenuComponentCapability;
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
  onClear: (machineId: string) => Promise<boolean>;
}) {
  const source = scene.machine_logic!;
  const [draft, setDraft] = useState(source);
  const [bindings, setBindings] = useState(scene.event_bindings ?? []);
  const [previewTime, setPreviewTime] = useState("");
  const [dirty, setDirty] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const timerConflicts = incompatibleTimerActions({ ...scene, machine_logic: draft, event_bindings: bindings });
  useEffect(() => { setDraft(source); setBindings(scene.event_bindings ?? []); setDirty(false); }, [source, scene.event_bindings]);
  const selectedMachine = selection.kind === "machine" ? draft.machines.find(machine => machine.machine_id === selection.id) : undefined;
  useEffect(() => { setDeleteError(""); }, [selectedMachine?.machine_id, source]);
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

  if (selectedRoute?.response) return <EventResponseInspector scene={scene} route={selectedRoute} selection={selection} onSelect={onSelect} disabled={disabled}
    onOpenMenu={menuCapability?.opening?.action_kind === "menu.open" && menuCapability.host_editing ? id => onApply({ ...source, routes: source.routes.map(r => r.route_id === selectedRoute.route_id ? withMenuOpening(scene, r, id) : r) }) : undefined} />;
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
    </> : selectedRoute ? <MachineRouteEditor scene={{ ...scene, event_bindings: bindings }} document={document} capability={capability} menuCapability={menuCapability} features={features} lifetime={lifetime} canCallCharts={canCallCharts} logic={draft} route={selectedRoute} eventOptions={eventOptions}
      disabled={disabled} onSelect={dirty ? undefined : onSelect} onChange={change => updateRoute(selectedRoute.route_id, change)}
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
      {onCreateRestart && <button disabled={disabled || dirty} onClick={() => void onCreateRestart()}>Add Restart Scene destination</button>}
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
      <small>Create events from the States palette.</small>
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
      {selectedMachine && <button className="button secondary" type="button" disabled={disabled || dirty} onClick={async () => {
        setDeleteError("");
        try {
          deleteMachineEdit(scene, { nodes: {}, paths: {} }, selectedMachine.machine_id);
          if (!await onClear(selectedMachine.machine_id)) setDeleteError("The backend rejected this deletion. Nothing was deleted; see the reported dependency in the status message.");
        } catch (error) { setDeleteError(error instanceof Error ? error.message : String(error)); }
      }}><Trash2 size={13} /> Delete {selectedMachine.display_name}</button>}
      {deleteError && <p role="alert">{deleteError}</p>}
      <button className="button primary" type="button" disabled={disabled || !dirty || timerConflicts.length > 0} onClick={() => { if (!timerConflicts.length) void onApply(draft, bindings).then(ok => { if (ok) setDirty(false); }); }}><Save size={13} /> Apply</button>
    </div>
  </section>;
}

function MachineRouteEditor({ scene, document, capability, menuCapability, lifetime, features, canCallCharts, logic, route, eventOptions, disabled, onChange, onDelete, onSelect }: {
  menuCapability?: MenuComponentCapability;
  onSelect?: (selection: SceneSelection) => void;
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
        kinds={[...capability.action_kinds.filter(kind => kind !== "run_flowchart" && !kind.startsWith("menu.")), ...(canCallCharts ? ["run_flowchart"] : [])]} disabled={disabled} limit={8}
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
    {!weighted && <><h4>Checks and actions</h4>
      {(route.actions ?? []).filter(action => action.kind === "run_flowchart").map((action, index) => <button key={index} className="button secondary" type="button"
        disabled={!onSelect} title={!onSelect ? "Apply transition changes before opening its flowchart" : "Open the original flowchart"}
        onClick={() => action.flowchart_ref && onSelect?.({ kind: "flowchart", id: action.flowchart_ref })}>
        Edit flowchart: {logic.flowcharts?.find(chart => chart.flowchart_id === action.flowchart_ref)?.display_name ?? action.flowchart_ref}
      </button>)}<FlowchartActions actions={route.actions ?? []} scene={{ ...scene, machine_logic: logic }} document={document}
      controls={features} ownerId={machine?.machine_id}
      effects={machine ? features.effects : undefined} effectOwner={machine?.machine_id}
      kinds={exiting ? lifetime.exitActionKinds : [...capability.action_kinds.filter(kind => kind !== "run_flowchart" && !kind.startsWith("menu.")), ...(canCallCharts ? ["run_flowchart"] : []), ...menuActionKinds(capability.execution_scopes, route, !!scene.menu_component || (!!menuCapability?.opening && !scene.machine_logic?.execution_scopes)), ...componentMenuActionKinds(menuCapability, scene, route)]} disabled={disabled} limit={exiting ? lifetime.exitActionLimit : 8} onChange={actions => onChange({ actions })} /></>}
  </div>;
}
