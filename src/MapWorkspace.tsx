import { useCallback, useEffect, useLayoutEffect, useRef, useState, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { MapActorPreview } from "./MapActorPreview";
import type { ProjectDocument, SceneDocument } from "./types";
import { fitMapViewport, mapActorAnimation, mapActorArtwork, mapTilesets, tileSource, zoomMapAt, mapWheelPixels, type MapViewport, type MapLayer } from "./mapViewModel";

export function MapLayersInspector({ layers, collisionId, hidden, onVisibility, showArtwork = false, onArtwork }: { layers: MapLayer[]; collisionId: unknown; hidden: Record<number, boolean>; onVisibility: (id: number, visible: boolean) => void; showArtwork?: boolean; onArtwork?: (show: boolean) => void }) {
  return <section className="inspector-section map-layers-inspector" aria-label="Map layers"><h3>Layers</h3>
    {onArtwork && <label><input type="checkbox" checked={showArtwork} onChange={e => onArtwork(e.target.checked)} />Show referenced actor artwork</label>}
    {layers.map(layer => <label key={layer.id}>
    <input type="checkbox" checked={!(hidden[layer.id] ?? layer.visible === false)} onChange={e => onVisibility(layer.id, e.target.checked)} />
    {layer.name || `Layer ${layer.id}`}<small>{layer.id === collisionId ? "Collision overlay" : layer.type === "objectgroup" ? showArtwork ? "Referenced artwork (markers if unavailable)" : "Actor position markers" : layer.type === "tilelayer" ? "Tiles" : `Unsupported: ${layer.type}`}</small>
  </label>)}<p>View-only: fixed authored positions with looping artwork previews at authored frame timing. No gameplay or live emulator state. Missing artwork keeps its labelled marker.</p></section>;
}

export function MapWorkspace({ document, scene, projectPath, inspectorTarget, views, onView }: { document: ProjectDocument; scene?: SceneDocument; projectPath: string; inspectorTarget?: HTMLElement | null; views?: Record<string, MapViewport>; onView?: (key: string, update: SetStateAction<MapViewport>) => void }) {
  const maps = document.map_assets ?? [];
  const bound = scene?.machine_logic?.map_scene;
  const [chosen, setChosen] = useState("");
  const map = maps.find(m => m.asset_id === (chosen || bound?.asset_ref)) ?? (!bound?.asset_ref ? maps[0] : undefined);
  const [hidden, setHidden] = useState<Record<number, boolean>>({});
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
  const [panning, setPanning] = useState(false);
  const zoom = view.zoom;
  const [grid, setGrid] = useState(true);
  const [showArtwork, setShowArtwork] = useState(false);
  const [images, setImages] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => { setChosen(""); }, [scene?.scene_id]);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const delta = mapWheelPixels(event.deltaY, event.deltaMode, rect.height);
      setView(current => zoomMapAt(current, { x: event.clientX - rect.left, y: event.clientY - rect.top }, current.zoom * Math.exp(-delta * 0.0015)));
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
      try { const url = await read(projectPath, map.source_path, t.image); if (!canceled) setImages(current => ({ ...current, [t.image]: url })); }
      catch (error) { if (!canceled) setErrors(current => [...current, `${t.image}: ${String(error)}`]); }
    }));
    return () => { canceled = true; };
  }, [projectPath, map]);
  if (!map) return <section className="state-graph-pane"><p>{bound?.asset_ref ? `Bound map ${String(bound.asset_ref)} is missing.` : "No map is loaded in this project."}</p></section>;
  const { width, height, tilewidth: tw, tileheight: th } = map.snapshot;
  const tilesets = mapTilesets(map), layers = map.snapshot.layers as MapLayer[];
  const collisionId = bound?.asset_ref === map.asset_id ? bound.collision_layer : undefined;
  return <section className="state-graph-pane map-view-workspace">
    <header className="map-view-toolbar"><strong>Map</strong>
      <select aria-label="Displayed map" value={map.asset_id} onChange={e => setChosen(e.target.value)}>{maps.map(m => <option key={m.asset_id} value={m.asset_id}>{m.asset_id} · {m.source_path}</option>)}</select>
      <label>Zoom <select aria-label="Map zoom" value={zoom} onChange={e => setView(current => zoomMapAt(current, { x: (viewport.current?.clientWidth ?? 0) / 2, y: (viewport.current?.clientHeight ?? 0) / 2 }, Number(e.target.value)))}>
        {![0.25, 0.5, 1, 2, 3, 4].includes(zoom) && <option value={zoom}>{Math.round(zoom * 100)}%</option>}
        {[0.25, 0.5, 1, 2, 3, 4].map(z => <option key={z} value={z}>{z * 100}%</option>)}</select></label>
      <button onClick={resetView}>Reset view</button>
      <label><input type="checkbox" checked={grid} onChange={e => setGrid(e.target.checked)} />Grid</label>
      <small>{width} × {height} cells · {width * tw} × {height * th} px</small>
      <small>Scroll to zoom · Middle-drag to pan</small>
    </header>
    {errors.map((error, i) => <p role="alert" key={i}>{error}</p>)}
    {inspectorTarget && createPortal(<MapLayersInspector layers={layers} collisionId={collisionId} hidden={hidden} showArtwork={showArtwork} onArtwork={setShowArtwork} onVisibility={(id, visible) => setHidden(current => ({ ...current, [id]: !visible }))} />, inspectorTarget)}
    <div className="map-view-body"><div ref={viewport} className={`map-view-scroll${panning ? " panning" : ""}`} aria-label="Map viewport"
      onAuxClick={e => { if (e.button === 1) e.preventDefault(); }}
      onPointerDown={e => {
        if (e.button !== 1) return;
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
        pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; setPanning(true);
      }}
      onPointerMove={e => {
        const start = pan.current; if (!start || start.id !== e.pointerId) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        setView(current => ({ ...current, x: current.x + dx, y: current.y + dy }));
      }}
      onPointerUp={e => { if (pan.current?.id !== e.pointerId) return; pan.current = null; setPanning(false); if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}
      onPointerCancel={() => { pan.current = null; setPanning(false); }} onLostPointerCapture={() => { pan.current = null; setPanning(false); }}>
    <svg aria-label="Loaded map layers" role="img" width={width * tw} height={height * th} viewBox={`0 0 ${width * tw} ${height * th}`} style={{ background: "#fff", imageRendering: "pixelated", transformOrigin: "0 0", transform: `translate(${view.x}px, ${view.y}px) scale(${zoom})` }}>
      {layers.filter(l => !(hidden[l.id] ?? l.visible === false)).map(layer => <g key={layer.id} opacity={layer.opacity ?? 1} transform={`translate(${(layer.x ?? 0) * tw + (layer.offsetx ?? 0)} ${(layer.y ?? 0) * th + (layer.offsety ?? 0)})`}>
        <title>{layer.name}</title>
        {layer.type === "tilelayer" && layer.data?.map((gid, index) => {
          if (!gid) return null;
          const x = index % (layer.width ?? width) * tw, y = Math.floor(index / (layer.width ?? width)) * th;
          if (layer.id === collisionId) return <rect key={index} x={x} y={y} width={tw} height={th} fill="#ec5575" fillOpacity={0.3} stroke="#a92747" strokeWidth={0.5}><title>{`Blocked cell ${x / tw}, ${y / th}`}</title></rect>;
          const tile = tileSource(gid, tilesets), image = tile && images[tile.tileset.image];
          if (!tile || !image) return <rect key={index} x={x} y={y} width={tw} height={th} fill="#dedede" stroke="#aaa"><title>{`Tile ${gid}: image unavailable`}</title></rect>;
          return <svg key={index} x={x} y={y} width={tw} height={th} viewBox="0 0 1 1" preserveAspectRatio="none"><g transform={tile.transform}><svg width="1" height="1" viewBox={`${tile.x} ${tile.y} ${tile.tileset.tilewidth} ${tile.tileset.tileheight}`} preserveAspectRatio="none"><image href={image} width={tile.tileset.imagewidth} height={tile.tileset.imageheight} /></svg></g></svg>;
        })}
        {layer.type === "objectgroup" && layer.objects?.filter(o => o.visible !== false).map(object => {
          const artwork = showArtwork ? mapActorArtwork(document, scene, map.asset_id, object.id) : [];
          return <g key={object.id}><title>{`${object.name} · object:${object.id} · ${object.x}, ${object.y}`}</title>
            {artwork.length ? artwork.map(item => <foreignObject key={item.object.object_id} x={object.x + item.offsetX} y={object.y + item.offsetY} width={item.object.width} height={item.object.height} pointerEvents="none">
              <MapActorPreview key={item.object.animation_ref ?? item.frame.frame_id} frame={item.frame} animation={mapActorAnimation(document, item.object.animation_ref)} inverted={item.object.defaults.inverted} />
            </foreignObject>) : <><rect x={object.x} y={object.y} width={object.width || tw} height={object.height || th} fill="#20bce6" fillOpacity={0.2} stroke="#007aab" strokeWidth={1.5} /><text x={object.x + 2} y={object.y + 10} fontSize={8} fill="#00354d" stroke="white" strokeWidth={2} paintOrder="stroke">{object.name || `Object ${object.id}`}</text></>}
          </g>;
        })}
      </g>)}
      {grid && <g stroke="#46616b" strokeOpacity={0.25} strokeWidth={0.5} pointerEvents="none">{Array.from({ length: width + 1 }, (_, x) => <path key={`x${x}`} d={`M${x * tw} 0V${height * th}`} />)}{Array.from({ length: height + 1 }, (_, y) => <path key={`y${y}`} d={`M0 ${y * th}H${width * tw}`} />)}</g>}
    </svg></div></div>
  </section>;
}
