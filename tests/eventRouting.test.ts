import assert from "node:assert/strict";
import { eventConnections, selectedEventConnections, groupEventDeliveries } from "../src/eventConnections";
import { resolvedSendLabel, instanceInputs, changeEventRecipient, resolveEvent } from "../src/eventRouting";
import { actionDraftIssue } from "../src/actionDraft";
import { canonicalControls } from "../src/canonicalEditing";
import type { SceneDocument, StateAction } from "../src/types";
import { sharedScene, sharedDefinitions } from "../src/sharedBehavior";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EventRouteOverlay } from "../src/EventTraceReveal";
const send = (event_ref: string): StateAction => ({ kind: "send_event", machine_ref: "sequence", event_ref });
const scene = { scene_id: "room", states: [{ state_id: "playing", display_name: "Playing" }], machine_logic: {
  machines: [{ machine_id: "sequence", display_name: "Patrol turn sequencing" }, { machine_id: "round", display_name: "Round" }],
  events: [{ event_id: "turn", display_name: "Patrol turn" }, { event_id: "caught", display_name: "Caught" }],
  routes: [{ route_id: "sequence", machine_ref: "sequence", event_ref: "turn", actions: [send("a"), send("b"), send("ca"), send("cb")], from_states: [] }, { route_id: "loss", machine_ref: "round", event_ref: "caught", actions: [], from_states: [] }],
  flowcharts: [{ flowchart_id: "finish", display_name: "Finish player move", nodes: [
    { node_id: "check", kind: "decision", branches: [{ when: { machine_ref: "round", state_ref: "playing" }, world_guards: [{ kind: "world.compare", reference_ref: "moved", operator: "eq", value: true }], next: "give" }], default: "done" },
    { node_id: "give", kind: "actions", actions: [send("turn")], next: "done" }, { node_id: "done", kind: "return" }
  ] }],
  instance_behaviors: { version: 3, instances: [{ instance_id: "patrol", behavior_ref: "patrol" }, { instance_id: "patrol_b", behavior_ref: "patrol" }],
    behaviors: [{ behavior_id: "patrol", states: [{ state_id: "waiting", display_name: "Waiting", object_overrides: [] }], machine_logic: { machines: [{ machine_id: "self", display_name: "Patrol", states: ["waiting"], initial_state: "waiting" }], events: [{ event_id: "turn", display_name: "Player completed a turn" }, { event_id: "check", display_name: "Check player adjacency" }, { event_id: "caught", display_name: "Caught" }], routes: [
      { route_id: "step", machine_ref: "self", event_ref: "turn", from_states: ["waiting"], guards: [], actions: [] },
      { route_id: "check", machine_ref: "self", event_ref: "check", from_states: ["waiting"], guards: [], actions: [{ kind: "send_event", machine_ref: "self", event_ref: "caught" }] }
    ] } }],
    bridges: ["a", "b", "ca", "cb"].map((event_ref, i) => ({ machine_ref: "sequence", event_ref, instance_ref: i % 2 ? "patrol_b" : "patrol", target_event_ref: i < 2 ? "turn" : "check" })),
    outgoing: ["patrol", "patrol_b"].map(instance_ref => ({ instance_ref, event_ref: "caught", machine_ref: "round", target_event_ref: "caught" }))
  }
} } as unknown as SceneDocument;
const before = structuredClone(scene);
const direct = structuredClone(scene);
direct.machine_logic!.routes[0].actions = ["patrol", "patrol_b", "patrol", "patrol_b"].map((instance_ref, i) => ({ kind: "send_event", instance_ref, event_ref: i < 2 ? "turn" : "check" }));
const directBefore = structuredClone(direct);
assert.deepEqual(direct.machine_logic!.routes[0].actions.map(a => resolvedSendLabel(direct, a)), ["Patrol A → Take turn", "Patrol B → Take turn", "Patrol A → Check player adjacency", "Patrol B → Check player adjacency"]);
const directLinks = selectedEventConnections(direct, null, { kind: "machineRoute", id: "sequence", actionIndex: 1 });
assert.equal(groupEventDeliveries(directLinks, false).length, 1);
assert(directLinks.every(l => l.target.instanceId === "patrol_b"));
assert.deepEqual(instanceInputs(direct, "patrol_b").map(e => e.event_id), ["turn", "check"]);
const contract = sharedDefinitions(direct)[0];
contract.interface = { inputs: ["turn", "check"], outputs: ["caught"] };
contract.machine_logic.routes[1].actions = [{ kind: "emit_output", event_ref: "caught" }];
const emitted = selectedEventConnections(direct, "patrol", { kind: "machineRoute", id: "check", actionIndex: 0 }, "patrol_b");
assert.equal(emitted.length, 1); assert.equal(emitted[0].target.id, "loss"); assert.equal(emitted[0].source.instanceId, "patrol_b");
assert.equal(resolveEvent(direct, { kind: "send_event", machine_ref: "self", event_ref: "caught" }, "patrol", "patrol_b").length, 0, "interfaced outputs require explicit emit_output");
direct.machine_logic!.instance_behaviors!.outgoing = [];
assert.equal(resolveEvent(direct, { kind: "emit_output", event_ref: "caught" }, "patrol", "patrol_b").length, 0, "unbound output is not a broadcast");
assert.deepEqual(instanceInputs(direct, "patrol_b").map(e => e.event_id), ["turn", "check"]);
const address = changeEventRecipient({ kind: "send_event", machine_ref: "sequence", event_ref: "a" }, "instance:patrol_b");
assert.deepEqual(address, { kind: "send_event", instance_ref: "patrol_b", event_ref: "" });
assert.match(actionDraftIssue(address)!, /event/);
assert.equal(actionDraftIssue({ ...address, event_ref: "turn" }), undefined);
assert.match(actionDraftIssue({ ...address, machine_ref: "round", event_ref: "turn" })!, /one recipient/);
const discovery = { event_addressing: { instance_send: { host_editing: true } } };
assert(canonicalControls(discovery, discovery).instanceEvents);
assert(!canonicalControls(discovery, {}).instanceEvents);
assert.deepEqual(directBefore.machine_logic!.routes[0].actions!.map(a => a.event_ref), ["turn", "turn", "check", "check"]);
const menuScene = structuredClone(scene);
menuScene.machine_logic!.execution_scopes = { version: 1, gameplay: { machines: ["round"], instances: [], objects: [] },
  menu: { machines: ["sequence"], instances: [], objects: [], input_receivers: {}, confirm_receiver: { machine_ref: "round", event_ref: "caught" } } };
