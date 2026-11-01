import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MapTileLayer } from "../src/MapTileLayer";
import { paintMapTileLayer } from "../src/mapTileRaster";
import type { MapTileset } from "../src/mapViewModel";

type Bitmap = { width: number; height: number; pixels: number[] };
// Small affine raster harness: zero is transparent, nonzero values identify pixels.
// This checks native compositing, not Chromium's final screen filtering.
function raster(width: number, height: number) {
  const pixels = Array<number>(width * height).fill(0), calls: number[][] = [];
  let matrix = [1, 0, 0, 1, 0, 0];
  const context = {
    imageSmoothingEnabled: true, fillStyle: "", save() {}, restore() {},
    setTransform(...m: number[]) { matrix = m; },
    clearRect(x: number, y: number, w: number, h: number) {
      assert.deepEqual(matrix, [1, 0, 0, 1, 0, 0]);
      for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) pixels[row * width + col] = 0;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) pixels[row * width + col] = 99;
    },
    drawImage(image: Bitmap, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) {
      assert.equal(context.imageSmoothingEnabled, false);
      calls.push([sx, sy, sw, sh]);
      const [a, b, c, d, e, f] = matrix, determinant = a * d - b * c;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const u = (d * (x + .5 - e) - c * (y + .5 - f)) / determinant;
        const v = (-b * (x + .5 - e) + a * (y + .5 - f)) / determinant;
        if (u < dx || u >= dx + dw || v < dy || v >= dy + dh) continue;
        const sourceX = sx + Math.floor((u - dx) * sw / dw), sourceY = sy + Math.floor((v - dy) * sh / dh);
        const colour = image.pixels[sourceY * image.width + sourceX];
        if (colour) pixels[y * width + x] = colour;
      }
    },
  };
  return { pixels, calls, context: context as unknown as CanvasRenderingContext2D };
}
const atlas: Bitmap = { width: 7, height: 4, pixels: [
  9, 9, 9, 9, 9, 9, 9,
  9, 1, 2, 9, 5, 6, 9,
  9, 3, 4, 9, 7, 8, 9,
  9, 9, 9, 9, 9, 9, 9,
] };
const sheet: MapTileset = { firstgid: 1, image: "atlas", imagewidth: 7, imageheight: 4, tilewidth: 2, tileheight: 2, columns: 2, tilecount: 2, margin: 1, spacing: 1 };
const images = { atlas: atlas as unknown as CanvasImageSource };
const data = [1, 2, 2, 1], before = [...data], result = raster(4, 4);
paintMapTileLayer(result.context, data, 2, 2, 2, 2, [sheet], images);
assert.deepEqual(result.pixels, [1, 2, 5, 6, 3, 4, 7, 8, 5, 6, 1, 2, 7, 8, 3, 4]);
assert(!result.pixels.includes(0), "adjoining opaque tiles have no transparent seams");
assert(!result.pixels.includes(9), "atlas margin/spacing pixels never bleed into a tile");
assert.deepEqual(data, before);
assert.deepEqual(result.calls.slice(0, 2), [[1, 1, 2, 2], [4, 1, 2, 2]]);

const expected = [
  [0, [1, 2, 3, 4]], [0x80000000, [2, 1, 4, 3]],
  [0x40000000, [3, 4, 1, 2]], [0xc0000000, [4, 3, 2, 1]],
  [0x20000000, [1, 3, 2, 4]], [0xa0000000, [3, 1, 4, 2]],
  [0x60000000, [2, 4, 1, 3]], [0xe0000000, [4, 2, 3, 1]],
] as const;
for (const [flags, pixels] of expected) {
  const flipped = raster(2, 2);
  paintMapTileLayer(flipped.context, [(flags | 1) >>> 0], 1, 1, 2, 2, [sheet], images);
  assert.deepEqual(flipped.pixels, [...pixels], `flip flags ${flags.toString(16)}`);
}

// Erasing/repainting clears previous native pixels, including transparent artwork.
const transparent: Bitmap = { width: 2, height: 2, pixels: [0, 8, 8, 0] };
const second: MapTileset = { ...sheet, firstgid: 3, image: "transparent", imagewidth: 2, imageheight: 2, columns: 1, tilecount: 1, margin: 0, spacing: 0 };
paintMapTileLayer(result.context, [3, 0, 0, 0], 2, 2, 2, 2, [sheet, second], { ...images, transparent: transparent as unknown as CanvasImageSource });
assert.deepEqual(result.pixels, [0, 8, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
paintMapTileLayer(result.context, [1, 0, 0, 0], 2, 2, 2, 2, [sheet], {});
assert.deepEqual(result.pixels, [99, 99, 0, 0, 99, 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

for (const zoom of [.25, .5, .73, 1, 1.7, 2, 4]) {
  const markup = renderToStaticMarkup(createElement("svg", null, createElement(MapTileLayer, { data, columns: 2, rows: 2, tileWidth: 2, tileHeight: 2, tilesets: [sheet], images: {}, zoom })));
  assert.equal(markup.match(/<canvas/g)?.length, 1);
  assert(!markup.includes('<image') && markup.match(/<svg/g)?.length === 1, "no independently filtered tile images/clip boundaries");
  assert(markup.includes('width="4" height="4"'), "native bitmap dimensions do not change with zoom");
  assert(markup.includes(`image-rendering:${Number.isInteger(zoom) ? "pixelated" : "auto"}`));
}
console.log("Native tile-layer compositing: continuous pixels, atlas gutters, all flips, transparency, erase and whole-layer zoom passed.");
