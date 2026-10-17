import assert from "node:assert/strict";
import { flowchartActionPaths, insertFlowchartAction, UNCONFIGURED_ACTION } from "../src/flowchartActionPaths";
import { addRouteActionDraft, applyRouteActionDraft } from "../src/routeActionDraft";
import { parseStudioLayout } from "../electron/studioLayout";
import type { CallableFlowchart, SceneDocument } from "../src/types";
const chart: CallableFlowchart = { flowchart_id: "chart", display_name: "Chart", root: "check", variable_writes: [], object_writes: [], nodes: [
  { node_id: "check", kind: "decision", branches: [{ when: { machine_ref: "m", state_ref: "a" }, next: "pass" }], default: "reject" },
  { node_id: "pass", kind: "return" }, { node_id: "reject", kind: "return" },
] };
const original = structuredClone(chart);
const inserted = insertFlowchartAction(chart, "check", 0);
assert.equal(inserted.chart.root, "check");
assert.equal(inserted.chart.nodes[0].kind === "decision" && inserted.chart.nodes[0].default, "reject");
const path = flowchartActionPaths(inserted.chart).find(item => item.source === "check" && item.index === 0)!;
assert.equal(path.target, "pass");
assert.deepEqual(path.actions[0].actions, [{ kind: UNCONFIGURED_ACTION }]);
const ordered = insertFlowchartAction(inserted.chart, inserted.id, 0, 1);
assert.equal(flowchartActionPaths(ordered.chart).find(item => item.source === "check" && item.index === 0)!.actions[0].actions.length, 2);
assert.equal(insertFlowchartAction(chart, null, 0).chart.nodes.at(-1)?.kind, "actions");
assert.deepEqual(chart, original, "insertion never mutates original graph");
const scene = { scene_id: "main", machine_logic: { machines: [], routes: [{ route_id: "route", machine_ref: "m", event_ref: "event", actions: [{ kind: "request_render" }], target_state: "b" }] } } as unknown as SceneDocument;
const before = structuredClone(scene);
const draft = addRouteActionDraft(scene, { nodes: {}, paths: {} }, "route", 0);
const stored = { version: 1 as const, scenes: { main: draft.layout } };
assert.deepEqual(parseStudioLayout(JSON.parse(JSON.stringify(stored))), stored, "unconfigured action persists without runtime validation");
assert.throws(() => applyRouteActionDraft(scene, draft.layout, draft.id), /Choose a type/);
draft.layout.checks[draft.id].chart.nodes[0].actions[0] = { kind: "request_render" };
const applied = applyRouteActionDraft(scene, draft.layout, draft.id)[0];
assert.equal(applied.machine_logic.routes[0].actions?.length, 2);
assert.deepEqual(scene, before);
assert.equal(applied.machine_logic.routes[0].target_state, "b");
console.log("Transition action insertion: explicit path, order, untouched branches, draft persistence and runtime guard passed");
