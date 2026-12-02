import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { MapAsset } from "./worldAuthoring";
import { mapImageRendering, mapTilesets, tileSource, type MapTileset } from "./mapViewModel";
import type { AssetRecord } from "./types";
import { spriteSheetGrid, assetSheetName } from "../electron/mapSpriteSheet";
import { selectTileStamp, type TileStamp } from "./nativeMapTools";
import { tileSheetZoomStep, tileSheetZoomScroll } from "./tileSheetViewport";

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
  const [zoom, setZoom] = useState<number | undefined>();
  const option = options.find(o => o.key === (chosenSheet ?? chosen) && !o.reason) ?? options.find(o => o.sheet && !o.reason);
  const sheet = option?.sheet;
  const selectionDrag = useRef<{ pointerId: number; start: number } | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const zoomAnchor = useRef<{ left: number; top: number } | null>(null);
  const pan = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);
  const scale = zoom ?? (sheet ? Math.min(4, Math.max(.25, 32 / sheet.tilewidth)) : 1);
  const changeZoom = (next: number, point?: { x: number; y: number }) => {
    const element = scroll.current;
    if (!element || selectionDrag.current || pan.current || next === scale) return;
    zoomAnchor.current = tileSheetZoomScroll(element.scrollLeft, element.scrollTop,
      point?.x ?? element.clientWidth / 2, point?.y ?? element.clientHeight / 2, scale, next);
    setZoom(next);
  };
  useLayoutEffect(() => {
    if (scroll.current && zoomAnchor.current) {
      scroll.current.scrollLeft = zoomAnchor.current.left;
      scroll.current.scrollTop = zoomAnchor.current.top;
      zoomAnchor.current = null;
    }
  }, [scale]);
  useEffect(() => {
    setZoom(undefined); zoomAnchor.current = null;
    if (scroll.current) { scroll.current.scrollLeft = 0; scroll.current.scrollTop = 0; }
  }, [sheet?.image]);
  useEffect(() => {
    const element = scroll.current;
    if (!element) return;
    let delta = 0, lastTime = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); e.stopPropagation();
      if (e.timeStamp - lastTime > 200 || Math.sign(e.deltaY) !== Math.sign(delta)) delta = 0;
      lastTime = e.timeStamp;
      delta += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? element.clientHeight : 1);
      if (Math.abs(delta) < 40) return;
      const rect = element.getBoundingClientRect();
      changeZoom(tileSheetZoomStep(scale, delta < 0 ? 1 : -1), { x: e.clientX - rect.left - element.clientLeft, y: e.clientY - rect.top - element.clientTop });
      delta = 0;
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [scale, sheet?.image]);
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
  return <>
    <h3>{fill ? "Paint bucket" : "Paint tile"}</h3>
    <label>Spritesheet<select value={option?.key ?? ""} disabled={disabled} onChange={e => {
      const next = options.find(o => o.key === e.target.value);
      if (!next || next.reason) return;
      setChosen(next.key); onSheetChange?.(next.key); setError("");
      if (next.assetId) void onUseAsset?.(next.assetId).catch(error => setError(String(error)));
    }}>
      <option value="">Choose spritesheet…</option>
      {options.map(o => <option key={o.key} value={o.key} disabled={!!o.reason || (!!o.assetId && !o.sheet && !onUseAsset)}>{o.label}{o.reason ? ` — ${o.reason}` : ""}</option>)}
    </select></label>
    {!assets.some(a => a.source_format === "png") && <small>Spritesheets imported in Assets appear here.</small>}
    {sheet && <>
    <small>{fill ? "Choose a tile or group, then click the map to fill connected matching cells. Groups repeat as a pattern." : "Click one tile or drag a rectangle to select a group, then stamp it on the map."}</small>
    <div className="map-tile-zoom" role="group" aria-label="Spritesheet zoom">
      <button type="button" aria-label="Zoom out spritesheet" title="Zoom out" disabled={scale <= .125} onClick={() => changeZoom(tileSheetZoomStep(scale, -1))}>−</button>
      <button type="button" className="map-tile-zoom-value" aria-label="Spritesheet actual size" title="Reset to 100%" onClick={() => changeZoom(1)}>{Math.round(scale * 100)}%</button>
      <button type="button" aria-label="Zoom in spritesheet" title="Zoom in" disabled={scale >= 8} onClick={() => changeZoom(tileSheetZoomStep(scale, 1))}>+</button>
      <button type="button" className="map-tile-fit" onClick={() => {
        if (!scroll.current) return;
        changeZoom(Math.min(8, Math.max(.125, scroll.current.clientWidth / sheet.imagewidth)), { x: 0, y: 0 });
        zoomAnchor.current = { left: 0, top: 0 };
        scroll.current.scrollLeft = 0; scroll.current.scrollTop = 0;
      }}>Fit width</button>
    </div>
    <small className="map-tile-navigation-hint">Scroll to zoom · Middle-drag to pan</small>
    <div className="map-tile-sheet-scroll" ref={scroll} tabIndex={0} aria-label="Spritesheet viewport"
      onKeyDown={e => {
        if (e.key !== "Escape") return;
        e.preventDefault(); e.stopPropagation();
        const activePan = pan.current; pan.current = null; e.currentTarget.style.cursor = "";
        if (activePan && e.currentTarget.hasPointerCapture(activePan.id)) e.currentTarget.releasePointerCapture(activePan.id);
      }} onAuxClick={e => { if (e.button === 1) e.preventDefault(); }}
      onPointerDown={e => {
        if (e.button !== 1) return;
        e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId);
        pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY, left: e.currentTarget.scrollLeft, top: e.currentTarget.scrollTop };
        e.currentTarget.style.cursor = "grabbing";
      }} onPointerMove={e => {
        if (pan.current?.id !== e.pointerId) return;
        e.currentTarget.scrollLeft = pan.current.left - e.clientX + pan.current.x;
        e.currentTarget.scrollTop = pan.current.top - e.clientY + pan.current.y;
      }} onPointerUp={e => {
        if (pan.current?.id !== e.pointerId) return;
        pan.current = null; e.currentTarget.style.cursor = "";
        e.currentTarget.releasePointerCapture(e.pointerId);
      }} onLostPointerCapture={e => { pan.current = null; e.currentTarget.style.cursor = ""; }}>
      <svg role="group" aria-label={`Tiles from ${sheet.name || "White / black"}. Arrow keys choose a tile.`} tabIndex={disabled ? -1 : 0}
        width={sheet.imagewidth * scale} height={sheet.imageheight * scale} viewBox={`0 0 ${sheet.imagewidth} ${sheet.imageheight}`} style={{ imageRendering: mapImageRendering(scale) }}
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
          if (e.key === "Escape") {
            e.preventDefault(); e.stopPropagation();
            const drag = selectionDrag.current; selectionDrag.current = null;
            if (drag && e.currentTarget.hasPointerCapture(drag.pointerId)) e.currentTarget.releasePointerCapture(drag.pointerId);
            return;
          }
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
