import assert from "node:assert/strict";
import { parseStudioLayout } from "../electron/studioLayout";
const source = { version: 1, scenes: { scene: {
  nodes: { "flowchart:camera": { x: 20, y: 30 }, "flowchart:camera:origin": { x: 60, y: 40 } },
  paths: {}, frames: { "flowchart:camera": { width: 1600, height: 700 }, "machine:player": { width: 800, height: 600 } }
} } };
assert.deepEqual(parseStudioLayout(JSON.parse(JSON.stringify(source))), source);
assert.throws(() => parseStudioLayout({ ...source, scenes: { scene: { nodes: {}, paths: {}, frames: { "unrelated:x": { width: 10, height: 10 } } } } }));
console.log("Flowchart frame dimensions and content offsets round-trip alongside machine frames.");
