import { useState } from "react";
import type { ProjectDocument, ServiceHello } from "./types";
import { mapOwners, mapCommandSupported, type ImportedProperty } from "./worldAuthoring";
import { mapDisplayName } from "./mapDisplayName";
import { MapNameField } from "./MapNameField";

function PropertyValue({ property, value, disabled, onChange }: { property: ImportedProperty; value: ImportedProperty["value"]; disabled: boolean; onChange: (value: ImportedProperty["value"]) => void }) {
  const [text, setText] = useState(String(value));
  if (property.type === "bool") return <input aria-label={property.name} type="checkbox" checked={value === true} disabled={disabled} onChange={event => onChange(event.target.checked)} />;
  return <input aria-label={property.name} type={property.type === "int" ? "number" : "text"} step={1} value={text} disabled={disabled}
    onChange={event => setText(event.target.value)} onBlur={() => {
      if (property.type === "int" && (text.trim() === "" || !Number.isInteger(Number(text)))) return;
      const next = property.type === "int" ? Number(text) : text;
      if (next !== value) onChange(next);
    }} onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} />;
}
export function MapsWorkspace({ document, service, busy, onChoose, onApply, mapNames, onRename }: { document: ProjectDocument; service: ServiceHello | null; busy: boolean;
  mapNames?: Record<string, string>; onRename?: (id: string, name: string) => Promise<void>;
  onChoose: () => Promise<string | null>; onApply: (commands: Record<string, unknown>[]) => Promise<void> }) {
  const maps = document.map_assets ?? [];
  const [selected, setSelected] = useState<string>("");
  const [ownerId, setOwner] = useState("map");
  const [error, setError] = useState("");
  const map = maps.find(item => item.asset_id === selected) ?? maps[0];
  const owners = map ? mapOwners(map) : [];
  const owner = owners.find(item => item.id === ownerId) ?? owners[0];
  const run = async (commands: Record<string, unknown>[]) => { setError(""); try { await onApply(commands); return true; } catch (error) { setError(error instanceof Error ? error.message : String(error)); return false; } };
  return <div className="maps-workspace">
    <p>{service?.tiled_import?.preview ? "Map preview is supported for the backend's bound-Scene profile. Device export is separate." : "Map source and properties only. The backend does not yet provide playable map preview."} No collision roles are inferred.</p>
    <button className="button secondary" disabled={busy || !mapCommandSupported(service, "map.import")} onClick={() => void (async () => {
      try { const source = await onChoose(); if (!source) return;
        const id = `map_${crypto.randomUUID().replaceAll("-", "")}`;
        if (await run([{ kind: "map.import", asset_id: id, source_path: source }])) { setSelected(id); setOwner("map"); }
      } catch (error) { setError(String(error)); }
    })()}>Import Tiled JSON…</button>
    <p>Choose a finite orthogonal JSON map inside this project, with embedded tilesets and project-local image paths. External TSX files are not supported by public import yet.</p>
    {error && <p role="alert">{error}</p>}
    {maps.length > 0 && <label>Map asset<select value={map?.asset_id} onChange={event => { setSelected(event.target.value); setOwner("map"); }}>{maps.map(item => <option key={item.asset_id} value={item.asset_id}>{mapDisplayName(item.asset_id, mapNames)}</option>)}</select></label>}
    {map && <>
      {onRename && <MapNameField key={map.asset_id} name={mapDisplayName(map.asset_id, mapNames)} disabled={busy} onRename={name => onRename(map.asset_id, name)} />}
      <details><summary>Asset reference</summary><code>{map.asset_id}</code><p>{map.source_path}</p></details>
      <p>{map.snapshot.width} × {map.snapshot.height} tiles · {map.snapshot.tilewidth} × {map.snapshot.tileheight} pixels per tile. Resource admission has not been performed.</p>
      {map.source_kind !== "native" && <button disabled={busy || !mapCommandSupported(service, "map.reimport")} onClick={() => void run([{ kind: "map.reimport", asset_id: map.asset_id }])}>Reimport source</button>}
      <button disabled={busy || !mapCommandSupported(service, "map.delete")} onClick={() => { if (window.confirm(document.project?.authoring_mode === "incremental_v1" ? "Remove this map asset? References to it will be kept for repair. Undo can restore it." : "Remove this imported map from the project? Source files are kept. The backend will refuse removal if references still use it.")) void run([{ kind: "map.delete", asset_id: map.asset_id }]); }}>Remove map</button>
      <div className="maps-property-grid"><nav aria-label="Map entities and layers">{owners.map(item => <button className={`button secondary ${owner?.id === item.id ? "selected" : ""}`} key={item.id} onClick={() => setOwner(item.id)}>{item.name} <small>{item.id}</small></button>)}</nav>
        <section><h3>{owner?.name}</h3><small>Stable identity: {owner?.id}</small>
          {owner && "object" in owner && owner.object && <p>World position: {owner.object.x}, {owner.object.y}</p>}
          {!owner?.properties.length && <p>No explicit primitive properties on this item.</p>}
          {owner?.properties.map(property => {
            const override = map.edits.find(edit => edit.owner_id === owner.id && edit.property_id === property.name);
            const value = override?.value ?? property.value;
            return <div key={`${map.asset_id}:${owner.id}:${property.name}`}><label>{property.name} <small>({property.type === "string" ? "static text" : property.type === "int" ? "int32" : "Boolean"})</small>
              <PropertyValue key={JSON.stringify(value)} property={property} value={value} disabled={busy || !mapCommandSupported(service, "map.property.set")}
                onChange={next => void run([{ kind: "map.property.set", asset_id: map.asset_id, owner_id: owner.id, property_id: property.name, value: next }])} /></label>
              <small>Source default: {String(property.value)}{override ? " · Local override" : ""}</small>
              {override && <button disabled={busy || !mapCommandSupported(service, "map.property.clear")} onClick={() => void run([{ kind: "map.property.clear", asset_id: map.asset_id, owner_id: owner.id, property_id: property.name }])}>Use source default</button>}
            </div>;
          })}
        </section></div>
    </>}
  </div>;
}
