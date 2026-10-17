import { useEffect, useState } from "react";
import { machineEventName, machineInputLabel, stateMachineRoutes, type CardPresentation, type NewMachineTrigger } from "./machineMap";
import type { SceneSelection } from "./SceneInspection";
import type { InputAction, SceneDocument } from "./types";

export function CardPresentationField({ value, onChange }: { value: CardPresentation; onChange: (value: CardPresentation) => void }) {
  return <fieldset><legend>Card presentation</legend>
    <label><input aria-label="Show input controls" type="checkbox" checked={value === "inputs"}
      onChange={event => onChange(event.target.checked ? "inputs" : "basic")} />Inputs</label>
    <small>Studio-only view preference. Exposes controls before wiring; does not change input ownership or game logic.</small>
  </fieldset>;
}

export function MachineStateInspector({ scene, stateId, presentation, onPresentation, onSelect, inputs, eventKinds,
  triggerRequest, disabled, canAddInput, canAddRoute, onCreate, onRename }: {
  onRename?: (name: string) => Promise<boolean>;
  scene: SceneDocument; stateId: string; presentation: CardPresentation; onPresentation: (value: CardPresentation) => void;
  onSelect: (selection: SceneSelection) => void; inputs: string[]; eventKinds: Array<NonNullable<InputAction["event_kind"]>>;
  triggerRequest?: { stateId: string; source?: string; serial: number } | null;
  disabled: boolean; canAddInput: boolean; canAddRoute: boolean;
  onCreate: (trigger: NewMachineTrigger, assignReceiver: boolean) => Promise<boolean>;
}) {
  const logic = scene.machine_logic!;
  const machine = logic.machines.find(item => item.states.includes(stateId));
  const stateName = scene.states?.find(state => state.state_id === stateId)?.display_name ?? stateId;
  const [name, setName] = useState(stateName);
  useEffect(() => setName(stateName), [stateName, stateId]);
  const [mode, setMode] = useState<"event" | "timer" | "input">("event");
  const [eventId, setEventId] = useState("");
  const [source, setSource] = useState(inputs[0] ?? "");
  const [eventKind, setEventKind] = useState<NonNullable<InputAction["event_kind"]>>(eventKinds[0] ?? "press");
  const [assignReceiver, setAssignReceiver] = useState(false);
  useEffect(() => {
    setMode(triggerRequest?.source ? "input" : "event");
    setSource(triggerRequest?.source ?? inputs[0] ?? ""); setEventId(""); setAssignReceiver(false);
  }, [stateId, triggerRequest]);
  useEffect(() => setAssignReceiver(false), [source, eventKind]);
  if (!machine) return null;
  const routes = stateMachineRoutes(scene, stateId);
  const existing = scene.input_actions?.find(action => action.logical_source === source && (action.event_kind ?? "press") === eventKind);
  const otherOwner = existing && logic.input_receivers[existing.action_id] !== machine.machine_id;
  const timerIds = (scene.event_bindings ?? []).filter(binding => logic.timer_receivers[binding.binding_id] === machine.machine_id).map(binding => binding.binding_id);
  const eventOptions = (mode === "timer" ? timerIds : [
    ...logic.events.map(event => event.event_id),
    ...(scene.input_actions ?? []).filter(action => logic.input_receivers[action.action_id] === machine.machine_id).map(action => action.action_id),
  ]).filter(id => !routes.some(route => route.event_ref === id));
  const duplicate = mode === "input" && existing && routes.some(route => route.event_ref === existing.action_id);
  return <section className="machine-state-inspector inspector-section">
    <h3>{scene.states?.find(state => state.state_id === stateId)?.display_name ?? stateId}</h3>
    <p>State in {machine.display_name}. Selection does not change the emulator.</p>
    {onRename && <form onSubmit={event => { event.preventDefault(); if (name.trim() && !disabled) void onRename(name.trim()); }}>
      <label>Name<input aria-label="State name" maxLength={96} value={name} disabled={disabled} onChange={event => setName(event.target.value)} /></label>
      <button className="button secondary" disabled={disabled || !name.trim() || name.trim() === stateName}>Rename State</button>
    </form>}
    <CardPresentationField value={presentation} onChange={onPresentation} />
    <h4>Configured triggers</h4>
    {routes.length === 0 && <p>No triggers yet.</p>}
    {routes.map(route => <button className="button secondary" key={route.route_id} onClick={() => onSelect({ kind: "machineRoute", id: route.route_id })}>{machineEventName(scene, route.event_ref)}{route.from_states.length > 1 ? " · shared across States" : ""}</button>)}
    <fieldset disabled={disabled || !canAddRoute}><legend>Add trigger</legend>
      <label>Source<select aria-label="New trigger source" value={mode} onChange={event => { setMode(event.target.value as typeof mode); setEventId(""); }}>
        <option value="event">Existing event</option><option value="timer">Timer / schedule</option><option value="input">Physical input</option>
      </select></label>
      {mode !== "input" ? <label>{mode === "timer" ? "Timer / schedule" : "Event"}<select aria-label="New trigger event" value={eventId} onChange={event => setEventId(event.target.value)}>
        <option value="">Choose event…</option>{eventOptions.map(id => <option key={id} value={id}>{machineEventName(scene, id)}</option>)}
      </select></label> : <>
        <label>Input<select aria-label="New trigger input" value={source} onChange={event => setSource(event.target.value)}>
          {inputs.map(input => <option key={input} value={input}>{machineInputLabel(input)}</option>)}
        </select></label>
        <label>Event<select aria-label="New trigger input event" value={eventKind} onChange={event => setEventKind(event.target.value as typeof eventKind)}>
          {eventKinds.map(kind => <option key={kind}>{kind}</option>)}
        </select></label>
        {otherOwner && <p role="alert">This input is assigned to another machine. Change its receiver in the Scene inspector first.</p>}
        {!existing && <label><input aria-label="Assign input receiver" type="checkbox" checked={assignReceiver} disabled={!canAddInput}
          onChange={event => setAssignReceiver(event.target.checked)} />Create this input and assign it to {machine.display_name}</label>}
        {duplicate && <p>This trigger already exists. Select it above to edit its actions and destination.</p>}
      </>}
      {mode === "timer" && <><small>Uses an existing timer assigned to this machine. Adding an exit does not start or duplicate the timer.</small>
        <button className="button secondary" type="button" onClick={() => onSelect({ kind: "scene" })}>Configure Scene timers</button></>}
      <button className="button primary" disabled={mode !== "input" ? !eventOptions.includes(eventId) : !inputs.includes(source) || !eventKinds.includes(eventKind) || !!otherOwner || !!duplicate || (!existing && (!canAddInput || !assignReceiver))}
        onClick={() => void onCreate(mode !== "input" ? { eventId } : { source, eventKind }, assignReceiver)}>Add trigger</button>
      <small>Adds this trigger with no State change. Configure its checks, transition actions and destination in the existing route inspector.</small>
    </fieldset>
  </section>;
}
