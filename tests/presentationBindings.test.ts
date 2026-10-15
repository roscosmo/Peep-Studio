import assert from "node:assert/strict";
import { createElement, isValidElement, type ReactNode, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PresentationCondition, PresentationSelectors } from "../src/PresentationSelectors.js";
import { TextTokenFields, textCommand } from "../src/BoundTextEditor.js";
import { SceneObjectInspector } from "../src/SceneObjectInspector.js";
import { baseObjectRows } from "../src/sceneCapabilities.js";
import { boundTextEditingCapability, selectorEditingCapability, presentationBindingsExportable } from "../src/presentationBindings.js";
import type { BoundTextCapability, MachineExportProfile, PresentationPredicate, PresentationSelectorCapability, ProjectDocument, SceneCapabilities, SceneDocument, ServiceHello, TextToken } from "../src/types.js";

function field(node: ReactNode, label: string): ReactElement<Record<string, unknown>> | undefined {
  if (Array.isArray(node)) return node.map(item => field(item, label)).find(Boolean);
  if (!isValidElement<Record<string, unknown>>(node)) return undefined;
  return node.props["aria-label"] === label ? node : field(node.props.children as ReactNode, label);
}
function change(node: ReactNode, label: string, value: string, checked = false) {
  const control = field(node, label); assert(control, label); assert(!control.props.disabled);
  (control.props.onChange as (event: unknown) => void)({ target: { value, checked } });
}
const bound: BoundTextCapability = { host_editing: true, runtime: true, export: true, text_forms: ["literal_string", "typed_token_array"],
  token_kinds: ["literal", "variable"], scopes: ["scene", "package"], maximum_tokens: 16, maximum_resolved_bytes: 256 };
const comparison = { scopes: ["scene", "package"], operators: { bool: ["eq", "ne"], int32: ["eq", "ne", "lt", "le", "gt", "ge"] }, explicit_scope_required: true, literal_type: "declared_variable_type" };
const cap = { host_editing: true, conditions: ["machine_state", "variable_compare", "all", "any", "not"], variable_comparison: comparison,
  commands: ["scene.presentation_selectors.set"], maximum_predicate_depth: 8, maximum_boolean_children: 8 } as PresentationSelectorCapability;
const profile = { bound_text: bound, selector_variable_comparison: comparison } as MachineExportProfile;
const scene = { scene_id: "pet", display_name: "Pet", schema_version: 2, scene_type: "STATE_SCENE",
  variables: [{ variable_id: "count", value_type: "int32", initial: 0, minimum: 0, maximum: 10 }, { variable_id: "flag", value_type: "bool", initial: true }],
  objects: [{ object_id: "value", kind: "text", text: [{ kind: "variable", variable_scope: "package", variable_ref: "count" }], width: 80, height: 8, scale: 1, alignment: "left", z_order: 0, defaults: { x: 0, y: 0, visible: true } }],
  machine_logic: { model: "scene_machines_v1", machines: [{ machine_id: "m", entry_state: "s", states: ["s"], display_name: "M" }],
    presentation_selectors: [{ selector_id: "a", object_ref: "sprite", rules: [{ when: { variable_scope: "package", variable_ref: "count", operator: "lt", value: 25 }, visual_ref: "a" }, { visual_ref: "b" }] }] },
} as SceneDocument;
const document: ProjectDocument = { project: { package_variables: [{ variable_id: "count", value_type: "int32", initial: 0, minimum: 0, maximum: 100 }] }, scenes: [scene] };
const value = { variable_scope: "package", variable_ref: "count", operator: "lt", value: 25, future: { keep: true } } as const;
let edited: PresentationPredicate = value;
const fields = PresentationCondition({ value, scene, document, capability: cap, disabled: false, onChange: next => { edited = next; } });
change(fields, "Comparison integer", "101");
assert.deepEqual(edited, { ...value, value: 101 }, "Do not clamp comparison literals to a variable's declared range; preserve unknown fields");
change(fields, "Comparison variable", "scene:flag");
assert.deepEqual(edited, { ...value, variable_scope: "scene", variable_ref: "flag", operator: "eq", value: false });
const boolFields = PresentationCondition({ value: edited, scene, document, capability: cap, disabled: false, onChange: next => { edited = next; } });
assert(!field(boolFields, "Comparison integer"));
change(boolFields, "Comparison boolean", "", true); assert.equal((edited as { value: unknown }).value, true);
const unknown = { time_available: true } as unknown as PresentationPredicate;
assert.match(renderToStaticMarkup(createElement(PresentationCondition, { value: unknown, scene, document, capability: cap, disabled: false, onChange: () => assert.fail() })), /preserved unchanged/);
assert.match(renderToStaticMarkup(createElement(PresentationCondition, { value: { variable_scope: "scene", variable_ref: "flag", operator: "eq", value: 1 }, scene, document, capability: cap, disabled: false, onChange: () => assert.fail() })), /preserved unchanged/, "Unsupported literal types must never be coerced");
assert.match(renderToStaticMarkup(createElement(PresentationCondition, { value, scene, document, capability: { ...cap, variable_comparison: undefined }, disabled: false, onChange: () => assert.fail() })), /preserved unchanged/);
assert.equal(selectorEditingCapability(undefined, cap).variable_comparison, undefined);
assert.deepEqual(selectorEditingCapability(cap, { ...cap, variable_comparison: { ...comparison, scopes: ["scene"] } }).variable_comparison?.scopes, ["scene"]);

