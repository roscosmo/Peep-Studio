import assert from "node:assert/strict";
import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReactFlowProvider } from "@xyflow/react";
import { activeMachineStates, arrangeMachineMap, machineMapArrangeCommands, cardHeight, machineCardPresentation, machineEventName, machineInputLabel, machineMapPositions, machineMapMoveCommands,
  machineRouteReferences, machineTransitionTargets, newMachineTriggerCommands, stateMachineRoutes,
  isSharedMachineRoute, machineSharedRoutes, stateCardRoutes, machineHandlerPresentation, machineMapGroupBounds, machineRouteSources,
  machineTransitionPaths, machinePathReturnStates, machineActionDescription, formatTimerDuration, isMachineLocalActionPath, machineSharedCardSize } from "../src/machineMap.js";
import { MachineStateCard, machineStateCardData, MachineMap, MachineSharedHandler, MachineSceneDestination, machineMapEdges, MACHINE_MAP_EDGE_TYPES } from "../src/MachineMapView.js";
import { StateCardNode as SharedStateCard, TimerCard, StateTransitionEdge, transitionActionTokens, type StateTransitionEdgeData } from "../src/SceneInspection.js";
import { stateCardHeight } from "../src/stateGraph.js";
import { CardPresentationField, MachineStateInspector } from "../src/MachineStateInspector.js";
import { readMapPreferences } from "../src/machineMapPreferences.js";
import { machineMapZoomStyle } from "../src/machineMapZoom.js";
import { arrangedMachineMapLayout, machineLocalActionConnector } from "../src/machineMapLayout.js";
import type { PreviewSnapshot, SceneDocument, SceneMachineLogic } from "../src/types.js";

const logic: SceneMachineLogic = { model: "scene_machines_v1", seed: 7, machines: [
  { machine_id: "first", display_name: "First", entry_state: "a", states: ["a", "b"], variable_writes: [], object_writes: [] },
  { machine_id: "other", display_name: "Other", entry_state: "c", states: ["c"], variable_writes: [], object_writes: [] },
], events: [{ event_id: "tick", display_name: "Tick" }, { event_id: "empty", display_name: "Unused" }],
  input_receivers: { a_input: "first" }, timer_receivers: {}, layout: { first: { x: -30, y: 50 } }, routes: [
    { route_id: "go", machine_ref: "first", from_states: ["a", "b"], event_ref: "a_input", guards: [], target_state: "b", actions: [
      { kind: "run_flowchart", flowchart_ref: "chart" }, { kind: "send_event", machine_ref: "other", event_ref: "tick" },
    ] },
    { route_id: "stay", machine_ref: "other", from_states: ["c"], event_ref: "tick", guards: [], actions: [] },
  ],
};
const scene: SceneDocument = { scene_id: "scene", scene_type: "STATE", display_name: "Scene", machine_logic: logic,
  states: [{ state_id: "a", display_name: "A" }, { state_id: "b", display_name: "B" }, { state_id: "c", display_name: "C" }],
  input_actions: [{ action_id: "a_input", logical_source: "BUTTON_A", event_kind: "press" }] };
