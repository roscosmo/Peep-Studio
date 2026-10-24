import type { PreviewSnapshot } from "./types";

/** Consume backend deadlines, never interpret an effect's phases in Studio. */
export function previewFrameDelay(snapshot: PreviewSnapshot | null): number {
  const deadlines = [250];
  const add = (value: number | undefined) => {
    if (value !== undefined && Number.isFinite(value) && value > 0) deadlines.push(Math.max(1, Math.ceil(value)));
  };
  for (const item of [...(snapshot?.object_effects ?? []), ...(snapshot?.object_clips ?? [])]) {
    if (!item.paused && item.awake) add(item.next_ms);
  }
  for (const object of snapshot?.objects ?? []) add(object.playback?.remaining_ms);
  return Math.min(...deadlines);
}

/** One outstanding request; cancellation also prevents a late completion rearming. */
export function schedulePreviewFrame(delay: number, advance: (elapsed: number) => Promise<boolean>,
  schedule: (callback: () => void, ms: number) => number, cancel: (id: number) => void) {
  let stopped = false;
  let timer: number;
  const tick = async () => {
    if (stopped) return;
    const advanced = await advance(delay);
    // An input/edit may own the operation lock. Do not lose this frame or spin.
    if (!stopped && !advanced) timer = schedule(() => void tick(), 16);
  };
  timer = schedule(() => void tick(), delay);
  return () => { stopped = true; cancel(timer); };
}
