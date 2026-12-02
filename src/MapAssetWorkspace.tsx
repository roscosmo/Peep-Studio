import { useEffect, useRef, useState, type ComponentProps } from "react";
import { MapWorkspace } from "./MapWorkspace";
import { MapCreationPalette, type MapToolIcons } from "./MapCreationPalette";
import { MapTilePicker } from "./MapTilePicker";
import { MapBaseColourEditor, type MapColourControls } from "./MapBaseColourEditor";
import { MapAssetProperties, type MapUpdateCapability } from "./MapAssetProperties";
import { mapTilesets, tileSource } from "./mapViewModel";
import { paintPreferenceKey, readPaintPreference, writePaintPreference, type PaintPreference } from "./mapPaintPreferences";
import type { MapTool } from "./mapInteraction";
import type { NativeMapChange } from "../electron/nativeMaps";
import type { MapDimensions } from "../electron/incrementalMaps";
import { mapDisplayName } from "./mapDisplayName";
import type { SceneDocument } from "./types";
import { placedObjects, objectHandle, SCENE_OBJECT_LAYER, placeObjectCommand, moveObjectCommands, removeObjectCommands } from "./independentObjects";
import { PlacedObjectInspector } from "./PlacedObjectInspector";

// Tile edits target the shared asset; object edits target only the explicitly selected Scene.
export function MapAssetWorkspace({ document, disabled, mapIcon, toolIcons, onCreate, onRename, onEdit, onUseSprite, onAssets, paintError, updateCapability, diagnostics, colourEnabled, colourIssues, onColourCommands, focus, onSelectAsset, scene, onObjectCommands, ...canvas }:
  Pick<ComponentProps<typeof MapWorkspace>, "document" | "projectPath" | "inspectorTarget" | "views" | "onView" | "mapNames"> & MapColourControls & {
    disabled: boolean; mapIcon: string; toolIcons: MapToolIcons; paintError?: string;
    updateCapability?: MapUpdateCapability; diagnostics?: import("./types").ValidationIssue[];
    focus?: { id: string; serial: number; object?: string }; onSelectAsset?: (id: string) => void;
    scene?: SceneDocument; onObjectCommands?: (commands: Record<string, unknown>[]) => Promise<void>;
    onCreate: (size: MapDimensions, name: string) => Promise<void>; onEdit: (id: string, change: NativeMapChange) => Promise<void>;
    onRename?: (id: string, name: string) => Promise<void>;
    onUseSprite: (id: string, asset: string) => Promise<void>; onAssets: () => void;
  }) {
  const maps = document.map_assets ?? [];
  const [chosen, setChosen] = useState(focus?.id ?? "");
  const [creating, setCreating] = useState(!maps.length);
  const [tool, setTool] = useState<MapTool>("select");
  const [properties, setProperties] = useState(true);
  const [layer, setLayer] = useState(1);
  const [size, setSize] = useState<MapDimensions>({ width: 32, height: 24, tileWidth: 16, tileHeight: 16 });
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [baseColour, setBaseColour] = useState<"white" | "black">("white");
  const [newName, setNewName] = useState("New map");
  const [selectedObjectId, setSelectedObjectId] = useState("");
  const [brushes, setBrushes] = useState<Record<string, PaintPreference>>({});
  const previousMaps = useRef(maps.map(m => m.asset_id));
  const previousFocus = useRef<typeof focus>(undefined);
  useEffect(() => {
    if (!focus || (previousFocus.current?.id === focus.id && previousFocus.current?.serial === focus.serial)) return;
    previousFocus.current = focus;
    setChosen(focus.id); setCreating(false); setProperties(true); setTool("select"); setError("");
    setSelectedObjectId(focus.object ?? "");
    if (focus.object) { setProperties(false); setLayer(SCENE_OBJECT_LAYER); }
  }, [focus?.id, focus?.serial]);
  useEffect(() => {
    const added = maps.find(m => !previousMaps.current.includes(m.asset_id));
    previousMaps.current = maps.map(m => m.asset_id);
    if (added) { setChosen(added.asset_id); setCreating(false); setProperties(true); onSelectAsset?.(added.asset_id); }
  }, [maps]);
  const map = maps.find(m => m.asset_id === chosen) ?? maps[0];
  const objectScene = map && scene?.world?.map?.asset_ref === map.asset_id ? scene : undefined;
  const objects = placedObjects(objectScene);
  const selectedObject = objects.find(object => object.entity_id === selectedObjectId);
  const canPlace = !!objectScene && !!onObjectCommands;
  const createMode = creating || !map;
  const key = paintPreferenceKey(canvas.projectPath, map?.asset_id ?? "");
  const brush = brushes[key] ?? readPaintPreference(key), sheets = map ? mapTilesets(map) : [];
  const tile = tileSource(brush.tile, sheets) ? brush.tile : sheets[0]?.firstgid ?? 0;
  const stamp = brush.stamp?.tiles.every(t => t === 0 || tileSource(t, sheets)) ? brush.stamp : undefined;
  const updateBrush = (next: Partial<PaintPreference>) => {
    const value = { ...brush, tile, stamp, ...next };
    setBrushes(old => ({ ...old, [key]: value })); writePaintPreference(key, value);
  };
  const locked = disabled || working;
  const run = async (task: () => Promise<void>) => {
    setError(""); setWorking(true);
    try { await task(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setWorking(false); }
  };
  const newMap = () => { setCreating(true); setProperties(true); setTool("select"); setError(""); setNewName("New map"); };
  const selectTool = (next: MapTool) => {
    setTool(next); setCreating(false); setProperties(false);
    if (next === "player") setLayer(SCENE_OBJECT_LAYER);
    else if ((next === "paint" || next === "erase" || next === "fill") && layer === SCENE_OBJECT_LAYER) setLayer(1);
  };
  const paintTile = tool === "erase" ? 0 : layer === 3 ? 1 : tile;
  const painting = !createMode && !locked && (tool === "paint" || tool === "fill" || tool === "erase") && (layer === 3 || tool === "erase" || tile > 0);
  const inspector = <section className="map-setup-inspector">
    {createMode ? <>
      <h3>New map asset</h3>
      <form onSubmit={e => { e.preventDefault(); if (!locked && newName.trim()) void run(() => onCreate(colourEnabled ? { ...size, baseColour } : size, newName.trim())); }}>
        <fieldset disabled={locked}>
          <label>Name<input aria-label="New map name" required maxLength={512} value={newName} onChange={e => setNewName(e.target.value)} /></label>
          <div className="map-coordinate-fields">{([['width', 'Columns'], ['height', 'Rows'], ['tileWidth', 'Tile width'], ['tileHeight', 'Tile height']] as const).map(([field, label]) =>
            <label key={field}>{label}<input type="number" min={1} max={field.startsWith("tile") ? 256 : 128} required value={size[field]} onChange={e => setSize(old => ({ ...old, [field]: Number(e.target.value) }))} /></label>)}</div>
          <label>Base colour<select disabled={!colourEnabled} value={baseColour} onChange={e => setBaseColour(e.target.value as "white" | "black")}><option value="white">White</option><option value="black">Black</option></select></label>
          <button className="button primary" type="submit" disabled={!newName.trim()}>Create map</button>
        </fieldset>
      </form>
    </> : selectedObject && objectScene && !properties && layer === SCENE_OBJECT_LAYER && onObjectCommands ? <PlacedObjectInspector
      key={`${objectScene.scene_id}:${JSON.stringify(selectedObject)}`} object={selectedObject} scene={objectScene} document={document}
      disabled={locked} onApply={onObjectCommands} onAssets={onAssets} />
      : layer === SCENE_OBJECT_LAYER && objectScene && !properties ? <><h3>Objects · {objectScene.display_name}</h3>
        <p>{tool === "player" ? "Click a cell to place an object. Artwork and behavior can be added later." : "Click an object to edit it, or drag a box to select several. Delete removes the selected objects."}</p></>
      : (tool === "paint" || tool === "fill") && !properties ? layer === 3 ? <><h3>Paint collision</h3><p>Paint blocked cells. Use Erase to clear them.</p></> : <>
      <MapTilePicker map={map!} assets={document.assets ?? []} projectPath={canvas.projectPath} disabled={locked} tile={tile} stamp={stamp}
        onTile={tile => updateBrush({ tile, stamp: undefined })} onStamp={stamp => updateBrush({ tile: stamp.tiles[0], stamp })}
        chosenSheet={brush.sheet} onSheetChange={sheet => updateBrush({ sheet })} fill={tool === "fill"}
        onUseAsset={id => run(() => onUseSprite(map!.asset_id, id))} />
      <button className="button secondary" onClick={onAssets} disabled={locked}>Import artwork in Assets</button>
    </> : <>
      <MapAssetProperties key={`${map!.asset_id}:${map!.snapshot.width}:${map!.snapshot.height}`} map={map!} capability={updateCapability} disabled={locked}
        name={mapDisplayName(map!.asset_id, canvas.mapNames)} onRename={onRename ? name => onRename(map!.asset_id, name) : undefined}
        onResize={(width, height) => run(() => onEdit(map!.asset_id, { kind: "resize", width, height, tileSize: map!.snapshot.tilewidth }))} />
      <MapBaseColourEditor key={map!.asset_id} map={map!} document={document} disabled={locked} colourEnabled={colourEnabled} colourIssues={colourIssues} onColourCommands={onColourCommands} />
      <button className="button secondary" onClick={newMap} disabled={locked}>New map asset</button>
    </>}
    {(error || paintError) && <p role="alert">{error || paintError}</p>}
    {!!diagnostics?.length && <details><summary>Run / export issues ({diagnostics.length})</summary>{diagnostics.map((issue, i) => <p key={i}>{issue.message}<br /><code>{issue.path}</code></p>)}</details>}
  </section>;
  return <MapWorkspace {...canvas} document={document} scene={objectScene} assetId={map?.asset_id ?? ""} collisionLayer={3}
    inspectorChildren={inspector} activeLayer={layer} onSelectLayer={id => { setLayer(id); setProperties(false); if (id === SCENE_OBJECT_LAYER) setTool("select"); else if (tool === "player") setTool("select"); }} layerEditingDisabled={locked}
    onChooseAsset={id => { setChosen(id); setCreating(false); onSelectAsset?.(id); }} onNewAsset={newMap}
    onSelectMap={() => { if (tool === "select") { setProperties(true); setCreating(false); } }}
    palette={<MapCreationPalette assetOnly={!objectScene} mapIcon={mapIcon} icons={toolIcons} disabled={locked} canPlacePlayer={canPlace}
      tool={tool} onTool={selectTool} canPaint={!!map && !createMode} onNewMap={newMap}
      onSelectMap={map ? () => { setProperties(true); setCreating(false); setTool("select"); } : undefined} />}
    selectMode={!createMode && !locked && tool === "select"}
    placementActive={!createMode && !locked && tool === "player" && canPlace}
    onPlace={point => { if (objectScene && map && onObjectCommands) void run(async () => {
      const command = placeObjectCommand(objectScene, map, point); await onObjectCommands([command]);
      setSelectedObjectId(command.entity_id); setProperties(false); setLayer(SCENE_OBJECT_LAYER);
    }); }}
    selectedEntity={selectedObject ? objectHandle(selectedObject) : undefined}
    movableEntities={!locked && onObjectCommands ? objects.map(objectHandle) : []}
    onSelectEntity={id => { const object = objects.find(o => objectHandle(o) === id); if (object) { setSelectedObjectId(object.entity_id); setProperties(false); setLayer(SCENE_OBJECT_LAYER); } }}
    onMoveEntity={(id, point) => { if (objectScene && map && onObjectCommands) void run(() => onObjectCommands(moveObjectCommands(objectScene, map, [{ id, ...point }]))); }}
    onMoveEntities={async moves => { if (objectScene && map && onObjectCommands) await onObjectCommands(moveObjectCommands(objectScene, map, moves)); }}
    onDeleteEntities={async ids => { if (objectScene && onObjectCommands) { await onObjectCommands(removeObjectCommands(objectScene, ids)); setSelectedObjectId(""); } }}
    onMoveTiles={async (layer, cells) => { if (map) await onEdit(map.asset_id, { kind: "stroke", layer, tile: 0, cells }); }}
    paint={painting ? { layer, tile: paintTile, fill: tool === "fill", stamp: layer !== 3 && tool !== "erase" ? stamp : undefined } : undefined}
    onPaint={async cells => { if (map) await onEdit(map.asset_id, { kind: "stroke", layer, tile: paintTile, cells }); }} />;
}