const original = structuredClone(scene);
assert.equal(machineCardPresentation(scene, "a"), "inputs", "existing physical handlers default to the input card");
assert.equal(machineCardPresentation(scene, "b"), "inputs", "all source States of a shared input handler show controls");
assert.equal(machineCardPresentation(scene, "c"), "basic", "named-event-only States stay simple");
assert.equal(machineCardPresentation({ ...scene, machine_logic: { ...logic, routes: [] } }, "a"), "basic", "input ownership alone does not make every State an input card");
assert.equal(machineCardPresentation(scene, "a", "basic"), "basic", "explicit row-view choice takes precedence");
assert.equal(machineCardPresentation(scene, "c", "inputs"), "inputs", "inputs remain available before any wiring exists");
const editor = { state_graph: { scenes: { scene: { nodes: { a: { x: -80, y: 300 } } } } } };
const positions = machineMapPositions(scene, editor);
const arranged = arrangeMachineMap(scene);
assert.deepEqual(arrangeMachineMap(scene), arranged, "arrangement is deterministic");
assert(arranged.states.b!.x > arranged.states.a!.x, "connected States are arranged left to right, not in a vertical column");
assert.deepEqual(Object.keys(arranged.states).sort(), ["a", "b", "c"]);
const arrangementCommands = machineMapArrangeCommands(scene, arranged);
assert.equal(arrangementCommands.length, 4, "one machine-layout edit plus one position per State, in a single batch");
assert.deepEqual((arrangementCommands[0]!.machine_logic as SceneMachineLogic).routes, logic.routes);
assert.deepEqual((arrangementCommands[0]!.machine_logic as SceneMachineLogic).machines, logic.machines);
assert.deepEqual(machineMapPositions({ ...scene, machine_logic: { ...logic, layout: undefined } }), arrangeMachineMap({ ...scene, machine_logic: { ...logic, layout: undefined } }), "fresh maps start spatially");
assert.deepEqual(machineMapPositions(scene, editor), positions, "arrangement suggestions do not move saved nodes");
assert.throws(() => machineMapArrangeCommands(scene, { ...arranged, states: {} }), /coordinate range/);
assert.deepEqual(machineMapArrangeCommands({ ...scene, machine_logic: undefined }, arranged), []);
const manyIds = Array.from({ length: 24 }, (_, index) => `s${index}`);
const cyclicScene: SceneDocument = { ...scene, machine_logic: { ...logic,
  layout: undefined, machines: [{ ...logic.machines[0]!, states: manyIds, entry_state: "s0" }],
  routes: manyIds.slice(0, -2).map((source, index) => ({ route_id: `r${index}`, machine_ref: "first", from_states: [source], event_ref: "tick",
    guards: [], actions: [], target_state: `s${(index + 1) % 22}` })),
} };
const cyclicLayout = arrangeMachineMap(cyclicScene);
assert.equal(Object.keys(cyclicLayout.states).length, 24, "cycles terminate and disconnected States remain visible");
assert(new Set(Object.values(cyclicLayout.states).map(point => point.x)).size > 1);
assert(new Set(Object.values(cyclicLayout.states).map(point => point.y)).size > 1, "long chains wrap instead of forming a horizontal strip");
const rects = Object.entries(cyclicLayout.states).map(([id, point]) => ({ ...point, id, width: 300, height: cardHeight(cyclicScene, id, machineCardPresentation(cyclicScene, id)) }));
for (const left of rects) for (const right of rects) if (left.id < right.id) {
  assert(left.x + left.width <= right.x || right.x + right.width <= left.x || left.y + left.height <= right.y || right.y + right.height <= left.y, `${left.id} and ${right.id} must not overlap`);
}
assert.deepEqual(positions.machines.first, { x: -30, y: 50 });
assert.deepEqual(positions.states.a, { x: -80, y: 300 });
assert.deepEqual(machineMapPositions(scene, editor, { a: "inputs" }), positions, "presentation does not reposition States");
assert.equal(Object.keys(positions.states).length, 3);
assert.equal(stateMachineRoutes(scene, "a").length, 1);
assert.equal(stateMachineRoutes(scene, "b").length, 1, "shared handlers appear on each source State");
assert.deepEqual(machineTransitionTargets(logic.routes[1]!), [], "event handler is not a State transition");
assert.deepEqual(machineTransitionTargets({ ...logic.routes[0]!, target_state: undefined, outcomes: [{ weight: 30, target_state: "b", actions: [] }, { weight: 20, actions: [] }] }), [{ state: "b", label: "30%" }]);
assert.deepEqual(machineRouteReferences(scene, logic.routes[0]!).map(ref => ref.kind), ["call", "send"]);
assert.equal(machineInputLabel("JOY_RIGHT"), "RIGHT");
assert.equal(machineEventName(scene, "a_input"), "A · press");
assert.equal(cardHeight(scene, "a", "inputs"), stateCardHeight(0), "physical routes use original controller sockets, not extra rows");
assert.equal(cardHeight(scene, "a", "basic"), stateCardHeight(1) - 154);

const moved = machineMapMoveCommands(scene, positions, "machine", "first", { x: 70.2, y: 90.4 });
assert.equal(moved.length, 3);
const movedLogic = moved[0]!.machine_logic as SceneMachineLogic;
assert.deepEqual(movedLogic, { ...logic, layout: { ...logic.layout, first: { x: 70, y: 90 } } });
assert.deepEqual(moved[1], { kind: "editor.state_graph.set_node_position", scene_id: "scene", node_id: "a", x: 20, y: 340 });
assert.deepEqual(machineMapMoveCommands(scene, positions, "state", "a", { x: -5.3, y: 9.8 })[0], {
  kind: "editor.state_graph.set_node_position", scene_id: "scene", node_id: "a", x: -5, y: 10,
});
assert.deepEqual(scene, original, "projection and commands never mutate source records");
const future = { ...scene, machine_logic: { ...logic, future: { retained: true } } };
assert.deepEqual((machineMapMoveCommands(future, positions, "machine", "first", { x: 0, y: 0 })[0]!.machine_logic as typeof future.machine_logic).future, { retained: true });

