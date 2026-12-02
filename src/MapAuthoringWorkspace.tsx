import { useEffect, useState, type ComponentProps } from "react";
import { MapWorkspace } from "./MapWorkspace";
import { MapCreationPalette, type MapToolIcons } from "./MapCreationPalette";
import { editableNativeMap } from "./nativeMapTools";
import { paintPreferenceKey, readPaintPreference, writePaintPreference, type PaintPreference } from "./mapPaintPreferences";
import { mapTilesets, tileSource } from "./mapViewModel";
import { NativeMapInspector } from "./NativeMapInspector";
import { MapTilePicker } from "./MapTilePicker";
import { MapBaseColourEditor, type MapColourControls } from "./MapBaseColourEditor";
import type { NativeMapChange } from "../electron/nativeMaps";
import type { MapTool } from "./mapInteraction";
import { mapDisplayName } from "./mapDisplayName";
import { MapNameField } from "./MapNameField";
import type { SceneDocument, SceneCapabilities, ServiceHello } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { useAutomaticEditor } from "./useAutomaticEditor";
import { canSetUpMap, mapSetup, localEntities, validateMapAttachment, mapObjectDrafts, newMapObject, placedPlayer, type WorldSetup, type PlayerSetup } from "./mapSetup";
import type { MapLayer } from "./mapViewModel";
import { supportsObjectCommand } from "./sceneCapabilities";
import { mapObjectPresentation } from "./mapObjectPresentation";
import { mapActors } from "./mapActors";
import { MapActorInspector } from "./MapActorInspector";