menuScene.machine_logic!.routes[0].actions = [{ kind: "menu.close", disposition: "confirm" }];
const confirmLinks = selectedEventConnections(menuScene, null, { kind: "machineRoute", id: "sequence", actionIndex: 0 });
assert.equal(confirmLinks.length, 1); assert.equal(confirmLinks[0].target.id, "loss");
assert.equal(confirmLinks[0].menuReceiver, "confirm_receiver");
menuScene.machine_logic!.routes[0].actions = [{ kind: "menu.close", disposition: "cancel" }];
assert.equal(selectedEventConnections(menuScene, null, { kind: "machineRoute", id: "sequence", actionIndex: 0 }).length, 0);
assert.deepEqual(scene.machine_logic!.routes[0].actions!.map(a => resolvedSendLabel(scene, a)), ["Patrol A → Take turn", "Patrol B → Take turn", "Patrol A → Check player adjacency", "Patrol B → Check player adjacency"]);
const selected = selectedEventConnections(scene, null, { kind: "flowchart", id: "route-actions:sequence", actionIndex: 2 });
assert.equal(selected.length, 1); assert.equal(selected[0].target.instanceId, "patrol"); assert.equal(selected[0].destination?.event, "check");
const incoming = selectedEventConnections(scene, null, { kind: "machineRoute", id: "sequence" }).filter(l => l.target.id === "sequence");
assert.equal(selectedEventConnections(scene, null, { kind: "machineRoute", id: "sequence" }).length, 1, "received trigger reveals senders, not its four outgoing messages");
assert.equal(incoming.length, 1); assert.equal(incoming[0].sourceName, "Finish player move");
assert.match(incoming[0].checks!.join(), /Round: Playing.*moved equals true/);
assert.equal(selectedEventConnections(scene, null, { kind: "scene" }).length, 0);
const instance = selectedEventConnections(scene, "patrol", { kind: "machineRoute", id: "check" }, "patrol_b");
assert(instance.every(l => l.source.instanceId !== "patrol" && l.target.instanceId !== "patrol"));
const projection = sharedScene(scene, sharedDefinitions(scene)[0], "patrol_b");
assert.equal(resolvedSendLabel(projection, { kind: "send_event", machine_ref: "self", event_ref: "caught" }), "Round → Caught");
assert(eventConnections(scene).some(l => l.destination?.binding?.kind === "outgoing"));
assert.deepEqual(scene, before, "tracing must not rewrite source or event order");
const receiverMarkup = renderToStaticMarkup(createElement(EventRouteOverlay, { scene, scope: null, selection: { kind: "flowchart", id: "route-actions:sequence", actionIndex: 0 }, onClear() {} }));
assert.match(receiverMarkup, /Receiving behavior/);
assert.match(receiverMarkup, /react-flow/);
assert.match(receiverMarkup, /Receiving event: turn/);
assert.doesNotMatch(receiverMarkup, /Conditional check palette tool|aria-label="Add state"/, "trace diagrams omit authoring tools entirely");
assert.doesNotMatch(receiverMarkup, /Patrol B →/);
const senderMarkup = renderToStaticMarkup(createElement(EventRouteOverlay, { scene, scope: null, selection: { kind: "machineRoute", id: "sequence" }, onClear() {} }));
assert.match(senderMarkup, /Sender behavior/);
assert.match(senderMarkup, /flow-condition-row/);
assert.match(senderMarkup, /data-event-send/);
assert.match(senderMarkup, /moved equals true/);
assert.equal(renderToStaticMarkup(createElement(EventRouteOverlay, { scene, scope: null, selection: { kind: "scene" }, onClear() {} })), "");
const multi = structuredClone(scene);
const behavior = sharedDefinitions(multi)[0];
behavior.states.push({ ...behavior.states[0], state_id: "left", display_name: "Left" });
behavior.machine_logic.machines[0].states.push("left");
const originalStep = behavior.machine_logic.routes[0];
behavior.machine_logic.routes = [0,1,2,3].map(i => ({ ...originalStep, route_id: `turn_${i}`, from_states: [i < 2 ? "waiting" : "left"] }));
const multiBefore = structuredClone(multi);
const deliveries = selectedEventConnections(multi, null, { kind: "flowchart", id: "route-actions:sequence", actionIndex: 1 });
assert.equal(deliveries.length, 4);
const grouped = groupEventDeliveries(deliveries, false);
assert.equal(grouped.length, 1);
assert.equal(grouped[0].alternatives.length, 4);
assert.equal(grouped[0].link.target.instanceId, "patrol_b");
const multiMarkup = renderToStaticMarkup(createElement(EventRouteOverlay, { scene: multi, scope: null, selection: { kind: "flowchart", id: "route-actions:sequence", actionIndex: 1 }, onClear() {} }));
assert.equal((multiMarkup.match(/data-trace-card=/g) ?? []).length, 1);
assert.equal((multiMarkup.match(/class="machine-map-shell"/g) ?? []).length, 1);
assert.match(multiMarkup, /4 conditional response alternatives/);
assert.match(multiMarkup, /aspect-ratio:/, "trace canvas takes its proportions from the machine bounds");
assert.match(multiMarkup, /none is executing/);
assert.deepEqual(multi, multiBefore);
console.log("Event tracing: four ordered patrol deliveries, precise action selection, conditional sender, instance isolation and source preservation passed.");
