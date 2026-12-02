import { useState } from "react";
import type { ProjectDocument, SceneDocument } from "./types";
import { editObjectCommand, objectControllerCommand, objectArtworkCommands, objectHandle, removeObjectCommands, type PlacedObject } from "./independentObjects";

export function PlacedObjectInspector({ object, scene, document, disabled, onApply, onAssets }: {
  object: PlacedObject; scene: SceneDocument; document: ProjectDocument; disabled: boolean;
  onApply: (commands: Record<string, unknown>[]) => Promise<void>; onAssets: () => void;
}) {
  const [name, setName] = useState(object.display_name), [x, setX] = useState(String(object.position.x)), [y, setY] = useState(String(object.position.y));
  const [error, setError] = useState(""), [pending, setPending] = useState(false);
  const locked = disabled || pending;
  const run = async (make: () => Record<string, unknown>[]) => {
    if (locked) return; setError(""); setPending(true);
    try { await onApply(make()); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setPending(false); }
  };
  const commit = () => {
    if (name === object.display_name && x === String(object.position.x) && y === String(object.position.y)) return;
    void run(() => {
      if (!name.trim() || !x.trim() || !y.trim() || ![Number(x), Number(y)].every(n => Number.isInteger(n) && n >= -2147483648 && n <= 2147483647)) throw new Error("Enter a name and whole-number grid coordinates.");
      return [editObjectCommand(scene, object.entity_id, { display_name: name.trim(), position: { x: Number(x), y: Number(y) } })];
    });
  };
  const visual = scene.objects?.find(o => o.object_id === object.visual_ref);
  const artwork = visual?.animation_ref ? `animation:${visual.animation_ref}` : visual?.defaults.visual_ref ? `frame:${visual.defaults.visual_ref}` : object.visual_ref ? `object:${object.visual_ref}` : "";
  const incompatible = (width: number, height: number) => !!visual && (visual.width !== width || visual.height !== height);
  const machines = scene.machine_logic?.machines ?? [];
  const missingController = !!object.position_writer && !machines.some(machine => machine.machine_id === object.position_writer);
  return <section className="inspector-section map-setup-inspector" aria-label="Placed object properties">
    <h3>Object · {scene.display_name}</h3>
    <fieldset disabled={locked} onKeyDown={e => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) { e.preventDefault(); e.target.blur(); } }}>
      <label>Name<input aria-label="Object name" maxLength={96} value={name} onChange={e => setName(e.target.value)} onBlur={commit} /></label>
      <div className="map-coordinate-fields">
        <label>Column<input aria-label="Object grid column" type="number" step={1} value={x} onChange={e => setX(e.target.value)} onBlur={commit} /></label>
        <label>Row<input aria-label="Object grid row" type="number" step={1} value={y} onChange={e => setY(e.target.value)} onBlur={commit} /></label>
      </div>
      <label>Movement controller<select aria-label="Object movement controller" value={object.position_writer ?? ""}
        onChange={e => void run(() => [objectControllerCommand(scene, object.entity_id, e.target.value)])}>
        <option value="">None</option>
        {missingController && <option value={object.position_writer!}>Missing machine · {object.position_writer}</option>}
        {machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name || machine.machine_id}</option>)}
      </select></label>
      <small>{!machines.length ? `Create a machine in ${scene.display_name}’s States workspace, then select it here.`
        : "This machine can change the object’s position. Add movement checks and actions in States."}</small>
      {missingController && <p role="alert">The connected machine is missing. Choose another controller or None.</p>}
      <label>Artwork<select aria-label="Object artwork" value={artwork} disabled={locked || !!object.visual_bindings?.length}
        onChange={e => void run(() => objectArtworkCommands(document, scene, object, e.target.value))}>
        <option value="">No artwork</option>
        <optgroup label="Animations">{document.animations?.map(a => { const frame = document.compiled_asset_frames?.find(f => f.frame_id === a.frame_refs[0]);
          return <option key={a.animation_id} value={`animation:${a.animation_id}`} disabled={!frame || incompatible(frame.width, frame.height)}>{a.display_name || a.animation_id}</option>; })}</optgroup>
        <optgroup label="Sprites">{document.compiled_asset_frames?.map(f => <option key={f.frame_id} value={`frame:${f.frame_id}`} disabled={incompatible(f.width, f.height)}>{f.frame_id} · {f.width} × {f.height}</option>)}</optgroup>
        <optgroup label="Scene sprites">{scene.objects?.filter(o => o.kind === "sprite").map(o => <option key={o.object_id} value={`object:${o.object_id}`}>{o.display_name || o.object_id}</option>)}</optgroup>
      </select></label>
      {!document.compiled_asset_frames?.length && <button type="button" onClick={onAssets}>Import artwork in Assets</button>}
      {visual && <small>Sprite size: {visual.width} × {visual.height} px. Different-size artwork uses a separate Scene sprite.</small>}
      {!!object.visual_bindings?.length && <p>This object uses multiple Scene graphics; those bindings are preserved.</p>}
      <button type="button" onClick={() => void run(() => removeObjectCommands(scene, [objectHandle(object)]))}>Delete object</button>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </section>;
}
