import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { movedTileCells } from "../src/MapBoxSelection";
const items = [{ x: 1, y: 1, width: 1, height: 1, tile: 4 }, { x: 2, y: 1, width: 1, height: 1, tile: 5 }];
assert.deepEqual(movedTileCells(items, 1, 0), [{ x: 1, y: 1, tile: 0 }, { x: 2, y: 1, tile: 4 }, { x: 3, y: 1, tile: 5 }]);
const file = path.resolve(__dirname, '../src/MapBoxSelection.js'), request = createRequire(file), moduleExports = {};
let index = 0; const states: any[] = [], ref = { current: null };
vm.runInNewContext(fs.readFileSync(file, 'utf8'), { exports: moduleExports, Map, require: (id: string) => id === 'react' ? {
  useRef: () => ref, useState: (initial: any) => { const at = index++; if (!(at in states)) states[at] = initial;
    return [states[at], (next: any) => { states[at] = typeof next === 'function' ? next(states[at]) : next; }]; },
} : request(id) });
const calls: any[] = [];
const props = { items, columns: 8, rows: 8, tw: 16, th: 16, zoom: 2, disabled: false,
  onMove: async (...args: any[]) => { calls.push(args); } };
const render = () => { index = 0; return (moduleExports as any).MapBoxSelection(props); };
const target = { getBoundingClientRect: () => ({ left: 10, top: 20, width: 256, height: 256 }), focus() {}, setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {} };
const event = (x: number, y: number) => ({ button: 0, pointerId: 1, clientX: 10 + x * 32 + 1, clientY: 20 + y * 32 + 1, currentTarget: target, preventDefault() {}, stopPropagation() {} });
let tree = render(); tree.props.onPointerDown(event(1, 1)); tree.props.onPointerUp(event(2, 1));
assert.equal(calls.length, 0, 'box selection does not author data');
tree = render(); tree.props.onPointerDown(event(1, 1)); tree.props.onPointerUp(event(2, 2));
assert.equal(calls.length, 1); assert.equal(calls[0][0].length, 2); assert.equal(calls[0][1], 1); assert.equal(calls[0][2], 1);
console.log('Map box selection: zoomed rectangle, painted-cell start, group movement and overlap-safe tile edits passed.');

async function checkDelete() {
  await new Promise(resolve => setImmediate(resolve));
  states.length = 0; ref.current = null;
  const deleted: any[] = [];
  const deleteProps = { ...props, onDelete: async (selection: any[]) => { deleted.push(selection); } };
  const draw = () => { index = 0; return (moduleExports as any).MapBoxSelection(deleteProps); };
  let view = draw();
  view.props.onPointerDown(event(1, 1)); view.props.onPointerUp(event(2, 1)); view = draw();
  let stopped = false;
  const key = { key: 'Delete', repeat: false, preventDefault() {}, stopPropagation() { stopped = true; } };
  view.props.onKeyDown({ ...key, repeat: true }); assert.equal(deleted.length, 0);
  deleteProps.disabled = true; draw().props.onKeyDown(key); assert.equal(deleted.length, 0);
  deleteProps.disabled = false; draw().props.onKeyDown(key);
  assert(stopped, 'Delete must not reach the old single-Player shortcut');
  assert.equal(deleted.length, 1); assert.equal(deleted[0].length, 2);
  await new Promise(resolve => setImmediate(resolve));
  draw().props.onKeyDown(key); assert.equal(deleted.length, 1, 'successful deletion clears the selection');
  console.log('Map selection Delete: selected group only, disabled/repeat guards, no shortcut fallthrough and selection cleanup passed.');
  states.length = 0; ref.current = null;
  const selected: number[] = [];
  const actorProps = { ...deleteProps, items: [
    { id: 8, x: 1, y: 1, width: 1, height: 1, movable: false, deletable: false },
    { id: 9, x: 1, y: 1, width: 1, height: 1, movable: false, deletable: false },
  ], onSelect: (id: number) => selected.push(id) };
  const actors = () => { index = 0; return (moduleExports as any).MapBoxSelection(actorProps); };
  const movesBefore = calls.length, deletionsBefore = deleted.length;
  view = actors(); view.props.onPointerDown(event(1, 1)); view.props.onPointerMove(event(4, 4)); view.props.onPointerUp(event(4, 4));
  assert.deepEqual(selected, [9], 'topmost bound/local actor wins over the older marker underneath');
  assert.equal(calls.length, movesBefore, 'read-only actor inspection must not call movement');
  view = actors(); view.props.onKeyDown(key);
  assert.equal(deleted.length, deletionsBefore, 'read-only actor inspection must not call deletion');
  assert.equal(states[0][0].id, 9, 'selection remains after unsupported edit gestures');
  console.log('Read-only actor selection: topmost hit, inspector callback, drag and Delete protection passed.');
}
void checkDelete().catch(error => { console.error(error); process.exitCode = 1; });

