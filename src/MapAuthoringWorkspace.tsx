import { useEffect, useState, type ComponentProps } from "react";
import { MapWorkspace } from "./MapWorkspace";
import { MapCreationPalette, type MapToolIcons } from "./MapCreationPalette";
import { editableNativeMap } from "./nativeMapTools";
import { paintPreferenceKey, readPaintPreference, writePaintPreference, type PaintPreference } from "./mapPaintPreferences";
import { mapTilesets, tileSource } from "./mapViewModel";
import { NativeMapInspector } from "./NativeMapInspector";
import { MapTilePicker } from "./MapTilePicker";
import type { NativeMapChange } from "../electron/nativeMaps";
import type { MapTool } from "./mapInteraction";
import { mapAttachmentName } from "./mapAttachment";
import type { SceneDocument, SceneCapabilities, ServiceHello } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { useAutomaticEditor } from "./useAutomaticEditor";
import { canSetUpMap, mapSetup, validateMapAttachment, newPlayer, placedPlayer, type WorldSetup, type PlayerSetup } from "./mapSetup";
import type { MapLayer } from "./mapViewModel";
import { supportsObjectCommand } from "./sceneCapabilities";
import { mapActors } from "./mapActors";
import { MapActorInspector } from "./MapActorInspector";

export function MapAuthoringWorkspace({ scene, layout, service, capability, disabled, saveContext, onSave, onDirty, onAssets, mapIcon, toolIcons, onNewMap, onEditMap, onDeletePlayer, onUseSprite, painting = false, paintError, onRetryPaint, ...props }:
  Omit<ComponentProps<typeof MapWorkspace>, "scene" | "inspectorChildren"> & { scene: SceneDocument; layout: SceneLayout; service: ServiceHello | null;
    capability?: SceneCapabilities; disabled: boolean; saveContext: AutomaticEditorContext;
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
  useEffect(() => () => onDirty(false), [onDirty]);
  const source: WorldSetup = layout.worldDraft?.value as WorldSetup ?? { map: layout.mapAttachment ?? mapSetup(scene), ...(selection === "player" && placedPlayer(scene, selected) ? { player: placedPlayer(scene, selected) } : {}) };
  const { value, edit, error, pending } = useAutomaticEditor(source, next => onSave({ ...layout, worldDraft: { value: next } }), saveContext, onDirty);
  const map = props.document.map_assets?.find(m => m.asset_id === value.map.asset);
  const actors = map ? mapActors(map, scene) : [];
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
  const player = value.player;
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
  const resumePlacement = !!layout.worldDraft?.value.player && !!player && (player.x === null || player.y === null);
  const canCreate = !!map && !locked && !pending && (!layout.worldDraft?.value.player || resumePlacement) && supportsObjectCommand(service, capability, "object.add");
  const setPlayer = (update: Partial<PlayerSetup>) => { if (player) edit({ ...value, player: { ...player, ...update } }); };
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
    const added = { ...(resumePlacement && player ? player : newPlayer(scene, map)), ...point };
    setSelected(added.objectId); setSelectedActorId(added.entityId); setSelection("player"); setTool("select"); edit({ ...value, player: added });
  };
  const playerForEntity = (id: number) => {
    if (player?.entityId === id) return player;
    const binding = scene.machine_logic?.world_positions?.find(b => b.entity_ref === `object:${id}`);
    return binding ? placedPlayer(scene, binding.object_ref) : undefined;
  };
  const selectEntity = (id: number) => {
    if (!actors.some(actor => actor.id === id) && player?.entityId !== id) return;
    setSelectedActorId(id); setTool("select");
    const chosen = playerForEntity(id);
    if (chosen && (!layout.worldDraft?.value.player || chosen.objectId === player?.objectId)) {
      setSelected(chosen.objectId); setSelection("player"); setTool("select");
    } else setSelection("actor");
  };
  const canDelete = selection === "player" && !!player && !locked && !pending && (!existing || !!onDeletePlayer);
  const deletePlayer = async () => {
    if (!canDelete || !player) return;
    setMapError("");
    if (existing) {
      setMapPending(true);
      try { await onDeletePlayer!(player.objectId); }
      catch (error) { setMapError(error instanceof Error ? error.message : String(error)); return; }
      finally { setMapPending(false); }
    } else edit({ map: value.map });
    setSelected(""); setSelection(null); setTool("select");
  };
  const chooseLayer = (label: string, id: number, type: string, change: (id: number) => void) => <label>{label}<select value={id} onChange={e => change(Number(e.target.value))}>
    <option value={0}>Choose layer…</option>{layers.filter(l => l.type === type).map(l => <option key={l.id} value={l.id}>{l.name || `Layer ${l.id}`}</option>)}
  </select></label>;
  const viewScene: SceneDocument = { ...scene, machine_logic: { ...(scene.machine_logic ?? { model: "scene_machines_v1", seed: 1, machines: [], events: [], routes: [], input_receivers: {}, timer_receivers: {} }),
    map_scene: { ...scene.machine_logic?.map_scene, asset_ref: value.map.asset, collision_layer: value.map.collision, object_layer: value.map.objects } } };
  const inspector = <>
    {selection === null && <p className="map-selection-hint">Select the map or an actor to inspect it.</p>}
    {selectedActor && <MapActorInspector actor={selectedActor} scene={scene} document={props.document} />}
    {selection === "map" && <section className="inspector-section map-setup-inspector"><h3>{scene.display_name} · Map</h3>
      {unavailable && <p>The connected backend does not expose Scene map editing.</p>}
      {map && <p role="status">{mapAttachmentName(map)} · {mapProblem ? "Layer setup incomplete" : "Attached to this Scene"}</p>}
      {map && native ? (tool !== "paint" && tool !== "fill" && tool !== "erase" && <NativeMapInspector map={map} disabled={locked || pending} onEdit={mapEdit} />) : map ? <fieldset disabled={locked}><strong>{mapAttachmentName(map)}</strong>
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
      <fieldset disabled={locked}>
        <label>Name<input value={player.name} onChange={e => setPlayer({ name: e.target.value })} /></label>
        <label>Artwork<select disabled={!!existing} value={player.artwork} onChange={e => setPlayer({ artwork: e.target.value })}>
          <option value="">Choose sprite or animation…</option>
          <optgroup label="Animations">{props.document.animations?.map(a => <option key={a.animation_id} value={`animation:${a.animation_id}`}>{a.display_name || a.animation_id}</option>)}</optgroup>
          <optgroup label="Sprites">{props.document.compiled_asset_frames?.map(f => <option key={f.frame_id} value={`frame:${f.frame_id}`}>{f.frame_id}</option>)}</optgroup>
        </select></label>
        {!existing && !props.document.compiled_asset_frames?.length && <button disabled={pending} onClick={() => onAssets("sprite")}>Import artwork…</button>}
        <label>Controlled by<select disabled={!!existing} value={player.owner} onChange={e => setPlayer({ owner: e.target.value })}>
          <option value="new">Create {player.name || "Player"} machine</option>{scene.machine_logic?.machines.map(m => <option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}
        </select></label>
        <div className="map-coordinate-fields">{(["x", "y"] as const).map(axis => <label key={axis}>World {axis}<input type="number" step={1} min={0} value={player[axis] ?? ""} onChange={e => setPlayer({ [axis]: e.target.value === "" ? null : Number(e.target.value) })} /></label>)}</div>
        <label>Facing<select value={player.facing} onChange={e => setPlayer({ facing: Number(e.target.value) })}>{[[0, "Left"], [1, "Right"], [2, "Up"], [3, "Down"]].map(([n, label]) => <option key={n} value={n}>{label}</option>)}</select></label>
        <label><input type="checkbox" checked={player.follow} onChange={e => setPlayer({ follow: e.target.checked })} />{toolIcons && <img src={toolIcons.camera} alt="" width={20} height={20} />}Camera follows this Player</label>
        <button type="button" disabled={!canDelete} onClick={() => void deletePlayer()}>Delete actor</button>
      </fieldset>
      {layout.worldDraft?.problem && <p role="status">{layout.worldDraft.problem}</p>}
    </section>}
    {error && <p role="alert">{error}</p>}
    {mapError && <p role="alert">{mapError}</p>}
    {paintError && <p role="alert">Paint edits are retained but could not be saved. {paintError} <button type="button" onClick={onRetryPaint}>Retry saving paint</button></p>}
  </>;
  const editable = (scene.machine_logic?.world_positions ?? []).flatMap(b => { const p = placedPlayer(scene, b.object_ref); return p ? [p.entityId] : []; });
  if (player && !editable.includes(player.entityId)) editable.push(player.entityId);
  return <MapWorkspace {...props} scene={viewScene} assetId={value.map.asset} inspectorChildren={inspector}
    selectedEntity={selection === "actor" || selection === "player" ? selectedActorId : undefined}
    selectMode={tool === "select" && native}
    onDeleteEntities={async ids => {
      if (locked || pending) throw new Error("Wait for the current edit to finish.");
      if (!existing && player && ids.length === 1 && ids[0] === player.entityId) edit({ map: value.map });
      else if (props.onDeleteEntities) await props.onDeleteEntities(ids);
      else throw new Error("Object deletion is unavailable.");
      setSelected(""); setSelection(null);
    }}
    onMoveTiles={async (layer, cells) => {
      if (locked || pending || !map || !onEditMap) throw new Error("Wait for the current edit to finish.");
      setMapPending(true);
      try { await onEditMap(map.asset_id, { kind: "stroke", layer, tile: 0, cells }); }
      finally { setMapPending(false); }
    }}
    onMoveEntities={async moves => {
      if (locked || pending) throw new Error("Wait for the current edit to finish.");
      if (layout.worldDraft?.value.player && player && moves.length === 1 && moves[0].id === player.entityId) {
        edit({ ...value, player: { ...player, x: moves[0].x, y: moves[0].y } });
      } else if (props.onMoveEntities) await props.onMoveEntities(moves);
    }}
    activeLayer={native ? (selection === "actor" || selection === "player" || tool === "player" ? value.map.objects : paintLayer) : undefined} layerEditingDisabled={locked || pending}
    onSelectLayer={native ? id => {
      setPaintLayer(id);
      if (id === 4) { setTool("select"); setSelection(player ? "player" : null); }
      else { setSelection("map"); if (tool === "player") setTool("select"); }
    } : undefined}
    palette={<MapCreationPalette mapIcon={mapIcon} icons={toolIcons} disabled={locked || pending} canPlacePlayer={canCreate}
      onSelectMap={map ? () => { setSelection("map"); setTool("select"); } : undefined}
      onNewMap={!map && onNewMap ? () => { setTool("select"); void mapEdit(); } : undefined}
      tool={tool} canPaint={native && !!onEditMap} onTool={next => { setTool(next); if (next === "paint" || next === "fill" || next === "erase") { setSelection("map"); if (paintLayer === 4) setPaintLayer(1); } }} />}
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
    movableEntities={locked || pending ? [] : layout.worldDraft?.value.player ? [player!.entityId] : editable}
    onMoveEntity={(id, point) => { const moved = playerForEntity(id); if (!moved || locked || pending) return; setSelected(moved.objectId); setSelection("player"); edit({ ...value, player: { ...moved, ...point } }); }}
    placementMarker={map && player && player.x !== null && player.y !== null && (selection === "player" || !existing) ? { id: player.entityId, x: player.x, y: player.y, label: player.name, pending: !!layout.worldDraft } : undefined} />;
}
