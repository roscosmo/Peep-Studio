import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EventResponseCanvas, EventResponseInspector } from "../src/EventResponseView";
import { responseCauses, responseGeometry, observedResponse, type EventResponse } from "../src/eventResponse";
import { machineMapEdges, machineStateCardData } from "../src/MachineMapView";
import { machineTransitionPaths, machineMapGroupBounds, machineMapPositions } from "../src/machineMap";
import { selectedEventConnections } from "../src/eventConnections";
import { bindEventContext } from "../src/eventRouting";
import { WorkspaceErrorBoundary } from "../src/WorkspaceErrorBoundary";
import { SharedBehaviorInspector } from "../src/SharedBehaviorInspector";
import type { PreviewSnapshot, SceneDocument } from "../src/types";

const response: EventResponse = { root: "clear", nodes: [
  { node_id: "clear", kind: "decision", label: "Can Player move right?", condition: { kind: "destination.clear", destination_ref: "right" },
    when_true: { label: "Clear", next: "move" }, when_false: { label: "Blocked", next: "face" } },
  { node_id: "move", kind: "actions", actions: [{ kind: "facing.set", reference_ref: "facing", direction: "right" }, { kind: "destination.move", destination_ref: "right" }, { kind: "send_event", machine_ref: "target", event_ref: "done" }], next: "stay" },
  { node_id: "face", kind: "actions", actions: [{ kind: "send_event", machine_ref: "target", event_ref: "done" }], next: "stay" },
  { node_id: "stay", kind: "return" },
] };
const scene = { scene_id: "room", scene_type: "STATE", display_name: "Room", states: [{ state_id: "waiting", display_name: "Waiting" }], machine_logic: {
  model: "scene_machines_v1", seed: 1, machines: [
    { machine_id: "player", display_name: "Player", states: ["waiting"], entry_state: "waiting", object_writes: [], variable_writes: [] },
    { machine_id: "target", display_name: "Target", states: ["waiting"], entry_state: "waiting", object_writes: [], variable_writes: [] }],
  input_receivers: {}, timer_receivers: {}, events: [{ event_id: "right", display_name: "Right" }, { event_id: "done", display_name: "Done" }],
  routes: [{ route_id: "right", machine_ref: "player", from_states: ["waiting"], event_ref: "right", response },
    { route_id: "receive", machine_ref: "target", from_states: ["waiting"], event_ref: "done", response: { root: "end", nodes: [{ node_id: "end", kind: "return" }] } }],
} } as SceneDocument;
const original = JSON.stringify(scene), route = scene.machine_logic!.routes[0]!;
const geometry = responseGeometry(response);
assert.equal(geometry.cards.size, 4, "shared terminal is rendered once");
assert.deepEqual(geometry.problems, []);
for (const a of geometry.cards.values()) for (const b of geometry.cards.values()) if (a.node.node_id !== b.node.node_id)
  assert(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, "response nodes never overlap");
assert.deepEqual(machineTransitionPaths(scene), [], "new responses never become empty legacy routes");
const edges = machineMapEdges(scene, { kind: "scene" }, () => {}, false);
assert.equal(edges.filter(e => e.id.startsWith("response-entry:")).length, 2, "one entry connection per handler/State");
assert(!edges.some(e => e.id.startsWith("response-end:")), "Stay is not an invented State change");
const bounds = machineMapGroupBounds(scene, "player", machineMapPositions(scene));
assert.equal(bounds.responses.length, 1);
assert(bounds.width >= geometry.width);
const html = renderToStaticMarkup(createElement(EventResponseCanvas, { scene, route, selection: { kind: "machineRoute", id: "right" }, onSelect() {} }));
assert.match(html, /Can Player move right/); assert.match(html, /Clear/); assert.match(html, /Blocked/); assert.match(html, /Stay in current State/);
assert.match(html, /state-transition-token/); assert.doesNotMatch(html, /Return to caller/);
const inspector = renderToStaticMarkup(createElement(EventResponseInspector, { scene, route, selection: { kind: "machineRoute", id: "right", nodeId: "clear" } }));
assert.match(inspector, /Clear/); assert.match(inspector, /Blocked/);
assert.doesNotMatch(inspector, /Weighted outcomes|Save|Apply to runtime/, "legacy mutation controls cannot rewrite response source");
const sharedInspector = renderToStaticMarkup(createElement(SharedBehaviorInspector, { scene: { ...scene,
  machine_logic: { ...scene.machine_logic!, instance_behaviors: { version: 3, behaviors: [], instances: [], bridges: [] } } },
  definition: { behavior_id: "test", states: scene.states!, machine_logic: scene.machine_logic! },
  selection: { kind: "machineRoute", id: route.route_id }, onSelect() {}, disabled: true, onApply: async () => false, onApplyLogic: async () => false }));
