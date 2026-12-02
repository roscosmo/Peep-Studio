import type { SceneDocument, SceneMachineLogic } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { useAutomaticEditor } from "./useAutomaticEditor";
import { entityLabel, destinationLabel } from "./spatialAuthoring";
import { instanceLabel, instanceInputs } from "./eventRouting";
import type { CanonicalControls } from "./canonicalEditing";
type Components = Pick<SceneMachineLogic, "map_scene" | "destinations" | "interactables">;
type Camera = { mode: string; target_ref?: string; position?: { x: number; y: number }; offset?: { x: number; y: number }; clamp?: boolean };
export function SceneComponentsInspector({ scene, layout, controls, disabled, saveContext, onSave, onDirty, onLocate }: {
  scene: SceneDocument; layout: SceneLayout; controls: CanonicalControls; disabled: boolean; saveContext: AutomaticEditorContext;
  onSave: (layout: SceneLayout) => Promise<AutomaticSaveResult>; onDirty: (dirty: boolean) => void; onLocate: (entity: string) => void;
}) {
  const logic = scene.machine_logic!;
  const source: Components = (layout.spatialDraft?.value as Components | undefined) ?? { ...(logic.map_scene ? { map_scene: logic.map_scene } : {}), destinations: logic.destinations ?? [], interactables: logic.interactables ?? [] };
  const { value, edit, error } = useAutomaticEditor(source, next => onSave({ ...layout, spatialDraft: { value: next } }), saveContext, onDirty);
  const map = value.map_scene;
  const camera = map?.camera as Camera | undefined;
  const occupancy = (map?.occupancy ?? []) as Array<{ entity_ref: string; solid_when?: { reference_ref: string; equals: boolean }; [key: string]: unknown }>;
  const actorOptions = <><option value="">Choose object…</option>{occupancy.map(a => <option key={a.entity_ref} value={a.entity_ref}>{entityLabel(scene, a.entity_ref)}</option>)}</>;
  const facings = logic.world_references?.filter(r => r.semantic === "facing") ?? [];
  const bools = logic.world_references?.filter(r => (r.target as { value_type?: string })?.value_type === "bool") ?? [];
  const setCamera = (next: Camera) => edit({ ...value, map_scene: { ...map, camera: next } });
  const setDestination = (index: number, next: NonNullable<Components["destinations"]>[number]) => edit({ ...value, destinations: value.destinations?.map((d, n) => n === index ? next : d) });
  const setInteraction = (index: number, next: NonNullable<Components["interactables"]>[number]) => edit({ ...value, interactables: value.interactables?.map((d, n) => n === index ? next : d) });
  const nextId = () => { let n = 1; while (value.destinations?.some(d => d.destination_id === `destination_${n}`)) n++; return `destination_${n}`; };
  return <section className="inspector-section"><h3>Scene components</h3>
    {controls.spatial?.camera && map && <details open><summary>Camera</summary>{camera ? <fieldset disabled={disabled}>
      <label>Mode<select value={camera.mode} onChange={e => { const { target_ref, position, ...rest } = camera; setCamera(e.target.value === "follow" ? { ...rest, mode: "follow", target_ref: "" } : { ...rest, mode: "manual", position: { x: 0, y: 0 } }); }}><option value="follow">Follow object</option><option value="manual">Fixed position</option></select></label>
      {camera.mode === "follow" && <><label>Target<select value={camera.target_ref ?? ""} onChange={e => setCamera({ ...camera, target_ref: e.target.value })}>{actorOptions}</select></label><button disabled={!camera.target_ref} onClick={() => onLocate(camera.target_ref!)}>Locate target object</button></>}
      {(["x", "y"] as const).map(axis => <label key={axis}>{camera.mode === "follow" ? "Offset" : "Position"} {axis}<input type="number" step={1} value={(camera.mode === "follow" ? camera.offset : camera.position)?.[axis] ?? 0} onChange={e => { if (!e.target.value || !Number.isInteger(Number(e.target.value))) return; const key = camera.mode === "follow" ? "offset" : "position"; setCamera({ ...camera, [key]: { x: 0, y: 0, ...camera[key], [axis]: Number(e.target.value) } }); }} /></label>)}
      <label><input type="checkbox" checked={camera.clamp !== false} onChange={e => setCamera({ ...camera, clamp: e.target.checked })} />Clamp to map bounds</label>
      <small>Follows accepted positions before drawing; does not send events or consume a turn.</small>
    </fieldset> : <button disabled={disabled} onClick={() => setCamera({ mode: "follow", target_ref: "", offset: { x: 0, y: 0 }, clamp: true })}>Add camera follow</button>}</details>}
    {controls.spatial?.destinations && <details><summary>Checked destinations · {value.destinations?.length ?? 0}</summary>
      {value.destinations?.map((d, i) => <fieldset key={d.destination_id} disabled={disabled}><legend>{destinationLabel({ ...scene, machine_logic: { ...logic, destinations: value.destinations } }, d.destination_id)}</legend><small>Binding: {d.destination_id}</small>
        <label>Object<select value={d.entity_ref} onChange={e => setDestination(i, { ...d, entity_ref: e.target.value })}>{actorOptions}</select></label>
        <label>Cell<select value={d.cell.kind} onChange={e => setDestination(i, { ...d, cell: e.target.value === "cell" ? { kind: "cell", x: 0, y: 0 } : { kind: "adjacent", direction: "" } })}><option value="adjacent">Adjacent</option><option value="cell">Explicit grid cell</option></select></label>
        {d.cell.kind === "adjacent" ? <><label>Direction<select value={d.cell.direction ?? ""} onChange={e => setDestination(i, { ...d, cell: { kind: "adjacent", direction: e.target.value, ...(e.target.value === "facing" ? { facing_ref: "" } : {}) } })}><option value="">Choose direction…</option>{["facing", "up", "down", "left", "right"].map(v => <option key={v} value={v}>{v === "facing" ? "Object's facing" : v}</option>)}</select></label>
          {d.cell.direction === "facing" && <label>Facing<select value={d.cell.facing_ref ?? ""} onChange={e => setDestination(i, { ...d, cell: { ...d.cell, facing_ref: e.target.value } })}><option value="">Choose facing…</option>{facings.map(r => <option key={String(r.reference_id)} value={String(r.reference_id)}>{String(r.reference_id)}</option>)}</select></label>}</>
          : (["x", "y"] as const).map(axis => <label key={axis}>Grid {axis}<input type="number" step={1} value={d.cell[axis] ?? 0} onChange={e => { if (e.target.value && Number.isInteger(Number(e.target.value))) setDestination(i, { ...d, cell: { ...d.cell, [axis]: Number(e.target.value) } }); }} /></label>)}
        <label><input type="checkbox" checked={d.include_actors} onChange={e => setDestination(i, { ...d, include_actors: e.target.checked })} />Include object occupancy</label><small>Terrain and map bounds are checked. A move uses this same checked destination; no pathfinding is implied.</small>
        <button onClick={() => edit({ ...value, destinations: value.destinations?.filter((_, n) => n !== i) })}>Delete destination</button>
      </fieldset>)}<button disabled={disabled} onClick={() => edit({ ...value, destinations: [...(value.destinations ?? []), { destination_id: nextId(), entity_ref: "", cell: { kind: "adjacent", direction: "" }, include_actors: true }] })}>Add checked destination</button>
    </details>}
    {controls.spatial?.interactions && <details><summary>Interaction targets · {value.interactables?.length ?? 0}</summary>
      {value.interactables?.map((d, i) => <fieldset key={i} disabled={disabled}><legend>{instanceLabel(scene, d.instance_ref) || "New target"}</legend>
        <label>Instance<select value={d.instance_ref} onChange={e => setInteraction(i, { ...d, instance_ref: e.target.value, input_event_ref: "" })}><option value="">Choose instance…</option>{logic.instance_behaviors?.instances.map(inst => <option key={String(inst.instance_id)} value={String(inst.instance_id)}>{instanceLabel(scene, String(inst.instance_id))}</option>)}</select></label>
        <label>Input<select value={d.input_event_ref} onChange={e => setInteraction(i, { ...d, input_event_ref: e.target.value })}><option value="">Choose input…</option>{instanceInputs(scene, d.instance_ref).map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}</select></label>
        <p>Allowed approach: object stands on this side of the target.</p>{["below", "above", "left", "right"].map(side => <label key={side}><input type="checkbox" checked={d.approach_sides.includes(side)} onChange={e => setInteraction(i, { ...d, approach_sides: e.target.checked ? [...d.approach_sides, side] : d.approach_sides.filter(s => s !== side) })} />{side}</label>)}
        <label>Eligibility<select value={d.enabled_when?.reference_ref ?? ""} onChange={e => { const { enabled_when, ...rest } = d; setInteraction(i, e.target.value ? { ...rest, enabled_when: { reference_ref: e.target.value, equals: true } } : rest); }}><option value="">Always eligible</option>{bools.map(r => <option key={String(r.reference_id)} value={String(r.reference_id)}>{String(r.reference_id)}</option>)}</select></label>
        {d.enabled_when && <label>Required value<select value={String(d.enabled_when.equals)} onChange={e => setInteraction(i, { ...d, enabled_when: { ...d.enabled_when!, equals: e.target.value === "true" } })}><option value="true">True</option><option value="false">False</option></select></label>}
        <button onClick={() => edit({ ...value, interactables: value.interactables?.filter((_, n) => n !== i) })}>Remove interaction target</button>
      </fieldset>)}<button disabled={disabled} onClick={() => edit({ ...value, interactables: [...(value.interactables ?? []), { instance_ref: "", input_event_ref: "", approach_sides: [] }] })}>Add interaction target</button>
      <small>Visibility and collision do not determine interaction eligibility.</small>
    </details>}
    {map && <details><summary>Collision occupancy</summary>{occupancy.map((o, i) => <fieldset key={o.entity_ref} disabled={disabled || !controls.spatial?.destinations}><legend>{entityLabel(scene, o.entity_ref)}</legend>
      <label>Solid when<select value={o.solid_when?.reference_ref ?? ""} onChange={e => { const { solid_when, ...rest } = o; const next = e.target.value ? { ...rest, solid_when: { reference_ref: e.target.value, equals: true } } : rest; edit({ ...value, map_scene: { ...map, occupancy: occupancy.map((a, n) => n === i ? next : a) } }); }}><option value="">Always solid</option>{bools.map(r => <option key={String(r.reference_id)} value={String(r.reference_id)}>{String(r.reference_id)}</option>)}</select></label>
      {o.solid_when && <select aria-label="Solid value" value={String(o.solid_when.equals)} onChange={e => edit({ ...value, map_scene: { ...map, occupancy: occupancy.map((a, n) => n === i ? { ...a, solid_when: { ...o.solid_when!, equals: e.target.value === "true" } } : a) } })}><option value="true">True</option><option value="false">False</option></select>}
    </fieldset>)}</details>}
    {layout.spatialDraft && <p role="status">{layout.spatialDraft.problem ?? "Incomplete component edits are retained."}</p>}{error && <p role="alert">{error}</p>}
  </section>;
}
