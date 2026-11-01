import type { SharedDefinition } from "./sharedBehavior";
import type { AuthoringCapability } from "./worldAuthoring";
import type { StateAction } from "./types";

export function BehaviorEventFields({ definition, capability, disabled, routeId, onChange }: {
  definition: SharedDefinition; capability?: AuthoringCapability; disabled: boolean; routeId?: string;
  onChange: (definition: SharedDefinition) => Promise<boolean>;
}) {
  const supported = (capability?.interfaces as { host_editing?: boolean; output_action?: string } | undefined);
  if (!supported?.host_editing || supported.output_action !== "emit_output") return null;
  const contract = definition.interface;
  const route = definition.machine_logic.routes.find(r => r.route_id === routeId);
  const actions = route?.actions ?? [];
  const changeActions = (next: StateAction[]) => void onChange({ ...definition, machine_logic: { ...definition.machine_logic,
    routes: definition.machine_logic.routes.map(r => r.route_id === routeId ? { ...r, actions: next } : r) } });
  return <section><h4>Behavior inputs and outputs</h4>
    {!contract ? <><p>This definition uses legacy events. Declaring an interface is an explicit edit; existing actions and connections are kept.</p>
      <button disabled={disabled} onClick={() => void onChange({ ...definition, interface: { inputs: [], outputs: [] } })}>Declare inputs / outputs</button></>
      : <>{definition.machine_logic.events.map(event => <label key={event.event_id}>{event.display_name}
        <select disabled={disabled} value={contract.inputs.includes(event.event_id) ? "input" : contract.outputs.includes(event.event_id) ? "output" : "internal"} onChange={e => {
          const next = { ...contract, inputs: contract.inputs.filter(id => id !== event.event_id), outputs: contract.outputs.filter(id => id !== event.event_id) };
          if (e.target.value === "input") next.inputs.push(event.event_id);
          if (e.target.value === "output") next.outputs.push(event.event_id);
          void onChange({ ...definition, interface: next });
        }}><option value="internal">Internal event</option><option value="input">Input · received by this behavior</option><option value="output">Output · emitted to instance connections</option></select>
        <small>{event.event_id}</small></label>)}
      <small>Outputs have no local handlers. An unconnected output does nothing. Each instance has its own connections.</small></>}
    {route && contract && <><h4>Output actions · {route.route_id}</h4>
      {actions.map((action, index) => action.kind === "emit_output" ? <fieldset key={index}><legend>{index + 1}. Emit output</legend>
        <select aria-label="Emitted output" disabled={disabled} value={action.event_ref ?? ""} onChange={e => changeActions(actions.map((a, n) => n === index ? { ...a, event_ref: e.target.value } : a))}>
          <option value="">Choose output…</option>{definition.machine_logic.events.filter(e => contract.outputs.includes(e.event_id)).map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}
        </select><button disabled={disabled} onClick={() => changeActions(actions.filter((_, n) => n !== index))}>Remove output action</button>
        <button disabled={disabled || index === 0} onClick={() => { const next = [...actions]; [next[index-1], next[index]] = [next[index], next[index-1]]; changeActions(next); }}>Earlier</button>
        <button disabled={disabled || index === actions.length-1} onClick={() => { const next = [...actions]; [next[index+1], next[index]] = [next[index], next[index+1]]; changeActions(next); }}>Later</button>
      </fieldset> : action.kind === "send_event" && action.machine_ref === "self" ? <div key={index}>{index + 1}. Legacy send: {action.event_ref}
        <button disabled={disabled || !contract.outputs.includes(action.event_ref ?? "")} onClick={() => changeActions(actions.map((a, n) => {
          if (n !== index) return a; const { machine_ref, ...rest } = a; return { ...rest, kind: "emit_output" };
        }))}>Change this action to emit output</button></div> : null)}
      <button disabled={disabled} onClick={() => changeActions([...actions, { kind: "emit_output", event_ref: "" }])}>Add output action</button>
    </>}
  </section>;
}
