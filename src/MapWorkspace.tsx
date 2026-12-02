import { useCallback, useEffect, useLayoutEffect, useRef, useState, type SetStateAction, type ReactNode, type PointerEvent as ReactPointerEvent, type DragEvent } from "react";
import { createPortal } from "react-dom";
import { MapActorPreview } from "./MapActorPreview";
import { effectiveMapColour, mapAttachment } from "./mapBaseColour";
import { mapDisplayName } from "./mapDisplayName";
import { MapTileLayer } from "./MapTileLayer";
import { MapBoxSelection, movedTileCells } from "./MapBoxSelection";
import { MapLayerToolbar } from "./MapLayerToolbar";
import { localEntities, mapPoint } from "./mapSetup";
import { mapActors } from "./mapActors";
import { sceneObjectLayer, SCENE_OBJECT_LAYER } from "./independentObjects";
import { mapDragPoint } from "./mapInteraction";
import { cellsBetween, fillCells, stampCells, stampGridCell, type Cell, type PaintCell, type TileStamp } from "./nativeMapTools";
import { MAP_ASSET_DRAG, MAP_PLAYER_DRAG } from "./MapCreationPalette";
import type { ProjectDocument, SceneDocument } from "./types";
import { fitMapViewport, mapActorAnimation, mapActorArtwork, mapTilesets, zoomMapAt, mapWheelPixels, mapWheelZoom, mapImageRendering, type MapViewport, type MapLayer } from "./mapViewModel";