assert.match(sharedInspector, /Response inspection/);
assert.doesNotMatch(sharedInspector, /Add transition/, "a selected shared response never opens the legacy transition editor");
assert.deepEqual(responseCauses(scene, response, "move"), ["Can Player move right?: Clear"]);
const links = selectedEventConnections(scene, null, { kind: "machineRoute", id: "right", nodeId: "face", actionIndex: 0 });
assert.equal(links.length, 1); assert.equal(links[0]!.source.nodeId, "face");
assert.deepEqual(links[0]!.checks, ["Can Player move right?: Blocked"]);
assert.equal(selectedEventConnections(scene, null, { kind: "machineRoute", id: "right", nodeId: "clear" }).length, 0, "decision selection does not masquerade as receiving the event");
assert.equal(selectedEventConnections(scene, null, { kind: "machineRoute", id: "receive" }).length, 2, "incoming trigger shows alternative sending paths");
const selected = { scene_id: "room", route_id: "right", machine_ref: "player", event_ref: "right", from_state: "waiting", node_path: ["clear", "face", "stay"], decisions: [{ node_id: "clear", port: "when_false" }] };
const preview = { scene: { scene_id: "room" }, machine_execution: { trace: [{ result: "applied", selected_response: selected }] } } as unknown as PreviewSnapshot;
assert.equal(observedResponse(scene, route, preview)?.decisions[0]?.port, "when_false");
assert.equal(observedResponse(scene, route, null), undefined);
assert.equal(observedResponse(scene, route, { ...preview, machine_execution: { ...preview.machine_execution!, trace: [{ result: "rolled_back", selected_response: selected }] } }), undefined);
const shared = bindEventContext({ ...scene, scene_id: "room:behavior:patrol" }, scene, "patrol", "patrol_b");
assert.equal(observedResponse(shared, route, preview), undefined, "ordinary execution never highlights a shared instance");
const sharedPreview = { ...preview, machine_execution: { ...preview.machine_execution!, trace: [{ result: "applied", selected_response: { ...selected, behavior_ref: "patrol", instance_ref: "patrol_a" } }] } };
assert.equal(observedResponse(shared, route, sharedPreview), undefined, "Patrol A's observed path never highlights Patrol B");
sharedPreview.machine_execution.trace[0]!.selected_response.instance_ref = "patrol_b";
assert(observedResponse(shared, route, sharedPreview));
const cycle = { root: "loop", nodes: [{ node_id: "loop", kind: "actions", actions: [], next: "loop" }] } as EventResponse;
assert.match(responseGeometry(cycle).problems.join(), /cycle/);
assert.equal(JSON.stringify(scene), original, "inspection never changes source or bindings");
const boundary = new WorkspaceErrorBoundary({ children: null });
boundary.state = WorkspaceErrorBoundary.getDerivedStateFromError(new Error("renderer regression"));
const fallback = renderToStaticMarkup(boundary.render());
assert.match(fallback, /role="alert"/); assert.match(fallback, /project has not been changed/); assert.match(fallback, /renderer regression/);
console.log("Response inspection: saved DAG, branch/action identity, bounded layout, source preservation and observed-instance isolation passed.");