export function MapAuthoringWorkspace({ scene, layout, service, capability, disabled, saveContext, onSave, onDirty, onAssets, mapIcon, toolIcons, onNewMap, onEditMap, onRenameMap, onDeletePlayer, onUseSprite, painting = false, paintError, onRetryPaint, colourEnabled, colourIssues, onColourCommands, ...props }:
  Omit<ComponentProps<typeof MapWorkspace>, "scene" | "inspectorChildren"> & MapColourControls & { scene: SceneDocument; layout: SceneLayout; service: ServiceHello | null;
    capability?: SceneCapabilities; disabled: boolean; saveContext: AutomaticEditorContext;
    onRenameMap?: (id: string, name: string) => Promise<void>;
    painting?: boolean; paintError?: string; onRetryPaint?: () => void;
    onSave: (layout: SceneLayout) => Promise<AutomaticSaveResult>; onDirty: (dirty: boolean) => void;
    mapIcon: string; toolIcons?: MapToolIcons; onAssets: (kind: "map" | "sprite") => void; onNewMap?: () => Promise<void>; onEditMap?: (id: string, change: NativeMapChange) => Promise<void>; onDeletePlayer?: (id: string) => Promise<void>; onUseSprite?: (mapId: string, assetId: string) => Promise<void> }) {
  const [selected, setSelected] = useState(() => String((layout.worldDraft?.value.player as PlayerSetup | undefined)?.objectId ?? ""));
  const [selection, setSelection] = useState<"map" | "player" | "actor" | null>(() => selected ? "player" : layout.worldDraft || layout.mapAttachment ? "map" : null);
  const [selectedActorId, setSelectedActorId] = useState<number>();
  const [tool, setTool] = useState<MapTool>("select");
  const [paintLayer, setPaintLayer] = useState(1);
  const [brushes, setBrushes] = useState<Record<string, PaintPreference>>({});
  const [mapError, setMapError] = useState("");
  const [mapPending, setMapPending] = useState(false);
  const [typeName, setTypeName] = useState("");
  useEffect(() => () => onDirty(false), [onDirty]);
  const saved = layout.worldDraft?.value as WorldSetup | undefined;
  const source: WorldSetup = { map: saved?.map ?? layout.mapAttachment ?? mapSetup(scene), objects: saved ? mapObjectDrafts(saved) : {}, ...(saved?.deleted ? { deleted: saved.deleted } : {}) };
  const { value, edit, error, pending } = useAutomaticEditor(source, next => onSave({ ...layout, worldDraft: { value: next } }), saveContext, onDirty);
  const map = props.document.map_assets?.find(m => m.asset_id === value.map.asset);
  const viewScene = mapObjectPresentation(scene, props.document, value);
  const actors = map ? mapActors(map, viewScene) : [];
  const selectedActor = selection === "actor" || selection === "player" ? actors.find(a => a.id === selectedActorId) : undefined;
  const brushKey = paintPreferenceKey(props.projectPath, value.map.asset);
  const brush = brushes[brushKey] ?? readPaintPreference(brushKey);
  const sheets = map ? mapTilesets(map) : [];
  const validBrush = !!tileSource(brush.tile, sheets) && (!brush.stamp || brush.stamp.tiles.every(tile => !tile || !!tileSource(tile, sheets)));
  const paintTile = validBrush ? brush.tile : 2, paintStamp = validBrush ? brush.stamp : undefined;
  const updateBrush = (change: Partial<PaintPreference>) => {
    const next = { ...brush, tile: paintTile, stamp: paintStamp, ...change };
    writePaintPreference(brushKey, next);
    setBrushes(current => ({ ...current, [brushKey]: next }));
  };
  const layers = (map?.snapshot.layers ?? []) as MapLayer[];
  const player = value.objects?.[selected] ?? placedPlayer(scene, selected);
  const existing = player && scene.objects?.some(o => o.object_id === player.objectId);
  const unavailable = !canSetUpMap(service, capability);
  const locked = disabled || unavailable || mapPending;
  const native = editableNativeMap(map);
  let mapProblem = "";
  if (map) { try { validateMapAttachment(props.document, scene, value.map); } catch (error) { mapProblem = error instanceof Error ? error.message : String(error); } }
  const mapEdit = async (change?: NativeMapChange) => {
    if (locked || pending || (change ? !onEditMap || !map : !onNewMap)) return;
    setMapError(""); setMapPending(true);
    try {
      if (change && map) await onEditMap!(map.asset_id, change); else await onNewMap!();
      setSelection("map");
    } catch (error) { setMapError(error instanceof Error ? error.message : String(error)); }
    finally { setMapPending(false); }
  };
  const canCreate = !!map && !unavailable && !mapPending;
  const setPlayer = (update: Partial<PlayerSetup>) => { if (player) edit({ ...value, objects: { ...value.objects, [player.objectId]: { ...player, ...update } } }); };
  const typeRef = player?.typeRef ?? (player ? layout.objectCatalog?.assignments[player.objectId] : undefined);
  const saveObjectType = async () => {
    if (!player || !typeName.trim() || locked || pending) return;
    const catalog = layout.objectCatalog ?? { types: {}, assignments: {} };
    if (Object.values(catalog.types).some(t => t.name.toLowerCase() === typeName.trim().toLowerCase())) { setMapError("That type name already exists."); return; }
    let n = 1; while (catalog.types[`type_${n}`]) n++;
    const id = `type_${n}`;
    setMapPending(true);
    try {
      const result = await onSave({ ...layout, objectCatalog: { types: { ...catalog.types, [id]: { name: typeName.trim(), artwork: player.artwork, base: player.objectType ?? "player" } }, assignments: { ...catalog.assignments, [player.objectId]: id } }, worldDraft: { value: { ...value, objects: { ...value.objects, [player.objectId]: { ...player, typeRef: id } } } } });
      if (!result.ok) throw new Error(result.error);
      setTypeName("");
    } catch (error) { setMapError(error instanceof Error ? error.message : String(error)); }
    finally { setMapPending(false); }
  };
  const attachMap = (asset: string) => {
    if (locked || pending || !props.document.map_assets?.some(m => m.asset_id === asset)) return;
    setSelection("map"); setTool("select");
    if (asset !== value.map.asset) edit({ ...value, map: { asset, backgrounds: [0, 0], collision: 0, objects: 0 } });
  };
  const useSprite = async (assetId: string) => {
    if (locked || pending || !map || !onUseSprite) throw new Error("Wait for the current map edit to finish.");
    setMapError(""); setMapPending(true);
    try { await onUseSprite(map.asset_id, assetId); }
    finally { setMapPending(false); }
  };
  const placePlayer = (point: { x: number; y: number }) => {
    if (!map || !canCreate) return;
    const added = { ...newMapObject(viewScene, map, "custom"), ...point };
    const reserved = new Set([...(value.deleted ?? []), ...(scene.objects ?? []).map(o => o.object_id), ...Object.keys(value.objects ?? {})]);
    while (reserved.has(added.objectId)) added.objectId = `${added.objectId}_next`;
    const entities = new Set([...localEntities(scene), ...localEntities(viewScene)].map(e => e.id));
    while (entities.has(added.entityId)) added.entityId++;
    setSelected(added.objectId); setSelectedActorId(added.entityId); setSelection("player"); setTool("select"); edit({ ...value, objects: { ...value.objects, [added.objectId]: added } });
  };
  const playerForEntity = (id: number) => {
    const draft = Object.values(value.objects ?? {}).find(p => p.entityId === id);
    if (draft) return draft;
    const binding = scene.machine_logic?.world_positions?.find(b => b.entity_ref === `object:${id}`);
    return binding ? placedPlayer(scene, binding.object_ref) : undefined;
  };
  const selectEntity = (id: number) => {
    if (!actors.some(actor => actor.id === id) && player?.entityId !== id) return;
    setSelectedActorId(id); setTool("select");
    const chosen = playerForEntity(id);
    if (chosen) {
      setSelected(chosen.objectId); setSelection("player"); setTool("select");
    } else setSelection("actor");
  };
  const canDelete = selection === "player" && !!player && !mapPending;
  const removeObjects = (ids: string[]) => {
    const objects = Object.fromEntries(Object.entries(value.objects ?? {}).filter(([id]) => !ids.includes(id)));
    edit({ ...value, objects, deleted: [...new Set([...(value.deleted ?? []), ...ids])] });
    setSelected(""); setSelectedActorId(undefined); setSelection(null); setTool("select");
  };
  const deletePlayer = () => { if (canDelete && player) removeObjects([player.objectId]); };
  const chooseLayer = (label: string, id: number, type: string, change: (id: number) => void) => <label>{label}<select value={id} onChange={e => change(Number(e.target.value))}>
    <option value={0}>Choose layer…</option>{layers.filter(l => l.type === type).map(l => <option key={l.id} value={l.id}>{l.name || `Layer ${l.id}`}</option>)}
  </select></label>;
  const inspector = <>
    {selection === null && <p className="map-selection-hint">{tool === "player" ? "Click a map cell to place an object." : "Select the map or an object to inspect it."}</p>}
    {selectedActor && <MapActorInspector actor={selectedActor} scene={scene} document={props.document} />}
    {selection === "map" && <section className="inspector-section map-setup-inspector"><h3>{scene.display_name} · Map</h3>
      {unavailable && <p>The connected backend does not expose Scene map editing.</p>}
      {map && <p role="status">{mapDisplayName(map.asset_id, props.mapNames)} · {mapProblem ? "Layer setup incomplete" : "Attached to this Scene"}</p>}
      {map && onRenameMap && <MapNameField key={map.asset_id} name={mapDisplayName(map.asset_id, props.mapNames)} disabled={locked || pending} onRename={name => onRenameMap(map.asset_id, name)} />}
      {map && <MapBaseColourEditor key={map.asset_id} map={map} document={props.document} disabled={locked || pending} colourEnabled={colourEnabled} colourIssues={colourIssues} onColourCommands={onColourCommands} />}
      {map && native ? (tool !== "paint" && tool !== "fill" && tool !== "erase" && <NativeMapInspector map={map} disabled={locked || pending} onEdit={mapEdit} />) : map ? <fieldset disabled={locked}><strong>{mapDisplayName(map.asset_id, props.mapNames)}</strong>
        <p>Choose how this map's layers are used. Unfinished assignments are saved with the Scene.</p>
        {chooseLayer("Background 1", value.map.backgrounds[0], "tilelayer", id => edit({ ...value, map: { ...value.map, backgrounds: [id, value.map.backgrounds[1]] } }))}
        {chooseLayer("Background 2", value.map.backgrounds[1], "tilelayer", id => edit({ ...value, map: { ...value.map, backgrounds: [value.map.backgrounds[0], id] } }))}
        {chooseLayer("Collision", value.map.collision, "tilelayer", id => edit({ ...value, map: { ...value.map, collision: id } }))}
        {chooseLayer("Objects", value.map.objects, "objectgroup", id => edit({ ...value, map: { ...value.map, objects: id } }))}
        <small>Grid: {map.snapshot.tilewidth} × {map.snapshot.tileheight} world pixels.</small>
      </fieldset> : <p>Create a map using the canvas palette.</p>}
      {native && map && (tool === "paint" || tool === "fill") && paintLayer !== 3 && <div className="map-tile-inspector">
        <MapTilePicker key={map.asset_id} map={map} assets={props.document.assets ?? []} projectPath={props.projectPath} tile={paintTile}
          chosenSheet={brush.sheet} onSheetChange={sheet => updateBrush({ sheet })} fill={tool === "fill"}
          stamp={paintStamp} disabled={locked || pending} onTile={tile => updateBrush({ tile, stamp: undefined })}
          onStamp={stamp => updateBrush({ tile: stamp.tiles[0], stamp })} onUseAsset={onUseSprite ? useSprite : undefined} />
      </div>}
      {native && paintLayer === 3 && (tool === "paint" || tool === "fill" || tool === "erase") && <small>{tool === "fill" ? "Click to block a connected clear area on the Collision layer." : "Paint blocks movement; erase clears a cell."}</small>}
      {mapProblem && <p role="status">{mapProblem}</p>}
    </section>}
    {selection === "player" && player && <section className="inspector-section map-setup-inspector"><h3>{selectedActor ? "Placement" : player.name || "Player"}</h3>
      <fieldset disabled={mapPending}>
        <label>Type<select value={typeRef || player.objectType || "player"} onChange={e => {
          const preset = layout.objectCatalog?.types[e.target.value];
          setPlayer({ typeRef: preset ? e.target.value : "", objectType: preset?.base ?? e.target.value as "player" | "custom", ...(!existing && preset ? { artwork: preset.artwork } : {}) });
        }}>
          <option value="custom">Custom</option><option value="player">Player</option>
          {Object.entries(layout.objectCatalog?.types ?? {}).map(([id, type]) => <option key={id} value={id}>{type.name}</option>)}
        </select></label>
        <details><summary>Save as a custom type</summary><label>Type name<input value={typeName} onChange={e => setTypeName(e.target.value)} placeholder="Chest, Door…" /></label>
          <small>Saves artwork and base setup for new objects in this Scene. Gameplay logic remains separate.</small>
          <button type="button" disabled={pending || !typeName.trim()} onClick={() => void saveObjectType()}>Save type</button></details>
        <label>Name<input value={player.name} onChange={e => setPlayer({ name: e.target.value })} /></label>
        <label>Artwork<select disabled={!!existing} value={player.artwork} onChange={e => setPlayer({ artwork: e.target.value })}>
          <option value="">Choose sprite or animation…</option>
          <optgroup label="Animations">{props.document.animations?.map(a => <option key={a.animation_id} value={`animation:${a.animation_id}`}>{a.display_name || a.animation_id}</option>)}</optgroup>
          <optgroup label="Sprites">{props.document.compiled_asset_frames?.map(f => <option key={f.frame_id} value={`frame:${f.frame_id}`}>{f.frame_id}</option>)}</optgroup>
        </select></label>
        {!existing && !props.document.compiled_asset_frames?.length && <button disabled={pending} onClick={() => onAssets("sprite")}>Import artwork…</button>}
        <label>Controlled by<select disabled={!!existing} value={player.owner} onChange={e => setPlayer({ owner: e.target.value })}>
          <option value="">Choose a machine…</option>
          <option value="new">Create {player.name || "Player"} machine</option>{scene.machine_logic?.machines.map(m => <option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}
        </select></label>
        <div className="map-coordinate-fields">{(["x", "y"] as const).map(axis => {
          const cell = (axis === "x" ? map?.snapshot.tilewidth : map?.snapshot.tileheight) ?? 1;
          return <label key={axis}>{axis === "x" ? "Grid column" : "Grid row"}<input type="number" step={1} min={0} value={player[axis] === null ? "" : player[axis] / cell} onChange={e => setPlayer({ [axis]: e.target.value === "" ? null : Number(e.target.value) * cell })} /></label>;
        })}</div><small>Grid coordinates start at 0.</small>
        {player.objectType !== "custom" && <label>Facing<select value={player.facing} onChange={e => setPlayer({ facing: Number(e.target.value) })}>{[[0, "Left"], [1, "Right"], [2, "Up"], [3, "Down"]].map(([n, label]) => <option key={n} value={n}>{label}</option>)}</select></label>}
        <label><input type="checkbox" checked={player.follow} onChange={e => setPlayer({ follow: e.target.checked })} />{toolIcons && <img src={toolIcons.camera} alt="" width={20} height={20} />}Camera follows this object</label>
        <button type="button" disabled={!canDelete} onClick={() => void deletePlayer()}>Delete object</button>
      </fieldset>
    </section>}
    {error && <p role="alert">{error}</p>}
    {mapError && <p role="alert">{mapError}</p>}
    {paintError && <p role="alert">Paint edits are retained but could not be saved. {paintError} <button type="button" onClick={onRetryPaint}>Retry saving paint</button></p>}
  </>;
  const editable = (scene.machine_logic?.world_positions ?? []).flatMap(b => { const p = placedPlayer(scene, b.object_ref); return p ? [p.entityId] : []; });
  for (const object of Object.values(value.objects ?? {})) if (!editable.includes(object.entityId)) editable.push(object.entityId);
  return <MapWorkspace {...props} scene={viewScene} assetId={value.map.asset} inspectorChildren={inspector}
    selectedEntity={selection === "actor" || selection === "player" ? selectedActorId : undefined}
    selectMode={tool === "select" && native}
    onDeleteEntities={async ids => {
      const objects = ids.map(id => playerForEntity(id)?.objectId);
      if (objects.some(id => !id)) throw new Error("Select locally placed objects to delete.");
      removeObjects(objects as string[]);
    }}
    onMoveTiles={async (layer, cells) => {
      if (locked || pending || !map || !onEditMap) throw new Error("Wait for the current edit to finish.");
      setMapPending(true);
      try { await onEditMap(map.asset_id, { kind: "stroke", layer, tile: 0, cells }); }
      finally { setMapPending(false); }
    }}
    onMoveEntities={async moves => {
      const objects = { ...value.objects };
      for (const move of moves) { const item = playerForEntity(move.id); if (item) objects[item.objectId] = { ...item, x: move.x, y: move.y }; }
      edit({ ...value, objects });
    }}
    activeLayer={native ? (selection === "actor" || selection === "player" || tool === "player" ? value.map.objects : paintLayer) : undefined} layerEditingDisabled={mapPending || unavailable}
    onSelectLayer={native ? id => {
      setPaintLayer(id);
      if (id === value.map.objects) { setTool("select"); setSelection(player ? "player" : null); }
      else { setSelection("map"); if (tool === "player") setTool("select"); }
    } : undefined}
    palette={<MapCreationPalette mapIcon={mapIcon} icons={toolIcons} disabled={mapPending || unavailable} canPlacePlayer={canCreate}
      onSelectMap={map ? () => { setSelection("map"); setTool("select"); } : undefined}
      onNewMap={!map && onNewMap ? () => { setTool("select"); void mapEdit(); } : undefined}
      tool={tool} canPaint={native && !!onEditMap} onTool={next => { setTool(next); if (next === "select" || next === "player") { setPaintLayer(value.map.objects); setSelection(player ? "player" : null); } if (next === "paint" || next === "fill" || next === "erase") { setSelection("map"); if (paintLayer === 4) setPaintLayer(1); } }} />}
    paint={(tool === "paint" || tool === "fill" || tool === "erase") && native && (!locked || painting) && !pending ? { layer: paintLayer, tile: tool === "erase" ? 0 : paintLayer === 3 ? 2 : paintTile, fill: tool === "fill",
      stamp: (tool === "paint" || tool === "fill") && paintLayer !== 3 && paintStamp && (paintStamp.width > 1 || paintStamp.height > 1) ? paintStamp : undefined } : undefined}
    onPaint={async cells => {
      if (!map || !onEditMap) throw new Error("Select an editable map.");
      await onEditMap(map.asset_id, { kind: "stroke", layer: paintLayer, tile: tool === "erase" ? 0 : paintLayer === 3 ? 2 : paintTile, cells });
    }}
    placementActive={tool === "player" && canCreate}
    onDeleteSelection={tool === "select" && canDelete ? deletePlayer : undefined}
    onPlace={placePlayer} onDropPlayer={canCreate ? placePlayer : undefined} onAttachMap={attachMap}
    onSelectMap={() => { if (tool === "select") setSelection("map"); }} onSelectEntity={selectEntity}
    movableEntities={mapPending ? [] : editable}
    onMoveEntity={(id, point) => { const moved = playerForEntity(id); if (!moved || mapPending) return; setSelected(moved.objectId); setSelection("player"); edit({ ...value, objects: { ...value.objects, [moved.objectId]: { ...moved, ...point } } }); }}
    placementMarker={undefined} />;
}
