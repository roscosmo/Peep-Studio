import assert from "node:assert/strict";
import { tileSheetZoomStep, tileSheetZoomScroll } from "../src/tileSheetViewport";
import { inspectorResizeWidth } from "../src/workspaceSizing";

assert.equal(tileSheetZoomStep(1, 1), 2);
assert.equal(tileSheetZoomStep(2.3, 1), 3);
assert.equal(tileSheetZoomStep(2.3, -1), 2);
assert.equal(tileSheetZoomStep(1, -1), .75);
assert.equal(tileSheetZoomStep(.125, -1), .125);
assert.equal(tileSheetZoomStep(8, 1), 8);
// The image point under the pointer stays fixed as the sheet grows.
const anchor = tileSheetZoomScroll(120, 240, 50, 60, 2, 3);
assert.equal((anchor.left + 50) / 3, (120 + 50) / 2);
assert.equal((anchor.top + 60) / 3, (240 + 60) / 2);
assert.deepEqual(tileSheetZoomScroll(0, 0, 50, 60, 2, 1), { left: 0, top: 0 });
assert.equal(inspectorResizeWidth(1100, 1920, 320), 1100, "inspector expands past the old 560px cap");
assert.equal(inspectorResizeWidth(2000, 1920, 320), 1408, "canvas and hierarchy remain accessible");
assert.equal(inspectorResizeWidth(200, 1920, 320), 320);
assert.equal(inspectorResizeWidth(1100, 1180, 320), 668, "narrower windows reclaim space without overflow");
console.log("Sheet zoom anchors, crisp scale steps and inspector window bounds passed.");
