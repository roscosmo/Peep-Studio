import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { MapAsset } from "./worldAuthoring";
import { mapTilesets, tileSource, type MapTileset } from "./mapViewModel";
import type { AssetRecord } from "./types";
import { spriteSheetGrid, assetSheetName } from "../electron/mapSpriteSheet";
import { selectTileStamp, type TileStamp } from "./nativeMapTools";

export function mapSpriteOptions(map: MapAsset, assets: AssetRecord[]) {
  const sheets = mapTilesets(map);
  const options: Array<{ key: string; label: string; sheet?: MapTileset; assetId?: string; reason?: string }> = [];
  for (const asset of assets.filter(a => a.source_format === "png" && a.source_path)) {
    let reason: string | undefined;
    try { spriteSheetGrid(asset, map.snapshot.tilewidth, map.snapshot.tileheight); }
    catch (error) { reason = error instanceof Error ? error.message : String(error); }
    options.push({ key: `asset:${asset.asset_id}`, assetId: asset.asset_id, label: asset.display_name || asset.asset_id, reason,
      sheet: sheets.find(t => t.name === assetSheetName(asset.asset_id)) });
  }
  return options.concat(sheets.filter(t => !options.some(o => o.sheet === t)).map(sheet => ({ key: `map:${sheet.firstgid}`,
    label: sheet.name || (sheet.firstgid === 1 ? "White / black" : sheet.image), sheet })));
}

export function sheetTileAt(sheet: MapTileset, x: number, y: number): number | null {
  const stepX = sheet.tilewidth + (sheet.spacing ?? 0), stepY = sheet.tileheight + (sheet.spacing ?? 0);
  const px = x - (sheet.margin ?? 0), py = y - (sheet.margin ?? 0);
  if (px < 0 || py < 0) return null;
  const col = Math.floor(px / stepX), row = Math.floor(py / stepY), index = row * sheet.columns + col;
  return col >= sheet.columns || index >= sheet.tilecount || px % stepX >= sheet.tilewidth || py % stepY >= sheet.tileheight
    ? null : sheet.firstgid + index;
}