export function MapWorkspace({ document, scene, projectPath, inspectorTarget, inspectorChildren, views, onView, assetId, placementActive, onPlace, onSelectEntity, selectedEntity, placementMarker, palette, activeLayer, onSelectLayer, layerEditingDisabled, onAttachMap, onDropPlayer, onSelectMap, movableEntities = [], onMoveEntity, paint, onPaint, onDeleteSelection, selectMode, onMoveTiles, onMoveEntities, onDeleteEntities, collisionLayer, onChooseAsset, onNewAsset, mapNames }: {
  mapNames?: Record<string, string>;
  collisionLayer?: number; onChooseAsset?: (id: string) => void; onNewAsset?: () => void;
  selectedEntity?: number;
  onDeleteEntities?: (ids: number[]) => Promise<void>;
  selectMode?: boolean; onMoveTiles?: (layer: number, cells: PaintCell[]) => Promise<void>;
  onMoveEntities?: (moves: Array<{ id: number; x: number; y: number }>) => Promise<void>;
  onDeleteSelection?: () => void;
  paint?: { layer: number; tile: number; stamp?: TileStamp; fill?: boolean }; onPaint?: (cells: PaintCell[]) => Promise<void>;
  palette?: ReactNode; activeLayer?: number; onSelectLayer?: (id: number) => void; layerEditingDisabled?: boolean; onAttachMap?: (id: string) => void; onDropPlayer?: (point: { x: number; y: number }) => void;
  onSelectMap?: () => void; movableEntities?: number[]; onMoveEntity?: (id: number, point: { x: number; y: number }) => void;
  assetId?: string; placementActive?: boolean; onPlace?: (point: { x: number; y: number }) => void; onSelectEntity?: (id: number) => void;
  placementMarker?: { id?: number; x: number; y: number; label: string; pending: boolean };
  inspectorChildren?: ReactNode; document: ProjectDocument; scene?: SceneDocument; projectPath: string; inspectorTarget?: HTMLElement | null; views?: Record<string, MapViewport>; onView?: (key: string, update: SetStateAction<MapViewport>) => void }) {
  const maps = document.map_assets ?? [];
  const bound = mapAttachment(scene);
  const [chosen, setChosen] = useState("");
  const map = maps.find(m => m.asset_id === (assetId ?? (chosen || bound?.asset_ref))) ?? (assetId === undefined && !bound?.asset_ref ? maps[0] : undefined);
  const [hidden, setHidden] = useState<Record<number, boolean>>({});
  useEffect(() => { if (placementActive) setHidden(current => ({ ...current, [SCENE_OBJECT_LAYER]: false })); }, [placementActive]);
  const [localViews, setLocalViews] = useState<Record<string, MapViewport>>({});
  const viewKey = JSON.stringify([projectPath, map?.asset_id]);
  const savedView = (views ?? localViews)[viewKey];
  const view = savedView ?? { x: 24, y: 24, zoom: 1 };
  const setView = useCallback((update: SetStateAction<MapViewport>) => {
    if (onView) onView(viewKey, update);
    else setLocalViews(current => ({ ...current, [viewKey]: typeof update === "function" ? update(current[viewKey] ?? { x: 24, y: 24, zoom: 1 }) : update }));
  }, [onView, viewKey]);
  const viewport = useRef<HTMLDivElement>(null);
  const mapWidth = map ? map.snapshot.width * map.snapshot.tilewidth : 0;
  const mapHeight = map ? map.snapshot.height * map.snapshot.tileheight : 0;
  const resetView = useCallback(() => {
    const element = viewport.current;
    if (!element) return false;
    const fitted = fitMapViewport(element.clientWidth, element.clientHeight, mapWidth, mapHeight);
    if (!fitted) return false;
    setView(fitted); return true;
  }, [mapWidth, mapHeight, setView]);
  useLayoutEffect(() => {
    if (savedView || !viewport.current) return;
    if (resetView()) return;
    // Wait for a measurable canvas, but never refit a user's remembered view.
    const observer = new ResizeObserver(() => { if (resetView()) observer.disconnect(); });
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [savedView, resetView]);
  const pan = useRef<{ id: number; x: number; y: number } | null>(null);
  const stroke = useRef<{ pointerId: number; cells: Map<string, PaintCell>; last: Cell | null; origin: Cell | null; layer: number; tile: number; stamp?: TileStamp } | null>(null);
  const filling = useRef(false);
  const [strokeView, setStrokeView] = useState<{ cells: PaintCell[]; layer: number; tile: number } | null>(null);
  const [brushCell, setBrushCell] = useState<Cell | null>(null);
  const actorDrag = useRef<{ pointerId: number; id: number; x: number; y: number; origin: { x: number; y: number }; point: { x: number; y: number } | null } | null>(null);
  const [dragPoint, setDragPoint] = useState<{ id: number; x: number; y: number } | null>(null);
  const [panning, setPanning] = useState(false);
  const zoom = view.zoom;
  const [grid, setGrid] = useState(true);
  const [showArtwork, setShowArtwork] = useState(true);
  const [images, setImages] = useState<Record<string, HTMLImageElement>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const imageSourceKey = JSON.stringify([map?.asset_id, map?.source_path, map ? mapTilesets(map) : []]);
  useEffect(() => { setChosen(""); }, [scene?.scene_id]);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    let wheelRemainder = 0, lastWheelTime = 0;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (actorDrag.current || stroke.current) return;
      const rect = element.getBoundingClientRect();
      const delta = mapWheelPixels(event.deltaY, event.deltaMode, rect.height);
      // Accumulate fine trackpad motion instead of jumping a full magnification
      // for every tiny event. A wheel notch advances one step, never skips levels.
      if (event.timeStamp - lastWheelTime > 200 || Math.sign(delta) !== Math.sign(wheelRemainder)) wheelRemainder = 0;
      wheelRemainder += delta; lastWheelTime = event.timeStamp;
      const step = Math.abs(wheelRemainder) >= 60 ? -Math.sign(wheelRemainder) : 0;
      if (step) wheelRemainder = 0;
      setView(current => zoomMapAt(current, { x: event.clientX - rect.left, y: event.clientY - rect.top }, mapWheelZoom(current.zoom, delta, step)));
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [map?.asset_id, setView]);
  useEffect(() => {
    setHidden({}); setImages({}); setErrors([]);
    if (!map) return;
    let canceled = false;
    const read = window.peepStudio?.readMapImage;
    if (!read) { setErrors(["Restart Studio to enable map image loading."]); return; }
    void Promise.all(mapTilesets(map).map(async t => {
      try {
        const url = await read(projectPath, map.source_path, t.image);
        if (canceled) return;
        const image = new Image(); image.src = url;
        await image.decode();
        if (!canceled) setImages(current => ({ ...current, [t.image]: image }));
      }
      catch (error) { if (!canceled) setErrors(current => [...current, `${t.image}: ${String(error)}`]); }
    }));
    return () => { canceled = true; };
  }, [projectPath, imageSourceKey]);
  const allowDrop = (e: DragEvent) => {
    if ((onAttachMap && e.dataTransfer.types.includes(MAP_ASSET_DRAG)) || (map && onDropPlayer && e.dataTransfer.types.includes(MAP_PLAYER_DRAG))) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }
  };
  const attachDrop = (e: DragEvent) => {
    const id = e.dataTransfer.getData(MAP_ASSET_DRAG);
    if (id && onAttachMap) { e.preventDefault(); e.stopPropagation(); onAttachMap(id); }
  };
  const cancelDrag = () => { stroke.current = null; setStrokeView(null); actorDrag.current = null; setDragPoint(null); pan.current = null; setPanning(false); };
  const paintAt = (e: ReactPointerEvent) => {
    const active = stroke.current, rect = viewport.current?.getBoundingClientRect();
    if (!active || !rect || !map) return;
    const point = mapPoint(view, { x: e.clientX - rect.left, y: e.clientY - rect.top }, map);
    if (!point) { active.last = null; return; }
    const cell = { x: point.x / map.snapshot.tilewidth, y: point.y / map.snapshot.tileheight };
    active.origin ??= cell;
    const sample = active.stamp ? stampGridCell(cell, active.origin, active.stamp) : cell;
    for (const item of cellsBetween(active.last ?? sample, sample)) {
      const cells = active.stamp ? stampCells(active.stamp, { x: active.origin.x + item.x * active.stamp.width, y: active.origin.y + item.y * active.stamp.height }, map.snapshot.width, map.snapshot.height) : [item];
      for (const painted of cells) active.cells.set(`${painted.x},${painted.y}`, painted);
    }
    active.last = sample;
    setStrokeView({ layer: active.layer, tile: active.tile, cells: [...active.cells.values()] });
  };
  const startActorDrag = (e: ReactPointerEvent<SVGGElement>, id: number, origin: { x: number; y: number }) => {
    if (e.button !== 0 || placementActive || paint) return;
    e.stopPropagation(); onSelectEntity?.(id);
    if (!movableEntities.includes(id) || !viewport.current) return;
    viewport.current.focus({ preventScroll: true }); viewport.current.setPointerCapture(e.pointerId);
    actorDrag.current = { pointerId: e.pointerId, id, x: e.clientX, y: e.clientY, origin, point: null };
  };
  if (!map) return <section className="state-graph-pane map-view-workspace" onDragOver={allowDrop} onDrop={attachDrop}><div className="map-view-body map-empty-view">{palette}<p>{bound?.asset_ref ? `Bound map ${String(bound.asset_ref)} is missing.` : "Use New map in the palette to start drawing your map."}</p></div>{inspectorTarget && createPortal(inspectorChildren, inspectorTarget)}</section>;
  const { width, height, tilewidth: tw, tileheight: th } = map.snapshot;
  const actors = mapActors(map, scene);
  const selectedActor = actors.find(actor => actor.id === selectedEntity && actor.visible);
  const objectLayer = sceneObjectLayer(map, scene);
  const tilesets = mapTilesets(map), layers: MapLayer[] = [...map.snapshot.layers as MapLayer[], ...(objectLayer ? [objectLayer] : [])].map(layer => layer.id === bound?.object_layer && bound?.asset_ref === map.asset_id
    ? { ...layer, objects: [...(layer.objects ?? []), ...localEntities(scene)] } : layer).map(layer => {
      if (!strokeView || layer.id !== strokeView.layer || !layer.data) return layer;
      const data = [...layer.data]; for (const cell of strokeView.cells) data[cell.y * (layer.width ?? width) + cell.x] = cell.tile ?? strokeView.tile;
      return { ...layer, data };
    });
  const collisionId = collisionLayer ?? (bound?.asset_ref === map.asset_id ? bound.collision_layer : undefined);
  const brushPreview = paint && !paint.fill && paint.tile !== 0
    ? paint.stamp ?? { width: 1, height: 1, tiles: [paint.tile] } : undefined;
  return <section className="state-graph-pane map-view-workspace" onDragOver={allowDrop} onDrop={attachDrop}>
    <header className="map-view-toolbar"><strong>Map</strong>
      {assetId === undefined || onChooseAsset ? <select aria-label="Displayed map" value={map.asset_id} onChange={e => e.target.value === "__new__" ? onNewAsset?.() : onChooseAsset ? onChooseAsset(e.target.value) : setChosen(e.target.value)}>{maps.map(m => <option key={m.asset_id} value={m.asset_id}>{mapDisplayName(m.asset_id, mapNames)}</option>)}{onNewAsset && <option value="__new__">New map…</option>}</select> : <button onClick={onSelectMap}>{mapDisplayName(map.asset_id, mapNames)}{!assetId ? " · not attached" : ""}</button>}
      <label>Zoom <select aria-label="Map zoom" value={zoom} onChange={e => setView(current => zoomMapAt(current, { x: (viewport.current?.clientWidth ?? 0) / 2, y: (viewport.current?.clientHeight ?? 0) / 2 }, Number(e.target.value)))}>
        {![0.125, 0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 6, 7, 8].includes(zoom) && <option value={zoom}>{Math.round(zoom * 100)}%</option>}
        {[0.125, 0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 6, 7, 8].map(z => <option key={z} value={z}>{z * 100}%</option>)}</select></label>
      <button onClick={resetView}>Reset view</button>
      <label><input type="checkbox" checked={grid} onChange={e => setGrid(e.target.checked)} />Grid</label>
      <small>{width} × {height} cells · {width * tw} × {height * th} px</small>
      {scene?.world?.map?.asset_ref === map.asset_id && <small>Objects in {scene.display_name}</small>}
      {scene && bound?.asset_ref === map.asset_id && <small>Background: {effectiveMapColour(map, scene).colour} · {effectiveMapColour(map, scene).legacy ? "Legacy override" : "From map asset"}</small>}
      <small>Scroll to zoom · Middle-drag to pan</small>
      <MapLayerToolbar layers={layers} collisionId={collisionId} hidden={hidden} activeLayer={activeLayer} disabled={layerEditingDisabled}
        onSelect={onSelectLayer ? id => { setHidden(current => ({ ...current, [id]: false })); onSelectLayer(id); } : undefined}
        onVisibility={(id, visible) => setHidden(current => ({ ...current, [id]: !visible }))} showArtwork={showArtwork} onArtwork={setShowArtwork} />
    </header>
    {errors.map((error, i) => <p role="alert" key={i}>{error}</p>)}
    {inspectorTarget && createPortal(inspectorChildren, inspectorTarget)}
    <div className="map-view-body">{palette}<div ref={viewport} tabIndex={0} className={`map-view-scroll${panning || dragPoint ? " panning" : placementActive || paint ? " placing" : ""}`} aria-label="Map viewport"
      onDrop={e => { if (e.dataTransfer.getData(MAP_PLAYER_DRAG) && onDropPlayer) { e.preventDefault(); e.stopPropagation(); const rect = e.currentTarget.getBoundingClientRect(); const point = mapPoint(view, { x: e.clientX - rect.left, y: e.clientY - rect.top }, map); if (point) onDropPlayer(point); } else attachDrop(e); }}
      onKeyDown={e => {
        if (e.key === "Escape") {
          e.preventDefault(); e.stopPropagation();
          const pointerId = stroke.current?.pointerId ?? actorDrag.current?.pointerId ?? pan.current?.id;
          cancelDrag();
          if (pointerId !== undefined && e.currentTarget.hasPointerCapture(pointerId)) e.currentTarget.releasePointerCapture(pointerId);
        }
        if (!selectMode && (e.key === "Delete" || e.key === "Backspace") && !e.repeat && onDeleteSelection && !actorDrag.current && !stroke.current && !pan.current) {
          e.preventDefault(); e.stopPropagation(); onDeleteSelection();
        }
      }}
      onAuxClick={e => { if (e.button === 1) e.preventDefault(); }}
      onPointerDown={e => {
        if (e.button === 0 && paint) {
          if (hidden[paint.layer] ?? layers.find(layer => layer.id === paint.layer)?.visible === false) return;
          if (filling.current) return;
          if (paint.fill) {
            e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); setBrushCell(null);
            const rect = e.currentTarget.getBoundingClientRect();
            const point = mapPoint(view, { x: e.clientX - rect.left, y: e.clientY - rect.top }, map);
            const layer = layers.find(l => l.id === paint.layer);
            if (!point || !layer?.data || !onPaint) return;
            const cells = fillCells(layer.data, width, height, { x: point.x / tw, y: point.y / th }, paint.tile, paint.stamp);
            if (cells.length) {
              filling.current = true; setStrokeView({ cells, layer: paint.layer, tile: paint.tile });
              void onPaint(cells).finally(() => { filling.current = false; setStrokeView(null); });
            }
            return;
          }
          e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId);
          setBrushCell(null);
          stroke.current = { pointerId: e.pointerId, cells: new Map(), last: null, origin: null, ...paint };
          paintAt(e); return;
        }
        if (e.button === 0 && placementActive) {
          e.currentTarget.focus({ preventScroll: true });
          const rect = e.currentTarget.getBoundingClientRect();
          const point = mapPoint(view, { x: e.clientX - rect.left, y: e.clientY - rect.top }, map);
          if (point) onPlace?.(point);
          return;
        }
        if (e.button === 0) onSelectMap?.();
        if (e.button !== 1) return;
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
        pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; setPanning(true);
      }}
      onPointerMove={e => {
        if (stroke.current?.pointerId === e.pointerId) { paintAt(e); return; }
        const drag = actorDrag.current;
        if (drag?.pointerId === e.pointerId) {
          drag.point = mapDragPoint(view, drag.origin, { x: e.clientX - drag.x, y: e.clientY - drag.y }, map);
          setDragPoint(drag.point ? { id: drag.id, ...drag.point } : null); return;
        }
        const start = pan.current; if (!start || start.id !== e.pointerId) {
          if (brushPreview) {
            const rect = e.currentTarget.getBoundingClientRect();
            const point = mapPoint(view, { x: e.clientX - rect.left, y: e.clientY - rect.top }, map);
            const next = point ? { x: point.x / tw, y: point.y / th } : null;
            setBrushCell(current => current?.x === next?.x && current?.y === next?.y ? current : next);
          }
          return;
        }
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        setView(current => ({ ...current, x: current.x + dx, y: current.y + dy }));
      }}
      onPointerUp={e => {
        if (stroke.current?.pointerId === e.pointerId) {
          paintAt(e); const cells = [...stroke.current.cells.values()]; stroke.current = null;
          if (cells.length) void onPaint?.(cells).then(() => { if (!stroke.current) setStrokeView(null); })
            .catch(error => setErrors(current => [...current, `Paint not saved: ${String(error)}`])); else setStrokeView(null);
        }
        const drag = actorDrag.current;
        if (drag?.pointerId === e.pointerId) { if (drag.point && (drag.point.x !== drag.origin.x || drag.point.y !== drag.origin.y)) onMoveEntity?.(drag.id, drag.point); cancelDrag(); }
        if (pan.current?.id === e.pointerId) { pan.current = null; setPanning(false); }
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onPointerLeave={() => setBrushCell(null)}
      onPointerCancel={cancelDrag} onLostPointerCapture={() => { if (stroke.current || actorDrag.current || pan.current) cancelDrag(); }}>
    <svg aria-label="Loaded map layers" role="img" width={width * tw} height={height * th} viewBox={`0 0 ${width * tw} ${height * th}`} style={{ background: effectiveMapColour(map, scene).colour, imageRendering: mapImageRendering(zoom), transformOrigin: "0 0", transform: `translate(${view.x}px, ${view.y}px) scale(${zoom})` }}>
      {layers.filter(l => !(hidden[l.id] ?? l.visible === false)).map(layer => <g key={layer.id} opacity={layer.opacity ?? 1} transform={`translate(${(layer.x ?? 0) * tw + (layer.offsetx ?? 0)} ${(layer.y ?? 0) * th + (layer.offsety ?? 0)})`}>
        <title>{layer.name}</title>
        {layer.type === "tilelayer" && layer.id !== collisionId && layer.data && <MapTileLayer
          data={layer.data} columns={layer.width ?? width} rows={layer.height ?? Math.ceil(layer.data.length / (layer.width ?? width))}
          tileWidth={tw} tileHeight={th} tilesets={tilesets} images={images} zoom={zoom} />}
        {layer.type === "tilelayer" && layer.id === collisionId && layer.data?.map((gid, index) => {
          if (!gid) return null;
          const x = index % (layer.width ?? width) * tw, y = Math.floor(index / (layer.width ?? width)) * th;
          return <rect key={index} x={x} y={y} width={tw} height={th} fill="#ec5575" fillOpacity={0.3} stroke="#a92747" strokeWidth={0.5}><title>{`Blocked cell ${x / tw}, ${y / th}`}</title></rect>;
        })}
        {layer.type === "objectgroup" && layer.objects?.filter(o => o.visible !== false).map(object => {
          const artwork = showArtwork ? mapActorArtwork(document, scene, map.asset_id, object.id) : [];
          const actor = actors.find(actor => actor.id === object.id);
          const unbound = !!scene && !actor?.bindings.length && layer.id !== objectLayer?.id;
          const local = actor?.local ?? false;
          const dx = dragPoint?.id === object.id ? dragPoint.x - object.x : 0, dy = dragPoint?.id === object.id ? dragPoint.y - object.y : 0;
          return <g key={object.id} data-map-entity={object.id} style={{ cursor: movableEntities.includes(object.id) ? "grab" : onSelectEntity ? "pointer" : undefined }} transform={`translate(${dx - (local ? (layer.x ?? 0) * tw + (layer.offsetx ?? 0) : 0)} ${dy - (local ? (layer.y ?? 0) * th + (layer.offsety ?? 0) : 0)})`}
            onPointerDown={e => startActorDrag(e, object.id, object)}><title>{layer.id === SCENE_OBJECT_LAYER
              ? `${object.name} · column ${object.x / tw}, row ${object.y / th}` : `${object.name} · object:${object.id} · ${object.x}, ${object.y}`}</title>
            {!!artwork.length && <rect x={object.x} y={object.y} width={object.width || tw} height={object.height || th} fill="transparent" />}
            {artwork.length ? artwork.map(item => <foreignObject key={item.object.object_id} x={object.x + item.offsetX} y={object.y + item.offsetY} width={item.object.width} height={item.object.height} pointerEvents="none">
              <MapActorPreview key={item.object.animation_ref ?? item.frame.frame_id} frame={item.frame} animation={mapActorAnimation(document, item.object.animation_ref)} inverted={item.object.defaults.inverted} zoom={zoom} />
            </foreignObject>) : <><rect x={object.x} y={object.y} width={object.width || tw} height={object.height || th} fill={unbound ? "#758286" : "#20bce6"} fillOpacity={0.2} stroke={unbound ? "#758286" : "#007aab"} strokeDasharray={unbound ? "3 2" : undefined} strokeWidth={1.5} /><text x={object.x + 2} y={object.y + 10} fontSize={8} fill="#00354d" stroke="white" strokeWidth={2} paintOrder="stroke">{unbound ? "Unbound · " : ""}{actor?.label || object.name || `Object ${object.id}`}</text></>}
          </g>;
        })}
      </g>)}
      {grid && <g stroke="#46616b" strokeOpacity={0.25} strokeWidth={0.5} pointerEvents="none">{Array.from({ length: width + 1 }, (_, x) => <path key={`x${x}`} d={`M${x * tw} 0V${height * th}`} />)}{Array.from({ length: height + 1 }, (_, y) => <path key={`y${y}`} d={`M0 ${y * th}H${width * tw}`} />)}</g>}
      {paint && brushPreview && brushCell && !strokeView && brushCell.x < width && brushCell.y < height && !(hidden[paint.layer] ?? layers.find(l => l.id === paint.layer)?.visible === false) &&
        <svg x={brushCell.x * tw} y={brushCell.y * th} width={Math.min(brushPreview.width, width - brushCell.x) * tw} height={Math.min(brushPreview.height, height - brushCell.y) * th}
          overflow="hidden" pointerEvents="none" aria-label="Tile stamp preview">
          <g opacity={.55}><MapTileLayer data={brushPreview.tiles} columns={brushPreview.width} rows={brushPreview.height} tileWidth={tw} tileHeight={th} tilesets={tilesets} images={images} zoom={zoom} /></g>
          <rect x={0} y={0} width={Math.min(brushPreview.width, width - brushCell.x) * tw} height={Math.min(brushPreview.height, height - brushCell.y) * th} fill="none" stroke="#00bcd4" strokeWidth={2 / zoom} />
        </svg>}
      {placementMarker && !layers.some(layer => layer.type === "objectgroup" && (hidden[layer.id] ?? layer.visible === false)) && <g style={{ cursor: !paint && !placementActive && placementMarker.id !== undefined && movableEntities.includes(placementMarker.id) ? "grab" : undefined }} transform={dragPoint && dragPoint.id === placementMarker.id ? `translate(${dragPoint.x - placementMarker.x} ${dragPoint.y - placementMarker.y})` : undefined}
        onPointerDown={e => { if (placementMarker.id !== undefined) startActorDrag(e, placementMarker.id, placementMarker); }}>
        <rect x={placementMarker.x} y={placementMarker.y} width={tw} height={th} fill="transparent" stroke="#ef9e00" strokeWidth={2 / zoom} strokeDasharray={placementMarker.pending ? `${5 / zoom} ${3 / zoom}` : undefined} />
        <text x={placementMarker.x} y={placementMarker.y - 4 / zoom} fontSize={12 / zoom} fill="#172421" stroke="white" strokeWidth={3 / zoom} paintOrder="stroke">{placementMarker.label}{placementMarker.pending ? " · setup" : ""}</text></g>}
      {selectedActor && placementMarker?.id !== selectedActor.id && !(hidden[selectedActor.layerId] ?? layers.find(layer => layer.id === selectedActor.layerId)?.visible === false) && <g
        aria-label={`Selected object: ${selectedActor.label}`} pointerEvents="none">
        <rect x={selectedActor.x} y={selectedActor.y} width={selectedActor.width} height={selectedActor.height}
          fill="none" stroke="#ef9e00" strokeWidth={2 / zoom} />
        <text x={selectedActor.x} y={selectedActor.y - 4 / zoom} fontSize={12 / zoom} fill="#172421" stroke="white" strokeWidth={3 / zoom} paintOrder="stroke">{selectedActor.label}</text>
      </g>}
      {selectMode && layers.filter(l => l.id === activeLayer && !(hidden[l.id] ?? l.visible === false)).map(layer => {
        const layerActors = actors.filter(actor => actor.layerId === layer.id);
        if (layer.type === "objectgroup" && placementMarker?.id !== undefined && !layerActors.some(a => a.id === placementMarker.id)) layerActors.push({ ...placementMarker, id: placementMarker.id, assetId: map.asset_id, width: tw, height: th, visible: true, layerId: layer.id, local: true, entityRef: `object:${placementMarker.id}`, bindings: [] });
        const items = layer.type === "tilelayer" ? (layer.data ?? []).flatMap((tile, i) => tile ? [{ x: i % width, y: Math.floor(i / width), width: 1, height: 1, tile }] : [])
          : layerActors.filter(a => a.visible).map(a => ({ id: a.id, x: a.x / tw, y: a.y / th, width: a.width / tw, height: a.height / th,
            movable: !layerEditingDisabled && movableEntities.includes(a.id), deletable: !layerEditingDisabled && movableEntities.includes(a.id) }));
        return <MapBoxSelection key={`${viewKey}:${scene?.scene_id ?? ""}:${layer.id}`} items={items} columns={width} rows={height} tw={tw} th={th} zoom={zoom} disabled={layer.type === "tilelayer" && !!layerEditingDisabled}
          onDelete={async selected => {
            if (layer.type === "tilelayer") await onMoveTiles?.(layer.id, selected.map(p => ({ x: p.x, y: p.y, tile: 0 })));
            else if (onDeleteEntities) await onDeleteEntities(selected.map(p => p.id!));
            else throw new Error("Deletion is not available for these objects.");
          }}
          onSelect={onSelectEntity} onMove={async (selected, dx, dy) => {
            if (layer.type === "tilelayer") await onMoveTiles?.(layer.id, movedTileCells(selected, dx, dy));
            else await onMoveEntities?.(selected.map(p => ({ id: p.id!, x: (p.x + dx) * tw, y: (p.y + dy) * th })));
          }} />;
      })}
    </svg></div></div>
  </section>;
}
