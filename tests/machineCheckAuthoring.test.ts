import assert from "node:assert/strict";
import { createElement, isValidElement, type ReactNode, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { canInsertCheck, canAuthorChecks, insertMachineCheck, retargetCheckOutcome, checkOutcomeConnection, connectedCheckLayout } from "../src/machineCheckAuthoring";
import { machineDecisionModel } from "../src/machineDecisions";
import { MachineCheckCreator, MachineCheckForm } from "../src/MachineCheckCreator";
import { createMachineStateCommands } from "../src/machineAuthoring";
import { MachineCreationPalette } from "../src/MachineCreationPalette";
import { machineMapEdges, MachineDecisionPoint } from "../src/MachineMapView";
import { ReactFlowProvider } from "@xyflow/react";
import type { SceneDocument, SceneMachineLogic, ProjectDocument } from "../src/types";

const scene = { scene_id: "main", states: ["a", "b"].map(state_id => ({ state_id, display_name: state_id })),
  input_actions: [{ action_id: "press", logical_source: "BUTTON_A", event_kind: "press" }],
  machine_logic: { model: "scene_machines_v1", seed: 1, events: [], input_receivers: { press: "m" }, timer_receivers: {},
    machines: [{ machine_id: "m", display_name: "Machine", states: ["a", "b"], entry_state: "a", variable_writes: [], object_writes: [] }],
    routes: [{ route_id: "input", machine_ref: "m", event_ref: "press", from_states: ["a"], guards: [], actions: [], target_state: "b", future: "keep" }],
    future_logic: { untouched: true } },
} as unknown as SceneDocument;
const original = structuredClone(scene);
const route = scene.machine_logic!.routes[0]!;
const draft = { name: "Check", condition: { machine_ref: "m", state_ref: "a" }, whenTrue: "b", otherwise: "a" };
assert(canInsertCheck(scene, route));
assert(canInsertCheck(scene, { ...route, actions: [{ kind: "request_render" }] }));
assert(!canInsertCheck(scene, { ...route, actions: [{ kind: "send_event", machine_ref: "m", event_ref: "elsewhere" }] }));
assert(!canInsertCheck(scene, { ...route, target_scene: "elsewhere" }));
assert(!canInsertCheck(scene, { ...route, outcomes: [] }));
assert(!canInsertCheck(scene, { ...route, from_states: ["a", "b"] }));
assert(!canAuthorChecks(null, undefined, scene));
assert.throws(() => insertMachineCheck(scene, "input", { ...draft, whenTrue: "other" }), /both destinations/);
const added = insertMachineCheck(scene, "input", draft);
const logic = added.commands[0]!.machine_logic as SceneMachineLogic;
const next = { ...scene, machine_logic: logic };
assert.equal(logic.routes[0]!.target_state, undefined);
assert.equal((logic.routes[0] as unknown as { future: string }).future, "keep");
assert.deepEqual((logic as unknown as { future_logic: unknown }).future_logic, { untouched: true });
assert.deepEqual(logic.flowcharts![0]!.variable_writes, [], "reading a variable does not assign a writer");
const model = machineDecisionModel(next);
assert.equal(model.calls.get("input")?.outcomes.length, 2);
assert.equal(model.foldedRoutes.size, 2);
const rejected = insertMachineCheck(scene, "input", { ...draft, otherwise: "" });
const rejectedScene = { ...scene, machine_logic: rejected.commands[0]!.machine_logic as SceneMachineLogic };
assert.equal(rejectedScene.machine_logic.events.length, 1, "rejection creates no event or self-transition");
assert.equal(machineDecisionModel(rejectedScene).calls.get("input")!.outcomes.length, 1);
assert.deepEqual(machineDecisionModel(rejectedScene).calls.get("input")!.rejected, ["Otherwise"]);
const rejectedEdges = machineMapEdges(rejectedScene, { kind: "scene" }, () => {}, false);
assert.equal(rejectedEdges.length, 2, "one incoming path and one accepted outgoing path; no rejection loop");
assert(!rejectedEdges.some(edge => edge.target === "state:a"));
const decisionMarkup = renderToStaticMarkup(createElement(ReactFlowProvider, null, createElement(MachineDecisionPoint, { data: {
  decision: machineDecisionModel(rejectedScene).calls.get("input")!, onSelect: () => {} } })));
assert.match(decisionMarkup, /polygon/);
assert.match(decisionMarkup, /no transition/);
const paletteMarkup = renderToStaticMarkup(createElement(MachineCreationPalette, { machines: scene.machine_logic!.machines,
  disabled: false, canAddMachine: true, canAddCheck: true, onMachine: async () => true, onState: async () => true }));
assert.match(paletteMarkup, /Conditional check palette tool/);
assert.match(paletteMarkup, /draggable="true"/);
const third = createMachineStateCommands(next, "m", "Third", { x: 900, y: 100 });
const extended = { ...next, machine_logic: third.commands[1]!.machine_logic as SceneMachineLogic };
assert.equal(machineDecisionModel(extended).calls.get("input")?.outcomes.length, 2, "adding a State retains the check presentation");
assert.deepEqual(extended.machine_logic.routes[0]!.from_states, ["a"], "input scope is not broadened");
assert(extended.machine_logic.routes[1]!.from_states.includes(third.stateId));
const connection = { source: "decision:input:state:a:0", sourceHandle: "outcome:0", target: "state:a", targetHandle: "entry-bottom-left:bottom" };
const wire = checkOutcomeConnection(next, connection)!;
assert(wire);
assert.equal(checkOutcomeConnection(next, { ...connection, target: "state:foreign" }), null);
assert.equal(checkOutcomeConnection(next, { ...connection, sourceHandle: "outcome:99" }), null);
assert.equal(checkOutcomeConnection(next, { ...connection, targetHandle: "bad" }), null);
assert.throws(() => retargetCheckOutcome(next, "input", "a"), /check outcome/);
const changed = retargetCheckOutcome(next, wire.routeId, "a")[0]!.machine_logic;
assert.equal(changed.routes.find(item => item.route_id === wire.routeId)!.target_state, "a");
assert.deepEqual(changed.flowcharts, logic.flowcharts);
assert.equal(connectedCheckLayout({ nodes: {}, paths: {} }, wire).paths[wire.id]!.targetHandle, "entry-bottom-left");
assert.match(renderToStaticMarkup(createElement(MachineCheckCreator, { scene, document: { scenes: [scene] } as ProjectDocument,
  route, disabled: false, maxDepth: 4, onCreate: async () => true })), /Insert conditional check/);
assert.deepEqual(scene, original);
function field(node: ReactNode, label: string): ReactElement<Record<string, unknown>> | undefined {
  if (Array.isArray(node)) return node.map(child => field(child, label)).find(Boolean);
  if (!isValidElement<Record<string, unknown>>(node)) return undefined;
  return node.props["aria-label"] === label ? node : field(node.props.children as ReactNode, label);
}
let edited = draft, created = 0;
const form = MachineCheckForm({ scene, document: { scenes: [scene] } as ProjectDocument, route, draft, disabled: false, maxDepth: 4,
  onChange: nextDraft => { edited = nextDraft as typeof draft; }, onCreate: () => { created++; }, onCancel: () => {} });
(field(form, "Check whenTrue destination")!.props.onChange as Function)({ target: { value: "a" } });
assert.equal(edited.whenTrue, "a");
assert.equal(edited.otherwise, draft.otherwise);
(field(form, "Check otherwise destination")!.props.onChange as Function)({ target: { value: "b" } });
assert.equal(edited.otherwise, "b");
(field(form, "Create check and connections")!.props.onClick as Function)();
assert.equal(created, 1);
assert.match(renderToStaticMarkup(form), /Variables workspace/);
console.log("Conditional check authoring: preserved fields, supported shapes, outcomes and wiring passed");