assert.throws(() => newMachineTriggerCommands(scene, "a", { source: "BUTTON_B", eventKind: "press" }), /Confirm input ownership/);
assert.throws(() => newMachineTriggerCommands(scene, "c", { eventId: "a_input" }), /another machine/);
assert.throws(() => newMachineTriggerCommands(scene, "a", { eventId: "a_input" }), /already handles/);
assert.throws(() => newMachineTriggerCommands(scene, "a", { eventId: "missing" }), /existing event/);
const fresh = newMachineTriggerCommands(future, "a", { source: "BUTTON_B", eventKind: "release" }, true);
assert.equal(fresh.commands[0]!.kind, "input_action.add");
const addedLogic = fresh.commands[1]!.machine_logic as SceneMachineLogic;
assert.equal(addedLogic.input_receivers[(fresh.commands[0]!.input_action as { action_id: string }).action_id], "first");
assert.deepEqual(addedLogic.routes.at(-1), { route_id: fresh.routeId, machine_ref: "first", event_ref: "input_1", from_states: ["a"], guards: [], actions: [] });
assert.deepEqual(addedLogic.routes.slice(0, -1), logic.routes);
assert.deepEqual(newMachineTriggerCommands(scene, "b", { eventId: "empty" }).commands[0]!.kind, "scene.machines.set");

const preview = { scene: { scene_id: "scene" }, machines: [{ machine_id: "first", state_id: "b" }, { machine_id: "other", state_id: "c" }] } as PreviewSnapshot;
assert.deepEqual(activeMachineStates(scene, preview), { first: "b", other: "c" });
assert.deepEqual(activeMachineStates({ ...scene, scene_id: "other_scene" }, preview), {});
assert.deepEqual(activeMachineStates(scene, null), {});

function element(node: ReactNode, predicate: (value: ReactElement<Record<string, unknown>>) => boolean): ReactElement<Record<string, unknown>> | undefined {
  if (Array.isArray(node)) return node.map(child => element(child, predicate)).find(Boolean);
  if (!isValidElement<Record<string, unknown>>(node)) return undefined;
  return predicate(node) ? node : element(node.props.children as ReactNode, predicate);
}
let presentation = "basic";
const field = CardPresentationField({ value: "basic", onChange: next => { presentation = next; } });
const toggle = element(field, node => node.props["aria-label"] === "Show input controls")!;
(toggle.props.onChange as (event: unknown) => void)({ target: { checked: true } });
assert.equal(presentation, "inputs");
let added: unknown;
let selected: unknown;
const data = { scene, stateId: "c", initial: true, active: true, compact: false, presentation: "inputs" as const,
  selection: { kind: "state" as const, id: "c" }, inputs: ["BUTTON_A", "BUTTON_B", "JOY_RIGHT"],
  onSelect: (next: unknown) => { selected = next; }, onAdd: (state: string, source?: string) => { added = [state, source]; } };
