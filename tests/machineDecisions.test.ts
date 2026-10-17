import assert from "node:assert/strict";
import { createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReactFlowProvider } from "@xyflow/react";
import { machineDecisionModel, decisionNodeId } from "../src/machineDecisions";
import { machineTransitionPaths, machineSharedRoutes, stateCardRoutes, newMachineTriggerCommands, cardHeight } from "../src/machineMap";
import { machineMapEdges, MachineDecisionPoint, machineStateCardData } from "../src/MachineMapView";
import { arrangedMachineMapLayout, applyMapPathLayout, pathLayoutSignature } from "../src/machineMapLayout";
import type { SceneDocument, SceneMachineLogic } from "../src/types";

const logic: SceneMachineLogic = {
  model: "scene_machines_v1", seed: 1,
  machines: [{ machine_id: "level", display_name: "Level", entry_state: "low", states: ["low", "high"], variable_writes: [], object_writes: [] }],
  events: [{ event_id: "rise", display_name: "Rise" }, { event_id: "fall", display_name: "Fall" }], input_receivers: {}, timer_receivers: { sample: "level" },
  routes: [
    { route_id: "sample_route", machine_ref: "level", event_ref: "sample", from_states: ["low", "high"], guards: [],
      actions: [{ kind: "set_variable", variable_ref: "value", operation: "add", value: 1 }, { kind: "run_flowchart", flowchart_ref: "check_level" }] },
    ...["high", "low"].map((state, i) => ({ route_id: `to_${state}`, machine_ref: "level", event_ref: i ? "fall" : "rise", from_states: ["low", "high"], guards: [], actions: [], target_state: state })),
  ],
  flowcharts: [{ flowchart_id: "check_level", display_name: "Check level", root: "choose", variable_writes: [], object_writes: [], nodes: [
    { node_id: "choose", kind: "decision", branches: [{ when: { variable_ref: "value", operator: "ge", value: 10 }, next: "up" }], default: "down" },
    { node_id: "up", kind: "actions", actions: [{ kind: "send_event", machine_ref: "level", event_ref: "rise" }], next: "done" },
    { node_id: "down", kind: "actions", actions: [{ kind: "send_event", machine_ref: "level", event_ref: "fall" }], next: "done" },
    { node_id: "done", kind: "return" },
  ] }],
};
const scene: SceneDocument = { scene_id: "test", scene_type: "STATE", display_name: "Test", machine_logic: logic,
  states: ["low", "high"].map(state_id => ({ state_id, display_name: state_id })),
  event_bindings: [{ binding_id: "sample", event_type: "time.scene_elapsed", configuration: { delay_ms: 1000, mode: "periodic", start_policy: "scene_entry" } }],
};
const original = structuredClone(scene);
const model = machineDecisionModel(scene);
assert.equal(model.calls.size, 1);
assert.deepEqual([...model.foldedRoutes], ["to_high", "to_low"]);
const decision = model.calls.get("sample_route")!;
assert.deepEqual(decision.outcomes.map(item => item.route.target_state), ["high", "low"]);
assert.match(decision.outcomes[0]!.label, /^If .*value/i);
assert.equal(decision.outcomes[1]!.label, "Otherwise");
assert.equal(decision.chart, logic.flowcharts![0], "clicking references the original chart, not a competing copy");
assert.equal(machineSharedRoutes(scene, "level").length, 0, "no detached classify cards or duplicated timer definition");
for (const id of ["low", "high"]) {
  assert.deepEqual(stateCardRoutes(scene, id).map(route => route.route_id), ["sample_route"]);
  const data = machineStateCardData({ scene, stateId: id, presentation: "basic", initial: false, active: false, compact: false,
    selection: { kind: "scene" }, inputs: [], onSelect() {}, onAdd() {} });
  assert.equal(data.graphNode.outputs[0]!.presentationKind, "timer");
  assert.match(data.graphNode.outputs[0]!.triggerDetail!, /periodic/);
}
const paths = machineTransitionPaths(scene), edges = machineMapEdges(scene, { kind: "scene" }, () => {}, false);
assert.equal(paths.length, 2, "one timer exit reference per applicable State");
assert.equal(edges.length, 6);
for (const path of paths) {
  const incoming = edges.find(edge => edge.id === path.id)!;
  assert.equal(incoming.target, decisionNodeId(path.id));
  assert.deepEqual(incoming.data!.actions, logic.routes[0]!.actions!.slice(0, -1), "prefix actions remain before the check");
  assert.deepEqual(path.actions, logic.routes[0]!.actions, "underlying authored call is never removed");
  const branches = edges.filter(edge => edge.source === decisionNodeId(path.id));
  assert.deepEqual(branches.map(edge => edge.target), ["state:high", "state:low"]);
  assert.deepEqual(branches.map(edge => edge.sourceHandle), ["outcome:0", "outcome:1"]);
  assert(arrangedMachineMapLayout(scene).nodes[decisionNodeId(path.id)], "decision has a Studio layout position");
}
const layout = arrangedMachineMapLayout(scene);
for (const path of paths) {
  const point = layout.nodes[decisionNodeId(path.id)]!;
  for (const stateId of ["low", "high"]) {
    const state = layout.nodes[`state:${stateId}`]!;
    assert(point.x + 260 <= state.x || state.x + 300 <= point.x || point.y + 166 <= state.y || state.y + cardHeight(scene, stateId, "basic") <= point.y,
      "Arrange reserves space for decisions beside State cards");
  }
}
const outcomeEdge = edges.find(edge => edge.id.endsWith(":outcome:0"))!;
layout.paths[outcomeEdge.id] = { signature: pathLayoutSignature(outcomeEdge), rails: [{ axis: "x", value: 800 }], targetHandle: "entry-bottom-right", targetSide: "bottom" };
const restored = applyMapPathLayout(outcomeEdge, layout);
assert.equal(restored.targetHandle, "entry-bottom-right:bottom");
assert.deepEqual(restored.data!.rails, [{ axis: "x", value: 800 }]);
assert.equal(restored.target, outcomeEdge.target, "moving a decision branch's entry corner never retargets the State");
let selected: unknown, opened: string | undefined;
const view = MachineDecisionPoint({ data: { decision, onSelect: value => { selected = value; }, onOpen: id => { opened = id; } } });
const html = renderToStaticMarkup(createElement(ReactFlowProvider, null, view));
assert.match(html, /machine-map-decision/); assert.match(html, /Otherwise/); assert.match(html, /outcome:1/);
const pointer = { target: { closest: () => null }, stopPropagation: () => {} };
view.props.onClick(pointer);
assert.deepEqual(selected, { kind: "flowchart", id: "check_level" });
assert.equal(opened, undefined, "single click only selects, it never navigates");
view.props.onDoubleClick(pointer);
assert.equal(opened, "check_level", "double-click explicitly opens the definition");
opened = undefined;
view.props.onClick(pointer);
assert.equal(opened, undefined, "repeated selection remains selection");
view.props.onDoubleClick({ ...pointer, target: { closest: () => ({}) } });
assert.equal(opened, undefined, "wiring handles do not open the flowchart");

