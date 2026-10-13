import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FlowchartActions, FlowchartCondition } from "../src/FlowchartFields.js";
import type { FlowchartPredicate, ProjectDocument, SceneDocument, StateAction } from "../src/types.js";

const scene = { scene_id: "pet", objects: [], machine_logic: { machines: [], events: [], flowcharts: [] } } as unknown as SceneDocument;
const document = {} as ProjectDocument;
const newerConditions = [{ time_available: true }, { time_of_day_range: { start_seconds: 72000, end_seconds: 28800 } }];
for (const condition of newerConditions) {
  const before = structuredClone(condition);
  const html = renderToStaticMarkup(createElement(FlowchartCondition, {
    value: condition as unknown as FlowchartPredicate, scene, document, disabled: false, maxDepth: 8,
    onChange: () => assert.fail("Rendering must not rewrite an unsupported condition"),
  }));
  assert(html.includes("preserved unchanged"));
  assert(!html.includes("<select"));
  assert.deepEqual(condition, before);
}
const actions = [
  { kind: "scene.set_inversion", mode: "toggle" },
  { kind: "object.play_clip", object_ref: "pet", animation_ref: "cat.play", end_policy: "hold_last", completion: { machine_ref: "activity", event_ref: "done" } },
] as unknown as StateAction[];
const before = structuredClone(actions);
const html = renderToStaticMarkup(createElement(FlowchartActions, {
  actions, scene, document, kinds: actions.map(action => action.kind), disabled: false, limit: 8,
  onChange: () => assert.fail("Rendering must not rewrite unsupported actions"),
}));
assert.equal(html.split("Preserved unchanged").length - 1, 2);
assert(!html.includes('value="object.play_clip"'), "Do not offer incomplete actions in Add action");
assert.deepEqual(actions, before);
console.log("Unsupported condition/action preservation tests passed (server rendering only)");
