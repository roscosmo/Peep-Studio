import { Eye, EyeOff, Image, Layers, Shield, Box } from "lucide-react";
import type { MapLayer } from "./mapViewModel";

export function MapLayerToolbar({ layers, collisionId, hidden, activeLayer, onSelect, onVisibility, showArtwork, onArtwork, disabled }: {
  layers: MapLayer[]; collisionId: unknown; hidden: Record<number, boolean>; activeLayer?: number;
  onSelect?: (id: number) => void; onVisibility: (id: number, visible: boolean) => void;
  showArtwork: boolean; onArtwork: (show: boolean) => void; disabled?: boolean;
}) {
  let background = 0;
  return <div className="map-layer-toolbar" role="group" aria-label="Map layers">
    {layers.map(layer => {
      const actors = layer.type === "objectgroup", collision = layer.id === collisionId;
      const name = actors ? "Objects" : layer.name || (collision ? "Collision" : `Layer ${layer.id}`);
      const label = actors ? "Objects" : collision ? "Collision" : `BG${++background}`;
      const Icon = actors ? Box : collision ? Shield : Layers;
      const visible = !(hidden[layer.id] ?? layer.visible === false);
      return <div key={layer.id} className={`map-layer-control${activeLayer === layer.id ? " is-selected" : ""}${visible ? "" : " is-hidden"}`}>
        <button type="button" className="map-layer-select" aria-label={`Edit ${name}`} aria-pressed={activeLayer === layer.id}
          disabled={disabled || !onSelect} title={`${name} · ${actors ? "Select and move objects" : "Select editing layer"}${visible ? "" : " · hidden"}`}
          onClick={() => onSelect?.(layer.id)}><Icon size={18} aria-hidden="true" /><span>{label}</span></button>
        <button type="button" className="map-layer-visibility" aria-label={`${visible ? "Hide" : "Show"} ${name}`} aria-pressed={visible}
          title={`${visible ? "Hide" : "Show"} ${name}`} onClick={() => onVisibility(layer.id, !visible)}>
          {visible ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
        </button>
        {actors && <button type="button" className="map-layer-artwork" aria-label="Show referenced object artwork" aria-pressed={showArtwork}
          title={showArtwork ? "Object artwork shown · switch to placeholders" : "Object placeholders shown · switch to artwork"}
          onClick={() => onArtwork(!showArtwork)}><Image size={16} aria-hidden="true" /></button>}
      </div>;
    })}
  </div>;
}