const token = { kind: "variable", variable_scope: "package", variable_ref: "count", future: 7 } as const;
let nextToken: TextToken = token;
change(TextTokenFields({ token, capability: bound, document, scene, disabled: false, onChange: next => { nextToken = next; } }), "Text variable", "scene:count");
assert.deepEqual(nextToken, { ...token, variable_scope: "scene" });
const unknownToken = { kind: "future", expression: "leave alone" } as unknown as TextToken;
assert.match(renderToStaticMarkup(createElement(TextTokenFields, { token: unknownToken, capability: bound, document, scene, disabled: false, onChange: () => assert.fail() })), /preserved unchanged/);
const object = scene.objects![0]!;
assert.deepEqual(textCommand(scene, object, { alignment: "right" }).text, object.text);
assert.deepEqual(textCommand(scene, object, { text: "{count}" }).text, "{count}", "Literal braces never interpolate");
const inspector = { scene, object, label: "Care mistakes", stateIds: [], ownership: null, frames: [], clips: [], busy: false, supports: () => true, onApply: async () => true };
assert.match(renderToStaticMarkup(createElement(SceneObjectInspector, inspector)), /Bound text/);
assert.equal(baseObjectRows(scene, { objects: [object] } as never)[0]?.text, undefined, "Only backend resolves token text");
const host = { scene_machines: { host_editing: true, export_profile: profile } } as ServiceHello;
const local = { host_editing: true, scene_machines: host.scene_machines } as SceneCapabilities;
assert(boundTextEditingCapability(host, local));
assert.equal(boundTextEditingCapability(host, { ...local, scene_machines: undefined }), undefined);
assert(presentationBindingsExportable(scene, document, [profile, profile]));
for (const missing of ["bound_text", "selector_variable_comparison"] as const) {
  assert(!presentationBindingsExportable(scene, document, [profile, { ...profile, [missing]: undefined }]));
  assert(!presentationBindingsExportable(scene, document, [{ ...profile, [missing]: undefined }, profile]));
}
assert(!presentationBindingsExportable(scene, document, [profile, { ...profile, bound_text: { ...bound, export: false } }]));
assert(!presentationBindingsExportable(scene, document, [profile, { ...profile, selector_variable_comparison: { ...comparison, scopes: ["scene"] } }]));
// Static alternatives are not a frontend animation budget: readiness remains backend-owned.
const many = structuredClone(scene); many.machine_logic!.presentation_selectors![0]!.rules = Array.from({ length: 300 }, () => ({ visual_ref: "a" }));
assert(presentationBindingsExportable(many, document, [profile, profile]));
console.log("Presentation bindings: capability gates, explicit scopes/types, callbacks, unknown preservation and headless rendering passed");
