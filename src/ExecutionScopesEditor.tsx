import type { ExecutionScopes, SceneDocument, ScopeAddress, ScopeMembers } from "./types";

/** Edits only source declarations; the backend validates ownership and placement. */
export function ExecutionScopesEditor({ scene, value, disabled, onChange, onInspect }: {
  scene: SceneDocument; value: ExecutionScopes; disabled: boolean;
  onChange: (value: ExecutionScopes) => void; onInspect?: (machine: string) => void;
}) {
  const logic = scene.machine_logic!;
  const receiver = (label: string, address: ScopeAddress | undefined, update: (next?: ScopeAddress) => void) =>
    <fieldset disabled={disabled}><legend>{label}</legend>
      <label>Machine<select value={address?.machine_ref ?? ""} onChange={event => update(event.target.value ? { machine_ref: event.target.value, event_ref: address?.event_ref ?? "" } : undefined)}>
        <option value="">Unassigned</option>{logic.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
      </select></label>
      {address && <><label>Event<select value={address.event_ref} onChange={event => update({ ...address, event_ref: event.target.value })}>
        <option value="">Choose event…</option>{logic.events.map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}
      </select></label><button type="button" disabled={!onInspect} onClick={() => onInspect?.(address.machine_ref)}>Go to receiver</button></>}
    </fieldset>;
  const updateReceiver = (key: "entry_receiver" | "confirm_receiver", address?: ScopeAddress) => {
    const menu = { ...value.menu }; if (address) menu[key] = address; else delete menu[key]; onChange({ ...value, menu });
  };
  const members: Array<[keyof ScopeMembers, Array<{ id: string; label: string }>]> = [
    ["machines", logic.machines.map(machine => ({ id: machine.machine_id, label: machine.display_name }))],
    ["instances", (logic.instance_behaviors?.instances ?? []).map(instance => ({ id: String(instance.instance_id), label: String(instance.display_name ?? instance.instance_id) }))],
    ["objects", (scene.objects ?? []).map(object => ({ id: object.object_id, label: object.display_name || object.object_id }))],
  ];
  return <details className="execution-scopes-editor" open><summary>Gameplay and menu</summary>
    <p>Gameplay pauses while the menu is open. Confirm sends to its declared receiver; Cancel closes without sending that event.</p>
    <button type="button" disabled={disabled} onClick={() => {
      const gameplay = { ...value.gameplay };
      for (const [kind, items] of members) gameplay[kind] = [...value.gameplay[kind], ...items.filter(item => !value.menu[kind].includes(item.id) && !value.gameplay[kind].includes(item.id)).map(item => item.id)];
      onChange({ ...value, gameplay });
    }}>Assign remaining members to gameplay</button>
    {members.map(([kind, items]) => <details key={kind}><summary>{kind[0]!.toUpperCase() + kind.slice(1)} ownership</summary>{items.map(item =>
      <label className="select-field" key={item.id}>{item.label}<select disabled={disabled}
        value={value.menu[kind].includes(item.id) ? "menu" : value.gameplay[kind].includes(item.id) ? "gameplay" : ""}
        onChange={event => {
          const target = event.target.value;
          onChange({ ...value, gameplay: { ...value.gameplay, [kind]: [...value.gameplay[kind].filter(id => id !== item.id), ...(target === "gameplay" ? [item.id] : [])] },
            menu: { ...value.menu, [kind]: [...value.menu[kind].filter(id => id !== item.id), ...(target === "menu" ? [item.id] : [])] } });
        }}><option value="">Unassigned</option><option value="gameplay">Gameplay</option><option value="menu">Menu</option></select></label>)}</details>)}
    {receiver("On menu open", value.menu.entry_receiver, address => updateReceiver("entry_receiver", address))}
    {receiver("On Confirm", value.menu.confirm_receiver, address => updateReceiver("confirm_receiver", address))}
    <details><summary>Menu input mappings</summary>{(scene.input_actions ?? []).map(input =>
      <div key={input.action_id}>{receiver(`${input.logical_source.replace("BUTTON_", "")} · ${input.action_id}`, value.menu.input_receivers[input.action_id], address => {
        const input_receivers = { ...value.menu.input_receivers };
        if (address) input_receivers[input.action_id] = address; else delete input_receivers[input.action_id];
        onChange({ ...value, menu: { ...value.menu, input_receivers } });
      })}</div>)}<small>Unmapped menu inputs are consumed; they do not reach gameplay.</small></details>
  </details>;
}
