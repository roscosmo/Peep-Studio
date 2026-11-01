import { tileSource, type MapTileset } from "./mapViewModel";

/** Assemble native pixels first; only the complete layer is filtered during zoom. */
export function paintMapTileLayer(context: CanvasRenderingContext2D, data: number[], columns: number, rows: number,
  tileWidth: number, tileHeight: number, tilesets: MapTileset[], images: Record<string, CanvasImageSource>) {
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, columns * tileWidth, rows * tileHeight);
  context.imageSmoothingEnabled = false;
  for (let index = 0; index < Math.min(data.length, columns * rows); index++) {
    const gid = data[index];
    if (!gid) continue;
    const x = index % columns * tileWidth, y = Math.floor(index / columns) * tileHeight;
    const tile = tileSource(gid, tilesets), image = tile && images[tile.tileset.image];
    if (!tile || !image) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = "#dedede";
      context.fillRect(x, y, tileWidth, tileHeight);
      continue;
    }
    const [a, b, c, d, e, f] = tile.matrix;
    context.setTransform(tileWidth * a, tileHeight * b, tileWidth * c, tileHeight * d, x + tileWidth * e, y + tileHeight * f);
    context.drawImage(image, tile.x, tile.y, tile.tileset.tilewidth, tile.tileset.tileheight, 0, 0, 1, 1);
  }
  context.restore();
}
