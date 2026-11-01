import { useEffect, useState } from "react";
import type { MapAsset } from "./worldAuthoring";
import type { NativeMapChange } from "../electron/nativeMaps";
import { mapTilesets } from "./mapViewModel";

export function NativeMapInspector({ map, disabled, onEdit }: {
  map: MapAsset; disabled: boolean; onEdit: (change: NativeMapChange) => Promise<void>;
}) {
  const dimensions = { width: map.snapshot.width, height: map.snapshot.height, tileSize: map.snapshot.tilewidth };
  const [size, setSize] = useState(dimensions);
  useEffect(() => setSize(dimensions), [dimensions.width, dimensions.height, dimensions.tileSize]);
  return <fieldset disabled={disabled}>
    <div className="map-coordinate-fields">{([['width', 'Columns'], ['height', 'Rows'], ['tileSize', 'Cell pixels']] as const).map(([key, label]) =>
      <label key={key}>{label}<input type="number" disabled={key === "tileSize" && mapTilesets(map).length > 1} min={1} max={key === "tileSize" ? 256 : 128} value={size[key]}
        onChange={e => setSize({ ...size, [key]: Number(e.target.value) })}
        onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
        onBlur={() => { if (size[key] !== dimensions[key]) void onEdit({ kind: "resize", ...size }); }} /></label>)}</div>
    {mapTilesets(map).length > 1 && <small>Cell size matches the attached spritesheets.</small>}
  </fieldset>;
}
