import { useState } from "react";
import { AuthoredRecord } from "./DungeonExplorer";
import { addSharedEvent, addSharedRoute, addSharedState, type SharedDefinition } from "./sharedBehavior";
import type { SceneDocument } from "./types";
import type { SceneSelection } from "./SceneInspection";
export function SharedBehaviorInspector({ scene, definition, selection, onSelect, disabled, onApply, instanceId }: {
  scene: SceneDocument; definition: SharedDefinition; selection: SceneSelection; onSelect: (s: SceneSelection) => void;
  disabled: boolean; onApply: (next: SharedDefinition) => Promise<boolean>; instanceId?: string;
}) {
  const [stateId, setState] = useState(""); const [eventId, setEvent] = useState("");
  const route = selection.kind === "machineRoute" ? definition.machine_logic.routes.find(r => r.route_id === selection.id) : undefined;
  const state = selection.kind === "state" ? definition.states.find(s => s.state_id === selection.id) : undefined;
  const instances = scene.machine_logic?.instance_behaviors?.instances.filter(i => i.behavior_ref === definition.behavior_id && (!instanceId || i.instance_id === instanceId));
  return <section className="inspector-section"><h3>Shared definition · {definition.behavior_id}</h3>
    <p>One definition; independent State and property values for each instance. Changes here affect all its instances in this Scene.</p>
    {state && <label>State name<input key={`${state.state_id}:${state.display_name}`} defaultValue={state.display_name} disabled={disabled} onBlur={e => {
      if (e.target.value.trim() && e.target.value !== state.display_name) void onApply({ ...definition, states: definition.states.map(s => s.state_id === state.state_id ? { ...s, display_name: e.target.value } : s) });
    }} /></label>}
    {definition.machine_logic.machines.map(m => <button key={m.machine_id} disabled={disabled} onClick={() => void onApply(addSharedState(definition, m.machine_id))}>Add State to {m.display_name}</button>)}
    <h4>Declared events</h4>
    {definition.machine_logic.events.map(event => <label key={event.event_id}>{event.event_id}<input key={event.display_name} defaultValue={event.display_name} disabled={disabled} onBlur={e => {
      if (e.target.value.trim() && e.target.value !== event.display_name) void onApply({ ...definition, machine_logic: { ...definition.machine_logic, events: definition.machine_logic.events.map(item => item.event_id === event.event_id ? { ...item, display_name: e.target.value } : item) } });
    }} /></label>)}
    <button disabled={disabled} onClick={() => void onApply(addSharedEvent(definition))}>Add event</button>
    <h4>Add transition</h4><select value={stateId} onChange={e => setState(e.target.value)}><option value="">Choose State…</option>{definition.states.map(s => <option key={s.state_id} value={s.state_id}>{s.display_name}</option>)}</select>
    <select value={eventId} onChange={e => setEvent(e.target.value)}><option value="">Choose event…</option>{definition.machine_logic.events.map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}</select>
    <button disabled={disabled || !stateId || !eventId} onClick={() => void onApply(addSharedRoute(definition, stateId, eventId))}>Add empty transition</button>
    <small>No destination or actions are added automatically.</small>
    <h4>Ordered transitions</h4>{definition.machine_logic.routes.map((r, index) => <button key={r.route_id} onClick={() => onSelect({ kind: "machineRoute", id: r.route_id })}>{index + 1}. {r.route_id}</button>)}
    {route && <><h4>{route.route_id}</h4><AuthoredRecord value={route} /></>}
    <details><summary>Instance bindings</summary><AuthoredRecord value={instances} /></details>
    <details><summary>Local properties and collision queries</summary><AuthoredRecord value={{ properties: definition.properties, collision_queries: definition.collision_queries }} /></details>
  </section>;
}