let card = MachineStateCard({ data });
const renderCard = (node: ReactNode) => renderToStaticMarkup(createElement(ReactFlowProvider, null, node));
let html = renderCard(card);
assert.equal(card.type, SharedStateCard, "machine cards use the original State card component, not a recreated layout");
assert.match(html, /runtime-active/); assert.match(html, /selected/); assert.match(html, /trigger-button-b/);
assert.match(html, /state-controller-map/); assert.match(html, /state-entry-zone/); assert.match(html, /state-physical-socket/);
assert.doesNotMatch(html, /machine-map-controller|physical-b\b/, "replacement controller layout is gone");
const sharedData = machineStateCardData(data);
sharedData.onCreatePhysicalTrigger!("BUTTON_B");
assert.deepEqual(added, ["c", "BUTTON_B"], "an unconfigured input is an authoring affordance, not an emulator input");
assert(!/<button[^>]*disabled[^>]*aria-label="B trigger, unused"/.test(html), "unused controls are selectable");
sharedData.onSelectState("state:c"); assert.deepEqual(selected, { kind: "state", id: "c" });
sharedData.onSelectRoute("stay", "state:c"); assert.deepEqual(selected, { kind: "machineRoute", id: "stay" });
const { showInputs: _show, compact: _compact, ...legacyDefaults } = sharedData;
assert.equal(html, renderCard(createElement(SharedStateCard, { data: legacyDefaults, selected: true })), "full input cards have identical markup to the original renderer with its default presentation");
assert(!element(card, node => !!node.props.onDoubleClick), "double-click remains unassigned");
html = renderCard(MachineStateCard({ data: { ...data, presentation: "basic" } }));
assert.doesNotMatch(html, /state-controller-map|state-card-topline/);
assert.match(html, /state-card-name/); assert.match(html, /state-entry-zone/);
assert.doesNotMatch(html, /data-handleid="stay"/, "machine-level event is no longer duplicated on the State");
html = renderCard(MachineStateCard({ data: { ...data, stateId: "a", presentation: "basic" } }));
assert.match(html, /state-output-row/);
html = renderCard(MachineStateCard({ data: { ...data, stateId: "a", compact: true } }));
assert.doesNotMatch(html, /state-controller-map|Add new trigger/); assert.match(html, /runtime-active/);
assert.match(html, /state-entry-zone/); assert.match(html, /data-handleid="go"/);
const inputData = machineStateCardData({ ...data, stateId: "a" });
assert.equal(inputData.graphNode.outputs[0]!.triggerKind, "physical");
assert.equal(inputData.graphNode.outputs[0]!.exitSide, "right");
const legacyHtml = renderCard(createElement(SharedStateCard, { data: { ...inputData, showInputs: undefined,
  compact: undefined, connectable: true, canEdit: true, physicalEventKinds: ["press"], inputSources: undefined, onCreatePhysicalTrigger: undefined } }));
assert.match(legacyHtml, /data-handleid="new-physical-trigger:BUTTON_B"/, "legacy authoring sockets remain available");
assert.match(legacyHtml, /disabled="" aria-label="B trigger, unused"/, "legacy unused-control behavior is not changed by map opt-ins");
html = renderToStaticMarkup(createElement(MachineStateInspector, { scene, stateId: "c", presentation: "basic", onPresentation() {}, onSelect() {}, inputs: ["BUTTON_A"], eventKinds: ["press"], disabled: false, canAddInput: true, canAddRoute: true, onCreate: async () => true }));
assert.match(html, /Show input controls/); assert.match(html, /Add trigger/);
html = renderToStaticMarkup(createElement(MachineMap, { scene, preview: null, selection: { kind: "scene" }, onSelect() {} }));
assert.match(html, /All machines/); assert.match(html, /Flowcharts/);
assert.match(html, /Arrange map/);
for (const selection of [{ kind: "state", id: "a" }, { kind: "machineRoute", id: "go" }] as const) {
  const selectedMap = renderToStaticMarkup(createElement(MachineMap, { scene, preview: null, selection, onSelect() {} }));
  assert.doesNotMatch(selectedMap, /machine-map-references|machine-map-action-detail/, "selection never adds a duplicate bottom inspector");
  assert.match(selectedMap, /Scene schedules, activation and presentation selectors/, "existing Scene authoring controls remain available");
}
for (const zoom of [0.1, 0.55, 1]) {
  const overview = renderToStaticMarkup(createElement(MachineMap, {
    scene, preview: null, selection: { kind: "scene" }, onSelect() {}, viewport: { x: 0, y: 0, zoom },
  }));
  for (const [name, value] of Object.entries(machineMapZoomStyle(zoom))) {
    assert(overview.includes(`${name}:${value}`), "restored camera initializes the correct fade before any zoom event");
  }
  const wrapped = renderCard(createElement("div", { className: "machine-map-viewport", style: machineMapZoomStyle(zoom) },
    MachineStateCard({ data: { ...data, stateId: "a" } })));
  const unwrapped = wrapped.slice(wrapped.indexOf("><div") + 1, -6);
  assert.equal(unwrapped, renderCard(MachineStateCard({ data: { ...data, stateId: "a" } })),
    "progressive fading retains exactly the original input-card DOM and socket IDs");
}

