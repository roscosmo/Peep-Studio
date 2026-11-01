import { useLayoutEffect, useRef } from "react";
import { mapImageRendering, type MapTileset } from "./mapViewModel";
import { paintMapTileLayer } from "./mapTileRaster";

export function MapTileLayer({ data, columns, rows, tileWidth, tileHeight, tilesets, images, zoom }: {
  data: number[]; columns: number; rows: number; tileWidth: number; tileHeight: number;
  tilesets: MapTileset[]; images: Record<string, HTMLImageElement>; zoom: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = columns * tileWidth, height = rows * tileHeight;
  const tilesetKey = JSON.stringify(tilesets);
  useLayoutEffect(() => {
    const target = canvas.current;
    if (!target) return;
    // Pan/zoom/grid changes never rebuild the native-resolution layer.
    if (target.width !== width) target.width = width;
    if (target.height !== height) target.height = height;
    const context = target.getContext("2d");
    if (context) paintMapTileLayer(context, data, columns, rows, tileWidth, tileHeight, tilesets, images);
  }, [data, columns, rows, tileWidth, tileHeight, tilesetKey, images, width, height]);
  return <foreignObject x={0} y={0} width={width} height={height} pointerEvents="none">
    <canvas ref={canvas} width={width} height={height} aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%", maxWidth: "none", maxHeight: "none", imageRendering: mapImageRendering(zoom) }} />
  </foreignObject>;
}
