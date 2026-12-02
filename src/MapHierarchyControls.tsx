import { useState, type ReactNode } from "react";
import { Unlink } from "lucide-react";
import type { ProjectDocument, SceneDocument } from "./types";
import type { MapLayerRoles } from "./sceneMapAttachment";
import { mapDisplayName } from "./mapDisplayName";
import { HIERARCHY_MAP_DRAG, readHierarchyMapDrag } from "./mapHierarchy";

export function MapHierarchyRow({ assetId, name, projectPath, icon, selected, shared, missing, disabled, onSelect, onDetach }: {
  assetId: string; name: string; projectPath: string; icon: string; selected: boolean;
  shared: boolean; missing?: boolean; disabled: boolean; onSelect: () => void; onDetach?: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return <div className="hierarchy-map-item" onKeyDown={e => e.stopPropagation()}>
    <div className={`hierarchy-map-row ${selected ? "selected" : ""}`}>
      <button type="button" className="hierarchy-map-select" aria-pressed={selected} onClick={onSelect}
        disabled={missing} draggable={!disabled && !missing}
        title={missing ? "Map asset is missing" : `${name} · Drag onto a Scene to attach. Existing attachments are kept.`}
        onDragStart={e => {
          if (disabled || missing) { e.preventDefault(); return; }
          e.stopPropagation(); e.dataTransfer.effectAllowed = "copy";
          e.dataTransfer.setData(HIERARCHY_MAP_DRAG, JSON.stringify({ project: projectPath, asset: assetId }));
        }}>
        <img src={icon} alt="" /><span>{name}</span>
        {shared && <small title="The same map asset is used by multiple Scenes">Shared</small>}
        {missing && <small>Missing</small>}
      </button>
      {onDetach && <button type="button" className="hierarchy-map-detach" title="Detach from this Scene (keep map asset)"
        aria-label={`Detach ${name} from this Scene`} disabled={disabled || pending} onClick={async () => {
          setPending(true); setError("");
          try { await onDetach(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
          finally { setPending(false); }
        }}><Unlink size={14} aria-hidden="true" /></button>}
    </div>
    {error && <p className="hierarchy-map-error" role="alert">{error}</p>}
  </div>;
}

/** A Scene owns attachment. Native maps attach on drop; imported maps ask for layer roles here. */
export function SceneMapDropTarget({ scene, document, projectPath, mapNames, nativeLayers, enabled, onAttach, children }: {
  scene: SceneDocument; document: ProjectDocument; projectPath: string; mapNames?: Record<string, string>;
  nativeLayers?: MapLayerRoles; enabled: boolean; children: ReactNode;
  onAttach: (assetId: string, roles: MapLayerRoles) => Promise<void>;
}) {
  const [over, setOver] = useState(false), [pending, setPending] = useState(false), [error, setError] = useState("");
  const [choosing, setChoosing] = useState("");
  const [roles, setRoles] = useState<MapLayerRoles>({ background: 0, details: 0, collision: 0 });
  const map = document.map_assets?.find(map => map.asset_id === choosing);
  const attach = async (id: string, layers: MapLayerRoles) => {
    if (!enabled || pending) return;
    setPending(true); setError("");
    try { await onAttach(id, layers); setChoosing(""); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setPending(false); }
  };
  return <div className={`scene-map-drop-target ${over ? "map-drag-over" : ""}`}
    onDragOver={e => {
      if (!e.dataTransfer.types.includes(HIERARCHY_MAP_DRAG)) return;
      e.stopPropagation(); e.preventDefault(); e.dataTransfer.dropEffect = enabled && !pending ? "copy" : "none";
      setOver(enabled && !pending);
    }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
    onDrop={async e => {
      if (!e.dataTransfer.types.includes(HIERARCHY_MAP_DRAG)) return;
      e.preventDefault(); e.stopPropagation(); setOver(false);
      if (!enabled || pending) return;
      const id = readHierarchyMapDrag(e.dataTransfer.getData(HIERARCHY_MAP_DRAG), projectPath, document);
      if (!id) { setError("Drag a map from this project’s hierarchy."); return; }
      const dropped = document.map_assets!.find(map => map.asset_id === id)!;
      setError(""); setChoosing("");
      if (dropped.source_kind === "native" && nativeLayers) await attach(id, nativeLayers);
      else { setChoosing(id); setRoles({ background: 0, details: 0, collision: 0 }); }
    }}>
    {children}
    {over && <span className="hierarchy-map-drop-hint">Attach map to {scene.display_name}</span>}
    {map && <form className="hierarchy-map-layers" onKeyDown={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); void attach(map.asset_id, roles); }}>
      <strong>{mapDisplayName(map.asset_id, mapNames)} → {scene.display_name}</strong>
      <fieldset disabled={!enabled || pending}><legend>Choose map layers</legend>
        {([['background', 'Background'], ['details', 'Details'], ['collision', 'Collision']] as const).map(([key, label]) => <label key={key}>{label}
          <select required value={roles[key]} aria-label={`${label} attachment layer`} onChange={e => setRoles(current => ({ ...current, [key]: Number(e.target.value) }))}>
            <option value={0}>Choose layer…</option>{map.snapshot.layers.filter(layer => layer.type === 'tilelayer').map(layer => <option key={layer.id} value={layer.id}>{layer.name || `Layer ${layer.id}`}</option>)}
          </select></label>)}
        <div><button type="submit" disabled={new Set(Object.values(roles)).size !== 3 || Object.values(roles).includes(0)}>Attach</button>
          <button type="button" onClick={() => setChoosing("")}>Cancel</button></div>
      </fieldset>
    </form>}
    {error && <p className="hierarchy-map-error" role="alert">{error}</p>}
  </div>;
}
