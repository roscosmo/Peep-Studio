import { useState } from "react";
import { BehaviorEventFields } from "./BehaviorEventFields";
import { SharedRuleFields } from "./SharedRuleFields";
import { EventResponseInspector } from "./EventResponseView";
import { sharedScene } from "./sharedBehavior";
import { WorkspaceErrorBoundary } from "./WorkspaceErrorBoundary";
import { AuthoredRecord } from "./DungeonExplorer";
import { addSharedEvent, addSharedRoute, addSharedState, type SharedDefinition } from "./sharedBehavior";
import type { ProjectDocument, SceneDocument, SceneMachineLogic } from "./types";
import type { AuthoringCapability } from "./worldAuthoring";
import { SharedInstanceFields, sharedV3Editing } from "./SharedInstanceFields";
import type { SceneSelection } from "./SceneInspection";
export function SharedBehaviorInspector(props: Parameters<typeof SharedBehaviorInspectorContent>[0]) {
  return <WorkspaceErrorBoundary resetKey={props.definition}><SharedBehaviorInspectorContent {...props} /></WorkspaceErrorBoundary>;
}
function SharedBehaviorInspectorContent({ scene, definition, selection, onSelect, disabled, onApply, instanceId, document, capability, onApplyLogic }: {
  document?: ProjectDocument; capability?: AuthoringCapability; onApplyLogic: (logic: SceneMachineLogic) => Promise<boolean>;
  scene: SceneDocument; definition: SharedDefinition; selection: SceneSelection; onSelect: (s: SceneSelection) => void;
  disabled: boolean; onApply: (next: SharedDefinition) => Promise<boolean>; instanceId?: string;
}) {
  const [stateId, setState] = useState(""); const [eventId, setEvent] = useState("");
  const route = selection.kind === "machineRoute" ? definition.machine_logic.routes.find(r => r.route_id === selection.id) : undefined;
  const state = selection.kind === "state" ? definition.states.find(s => s.state_id === selection.id) : undefined;
  const instances = scene.machine_logic?.instance_behaviors?.instances.filter(i => i.behavior_ref === definition.behavior_id && (!instanceId || i.instance_id === instanceId));
  if (route?.response) return <><SharedInstanceFields scene={scene} definition={definition} document={document} instanceId={instanceId} capability={capability} disabled={disabled} onApply={onApplyLogic} />
    <EventResponseInspector scene={sharedScene(scene, definition, instanceId)} route={route} selection={selection} onSelect={onSelect} /></>;
  return <section className="inspector-section"><h3>Shared definition · {definition.behavior_id}</h3>
    <p>One definition; independent State and property values for each instance. Changes here affect all its instances in this Scene.</p>
    <SharedInstanceFields scene={scene} definition={definition} document={document} instanceId={instanceId} capability={capability} disabled={disabled} onApply={onApplyLogic} />
    {state && <label>State name<input key={`${state.state_id}:${state.display_name}`} defaultValue={state.display_name} disabled={disabled} onBlur={e => {
      if (e.target.value.trim() && e.target.value !== state.display_name) void onApply({ ...definition, states: definition.states.map(s => s.state_id === state.state_id ? { ...s, display_name: e.target.value } : s) });
    }} /></label>}
    {definition.machine_logic.machines.map(m => <button key={m.machine_id} disabled={disabled} onClick={() => void onApply(addSharedState(definition, m.machine_id))}>Add State to {m.display_name}</button>)}
    <h4>Declared events</h4>
    <BehaviorEventFields definition={definition} capability={capability} disabled={disabled} routeId={route?.route_id} onChange={onApply} />
    {definition.machine_logic.events.map(event => <label key={event.event_id}>{event.event_id}<input key={event.display_name} defaultValue={event.display_name} disabled={disabled} onBlur={e => {
      if (e.target.value.trim() && e.target.value !== event.display_name) void onApply({ ...definition, machine_logic: { ...definition.machine_logic, events: definition.machine_logic.events.map(item => item.event_id === event.event_id ? { ...item, display_name: e.target.value } : item) } });
    }} /></label>)}
    <button disabled={disabled} onClick={() => void onApply(addSharedEvent(definition))}>Add event</button>
    <h4>Add transition</h4><select value={stateId} onChange={e => setState(e.target.value)}><option value="">Choose State…</option>{definition.states.map(s => <option key={s.state_id} value={s.state_id}>{s.display_name}</option>)}</select>
    <select value={eventId} onChange={e => setEvent(e.target.value)}><option value="">Choose event…</option>{definition.machine_logic.events.filter(e => !definition.interface?.outputs.includes(e.event_id)).map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}</select>
    <button disabled={disabled || !stateId || !eventId} onClick={() => void onApply(addSharedRoute(definition, stateId, eventId))}>Add empty transition</button>
    <small>No destination or actions are added automatically.</small>
    <h4>Ordered transitions</h4>{definition.machine_logic.routes.map((r, index) => <button key={r.route_id} onClick={() => onSelect({ kind: "machineRoute", id: r.route_id })}>{index + 1}. {r.route_id}</button>)}
    {route && <SharedRuleFields definition={definition} route={route} disabled={disabled || !sharedV3Editing(capability)} onChange={onApply} />}
    {route && <><h4>{route.route_id}</h4>{(route.guards ?? []).map((guard, index) => {
      const g = guard as unknown as Record<string, unknown>;
      if (g.kind !== "adjacency.compare") return null;
      const queries = (definition.adjacency_queries ?? []) as Array<Record<string, unknown>>;
      const query = queries.find(q => q.query_id === g.query_ref);
      const advertised = capability?.adjacency_queries as { guard?: string; semantics?: string } | undefined;
      const canEdit = !disabled && sharedV3Editing(capability) && advertised?.guard === "adjacency.compare" && advertised.semantics === "one_cardinal_cell";
      const change = (next: Record<string, unknown>) => void onApply({ ...definition, machine_logic: { ...definition.machine_logic, routes: definition.machine_logic.routes.map(r => r.route_id === route.route_id ? { ...r, guards: (r.guards ?? []).map((item, n) => n === index ? next as unknown as typeof guard : item) } : r) } });
      return <fieldset key={index}><legend>Self beside Target?</legend>
        <select aria-label="Adjacency query" disabled={!canEdit} value={String(g.query_ref)} onChange={e => change({ ...g, query_ref: e.target.value })}>{queries.map(q => <option key={String(q.query_id)} value={String(q.query_id)}>{String(q.query_id)}</option>)}</select>
        <select aria-label="Adjacency required result" disabled={!canEdit} value={String(g.operator === "eq" ? g.value : !g.value)} onChange={e => change({ ...g, operator: "eq", value: e.target.value === "true" })}><option value="true">Yes — adjacent</option><option value="false">No — not adjacent</option></select>
        <p>One cardinal cell ({String(query?.cell_width)} × {String(query?.cell_height)}). Diagonals and overlap do not match. Offscreen targets still count.</p>
      </fieldset>;
    })}<AuthoredRecord value={route} /></>}
    <details><summary>Instance bindings</summary><AuthoredRecord value={instances} /></details>
    <details><summary>Local properties and spatial queries</summary><AuthoredRecord value={{ properties: definition.properties, collision_queries: definition.collision_queries, adjacency_queries: definition.adjacency_queries }} /></details>
  </section>;
}
