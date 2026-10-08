import assert from "node:assert/strict";
import { previewRevisionIsStale } from "../src/previewRevision.js";

assert.equal(previewRevisionIsStale(4, 3), true);
assert.equal(previewRevisionIsStale(4, 4), false);
assert.equal(previewRevisionIsStale(null, 4), false);
assert.equal(previewRevisionIsStale(4, null), false);
