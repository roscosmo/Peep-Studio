import { useState } from "react";
import type { MapAsset } from "./worldAuthoring";
import { MapNameField } from "./MapNameField";
export type MapUpdateCapability = { command: string; dimensions_min: number; dimensions_max: number; max_combined_cells: number; max_request_bytes: number };
export function MapAssetProperties({ map, name = map.asset_id, onRename, capability, disabled, onResize }: {
  map: MapAsset; capability?: MapUpdateCapability; disabled: boolean;
  name?: string; onRename?: (name: string) => Promise<void>;
  onResize: (width: number, height: number) => Promise<void>;
}) {
  const [width, setWidth] = useState(map.snapshot.width), [height, setHeight] = useState(map.snapshot.height);
  const editable = map.source_kind === "native" && capability?.command === "map.update";
  return <>
    <h3>Map properties</h3>
    {onRename ? <MapNameField key={map.asset_id} name={name} disabled={disabled} onRename={onRename} /> : <p>{name}</p>}
    <form onSubmit={e => { e.preventDefault(); if (editable && !disabled) void onResize(width, height); }}>
      <fieldset disabled={!editable || disabled}><div className="map-coordinate-fields">
        <label>Columns<input aria-label="Map columns" type="number" required min={capability?.dimensions_min ?? 1} max={capability?.dimensions_max ?? 65535} step={1} value={width} onChange={e => setWidth(Number(e.target.value))} /></label>
        <label>Rows<input aria-label="Map rows" type="number" required min={capability?.dimensions_min ?? 1} max={capability?.dimensions_max ?? 65535} step={1} value={height} onChange={e => setHeight(Number(e.target.value))} /></label>
      </div><button type="submit" disabled={width === map.snapshot.width && height === map.snapshot.height}>Resize map</button></fieldset>
    </form>
    <p>Tile pixels: {map.snapshot.tilewidth} × {map.snapshot.tileheight} (fixed)</p>
    <p className="muted">Resizes this shared asset in every Scene using it. Object positions and Scene settings stay unchanged.</p>
    {!editable && <p>{map.source_kind === "native" ? "Map resizing requires API115. Restart the updated backend." : "Imported maps cannot be resized here."}</p>}
  </>;
}
