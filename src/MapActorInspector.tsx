import type { MapActor } from "./mapActors";
import type { ProjectDocument, SceneDocument } from "./types";

export function MapActorInspector({ actor, scene, document }: {
  actor: MapActor; scene: SceneDocument; document: ProjectDocument;
}) {
  const logic = scene.machine_logic;
  const map = document.map_assets?.find(m => m.asset_id === actor.assetId);
  const instances = (logic?.instance_behaviors?.instances ?? []).filter(instance => {
    const entity = instance.entity as { asset_id?: string; owner_id?: string } | undefined;
    return entity?.asset_id === actor.assetId && entity?.owner_id === actor.entityRef;
  });
  const camera = logic?.map_scene?.camera as { mode?: string; target_ref?: string } | undefined;
  return <section className="inspector-section map-setup-inspector" aria-label="Selected map object">
    <h3>{actor.label}</h3>
    {!actor.bindings.length && <p>Unbound map marker. No Scene object uses this marker.</p>}
    <dl className="inspector-list">
      <div><dt>Grid column / row</dt><dd>{actor.x / (map?.snapshot.tilewidth ?? 1)}, {actor.y / (map?.snapshot.tileheight ?? 1)}</dd></div>
      <div><dt>Size</dt><dd>{actor.width} × {actor.height} px</dd></div>
      <div><dt>Position source</dt><dd>{actor.local ? "Scene placement" : "Map asset"}</dd></div>
      {logic?.map_scene?.asset_ref === actor.assetId && camera?.mode === "follow" && camera.target_ref === actor.entityRef && <div><dt>Camera</dt><dd>Follows this object</dd></div>}
    </dl>
    {actor.bindings.map(({ binding, object }) => <div key={binding.object_ref}>
      {!object ? <p role="status">Missing Scene object: {binding.object_ref}</p> : <dl className="inspector-list">
        <div><dt>Object</dt><dd>{object.display_name || object.object_id}</dd></div>
        <div><dt>Artwork</dt><dd>{document.animations?.find(a => a.animation_id === object.animation_ref)?.display_name
          || object.animation_ref || object.defaults.visual_ref || "No sprite assigned"}</dd></div>
        {(binding.offset_x !== 0 || binding.offset_y !== 0) && <div><dt>Artwork offset</dt><dd>{binding.offset_x}, {binding.offset_y} px</dd></div>}
      </dl>}
    </div>)}
    {!!instances.length && <dl className="inspector-list">{instances.map(instance => {
      const definition = logic?.instance_behaviors?.behaviors.find(b => b.behavior_id === instance.behavior_ref);
      return <div key={String(instance.instance_id)}><dt>Behavior instance</dt><dd>{String(instance.display_name || instance.instance_id)} · {String(definition?.display_name || instance.behavior_ref)}</dd></div>;
    })}</dl>}
    <details><summary>Position binding</summary><dl className="inspector-list">
      <div><dt>Map</dt><dd>{actor.assetId}</dd></div>
      <div><dt>Entity</dt><dd>{actor.entityRef}</dd></div>
      {actor.bindings.map(({ binding }) => <div key={binding.object_ref}><dt>Scene object</dt><dd>{binding.object_ref}</dd></div>)}
    </dl></details>
  </section>;
}