const sharedScene = structuredClone(scene);
sharedScene.machine_logic!.machines[0]!.states.push("d");
sharedScene.states!.push({ state_id: "d", display_name: "D" });
sharedScene.event_bindings = [{ binding_id: "morning", event_type: "time.local_schedule", configuration: { mode: "daily", time_of_day_seconds: 28800 } },
  { binding_id: "due", event_type: "time.scene_elapsed", configuration: { delay_ms: 300, delay_max_ms: 500, start_policy: "action" } }];
const shared = { route_id: "morning", machine_ref: "first", from_states: ["a", "b"], event_ref: "morning", guards: [], actions: [{ kind: "run_flowchart", flowchart_ref: "chart" }] };
sharedScene.machine_logic!.routes.push(shared);
const sharedBefore = structuredClone(sharedScene);
assert(isSharedMachineRoute(sharedScene, shared));
assert(!isSharedMachineRoute(sharedScene, logic.routes[0]!), "shared physical inputs stay on State cards");
assert(!isSharedMachineRoute(sharedScene, { ...shared, from_states: ["a"] }), "State-specific handlers stay on their State");
assert(!isSharedMachineRoute(sharedScene, { ...shared, from_states: ["a", "a"] }));
assert(!isSharedMachineRoute(sharedScene, { ...shared, machine_ref: null }), "Scene handlers are not assigned to a machine");
assert(!isSharedMachineRoute(sharedScene, { ...shared, from_states: ["a", "outside"] }));
assert.deepEqual(machineSharedRoutes(sharedScene, "first"), [shared]);
for (const id of ["a", "b", "d"]) assert(!stateCardRoutes(sharedScene, id).some(route => route.route_id === "morning"));
assert.equal(stateMachineRoutes(sharedScene, "a").length, 2, "inspector and duplicate-authoring checks still see applicable shared routes");
assert.equal(machineHandlerPresentation(sharedScene, shared).scope, "Only: A, B");
assert.equal(machineHandlerPresentation(sharedScene, shared).kind, "Schedule");
assert.equal(machineHandlerPresentation(sharedScene, shared).detail, "08:00 / daily");
assert.equal(machineHandlerPresentation(sharedScene, { ...shared, event_ref: "tick" }).kind, "Named event");
assert.equal(machineHandlerPresentation(sharedScene, { ...shared, event_ref: "tick" }).detail, "On receipt");
assert.match(machineHandlerPresentation(sharedScene, { ...shared, event_ref: "due" }).detail, /300–500 ms.*by action.*one-shot/);
const futureBindingScene = { ...sharedScene, event_bindings: [{ binding_id: "future", event_type: "time.future", configuration: { future: true } }] };
assert.equal(machineHandlerPresentation(futureBindingScene, { ...shared, event_ref: "future" }).kind, "Platform event");
assert.equal(machineHandlerPresentation(futureBindingScene, { ...shared, event_ref: "future" }).detail, "time.future", "unrecognized bindings are not interpreted as known timers");
assert.equal(machineHandlerPresentation(sharedScene, { ...shared, from_states: ["a", "b", "d"] }).scope, "All 3 States");
assert.deepEqual(machineRouteSources(sharedScene, shared), [{ node: "handler:morning", handle: "timer-out", state: undefined }]);
assert.equal(machineRouteSources(sharedScene, logic.routes[0]!).length, 2);
const laneLayout = arrangeMachineMap(sharedScene);
const studioArrangement = arrangedMachineMapLayout(sharedScene);
assert.deepEqual(studioArrangement.nodes["state:a"], laneLayout.states.a);
assert.deepEqual(studioArrangement.paths, {}, "explicit Arrange resets old manual paths");
const boxes = sharedScene.machine_logic!.machines.map(machine => ({ ...laneLayout.machines[machine.machine_id]!,
  ...machineMapGroupBounds(sharedScene, machine.machine_id, laneLayout) }));
