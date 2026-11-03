import { eventConnections, selectedEventConnections, groupEventDeliveries, type LogicAddress } from "./eventConnections";
import { useState } from "react";
import type { SceneDocument, SceneMachineLogic } from "./types";
import { instanceLabel } from "./eventRouting";
import type { SceneSelection } from "./SceneInspection";
export { EventRouteOverlay } from "./EventTraceReveal";
export function EventConnectionsInspector({ scene, scope, selection, onNavigate, instanceId, onApply, disabled = true }: {
  disabled?: boolean; onApply?: (logic: SceneMachineLogic) => Promise<boolean>;
  instanceId?: string;
  scene: SceneDocument; scope: string | null; selection: SceneSelection; onNavigate: (target: LogicAddress) => void;
}) {
  const [error, setError] = useState("");
  const links = eventConnections(scene);
  const matches = (address: LogicAddress) => {
    if (address.scope !== scope) return false;
    if (instanceId && address.instanceId && address.instanceId !== instanceId) return false;
    if (selection.kind === "machineRoute" || selection.kind === "flowchart") {
      const routeId = selection.kind === "flowchart" && selection.id.startsWith("route-actions:") ? selection.id.slice("route-actions:".length) : null;
      return address.kind === (routeId ? "machineRoute" : selection.kind) && address.id === (routeId ?? selection.id)
        && (selection.actionIndex === undefined || address.actionIndex === selection.actionIndex)
        && (!selection.nodeId || address.nodeId === selection.nodeId);
    }
    if (selection.kind === "machine" || selection.kind === "state") {
      const logic = scope ? (scene.machine_logic?.instance_behaviors?.behaviors.find(d => d.behavior_id === scope)?.machine_logic as SceneDocument["machine_logic"]) : scene.machine_logic;
      const route = logic?.routes.find(r => address.kind === "machineRoute" && r.route_id === address.id);
      return !!route && (selection.kind === "machine" ? route.machine_ref === selection.id : route.from_states.includes(selection.id));
    }
    return false;
  };
  const relevant = selectedEventConnections(scene, scope, selection, instanceId);
  if (!relevant.length) return null;
  return <section className="inspector-section event-selection-trace" aria-label="Selected event routes">
    <h3>Selected connections</h3><small>Event delivery, not a State transition. Authored links—not live execution.</small>
    {groupEventDeliveries(relevant, selection.kind === "machineRoute" && !selection.nodeId && selection.actionIndex === undefined).map(({ link, alternatives }, index) => {
      const binding = link.destination?.binding;
      const shared = scene.machine_logic!.instance_behaviors;
      const record = binding ? shared?.[binding.kind]?.[binding.index] : undefined;
      const update = async (field: string, value: string) => {
        if (!binding || !shared || !record || !onApply || disabled) return;
        setError("");
        try {
          const records = shared[binding.kind]!.map((b, i) => i === binding.index ? { ...b, [field]: value } : b);
          if (!await onApply({ ...scene.machine_logic!, instance_behaviors: { ...shared, [binding.kind]: records } })) setError("Binding was not saved. Check project diagnostics.");
        } catch (e) { setError(String(e)); }
      };
      const fields = binding?.kind === "bridges" ? ["machine_ref", "event_ref", ...(record && "instance_ref" in record ? ["instance_ref"] : []), "target_event_ref"] : ["machine_ref", "target_event_ref"];
      return <div key={`${scope}:${selection.kind}:${"id" in selection ? selection.id : ""}:${index}`} className="event-trace-route">
        <strong>{link.sourceName ?? link.source.id}{link.source.instanceId ? ` · ${instanceLabel(scene, link.source.instanceId)}` : ""}</strong>
        <div className="event-delivery-arrow" aria-hidden="true">⇢</div>
        <strong>{link.destination?.label ?? link.label}</strong>
        {alternatives.length > 1 && <p>One delivery · {alternatives.length} alternative responses</p>}
        {link.destination?.candidate && <p>Query candidate—not a broadcast or guaranteed recipient.</p>}
        {!!link.checks?.length && <p>Incoming branch requires: {link.checks.join(" OR ")}</p>}
        <div className="flow-inline-tools"><button onClick={() => onNavigate(link.source)}>Go to sender</button><button onClick={() => onNavigate(link.target)}>Go to receiver</button></div>
        <details><summary>Inspect/edit binding</summary>
          <p>Sent address: <code>{link.identity ?? link.label}</code></p>
          {link.menuReceiver && scene.machine_logic?.execution_scopes ? <>
            {(["machine_ref", "event_ref"] as const).map(field => {
              const scopes = scene.machine_logic!.execution_scopes!;
              const address = scopes.menu[link.menuReceiver!]!;
              const options = field === "machine_ref" ? scene.machine_logic!.machines.map(m => ({ id: m.machine_id, name: m.display_name })) : scene.machine_logic!.events.map(e => ({ id: e.event_id, name: e.display_name }));
              return <label key={field}>{field === "machine_ref" ? "Receiver" : "Event"}<select value={address[field]} disabled={disabled || !onApply} onChange={event => {
                setError("");
                void onApply?.({ ...scene.machine_logic!, execution_scopes: { ...scopes, menu: { ...scopes.menu, [link.menuReceiver!]: { ...address, [field]: event.target.value } } } })
                  .then(ok => { if (!ok) setError("Binding was not saved. Check project diagnostics."); }).catch(e => setError(String(e)));
              }}>{options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>;
            })}
          </> : record ? <>
            <pre>{JSON.stringify(record, null, 2)}</pre>
            {fields.map(field => {
              const value = String((record as Record<string, unknown>)[field] ?? "");
              const instance = shared?.instances.find(i => i.instance_id === (record as Record<string, unknown>).instance_ref);
              const local = shared?.behaviors.find(b => b.behavior_id === instance?.behavior_ref)?.machine_logic as SceneMachineLogic | undefined;
              const options = field === "instance_ref" ? shared!.instances.map(i => ({ id: String(i.instance_id), name: instanceLabel(scene, String(i.instance_id)) }))
                : field === "machine_ref" ? scene.machine_logic!.machines.map(m => ({ id: m.machine_id, name: m.display_name }))
                : (field === "target_event_ref" && binding?.kind === "bridges" ? local?.events ?? [] : scene.machine_logic!.events).map(e => ({ id: e.event_id, name: e.display_name }));
              return <label key={field}>{field.replaceAll("_", " ")}<select value={value} disabled={disabled || !onApply || (binding?.kind === "bridges" && "query" in record && field === "target_event_ref")} onChange={e => void update(field, e.target.value)}>
                {!options.some(o => o.id === value) && <option value={value}>{value}</option>}{options.map(o => <option key={o.id} value={o.id}>{o.name} ({o.id})</option>)}
              </select></label>;
            })}
          </> : <button onClick={() => onNavigate(link.source)}>Edit sending action</button>}
        </details>
      </div>;
    })}{error && <p role="alert">{error}</p>}
  </section>;
}
