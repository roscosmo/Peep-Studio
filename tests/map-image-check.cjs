const assert = require('node:assert/strict');
const path = require('node:path');
const { readMapImage } = require('../dist-electron/mapSource.js');
const { firmwareRoot } = require('./backend-paths.cjs');
(async () => {
  const root = path.join(firmwareRoot, 'examples/authoring/dungeon.peepproj');
  const image = await readMapImage(root, 'map.tmj', 'canvas.png');
  assert(image.startsWith('data:image/png;base64,iVBOR'));
  await assert.rejects(readMapImage(root, 'map.tmj', '../virtual_pet.peepproj/project.json'), /inside/);
  await assert.rejects(readMapImage(root, 'map.tmj', 'project.json'), /PNG/);
  console.log('Canonical map PNG loading, project escape rejection and non-image rejection passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