function staysRaw(change: (copy: SceneDocument) => void, reason: string) {
  const copy = structuredClone(scene); change(copy);
  assert.equal(machineDecisionModel(copy).calls.size, 0, reason);
  assert.equal(machineDecisionModel(copy).foldedRoutes.size, 0, reason);
  assert(machineTransitionPaths(copy).some(path => path.route.route_id === "to_high"), reason);
}
staysRaw(copy => { copy.machine_logic!.routes[1]!.actions = [{ kind: "send_event", machine_ref: "level", event_ref: "other" }]; }, "receivers with further dispatch are not flattened");
staysRaw(copy => { copy.machine_logic!.routes[1]!.guards = [{ variable_ref: "value", operator: "ge", value: 1 }]; }, "guarded receiver remains explicit");
staysRaw(copy => { copy.machine_logic!.routes[1]!.from_states = ["low"]; }, "restricted receiver remains explicit");
staysRaw(copy => { copy.machine_logic!.routes[0]!.actions!.push({ kind: "send_event", machine_ref: "level", event_ref: "other" }); }, "nonfinal call retains caller continuation");
staysRaw(copy => { copy.machine_logic!.routes[0]!.actions!.unshift({ kind: "send_event", machine_ref: "level", event_ref: "rise" }); }, "independent sender cannot lose its destination");
staysRaw(copy => { copy.machine_logic!.scene_activated = { machine_ref: "level", event_ref: "rise" }; }, "Scene activation receiver is not hidden");
staysRaw(copy => { Object.assign(copy.machine_logic!.routes[1]!, { future_behavior: true }); }, "unknown receiver fields are not hidden");
staysRaw(copy => { Object.assign(copy.machine_logic!.flowcharts![0]!.nodes[1]!, { future_behavior: true }); }, "unknown chart fields are not hidden");
staysRaw(copy => { Object.assign(copy.machine_logic!.flowcharts![0]!.nodes[1]!, { next: "choose" }); }, "cycles are not followed or simulated");
staysRaw(copy => { copy.machine_logic!.routes.push({ ...copy.machine_logic!.routes[0]!, route_id: "second_call", actions: [{ kind: "run_flowchart", flowchart_ref: "check_level" }], target_state: "high" }); }, "a caller with a staged destination prevents folding");

const authoring = structuredClone(scene);
authoring.machine_logic!.routes[0]!.from_states = ["low"];
const commands = newMachineTriggerCommands(authoring, "high", { eventId: "sample" }).commands;
assert.equal(commands.length, 1);
const updated = commands[0]!.machine_logic as SceneMachineLogic;
assert.deepEqual(updated.routes.at(-1)!.from_states, ["high"]);
assert.equal(updated.routes.at(-1)!.event_ref, "sample");
assert.deepEqual(updated.timer_receivers, logic.timer_receivers, "authoring references the same timer without creating one");
assert.deepEqual(scene, original, "projection, rendering and authoring commands do not mutate source");
console.log("Machine decisions: ordered branches, original editor callbacks, timer exits, conservative fallbacks and authoring passed");
