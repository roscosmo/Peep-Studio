import assert from "node:assert/strict";
import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { canonicalControls, canonicalFeaturesExportable, finiteClips, newCanonicalAction, positionBounds } from "../src/canonicalEditing.js";
import { CanonicalActionFields } from "../src/CanonicalActionFields.js";
import { FlowchartActions, FlowchartCondition } from "../src/FlowchartFields.js";
import { MachineSchedules } from "../src/MachineSchedules.js";
import { SceneObjectInspector } from "../src/SceneObjectInspector.js";
import { machineFeatureControls } from "../src/machineFeatures.js";
import { canExitMachineRoute, machineLifetimeControls } from "../src/machineLifetime.js";
import type { CanonicalCapabilities, EventBinding, FlowchartPredicate, ProjectDocument, SceneCapabilities, SceneDocument, SceneMachineRoute, SceneMachinesCapability, ServiceHello, StateAction, MachineExportProfile } from "../src/types.js";

// Exercise React element callbacks directly, without a browser, window or desktop.
function field(node: ReactNode, label: string): ReactElement<Record<string, unknown>> {
  const visit = (value: ReactNode): ReactElement<Record<string, unknown>> | undefined => {
    if (Array.isArray(value)) return value.map(visit).find(Boolean);
    if (!isValidElement<Record<string, unknown>>(value)) return undefined;
    if (value.props["aria-label"] === label) return value;
    return visit(value.props.children as ReactNode);
  };
  const result = visit(node); assert(result, `Missing field: ${label}`); return result;
}
function change(node: ReactNode, label: string, value: string, checked = false) {
  const props = field(node, label).props;
  assert.notEqual(props.disabled, true, `${label} should be enabled`);
  (props.onChange as (event: unknown) => void)({ target: { value, checked } });
}

const advertised: CanonicalCapabilities = {
  object_clips: { host_editing: true, action_kinds: ["object.play_clip", "object.cancel_clip"], end_policies: ["restore", "hold_last"], maximum_steps: 12, target_kind: "sprite" },
  object_inversion: { status: "available", property: "inverted", modes: ["normal", "inverted", "toggle"], object_kinds: ["sprite", "text"], state_overrides: true },
  scene_inversion: { host_editing: true, property: "inversion", modes: ["normal", "inverted", "toggle"] },
  local_time_conditions: { host_editing: true, predicate_kinds: ["time_available", "time_of_day_range"], reconciliation_field: "time_reconcile", commands: ["scene.machines.set", "scene.flowcharts.set"] },
};
const controls = canonicalControls(advertised, advertised);
assert.equal(canonicalControls(advertised, {}).clips, undefined);
assert.equal(canonicalControls({}, advertised).time, undefined);
assert.equal(canonicalControls(advertised, { ...advertised, object_clips: { ...advertised.object_clips!, host_editing: false } }).clips, undefined);
assert.deepEqual(canonicalControls(advertised, { ...advertised, object_inversion: { ...advertised.object_inversion!, modes: ["toggle"] } }).inversion?.modes, ["toggle"]);
const scene = {
  scene_id: "pet", display_name: "Pet", scene_type: "STATE_SCENE", schema_version: 2,
  objects: [{ object_id: "pet", display_name: "Pet sprite", kind: "sprite", width: 16, height: 16, z_order: 0, defaults: { x: 2, y: 3, visible: true } }],
  machine_logic: { model: "scene_machines_v1", seed: 1, machines: [{ machine_id: "m", display_name: "Machine", entry_state: "s", states: ["s"],
    variable_writes: [], object_writes: [{ object_ref: "pet", properties: ["visual_ref", "inverted"] }], scene_writes: ["inversion"] }],
    routes: [], events: [{ event_id: "done", display_name: "Done" }], input_receivers: { press: "m" }, timer_receivers: { timer: "m" }, flowcharts: [] },
} as SceneDocument;
const document = { assets: [{ asset_id: "a", frames: [{ frame_id: "f", source_rect: { width: 16, height: 16 } }] }],
  animations: [{ animation_id: "clip", display_name: "Clip", frame_refs: ["f"], frame_durations_ms: [100], loop_policy: "once" }] } as unknown as ProjectDocument;
