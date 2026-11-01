import type { ProjectDocument, SceneDocument, SceneMachineLogic } from "./types";
import type { SharedDefinition } from "./sharedBehavior";
import type { AuthoringCapability } from "./worldAuthoring";
export function sharedV3Editing(cap?: AuthoringCapability) {
  return cap?.host_editing === true && cap.commands.includes("scene.machines.set") && Array.isArray(cap.source_versions) && cap.source_versions.includes(3);
}
export function SharedInstanceFields({ scene, definition, document, instanceId, capability, disabled, onApply }: {
  scene: SceneDocument; definition: SharedDefinition; document?: ProjectDocument; instanceId?: string; capability?: AuthoringCapability; disabled: boolean;
  onApply: (logic: SceneMachineLogic) => Promise<boolean>;
}) {
  const logic = scene.machine_logic!, shared = logic.instance_behaviors!;
  const editable = !disabled && shared.version === 3 && sharedV3Editing(capability);
  const targets = capability?.target_bindings as { target_writable?: boolean } | undefined;
  const outgoing = capability?.outgoing_events as { binding_scope?: string; implicit_broadcast?: boolean } | undefined;
  const entityName = (value: unknown) => {
    const ref = value as { asset_id?: string; owner_id?: string } | null;
    if (!ref) return "Unbound";
    const map = document?.map_assets?.find(m => m.asset_id === ref.asset_id);
    const entity = map?.snapshot.layers.flatMap(l => l.objects ?? []).find(o => `object:${o.id}` === ref.owner_id);
    return `${entity?.name || ref.owner_id} · ${ref.asset_id}`;
  };
  return <section><h4>Instance bindings</h4>{shared.instances.filter(i => i.behavior_ref === definition.behavior_id && (!instanceId || i.instance_id === instanceId)).map(instance => {
    const self = instance.entity as { asset_id: string; owner_id: string } | undefined;
    const map = document?.map_assets?.find(m => m.asset_id === self?.asset_id);
    const entities = map?.snapshot.layers.flatMap(l => l.objects ?? []) ?? [];
    return <fieldset key={String(instance.instance_id)}><legend>{String(instance.instance_id)}</legend>
      {(["entity", "target"] as const).map(field => {
        const ref = instance[field] as { asset_id: string; owner_id: string } | null | undefined;
        if (field === "target" && !ref) return <p key={field}>Target: not used</p>;
        return <label key={field}>{field === "entity" ? "Self" : "Target (read-only access)"}
          <select aria-label={`${instance.instance_id} ${field === "entity" ? "Self" : "Target"}`} disabled={!editable || targets?.target_writable !== false || !ref} value={ref?.owner_id ?? ""} onChange={e => {
            const next = { ...instance, [field]: { ...ref, owner_id: e.target.value } };
            void onApply({ ...logic, instance_behaviors: { ...shared, instances: shared.instances.map(i => i.instance_id === instance.instance_id ? next : i) } });
          }}>
            <option value={ref?.owner_id ?? ""}>{entityName(ref)}</option>
            {entities.filter(o => `object:${o.id}` !== ref?.owner_id && `object:${o.id}` !== (instance[field === "entity" ? "target" : "entity"] as { owner_id?: string } | null)?.owner_id).map(o => <option key={o.id} value={`object:${o.id}`}>{o.name || `Object ${o.id}`}</option>)}
          </select></label>;
      })}
      <h4>Outgoing events</h4>{(shared.outgoing ?? []).map((binding, index) => binding.instance_ref !== instance.instance_id ? null : <fieldset key={index}><legend>{binding.event_ref}</legend>
        {definition.interface && <label>Output<select disabled={!editable} value={binding.event_ref} onChange={e => void onApply({ ...logic, instance_behaviors: { ...shared, outgoing: shared.outgoing!.map((b, n) => n === index ? { ...b, event_ref: e.target.value } : b) } })}>
          <option value="">Choose output…</option>{definition.machine_logic.events.filter(e => definition.interface!.outputs.includes(e.event_id)).map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}
        </select></label>}
        <label>Receiving machine<select disabled={!editable || outgoing?.binding_scope !== "per_instance" || outgoing.implicit_broadcast !== false} value={binding.machine_ref} onChange={e => void onApply({ ...logic, instance_behaviors: { ...shared, outgoing: shared.outgoing!.map((b, n) => n === index ? { ...b, machine_ref: e.target.value } : b) } })}>
          <option value="">Choose machine…</option>{logic.machines.map(m => <option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}
        </select></label>
        <label>Receiving event<select disabled={!editable || outgoing?.binding_scope !== "per_instance" || outgoing.implicit_broadcast !== false} value={binding.target_event_ref} onChange={e => void onApply({ ...logic, instance_behaviors: { ...shared, outgoing: shared.outgoing!.map((b, n) => n === index ? { ...b, target_event_ref: e.target.value } : b) } })}>
          <option value="">Choose event…</option>{logic.events.map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}
        </select></label>
        <button disabled={!editable} onClick={() => void onApply({ ...logic, instance_behaviors: { ...shared, outgoing: shared.outgoing!.filter((_, n) => n !== index) } })}>Remove connection</button>
      </fieldset>)}
      {definition.interface && <>{definition.interface.outputs.filter(id => !shared.outgoing?.some(b => b.instance_ref === instance.instance_id && b.event_ref === id)).map(id => <p key={id}>{definition.machine_logic.events.find(e => e.event_id === id)?.display_name ?? id}: unconnected</p>)}
        <button disabled={!editable || !(capability?.interfaces as { host_editing?: boolean } | undefined)?.host_editing} onClick={() => void onApply({ ...logic, instance_behaviors: { ...shared, outgoing: [...(shared.outgoing ?? []), { instance_ref: String(instance.instance_id), event_ref: "", machine_ref: "", target_event_ref: "" }] } })}>Add output connection</button>
      </>}
    </fieldset>;
  })}<small>Rebinding changes only the selected instance. Definition edits affect all instances. No copies or broadcast connections are created.</small></section>;
}