for (const box of boxes) for (const handler of box.handlers) {
  assert.deepEqual(studioArrangement.nodes[`handler:${handler.route.route_id}`], { x: box.x + handler.position.x, y: box.y + handler.position.y }, "Arrange stores shared-card positions, not just State positions");
  assert(handler.position.x + 220 <= box.width);
  assert(handler.position.y + 220 <= box.height);
  for (const id of sharedScene.machine_logic!.machines.find(m => m.machine_id === handler.route.machine_ref)!.states) {
    assert(box.x + handler.position.x + machineSharedCardSize(sharedScene, handler.route).width < laneLayout.states[id]!.x, "Arrange puts the complete timer/event action chain left of the States");
  }
}
for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
  const a = boxes[i]!, b = boxes[j]!;
  assert(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, "Arrange reserves room for the shared lanes");
}
const handlerData = { scene: sharedScene, route: shared, compact: false, selection: { kind: "machineRoute" as const, id: "morning" }, onSelect: (next: unknown) => { selected = next; } };
const handlerCard = MachineSharedHandler({ data: handlerData });
const timerElement = element(handlerCard, node => node.type === TimerCard)!;
assert(timerElement, "shared handlers reuse the original timer card component");
(timerElement.props.data as { onSelect: (id: string) => void }).onSelect("morning");
assert.deepEqual(selected, { kind: "machineRoute", id: "morning" }, "selects the authored route, not the timer binding or emulator");
html = renderCard(handlerCard);
assert.match(html, /state-timer-node selected/); assert.match(html, /calendar-clock/);
assert.match(html, /Only: A, B/);
assert.doesNotMatch(html, /return-junction|Continue if/, "machine-local actions have no fake State transition or junction");
assert.match(html, /data-handleid="timer-out"/, "timer output is retained for the action chain");
assert.match(html, /machine-map-local-connectors/, "machine-local action diamonds retain their connector renderer");
assert.match(html, /machine-map-local-actions/); assert.match(html, /Call chart/);
assert(machineSharedCardSize(sharedScene, shared).width > 300, "Fit visible includes the diamonds beside the card");
const localActionButton = element(handlerCard, node => node.props["aria-label"] === "Call chart")!;
(localActionButton.props.onClick as () => void)();
assert.deepEqual(selected, { kind: "machineRoute", id: "morning" }, "local action diamonds still select the original inspector");
assert.equal(machineLocalActionConnector({ x: 260, y: 40 }, [{ x: 344, y: 96 }, { x: 396, y: 96 }]),
  "M 260 40 H 276 V 96 L 344 96 L 396 96", "connect the actual socket through ordered diamonds, with no trailing arm or State return");
assert.equal(machineLocalActionConnector({ x: 300, y: 110 }, [{ x: 344, y: 96 }]), "M 300 110 H 316 V 96 L 344 96", "countdown output uses its own measured anchor");
assert.equal(machineLocalActionConnector({ x: 0, y: 0 }, []), "", "an empty action list creates no dangling line");
html = renderCard(MachineSharedHandler({ data: { ...handlerData, route: { ...shared, event_ref: "tick", target_state: "b" } } }));
assert.match(html, /Named event/); assert.match(html, /lucide-network/); assert.match(html, /data-handleid="timer-out"/);
html = renderCard(MachineSharedHandler({ data: { ...handlerData, route: { ...shared, actions: undefined,
  outcomes: [{ weight: 40, target_state: "b", actions: [] }, { weight: 60, actions: [] }] } } }));
