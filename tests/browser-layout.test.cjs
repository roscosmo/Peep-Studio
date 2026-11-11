const test = require("node:test");
const assert = require("node:assert/strict");
const {
  emptyLayout,
  EditHistory,
  moveItem,
  machineFrame,
  statePositions,
  pruneLayout,
} = require("../dist-test/browser-model/layout.js");
const {
  saveArchive,
  openArchive,
} = require("../dist-test/browser-model/projectArchive.js");
const scene = {
  scene_id: "main",
  states: [{ state_id: "start" }],
  machine_logic: {
    machines: [
      { machine_id: "main", states: ["start"] },
      { machine_id: "empty", states: [] },
    ],
    layout: { main: { x: 80, y: 80 }, empty: { x: 900, y: 100 } },
    routes: [],
  },
};
const document = { document: { project: {}, scenes: [scene] } };
test("empty and populated frames move independently without touching source", () => {
  const source = JSON.stringify(document),
    first = emptyLayout();
  const second = moveItem(first, document, scene, "machine", "empty", {
    x: 1000,
    y: 300,
  });
  assert.deepEqual(machineFrame(document, scene, second, "empty"), {
    x: 1000,
    y: 300,
    width: 610,
    height: 350,
  });
  const third = moveItem(second, document, scene, "machine", "main", {
    x: 500,
    y: 500,
  });
  assert.deepEqual(statePositions(document, scene, third).start, {
    x: 700,
    y: 600,
  });
  assert.equal(JSON.stringify(document), source);
  assert.deepEqual(first, emptyLayout());
});
test("mixed undo/redo preserves edit order, save checkpoint and branched history", () => {
  const journal = new EditHistory();
  journal.reset(emptyLayout());
  const a = moveItem(journal.layout, document, scene, "machine", "empty", {
    x: 1000,
    y: 300,
  });
  journal.record("layout", a);
  journal.markSaved();
  assert.equal(journal.dirty, false);
  journal.record("backend", a);
  journal.record(
    "layout",
    moveItem(a, document, scene, "machine", "main", { x: 500, y: 500 }),
  );
  assert.equal(journal.peek("undo").kind, "layout");
  journal.finish("undo");
  assert.equal(journal.dirty, false);
  assert.equal(journal.peek("undo").kind, "backend");
  journal.finish("undo");
  assert.equal(journal.peek("undo").kind, "layout");
  journal.finish("undo");
  assert.equal(journal.dirty, true);
  journal.finish("redo");
  assert.equal(journal.dirty, false);
  journal.record(
    "layout",
    moveItem(journal.layout, document, scene, "machine", "empty", {
      x: 50,
      y: 70,
    }),
  );
  assert.equal(journal.canRedo, false);
});
test("deleted machine metadata is pruned and restored by undo", () => {
  const journal = new EditHistory();
  const moved = moveItem(journal.layout, document, scene, "machine", "empty", {
    x: 50,
    y: 70,
  });
  journal.record("layout", moved);
  const deleted = structuredClone(document);
  deleted.document.scenes[0].machine_logic.machines.pop();
  journal.record("backend", pruneLayout(moved, deleted));
  assert.equal(journal.layout.scenes.main.machines.empty, undefined);
  journal.finish("undo");
  assert.deepEqual(journal.layout.scenes.main.machines.empty, { x: 50, y: 70 });
});
const blankZip = () => {
  const bytes = new Uint8Array(22);
  new DataView(bytes.buffer).setUint32(0, 0x06054b50, true);
  return bytes;
};
test("Studio sidecar round-trips, replaces and rejects damaged/future metadata", async () => {
  const layout = moveItem(emptyLayout(), document, scene, "machine", "empty", {
    x: 3,
    y: 4,
  });
  const written = saveArchive(blankZip(), layout),
    read = await openArchive(written);
  assert.deepEqual(read.layout, layout);
  assert.deepEqual((await openArchive(read.archive)).layout, emptyLayout());
  const replaced = await openArchive(saveArchive(written, emptyLayout()));
  assert.deepEqual(replaced.layout, emptyLayout());
  const damaged = written.slice();
  damaged[60] ^= 1;
  await assert.rejects(openArchive(damaged));
  assert.throws(
    () => saveArchive(blankZip(), { version: 2, scenes: {} }),
    /Unsupported/,
  );
  await assert.rejects(openArchive(new Uint8Array([1, 2, 3])), /Invalid/);
});

test("machine entry movement is local, follows its machine and persists through undo and archive reopen", async () => {
  const source = JSON.stringify(document);
  const journal = new EditHistory();
  const moved = moveItem(journal.layout, document, scene, "entry", "main", {
    x: 40,
    y: 220,
  });
  journal.record("layout", moved);
  assert.equal(journal.peek("undo").kind, "layout");
  assert.deepEqual(moved.scenes.main.entries.main, { x: 40, y: 220 });
  const frame = machineFrame(document, scene, moved, "main");
  assert.ok(frame.x <= 40 && frame.y <= 220);
  const groupMove = moveItem(moved, document, scene, "machine", "main", {
    x: frame.x + 100,
    y: frame.y + 80,
  });
  assert.deepEqual(groupMove.scenes.main.entries.main, { x: 140, y: 300 });
  journal.finish("undo");
  assert.deepEqual(journal.layout, emptyLayout());
  journal.finish("redo");
  assert.deepEqual(journal.layout, moved);
  const zip = new Uint8Array(22);
  new DataView(zip.buffer).setUint32(0, 0x06054b50, true);
  assert.deepEqual((await openArchive(saveArchive(zip, moved))).layout, moved);
  const deleted = structuredClone(document);
  deleted.document.scenes[0].machine_logic.machines = [];
  assert.deepEqual(pruneLayout(moved, deleted).scenes.main.entries, {});
  assert.equal(JSON.stringify(document), source);
});
