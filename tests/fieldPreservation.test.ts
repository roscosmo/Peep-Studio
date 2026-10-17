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
const plumbing: StateAction[] = [{ kind: "request_render" }, { kind: "studio.unconfigured" }];
const plumbingBefore = structuredClone(plumbing);
const picker = renderToStaticMarkup(createElement(FlowchartActions, {
  actions: plumbing, scene, document, kinds: ["request_render", "set_variable", "play_sfx", "start_timer", "object.set_visibility", "send_event"], disabled: false, limit: 8,
  onChange: () => assert.fail("Rendering must not edit hidden backend records"),
}));
assert(!picker.includes("Request render"));
assert(!picker.includes('value="request_render"'));
assert.match(picker, /add a sound cue first/);
assert.match(picker, /create a controllable Scene timer first/);
assert.match(picker, /create a compatible object first/);
assert.deepEqual(plumbing, plumbingBefore);
let edited: StateAction[] = [];
const fields = FlowchartActions({ actions: plumbing, scene, document, kinds: ["request_render"], disabled: false, limit: 8, onChange: value => { edited = value; } });
const children = (fields.props as any).children[0];
children[1].props.children[2].props.onClick(); // Delete only the visible unconfigured action.
assert.deepEqual(edited, [{ kind: "request_render" }], "editing visible actions preserves hidden redraw records");
console.log("Unsupported condition/action preservation tests passed (server rendering only)");
