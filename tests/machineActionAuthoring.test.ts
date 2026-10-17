import assert from "node:assert/strict";
import { createElement, isValidElement, type ReactNode, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { insertVariableAction, variableActionSlots, variableActionLayout } from "../src/machineActionAuthoring";
import { MachineActionForm } from "../src/MachineActionCreator";
import { MachineCreationPalette } from "../src/MachineCreationPalette";
import { insertMachineCheck } from "../src/machineCheckAuthoring";
import type { SceneDocument, ProjectDocument } from "../src/types";
const scene = { scene_id: "main", states: [{ state_id: "a", display_name: "A" }, { state_id: "b", display_name: "B" }],
  variables: [{ variable_id: "count", value_type: "int32", minimum: 0, maximum: 10, initial: 0 }],
  input_actions: [{ action_id: "a", logical_source: "BUTTON_A" }],
  machine_logic: { model: "scene_machines_v1", seed: 1, input_receivers: { a: "m" }, timer_receivers: {}, events: [],
    machines: [{ machine_id: "m", display_name: "Machine", states: ["a", "b"], entry_state: "a", variable_writes: [], object_writes: [] }],
    routes: [{ route_id: "r", machine_ref: "m", event_ref: "a", from_states: ["a"], guards: [], actions: [], target_state: "b", future: 7 }] },
} as unknown as SceneDocument;
const document = { scenes: [scene], project: { variable_model: "scoped_v1", package_variables: [{ variable_id: "flag", value_type: "bool", initial: false }] } } as ProjectDocument;
const draft = { scope: "scene" as const, variable: "count", operation: "add" as const, value: 1, index: 0, assignWriter: false };
const original = structuredClone(scene);
assert.throws(() => insertVariableAction(scene, document, "r", draft), /Confirm assigning/);
const command = insertVariableAction(scene, document, "r", { ...draft, assignWriter: true })[0]!;
assert.equal(command.machine_logic.routes[0]!.actions!.length, 1);
assert.equal((command.machine_logic.routes[0] as unknown as { future: number }).future, 7);
assert.deepEqual(command.machine_logic.machines[0]!.variable_writes, [{ scope: "scene", variable_ref: "count" }]);
assert.deepEqual(scene, original);
assert.throws(() => insertVariableAction(scene, document, "r", { ...draft, value: 0.5, assignWriter: true }), /32-bit/);
assert.throws(() => insertVariableAction(scene, document, "r", { ...draft, index: 3, assignWriter: true }), /position/);
assert.throws(() => insertVariableAction(scene, document, "r", { ...draft, scope: "package", variable: "flag", value: true, assignWriter: true }), /Boolean/);
const bool = insertVariableAction(scene, document, "r", { ...draft, scope: "package", variable: "flag", operation: "assign", value: true, assignWriter: true });
assert.equal(bool[0]!.machine_logic.routes[0]!.actions![0]!.value, true);
const conflict = structuredClone(scene);
conflict.machine_logic!.flowcharts = [{ flowchart_id: "m", display_name: "Flowchart", root: "end", nodes: [{ node_id: "end", kind: "return" }], object_writes: [], variable_writes: [{ scope: "scene", variable_ref: "count" }] }];
assert.throws(() => insertVariableAction(conflict, document, "r", { ...draft, assignWriter: true }), /will not be reassigned/);
const checked = { ...scene, machine_logic: insertMachineCheck(scene, "r", { name: "Check", condition: { machine_ref: "m", state_ref: "a" }, whenTrue: "b", otherwise: "" }).commands[0]!.machine_logic } as SceneDocument;
assert.equal(variableActionSlots(checked, checked.machine_logic!.routes[0]!), 0);
const beforeCheck = insertVariableAction(checked, document, "r", { ...draft, assignWriter: true })[0]!.machine_logic.routes[0]!.actions!;
assert.equal(beforeCheck[0]!.kind, "set_variable"); assert.equal(beforeCheck[1]!.kind, "run_flowchart");
const stored = { nodes: {}, paths: { edge: { signature: JSON.stringify(["state:a", "r", "state:b", [], []]), rails: [{ axis: "x" as const, value: 400 }], targetHandle: "entry-bottom-left" as const } } };
const nextLayout = variableActionLayout(stored, scene, "r", draft);
assert.deepEqual(nextLayout.paths.edge!.rails, stored.paths.edge.rails);
assert.equal(nextLayout.paths.edge!.targetHandle, "entry-bottom-left");
assert.equal(JSON.parse(nextLayout.paths.edge!.signature)[4][0].kind, "set_variable");
function field(node: ReactNode, label: string): ReactElement<Record<string, unknown>> | undefined {
  if (Array.isArray(node)) return node.map(item => field(item, label)).find(Boolean);
  if (!isValidElement<Record<string, unknown>>(node)) return undefined;
  return node.props["aria-label"] === label ? node : field(node.props.children as ReactNode, label);
}
let updated: unknown;
const form = MachineActionForm({ scene, document, route: scene.machine_logic!.routes[0]!, draft, disabled: false,
  onChange: value => { updated = value; }, onCreate: () => {}, onCancel: () => {} });
assert.equal(field(form, "Create variable action")!.props.disabled, true);
(field(form, "Assign variable writer")!.props.onChange as (e: unknown) => void)({ target: { checked: true } });
assert.deepEqual(updated, { ...draft, assignWriter: true });
assert.match(renderToStaticMarkup(createElement(MachineCreationPalette, { machines: scene.machine_logic!.machines, disabled: false, canAddMachine: true, canAddAction: true,
  onMachine: async () => true, onState: async () => true })), /Variable action palette tool/);
console.log("Variable-action authoring: explicit ownership, conflict/type guards, ordered insertion, preserved metadata and palette/form checks passed");
