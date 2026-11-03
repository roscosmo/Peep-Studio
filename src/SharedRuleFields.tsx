import type { SharedDefinition } from "./sharedBehavior";
import type { SceneMachineRoute } from "./types";
import { describeWorldAction } from "./logicDescriptions";
export function SharedRuleFields({ definition, route, disabled, onChange }: { definition: SharedDefinition; route: SceneMachineRoute; disabled: boolean; onChange: (d: SharedDefinition) => Promise<boolean> }) {
  const properties = (definition.properties ?? []) as Array<{ name: string; value_type: string; writable: boolean; semantic?: string }>;
  const change = (next: SceneMachineRoute) => void onChange({ ...definition, machine_logic: { ...definition.machine_logic, routes: definition.machine_logic.routes.map(r => r.route_id === route.route_id ? next : r) } });
  return <fieldset disabled={disabled}><legend>Response rule</legend>
    <label>Received input<select value={route.event_ref} onChange={e => change({ ...route, event_ref: e.target.value })}>{definition.machine_logic.events.filter(e => !definition.interface?.outputs.includes(e.event_id)).map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}</select></label>
    <div>While in State:{definition.states.map(s => <label key={s.state_id}><input type="checkbox" checked={route.from_states.includes(s.state_id)} onChange={e => change({ ...route, from_states: e.target.checked ? [...route.from_states, s.state_id] : route.from_states.filter(id => id !== s.state_id) })} />{s.display_name}</label>)}</div>
    <label>Then<select value={route.target_state ?? ""} onChange={e => { const { target_state, ...rest } = route; change(e.target.value ? { ...rest, target_state: e.target.value } : rest); }}><option value="">Stay in current State (no re-entry)</option>{definition.states.map(s => <option key={s.state_id} value={s.state_id}>{s.display_name}</option>)}</select></label>
    {(route.guards ?? []).map((guard, i) => { const g = guard as unknown as Record<string, unknown>; if (g.kind !== "collision.compare") return null;
      return <label key={i}>Cell {String(g.query_ref)}<select value={String(g.operator === "eq" ? g.value : !g.value)} onChange={e => change({ ...route, guards: (route.guards ?? []).map((item, n) => n === i ? { ...item, operator: "eq", value: e.target.value === "true" } : item) })}><option value="false">Clear</option><option value="true">Blocked</option></select></label>;
    })}
    {(route.actions ?? []).map((action, i) => {
      const a = action as typeof action & { property_ref?: string };
      if (!["property.set", "property.add", "facing.set"].includes(a.kind)) return null;
      const property = properties.find(p => p.name === a.property_ref);
      const update = (next: typeof action) => change({ ...route, actions: route.actions!.map((item, n) => n === i ? next : item) });
      return <fieldset key={i}><legend>{i + 1}. {a.kind === "facing.set" ? "Set facing" : describeWorldAction(a) ?? a.kind}</legend>
        <label>Property<select value={a.property_ref ?? ""} onChange={e => update({ ...a, property_ref: e.target.value } as typeof action)}>{properties.filter(p => p.writable && (a.kind !== "facing.set" || p.semantic === "facing")).map(p => <option key={p.name} value={p.name}>{p.name}</option>)}</select></label>
        {a.kind === "facing.set" ? <label>Direction<select value={a.direction} onChange={e => update({ ...a, direction: e.target.value })}>{["up", "down", "left", "right"].map(d => <option key={d} value={d}>{d}</option>)}</select></label>
          : property?.value_type === "bool" ? <label><input type="checkbox" checked={a.value === true} onChange={e => update({ ...a, value: e.target.checked })} />Value</label>
          : <label>Value<input key={String(a.value)} type="number" defaultValue={Number(a.value ?? 0)} onBlur={e => { if (e.target.value && Number.isInteger(Number(e.target.value)) && Number(e.target.value) !== a.value) update({ ...a, value: Number(e.target.value) }); }} /></label>}
      </fieldset>;
    })}
    <small>These are alternative responses to one received event. Conditions and action order are preserved.</small>
  </fieldset>;
}