export function MapTilePicker({ map, assets, projectPath, tile, stamp, disabled, onTile, onStamp, onUseAsset, chosenSheet, onSheetChange, fill }: {
  map: MapAsset; assets: AssetRecord[]; projectPath: string; tile: number; disabled: boolean;
  stamp?: TileStamp; onTile: (tile: number) => void; onStamp: (stamp: TileStamp) => void; onUseAsset?: (id: string) => Promise<void>;
  chosenSheet?: string; onSheetChange?: (sheet: string) => void; fill?: boolean;
}) {
  const options = mapSpriteOptions(map, assets);
  const [chosen, setChosen] = useState(() => options.find(o => o.sheet && tileSource(tile, [o.sheet]))?.key ?? "map:1");
  const [image, setImage] = useState(""), [error, setError] = useState("");
  const option = options.find(o => o.key === (chosenSheet ?? chosen) && !o.reason) ?? options.find(o => o.sheet && !o.reason);
  const sheet = option?.sheet;
  const selectionDrag = useRef<{ pointerId: number; start: number } | null>(null);
  const tileAtPointer = (e: PointerEvent<SVGSVGElement>) => {
    if (!sheet) return null;
    const rect = e.currentTarget.getBoundingClientRect();
    return sheetTileAt(sheet, (e.clientX - rect.left) * sheet.imagewidth / rect.width, (e.clientY - rect.top) * sheet.imageheight / rect.height);
  };
  const extendSelection = (e: PointerEvent<SVGSVGElement>) => {
    if (!sheet || disabled || selectionDrag.current?.pointerId !== e.pointerId) return;
    const end = tileAtPointer(e);
    if (end !== null) onStamp(selectTileStamp(sheet, selectionDrag.current.start, end));
  };
  useEffect(() => {
    let cancelled = false; setImage(""); setError("");
    if (sheet) void window.peepStudio?.readMapImage?.(projectPath, map.source_path, sheet.image)
      .then(url => { if (!cancelled) setImage(url); })
      .catch(error => { if (!cancelled) setError(String(error)); });
    return () => { cancelled = true; };
  }, [projectPath, map.source_path, sheet?.image]);
  const selected = sheet && tileSource(tile, [sheet]);
  const scale = sheet ? Math.min(4, Math.max(.25, 32 / sheet.tilewidth)) : 1;
  return <>
    <h3>{fill ? "Paint bucket" : "Paint tile"}</h3>
    <label>Spritesheet<select value={option?.key ?? ""} disabled={disabled} onChange={e => {
      const next = options.find(o => o.key === e.target.value);
      if (!next || next.reason) return;
      setChosen(next.key); onSheetChange?.(next.key); setError("");
      if (next.assetId) void onUseAsset?.(next.assetId).catch(error => setError(String(error)));
    }}>
      {options.map(o => <option key={o.key} value={o.key} disabled={!!o.reason || (!!o.assetId && !o.sheet && !onUseAsset)}>{o.label}{o.reason ? ` — ${o.reason}` : ""}</option>)}
    </select></label>
    {!assets.some(a => a.source_format === "png") && <small>Spritesheets imported in Assets appear here.</small>}
    {sheet && <>
    <small>{fill ? "Choose a tile or group, then click the map to fill connected matching cells. Groups repeat as a pattern." : "Click one tile or drag a rectangle to select a group, then stamp it on the map."}</small>
    <div className="map-tile-sheet-scroll">
      <svg role="group" aria-label={`Tiles from ${sheet.name || "White / black"}. Arrow keys choose a tile.`} tabIndex={disabled ? -1 : 0}
        width={sheet.imagewidth * scale} height={sheet.imageheight * scale} viewBox={`0 0 ${sheet.imagewidth} ${sheet.imageheight}`}
        onPointerDown={e => {
          if (e.button !== 0 || disabled || !image) return;
          const gid = tileAtPointer(e); if (gid === null) return;
          e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId);
          selectionDrag.current = { pointerId: e.pointerId, start: gid }; onTile(gid);
        }}
        onPointerMove={extendSelection}
        onPointerUp={e => { extendSelection(e); selectionDrag.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}
        onPointerCancel={() => { selectionDrag.current = null; }} onLostPointerCapture={() => { selectionDrag.current = null; }}
        onKeyDown={e => {
          if (disabled) return;
          const offset = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -sheet.columns, ArrowDown: sheet.columns } as Record<string, number>)[e.key];
          if (offset === undefined) return;
          e.preventDefault(); e.stopPropagation();
          onTile(Math.max(sheet.firstgid, Math.min(sheet.firstgid + sheet.tilecount - 1, selected ? tile + offset : sheet.firstgid)));
        }}>
        {image && <image href={image} width={sheet.imagewidth} height={sheet.imageheight} />}
        <g stroke="#85949a" strokeOpacity={.5} strokeWidth={1 / scale} pointerEvents="none">
          {Array.from({ length: sheet.columns + 1 }, (_, col) => <path key={`c${col}`} d={`M${col * sheet.tilewidth} 0V${sheet.imageheight}`} />)}
          {Array.from({ length: Math.ceil(sheet.tilecount / sheet.columns) + 1 }, (_, row) => <path key={`r${row}`} d={`M0 ${row * sheet.tileheight}H${sheet.imagewidth}`} />)}
        </g>
        {selected && <rect x={selected.x} y={selected.y}
          width={(stamp?.width ?? 1) * (sheet.tilewidth + (sheet.spacing ?? 0)) - (sheet.spacing ?? 0)}
          height={(stamp?.height ?? 1) * (sheet.tileheight + (sheet.spacing ?? 0)) - (sheet.spacing ?? 0)}
          fill="#00bcd4" fillOpacity={.12} stroke="#00bcd4" strokeWidth={3 / scale} pointerEvents="none" />}
      </svg>
    </div>
    <small role="status">{selected ? stamp && (stamp.width > 1 || stamp.height > 1) ? `${stamp.width} × ${stamp.height} stamp · ${stamp.tiles.filter(Boolean).length} tiles` : `Selected tile ${tile - sheet.firstgid + 1}` : "Choose a tile from this sheet"}</small>
    </>}
    {error && <p role="alert">{error}</p>}
  </>;
}
