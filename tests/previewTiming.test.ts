import assert from "node:assert/strict";
import { previewFrameDelay, schedulePreviewFrame } from "../src/previewTiming";
import type { PreviewSnapshot } from "../src/types";
const snapshot = (fields: Partial<PreviewSnapshot>) => fields as PreviewSnapshot;
const effect = { object_ref: "player", next_ms: 120, paused: false, awake: true };
assert.equal(previewFrameDelay(null), 250);
assert.equal(previewFrameDelay(snapshot({ object_effects: [effect] })), 120);
assert.equal(previewFrameDelay(snapshot({ object_effects: [{ ...effect, paused: true }] })), 250);
assert.equal(previewFrameDelay(snapshot({ object_effects: [{ ...effect, awake: false }] })), 250);
assert.equal(previewFrameDelay(snapshot({ object_effects: [{ ...effect, next_ms: 0 }] })), 250);
assert.equal(previewFrameDelay(snapshot({ object_effects: [effect], object_clips: [{ ...effect, next_ms: 35 }] })), 35);
assert.equal(previewFrameDelay(snapshot({ objects: [{ playback: { remaining_ms: 60 } }] as PreviewSnapshot["objects"] })), 60);
async function test() {
  const pending = new Map<number, () => void>(); const waits: number[] = []; let id = 0;
  const schedule = (cb: () => void, ms: number) => { waits.push(ms); pending.set(++id, cb); return id; };
  const cancel = (id: number) => { pending.delete(id); };
  const advances: number[] = []; let accept = false;
  const stop = schedulePreviewFrame(120, async ms => { advances.push(ms); return accept; }, schedule, cancel);
  pending.get(1)!(); await Promise.resolve(); assert.deepEqual(waits, [120,16]);
  accept = true; pending.get(2)!(); await Promise.resolve(); assert.deepEqual(advances, [120,120]);
  assert.equal(waits.length, 2); stop();
  let resolve!: (value: boolean) => void;
  const stopLate = schedulePreviewFrame(120, () => new Promise(r => { resolve = r; }), schedule, cancel);
  pending.get(3)!(); stopLate(); resolve(false); await Promise.resolve(); assert.equal(waits.length, 3);
  console.log("Preview timing: backend deadlines, inactive effects, clips, lock contention and cancellation passed.");
}
void test().catch(error => { console.error(error); process.exitCode = 1; });
