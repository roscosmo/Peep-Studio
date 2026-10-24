import assert from "node:assert/strict";
import { AutomaticEditorQueue, authoringRevision, type AutomaticSaveResult } from "../src/automaticEditorQueue";

function deferred() {
  let resolve!: (result: AutomaticSaveResult) => void;
  const promise = new Promise<AutomaticSaveResult>(done => { resolve = done; });
  return { promise, resolve };
}
const flush = () => new Promise<void>(resolve => setImmediate(resolve));
const ok = (revision: string): AutomaticSaveResult => ({ ok: true, revision });

async function main() {
  assert.equal(authoringRevision({ project_revision: 5, studio_layout_revision: 8 }), "5:8");
  const queue = new AutomaticEditorQueue(0);
  const pending: boolean[] = [];
  queue.subscribe(state => pending.push(state.pending));
  const first = deferred(), second = deferred();
  const submitted: { value: number; revision: string }[] = [];
  const save = (revision: string, response: ReturnType<typeof deferred>) => async (value: number) => {
    submitted.push({ value, revision });
    return response.promise;
  };
  queue.commit(0, save("1:0", first), { revision: "1:0", ready: true });
  queue.edit(1);
  const stale = async (): Promise<AutomaticSaveResult> => { assert.fail("Must not call a busy or stale render's callback"); };
  queue.commit(0, stale, { revision: "1:0", ready: false });
  queue.edit(2); queue.edit(3);
  first.resolve(ok("2:1")); await flush();
  assert.deepEqual(submitted, [{ value: 1, revision: "1:0" }]);
  assert.deepEqual(queue.state, { value: 3, error: "", pending: true });
  // Even an idle render is insufficient until both revision numbers match.
  queue.commit(0, stale, { revision: "1:0", ready: true });
  queue.commit(1, stale, { revision: "2:0", ready: true });
  queue.commit(1, stale, { revision: "2:1", ready: false });
  assert.equal(submitted.length, 1);
  queue.commit(1, save("2:1", second), { revision: "2:1", ready: true });
  assert.deepEqual(submitted, [{ value: 1, revision: "1:0" }, { value: 3, revision: "2:1" }]);
  assert.equal(queue.state.value, 3, "the first saved source must not replace the latest typing");
  second.resolve(ok("2:2")); await flush();
  assert.equal(queue.state.pending, true, "normal Save must remain blocked until acknowledgement");
  queue.commit(3, stale, { revision: "2:2", ready: true });
  assert.deepEqual(queue.state, { value: 3, error: "", pending: false });
  assert.deepEqual(pending, [false, true, true, true, false]);
  queue.commit(1, stale, { revision: "2:3", ready: true });
  assert.equal(queue.state.value, 1, "idle Undo/Redo/source updates remain visible");

  // Reverse ordering: the new source can commit before the save promise settles.
  const early = new AutomaticEditorQueue(0), earlyReply = deferred();
  early.subscribe(() => {});
  early.commit(0, () => earlyReply.promise, { revision: "0:0", ready: true });
  early.edit(4);
  early.commit(4, stale, { revision: "1:1", ready: true });
  assert.equal(early.state.pending, true);
  earlyReply.resolve(ok("1:1")); await flush();
  assert.deepEqual(early.state, { value: 4, error: "", pending: false });
  // A no-op may keep the same revision and must not hang awaiting a change.
  early.commit(4, async () => ok("1:1"), { revision: "1:1", ready: true });
  early.edit(4); await flush();
  assert.equal(early.state.pending, false);

  const failed = new AutomaticEditorQueue("saved"), failure = deferred();
  failed.subscribe(() => {});
  let attempts = 0;
  const failSave = async () => { attempts++; return failure.promise; };
  failed.commit("saved", failSave, { revision: "1:0", ready: true });
  failed.edit("first"); failed.edit("latest");
  failure.resolve({ ok: false, error: "Combined layout edit is stale or has no machine Scene" }); await flush();
  assert.equal(failed.state.value, "latest");
  assert.equal(failed.state.pending, true);
  assert.equal(failed.state.error, "Combined layout edit is stale or has no machine Scene");
  failed.commit("saved", failSave, { revision: "1:1", ready: true }); await flush();
  assert.equal(attempts, 1, "failure, rerender and revision changes never auto-retry");
  let retried: string | undefined;
  failed.commit("saved", async value => { retried = value; return ok("1:2"); }, { revision: "1:1", ready: true });
  failed.retry(); await flush();
  assert.equal(retried, "latest", "explicit Retry uses the latest fields, not the failed older payload");
  failed.commit("latest", stale, { revision: "1:2", ready: true });
  assert.deepEqual(failed.state, { value: "latest", error: "", pending: false });
  failed.commit("latest", async () => { throw new Error("Backend session changed; reload the saved project."); }, { revision: "1:2", ready: true });
  failed.edit("unsaved"); await flush();
  assert.equal(failed.state.error, "Backend session changed; reload the saved project.");
  assert.equal(failed.state.value, "unsaved");
  failed.commit("latest", async () => ({ ok: false, error: "" }), { revision: "1:2", ready: true });
  failed.retry(); await flush();
  assert.equal(failed.state.error, "The edit could not be stored.", "even an empty failure stops the queue without inventing a cause");

  // Waiting on unrelated busy work sends nothing until the committed callback is ready.
  const waiting = new AutomaticEditorQueue(0), waitingReply = deferred();
  const detach = waiting.subscribe(() => {});
  waiting.commit(0, stale, { revision: "0:0", ready: false });
  waiting.edit(1); await flush();
  waiting.commit(0, () => waitingReply.promise, { revision: "0:0", ready: true });
  waiting.edit(2); detach();
  waitingReply.resolve(ok("1:1")); await flush();
  waiting.commit(1, stale, { revision: "1:1", ready: true });
  assert.equal(waiting.state.value, 2, "an unmounted editor must not send another queued request");
  console.log("Automatic editor queue: delayed/early commits, latest edits, revisions, no-op, failures, explicit retry and unmount passed");
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
