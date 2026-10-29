import assert from "node:assert/strict";
import { flowGeometry } from "../src/flowchartGeometry";
import { actionFractions, actionGroupLabel } from "../src/flowchartPresentation";
const groups = ["copy_player", "copy_player", "offset", "offset", "clamp", "clamp", "clamp", "clamp"];
const before = [...groups], positions = actionFractions(groups);
assert.deepEqual(groups, before);
assert.equal(positions.length, 8);
assert(positions.every((value, index) => value > 0 && value < 1 && (!index || value > positions[index - 1])));
assert(positions[2] - positions[1] > positions[1] - positions[0]);
assert.equal(actionGroupLabel("copy_player"), "copy player");
assert.deepEqual(actionFractions([]), []);
console.log("Flowchart presentation: ordered action groups, boundary spacing and source preservation passed.");
import { arrangeFlowchart, flowBranchLabel } from "../src/flowchartPresentation";
import type { CallableFlowchart, SceneDocument } from "../src/types";
const branching = { flowchart_id: "test", nodes: [
  { node_id: "check", kind: "decision", branches: [0,1,2,3].map(n => ({ when: { variable_ref: "facing", operator: "eq", value: n }, next: `a${n}`, world_guards: [{ kind: "collision.compare", query_ref: `cell${n}`, operator: "eq", value: false }] })), default: "done" },
  ...[0,1,2,3].map(n => ({ node_id: `a${n}`, kind: "actions", actions: [{ kind: "world.add" }, { kind: "world.add" }, { kind: "world.set" }], next: "done" })),
  { node_id: "done", kind: "return" }
] } as unknown as CallableFlowchart;
const arranged = arrangeFlowchart(branching);
assert.deepEqual(arranged.nodes, branching.nodes);
const linear = { flowchart_id: "linear", root: "actions", nodes: [
  { node_id: "actions", kind: "actions", actions: Array.from({ length: 8 }, () => ({ kind: "world.set" })), next: "return" },
  { node_id: "return", kind: "return" }
], layout: { return: { x: 700, y: 80 } } } as unknown as CallableFlowchart;
const original = flowGeometry(linear, {} as SceneDocument);
const moved = flowGeometry({ ...linear, layout: { ...linear.layout, return: { x: 700, y: 360 } } }, {} as SceneDocument);
assert.deepEqual(moved.entry, original.entry, "moving Return must not move Entry");
assert.deepEqual(moved.paths[0].point(0.5), original.paths[0].point(0.5), "moving Return must not move actions");
assert.notEqual(moved.paths[0].d, original.paths[0].d, "wire follows independently moved Return");
const linearArranged = arrangeFlowchart(linear);
const linearGeometry = flowGeometry(linearArranged, {} as SceneDocument);
const chain = linearGeometry.paths[0];
assert(linearArranged.layout!.return.x > chain.point(chain.fractions.at(-1)!).x + 100, "Return follows every action");
assert.deepEqual(linearArranged.nodes, linear.nodes);
assert(arranged.layout!.done.x > arranged.layout!.check.x);
assert.match(flowBranchLabel({} as SceneDocument, branching, "check", 0), /facing eq 0\nCollision query cell0: clear/);
assert.equal(flowBranchLabel({} as SceneDocument, branching, "check", 4), "Otherwise");
const geometry = flowGeometry(arranged, {} as SceneDocument);
const check = arranged.nodes[0], card = geometry.cards.get("check")!;
assert.equal(card.rows.length, 4);
for (let i = 0; i < card.rows.length; i++) {
  const row = card.rows[i], socket = geometry.output(check, i);
  assert(row.y > 0 && row.y + row.height < card.height);
  assert.equal(socket.x, card.x + card.width);
  assert.equal(socket.y, card.y + row.y + row.height / 2);
  if (i) assert(row.y > card.rows[i-1].y + card.rows[i-1].height);
}
assert.equal(geometry.output(check, 4).y, card.y + card.height);
assert.equal(geometry.input(check).x, card.x);
for (const path of geometry.paths) {
  path.tokens.forEach((_, i) => {
    const p = path.point(path.fractions[i]);
    assert(p.x + 110 < geometry.width && p.y + 95 < geometry.height);
    if (i) assert(p.x - path.point(path.fractions[i-1]).x >= 240);
  });
}
assert.deepEqual(arranged.nodes, branching.nodes);