assert.match(html, /2 weighted outcomes/);
html = renderCard(MachineSharedHandler({ data: { ...handlerData, route: { ...shared, event_ref: "due" } } }));
assert.match(html, /COUNTDOWN/); assert.match(html, /00:00:00.300/); assert.match(html, /00:00:00.500/);
assert.match(html, /Configured random range/); assert.match(html, /started by action/);
assert.match(html, /state-entry-zone entry-top-left/);
assert.doesNotMatch(html, /state-controller-map|state-timer-node-icon/, "elapsed timers use countdown cards, not input-State controls or calendar cards");
const timerTree = MachineSharedHandler({ data: { ...handlerData, route: { ...shared, event_ref: "due" } } });
(element(timerTree, node => node.props.className === "machine-map-time-edit nodrag")!.props.onClick as () => void)();
assert.deepEqual(selected, { kind: "machineRoute", id: "morning" }, "expiry editing selects the original route, without starting or restarting a timer");
assert.equal(formatTimerDuration(1800000), "00:30:00");
assert.equal(formatTimerDuration(3661001), "01:01:01.001");
assert.equal(formatTimerDuration(undefined), "Not set");
assert.equal(formatTimerDuration(-1), "Not set");
assert.equal(MACHINE_MAP_EDGE_TYPES.stateTransition, StateTransitionEdge, "reuse the original transition renderer for States and timers");
const paths = machineTransitionPaths(sharedScene);
assert.equal(paths.find(path => path.route.route_id === "morning")!.actions, shared.actions, "action order and authored records pass through unchanged");
assert.equal(paths.find(path => path.route.route_id === "morning")!.targetState, undefined);
const pathEdges = machineMapEdges(sharedScene, { kind: "scene" }, handlerData.onSelect, false);
assert(!pathEdges.some(edge => edge.source === "handler:morning"), "machine scope is not represented by State transition lines");
const allStatesScene = { ...sharedScene, machine_logic: { ...sharedScene.machine_logic!, routes: [{ ...shared, from_states: ["a", "b", "d"] }] } };
assert.equal(machineMapEdges(allStatesScene, { kind: "scene" }, () => {}, false).length, 0, "all-State machine logic creates no transition lines");
const allStatesCard = renderCard(MachineSharedHandler({ data: { ...handlerData, scene: allStatesScene, route: allStatesScene.machine_logic.routes[0]! } }));
assert.match(allStatesCard, /All 3 States/); assert.match(allStatesCard, /Call chart/);
assert(!pathEdges.some(edge => edge.source.startsWith("return:") || edge.target.startsWith("return:")), "no synthetic return junctions");
assert(!pathEdges.some(edge => edge.target.startsWith("end:")), "no dead ends in a Scene without authored Scene exits");
assert(isMachineLocalActionPath(paths.find(path => path.route.route_id === "morning")!));
assert.deepEqual(machineMapEdges(sharedScene, { kind: "scene" }, () => {}, true).map(e => e.data?.actions), pathEdges.map(e => e.data?.actions), "zoom does not discard actions");
assert(machineMapEdges(sharedScene, { kind: "scene" }, () => {}, false, "other").every(e => e.source === "handler:stay"), "focus excludes other machines' action paths");
const checks = [{ variable_scope: "package" as const, variable_ref: "steps", operator: "ge", value: 500 }];
const orderedActions = [{ kind: "set_variable", variable_ref: "steps", operation: "assign", value: 0 }, { kind: "restart_timer", timer_ref: "due" }];
const tokens = transitionActionTokens(checks, orderedActions, { actionDescriptions: orderedActions.map(action => machineActionDescription(sharedScene, action)) });
assert.deepEqual(tokens.map(token => token.kind), ["condition", "action", "action"]);
assert.equal(tokens[2]!.description, "Restart timer due");
assert.deepEqual(tokens.filter(token => token.kind === "action").map(token => token.number), [1, 2]);
const weightedScene = { ...sharedScene, machine_logic: { ...sharedScene.machine_logic!, routes: [{ ...shared, guards: checks, actions: undefined,
  outcomes: [{ weight: 40, target_state: "b", actions: orderedActions }, { weight: 60, actions: [{ kind: "send_event", event_ref: "tick", machine_ref: "other" }] }] }] } };
const weightedEdges = machineMapEdges(weightedScene, { kind: "scene" }, () => {}, false);
assert.equal(weightedEdges.length, 1, "only the branch with an explicit destination draws a transition");
assert.equal(weightedEdges[0]!.target, "state:b");
assert.equal(weightedEdges[0]!.data?.pathLabel, "40%");
assert.deepEqual(weightedEdges[0]!.data?.actions, orderedActions);
const weightedCard = MachineSharedHandler({ data: { ...handlerData, scene: weightedScene, route: weightedScene.machine_logic.routes[0]! } });
html = renderCard(weightedCard);
assert.match(html, /60%/); assert.match(html, /Send Tick/); assert.match(html, /Only if package: Steps/);
assert.doesNotMatch(html, /Restart timer due/, "explicit branch actions stay on their transition, not duplicated on the card");
assert.match(String(weightedEdges[0]!.data?.guardDescriptions), /package: Steps/);
const exitScene = { ...sharedScene, machine_logic: { ...sharedScene.machine_logic!, routes: [{ ...shared, target_scene: "garden" }] } };
assert.equal(machineTransitionPaths(exitScene)[0]!.targetScene, "garden");
html = renderCard(createElement(MachineSceneDestination, { data: { routeId: "morning", targetScene: "garden", compact: false, onSelect() {} } }));
assert.match(html, /Scene: garden/);
assert(!pathEdges.some(edge => edge.source === "handler:stay"), "single-State machine-wide actions also need no implied transition");
const localScene = { ...sharedScene, machine_logic: { ...sharedScene.machine_logic!, routes: [{ ...shared, from_states: ["a"] }] } };
const localEdges = machineMapEdges(localScene, { kind: "scene" }, () => {}, false);
assert.equal(localEdges.length, 1);
assert.equal(localEdges[0]!.source, "state:a"); assert(localEdges[0]!.target.startsWith("actions:"));
assert.equal(localEdges[0]!.data?.hideArrow, true);
assert.equal(localEdges[0]!.data?.pathLabel, undefined);
assert.equal(machineTransitionPaths(localScene)[0]!.targetState, undefined, "visual loop never writes an authored self-transition");
const explicitSelf = { ...localScene, machine_logic: { ...localScene.machine_logic!, routes: [{ ...localScene.machine_logic!.routes[0]!, target_state: "a" }] } };
assert.equal(machineMapEdges(explicitSelf, { kind: "scene" }, () => {}, false)[0]!.data?.continuation, false, "real State re-entry remains distinct");
assert.deepEqual(machinePathReturnStates(machineTransitionPaths(explicitSelf)[0]!), []);
const inputLoop = { ...explicitSelf, machine_logic: { ...explicitSelf.machine_logic!, routes: [{ ...explicitSelf.machine_logic!.routes[0]!, event_ref: "left" }] },
  input_actions: [{ action_id: "left", logical_source: "JOY_LEFT" }] };
