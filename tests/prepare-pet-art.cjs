// Reuse Studio's import pipeline; monochrome input and zero dither preserve every pixel.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, nativeImage } = require("electron");
const { convertSpritePixels } = require("../dist-test/src/spriteImportConversion.js");

try {
  const assets = path.join(require("./backend-paths.cjs").copyProject("examples/authoring/native_v2_pet_machines.peepproj"), "assets");
  const source = nativeImage.createFromPath(path.join(assets, "pet_states_fixed.png"));
  assert.deepEqual(source.getSize(), { width: 328, height: 40 });
  const bgra = source.toBitmap();
  const rgba = new Uint8ClampedArray(bgra.length);
  for (let i = 0; i < bgra.length; i += 4) {
    rgba[i] = bgra[i + 2]; rgba[i + 1] = bgra[i + 1]; rgba[i + 2] = bgra[i]; rgba[i + 3] = bgra[i + 3];
    assert.ok(rgba[i + 3] === 0 || rgba[i + 3] === 255, "Expected hard alpha edges");
    if (rgba[i + 3]) assert.ok((rgba[i] === 0 || rgba[i] === 255) && rgba[i] === rgba[i + 1] && rgba[i] === rgba[i + 2], "Expected monochrome source pixels");
  }
  const converted = convertSpritePixels(rgba, 328, 40, {
    mode: "ordered_2x2", threshold: 128, ditherStrength: 0, alphaCutoff: 1, alphaMode: "respect_alpha", invert: false,
  });
  assert.equal(converted.width, 656);
  assert.equal(converted.height, 80);
  for (let y = 0; y < 80; y++) for (let x = 0; x < 656; x++) {
    const from = (Math.floor(y / 2) * 328 + Math.floor(x / 2)) * 4;
    const to = (y * 656 + x) * 4;
    assert.equal(converted.data[to + 3], rgba[from + 3]);
    if (rgba[from + 3]) assert.equal(converted.data[to], rgba[from]);
  }
  const output = path.join(assets, "pet_states_fixed_2x.png");
  fs.writeFileSync(output, nativeImage.createFromBitmap(Buffer.from(converted.data), { width: 656, height: 80 }).toPNG());
  console.log(`Prepared ${output}: eight 82x80 frames; exact 2x pixels verified.`);
  app.quit();
} catch (error) {
  console.error(error);
  app.exit(1);
}
