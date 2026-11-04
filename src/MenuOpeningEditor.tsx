import { useState } from "react";
import type { SceneDocument } from "./types";
import { canSetMenuOpening, createMenuOpening, menuOpeningHandlers, withMenuOpening } from "./graphicalMenu";
import { menuInputLabel } from "./menuComponent";

export function MenuOpeningEditor({ scene, menuId, disabled, onApply, onLocate }: {
  scene: SceneDocument; menuId: string; disabled: boolean; onApply: (commands: Record<string, unknown>[]) => Promise<boolean>; onLocate?: (id?: string) => void;
}) {
  const [expanded, setExpanded] = useState(false), [machine, setMachine] = useState(""), [state, setState] = useState(""), [input, setInput] = useState(""), [handler, setHandler] = useState("");
  const [error, setError] = useState("");
  const openings = menuOpeningHandlers(scene, menuId), logic = scene.machine_logic;
  const label = (route: NonNullable<typeof logic>["routes"][number]) => `${logic?.machines.find(m => m.machine_id === route.machine_ref)?.display_name ?? route.machine_ref} / ${route.from_states.map(id => scene.states?.find(s => s.state_id === id)?.display_name ?? id).join(", ")} / ${scene.input_actions?.find(i => i.action_id === route.event_ref) ? menuInputLabel(scene.input_actions.find(i => i.action_id === route.event_ref)!) : route.event_ref}`;
  return <div className="menu-opening-links"><span>Opened by </span>{openings.map(({ route, nodeId }) => <button key={`${route.route_id}:${nodeId}`} onClick={() => onLocate?.(route.route_id)}>{label(route)}</button>)}
    {!openings.length && <strong>Not connected</strong>}<button onClick={() => setExpanded(!expanded)}>{expanded ? "Close connection tools" : "Connect Open Menu action"}</button>
    {expanded && <fieldset disabled={disabled}><legend>Gameplay handler → Open menu</legend>
      <label>Existing empty/open handler<select value={handler} onChange={e => setHandler(e.target.value)}><option value="">Create a handler…</option>{logic?.routes.filter(r => canSetMenuOpening(scene, r)).map(r => <option key={r.route_id} value={r.route_id}>{label(r)}</option>)}</select></label>
      {!handler && <><label>Machine<select value={machine} onChange={e => { setMachine(e.target.value); setState(""); }}><option value="">Choose machine…</option>{logic?.machines.filter(m => !scene.menu_component?.scope?.machines.includes(m.machine_id)).map(m => <option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}</select></label>
        <label>State<select value={state} onChange={e => setState(e.target.value)}><option value="">Choose State…</option>{logic?.machines.find(m => m.machine_id === machine)?.states.map(id => <option key={id} value={id}>{scene.states?.find(s => s.state_id === id)?.display_name ?? id}</option>)}</select></label>
        <label>Input<select value={input} onChange={e => setInput(e.target.value)}><option value="">Choose input…</option>{scene.input_actions?.map(i => <option key={i.action_id} value={i.action_id}>{menuInputLabel(i)}</option>)}</select></label></>}
      <button onClick={() => onLocate?.()}>Create or edit gameplay inputs in States</button>
      <button onClick={async () => { setError(""); try {
        const existing = logic?.routes.find(r => r.route_id === handler);
        const result = existing ? { route: existing, commands: [{ kind: existing.response ? "scene.response.set" : "scene.machines.set", scene_id: scene.scene_id,
          ...(existing.response ? { route: withMenuOpening(scene, existing, menuId) } : { machine_logic: { ...logic, routes: logic!.routes.map(r => r.route_id === handler ? withMenuOpening(scene, r, menuId) : r) } }) }] }
          : createMenuOpening(scene, menuId, machine, state, input);
        if (await onApply(result.commands)) { setExpanded(false); onLocate?.(result.route.route_id); }
      } catch (e) { setError(e instanceof Error ? e.message : String(e)); } }}>Add Open Menu action</button>
      <small>Opening stays in this State. Other State handlers, including restart, remain independent.</small>
      {error && <p role="alert">{error}</p>}
    </fieldset>}
  </div>;
}