assert.equal(machineMapEdges(inputLoop, { kind: "scene" }, () => {}, false)[0]!.targetHandle, "entry-top-left:left", "left input loops around the left side, not through its State card");
assert.equal(machineMapEdges(inputLoop, { kind: "scene" }, () => {}, false, null, { a: "basic" })[0]!.targetHandle, "entry-top-right:right", "row view uses the actual right-side exit");
assert(machineMapEdges(exitScene, { kind: "scene" }, () => {}, false)[0]!.target.startsWith("end:"));
for (const machine of sharedScene.machine_logic!.machines) {
  const bounds = machineMapGroupBounds(sharedScene, machine.machine_id, laneLayout);
  const representedEnds = new Set(bounds.ends.map(end => `end:${end.path.id}`));
  for (const edge of pathEdges.filter(edge => paths.find(p => p.id === edge.id)?.route.machine_ref === machine.machine_id)) {
    if (edge.target.startsWith("end:")) assert(representedEnds.has(edge.target), "only Scene exits use destination nodes");
  }
  assert.equal(bounds.ends.length, 0);
  for (const end of bounds.ends) assert(end.position.x + 110 <= bounds.width && end.position.y + 55 <= bounds.height);
}
assert.deepEqual(sharedScene, sharedBefore, "shared handler projection never rewrites or merges authored routes");
const crowdedScene = structuredClone(sharedScene);
crowdedScene.machine_logic!.routes.push(...Array.from({ length: 8 }, (_, i) => ({ ...shared, route_id: `extra_${i}`, event_ref: `event_${i}` })));
const crowdedLayout = arrangeMachineMap(crowdedScene);
const crowdedBounds = machineMapGroupBounds(crowdedScene, "first", crowdedLayout);
assert.equal(crowdedBounds.handlers.length, 9);
assert.equal(new Set(crowdedBounds.handlers.map(h => h.position.x)).size, 3, "shared lanes wrap instead of becoming another long vertical column");
for (const a of crowdedBounds.handlers) for (const b of crowdedBounds.handlers) if (a.route.route_id < b.route.route_id) {
  assert(a.position.x + 220 <= b.position.x || b.position.x + 220 <= a.position.x || a.position.y + 220 <= b.position.y || b.position.y + 220 <= a.position.y);
}

const stored = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (key: string) => stored.get(key) } });
stored.set("prefs", JSON.stringify({ cards: { scene: { a: "inputs", b: "unsupported" } }, viewports: { scene: { x: -12, y: 40, zoom: 0.7 }, invalid: { x: 0, y: 0, zoom: 0 } } }));
assert.deepEqual(readMapPreferences("prefs"), { cards: { scene: { a: "inputs" } }, viewports: { scene: { x: -12, y: 40, zoom: 0.7 } } });
stored.set("bad", "{"); assert.deepEqual(readMapPreferences("bad"), { cards: {}, viewports: {} });
Reflect.deleteProperty(globalThis, "localStorage");
console.log("Machine map projection, movement, field preservation, authoring affordances and card rendering checks passed");