assert.equal(finiteClips(document, scene, "pet", 12).length, 1, "Finite clips do not require a looping catalog policy");
assert.equal(finiteClips(document, scene, "missing", 12).length, 0);
assert.equal(newCanonicalAction("object.play_clip", scene, document, "other", controls), undefined, "Must own appearance");
const clip = newCanonicalAction("object.play_clip", scene, document, "m", controls)!;
assert.deepEqual(clip, { kind: "object.play_clip", object_ref: "pet", animation_ref: "clip", end_policy: "restore" });
assert.equal(newCanonicalAction("object.play_clip", scene, document, "m"), undefined);
assert.equal(newCanonicalAction("scene.set_inversion", scene, document, "m", controls)?.mode, "normal");
assert.equal(newCanonicalAction("object.set_inversion", scene, document, "m", controls)?.object_ref, "pet");

let edited: StateAction = {} as StateAction;
const original = { ...clip, future: { keep: 7 }, completion: { machine_ref: "m", event_ref: "done", future: "keep" } };
let fields = CanonicalActionFields({ action: original, scene, document, owner: "m", controls, disabled: false, onChange: next => { edited = next; } });
change(fields, "Clip end policy", "hold_last");
assert.deepEqual(edited, { ...original, end_policy: "hold_last" });
change(fields, "Clip completion event", "done");
assert.deepEqual(edited, original, "Completion edits retain unrepresented fields");
change(fields, "Clip completion enabled", "", false);
assert(!("completion" in edited)); assert.deepEqual((edited as typeof original).future, original.future);
fields = CanonicalActionFields({ action: { kind: "object.set_inversion", object_ref: "pet", mode: "normal", ...{ future: 3 } }, scene, document, owner: "m", controls, disabled: false, onChange: next => { edited = next; } });
change(fields, "Inversion mode", "toggle");
assert.deepEqual(edited, { kind: "object.set_inversion", object_ref: "pet", mode: "toggle", future: 3 });
const actionHtml = renderToStaticMarkup(createElement(FlowchartActions, { actions: [original], scene, document, kinds: ["object.play_clip"], controls, ownerId: "m", disabled: false, limit: 8, onChange: () => assert.fail() }));
assert(actionHtml.includes("Finite clip")); assert(!actionHtml.includes("Preserved unchanged"));
assert(actionHtml.includes('value="object.play_clip"'));

let predicate: FlowchartPredicate | undefined;
const range = { time_of_day_range: { start_seconds: 72000, end_seconds: 28800, future: "keep" }, future: 9 };
const condition = FlowchartCondition({ value: range, scene, document, controls, disabled: false, maxDepth: 8, onChange: next => { predicate = next; } });
change(condition, "Local range start", "21:01:02");
assert.deepEqual(predicate, { ...range, time_of_day_range: { ...range.time_of_day_range, start_seconds: 75662 } });
change(condition, "Condition type", "time_available");
assert.deepEqual(predicate, { time_available: true });
const unknown = renderToStaticMarkup(createElement(FlowchartCondition, { value: { future_condition: true } as unknown as FlowchartPredicate, scene, document, controls, disabled: false, maxDepth: 8, onChange: () => assert.fail() }));
assert(unknown.includes("preserved unchanged"));

const relative = { host_editing: true, modes: ["one_shot", "periodic"], maximum_combined_timers: 16,
  random_delay: { host_editing: true, minimum_ms: 10, maximum_ms: 86400000, mode: "one_shot", minimum_field: "delay_ms", maximum_field: "delay_max_ms" } };
const features = machineFeatureControls({ ...advertised, relative_timers: relative } as SceneMachinesCapability, { ...advertised, relative_timers: relative } as SceneCapabilities);
let bindings: EventBinding[] = [];
const binding = { binding_id: "timer", event_type: "time.scene_elapsed", configuration: { delay_ms: 100, delay_max_ms: 200, future: 17 } };
const schedules = MachineSchedules({ bindings: [binding], logic: scene.machine_logic!, features, disabled: false, onChange: next => { bindings = next; } });
change(schedules, "Schedule 1 maximum delay", "300");
assert.deepEqual(bindings[0], { ...binding, configuration: { ...binding.configuration, delay_max_ms: 300 } });
change(schedules, "Schedule 1 random delay", "", false);
assert.deepEqual(bindings[0]!.configuration, { delay_ms: 100, future: 17 });
const recurrence = field(schedules, "Schedule 1 recurrence");
assert(renderToStaticMarkup(recurrence).includes('value="periodic" disabled=""'));

