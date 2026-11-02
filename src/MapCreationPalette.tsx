import type { MapTool } from "./mapInteraction";

export const MAP_ASSET_DRAG = "application/x-peep-map-asset";
export const MAP_PLAYER_DRAG = "application/x-peep-map-player";
export type MapToolIcons = { select: string; paint: string; fill: string; erase: string; player: string; camera: string };

export function MapCreationPalette({ mapIcon, icons, disabled, canPlacePlayer, tool, onTool, onNewMap, onSelectMap, canPaint }: {
  onNewMap?: () => void; onSelectMap?: () => void; canPaint?: boolean; tool: MapTool; onTool: (tool: MapTool) => void;
  mapIcon: string; icons?: MapToolIcons; disabled: boolean; canPlacePlayer: boolean;
}) {
  return <div className="map-creation-palette" onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); } }}>
    <div className="scene-flow-tool-palette" role="toolbar" aria-label="Map authoring tools">
      <button type="button" title={onSelectMap ? "Map properties" : "New map"} aria-label={onSelectMap ? "Map properties" : "New map"}
        disabled={!onSelectMap && (disabled || !onNewMap)} onClick={onSelectMap ?? onNewMap}>
        <img src={mapIcon} alt="" className="scene-flow-palette-icon" /></button>
      <button type="button" title="Select / move: drag a box, then drag the selection" aria-label="Select / move" className={tool === "select" ? "active" : ""} aria-pressed={tool === "select"}
        onClick={() => onTool("select")}><img src={icons?.select ?? "/ui-icons/move-select.png"} alt="" className="scene-flow-palette-icon" /></button>
      {(["paint", "fill", "erase"] as const).map(item => <button type="button" key={item} title={item === "paint" ? "Paint tile" : item === "fill" ? "Paint bucket" : "Erase tile"} aria-label={item === "paint" ? "Paint tile" : item === "fill" ? "Paint bucket" : "Erase tile"}
        className={tool === item ? "active" : ""} aria-pressed={tool === item} disabled={disabled || !canPaint}
        onClick={() => onTool(item)}><img src={icons?.[item] ?? `/ui-icons/${item === "fill" ? "paint-bucket" : `${item}-tile`}.png`} alt="" className="scene-flow-palette-icon" /></button>)}
      <button type="button" title="Player: drag onto the map, or select then click a cell" aria-label="Player palette tool" className={tool === "player" ? "active" : ""}
        aria-pressed={tool === "player"} disabled={disabled || !canPlacePlayer} draggable={!disabled && canPlacePlayer}
        onClick={() => onTool(tool === "player" ? "select" : "player")}
        onDragStart={e => { onTool("player"); e.dataTransfer.setData(MAP_PLAYER_DRAG, "player"); e.dataTransfer.effectAllowed = "copy"; }} onDragEnd={() => onTool("select")}>
        <img src={icons?.player ?? "/ui-icons/player.png"} alt="" className="scene-flow-palette-icon" />
      </button>
    </div>
  </div>;
}