const service = { operations: ["project.apply_commands"], scene_object_authoring: { object_clipping: { status: "available", coordinate_min: -32768, coordinate_max: 32767 } } } as ServiceHello;
const local = { host_editing: true, execution_model: "scene_machines_v1" } as SceneCapabilities;
assert.deepEqual(positionBounds(service, local, 16, 16), { minX: -32768, minY: -32768, maxX: 32767, maxY: 32767 });
assert.deepEqual(positionBounds(null, local, 16, 16), { minX: 0, minY: 0, maxX: 152, maxY: 128 });
const inspectorHtml = renderToStaticMarkup(createElement(SceneObjectInspector, { scene, object: scene.objects![0], label: "Pet", stateIds: [], ownership: null, frames: [], clips: [], busy: false, supports: () => true,
  bounds: positionBounds(service, local, 16, 16), inversion: controls.inversion, onApply: async () => true }));
assert(inspectorHtml.includes('min="-32768"')); assert(inspectorHtml.includes('max="32767"')); assert(inspectorHtml.includes('aria-label="Object inverted"'));

const replacement = { runtime: true, export: true, maximum_scenes: 8, triggers: ["direct_input", "timer", "addressed_named_event", "animation_completion"], action_kinds: ["play_sfx"], maximum_actions: 7 };
const exitService = { scene_machines: { host_editing: true, commands: ["scene.machines.set"], scene_replacement: replacement } } as unknown as ServiceHello;
const exitLocal = { scene_machines: exitService.scene_machines, machine_scene_replacement: replacement } as SceneCapabilities;
const lifetime = machineLifetimeControls(exitService, exitLocal);
const logic = scene.machine_logic!;
const route = { route_id: "r", machine_ref: "m", event_ref: "press", guards: [], from_states: ["s"], actions: [] } as SceneMachineRoute;
for (const event_ref of ["press", "timer", "done"]) assert(canExitMachineRoute(logic, { ...route, event_ref }, lifetime));
assert(!canExitMachineRoute(logic, { ...route, machine_ref: null }, lifetime));
assert(!canExitMachineRoute(logic, { ...route, outcomes: [] }, lifetime));
assert(!canExitMachineRoute({ ...logic, scene_activated: { machine_ref: "m", event_ref: "done" } }, { ...route, event_ref: "done" }, lifetime));
assert(!canExitMachineRoute(logic, { ...route, event_ref: "timer" }, { ...lifetime, exitTriggers: ["direct_input"] }));
const completing = { ...logic, routes: [{ ...route, actions: [original] }] };
assert(canExitMachineRoute(completing, { ...route, event_ref: "done" }, lifetime));
assert(!canExitMachineRoute(completing, { ...route, event_ref: "done" }, { ...lifetime, exitTriggers: ["addressed_named_event"] }));
console.log("Canonical editing controls, callback preservation, signed bounds and Scene-exit tests passed (headless)");
const profile = { action_kinds: ["object.play_clip", "object.cancel_clip", "object.set_inversion", "scene.set_inversion"], object_clips: true,
  object_inversion: advertised.object_inversion, scene_inversion: true, local_time_conditions: true, time_reconciliation: true, random_delay_timers: true } as MachineExportProfile;
const authored = { ...scene, machine_logic: { ...logic, routes: [{ ...route, actions: [{ kind: "object.set_inversion", object_ref: "pet", mode: "toggle" }, clip] }] } };
assert(canonicalFeaturesExportable(authored, [profile, profile]));
assert(!canonicalFeaturesExportable(authored, [profile, { ...profile, object_inversion: undefined }]));
assert(!canonicalFeaturesExportable(authored, [profile, { ...profile, object_clips: false }]));
assert(!canonicalFeaturesExportable(authored, [{ ...profile, action_kinds: ["object.set_inversion"] }]));
const chartClip = { ...scene, machine_logic: { ...logic, flowcharts: [{ flowchart_id: "c", display_name: "Clip", root: "a", variable_writes: [], object_writes: [], nodes: [{ node_id: "a", kind: "actions" as const, actions: [clip], next: "end" }] }] } };
assert(!canonicalFeaturesExportable(chartClip, [{ ...profile, object_clips: false }]), "Flowchart actions also require device capabilities");
assert.deepEqual(canonicalControls(advertised, advertised), controls, "Export rejection must not disable host editing");
