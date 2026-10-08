import assert from "node:assert/strict";
import { animationDisplayNameCapability, supportsObjectCommand, supportsTimerSourceLayout } from "../src/sceneCapabilities";
import type { SceneCapabilities, ServiceHello } from "../src/types";

const command = "editor.state_graph.set_node_position";
const layout = { supported: true, editor_only: true, runtime_encoded: false, commands: [command],
  event_types: ["time.scene_elapsed", "time.state_entry_elapsed"], node_id_format: "timer-{binding_id}", delete_with_binding: true };
const names = { supported: true, commands: ["animation.upsert"], minimum_length: 1, maximum_length: 64,
  optional: true, runtime_encoded: false, update_mode: "replace_record", omission_clears: true };
const service = { service_api_version: 57, operations: ["project.apply_commands"],
  asset_metadata: { animation_display_names: names }, timer_source_layout: layout,
  state_scene_graph: { editor_layout_commands: [command] },
  scene_object_authoring: { execution_model: "scene_objects", commands: ["object.set_kind", command] },
} as unknown as ServiceHello;
const scene = { host_editing: true, execution_model: "scene_objects", schema_version: 2, legacy_command_catalog: false,
  supported_commands: [command, "object.set_kind"], timer_source_layout: layout } as SceneCapabilities;

assert.equal(animationDisplayNameCapability(service), names);
assert.equal(animationDisplayNameCapability(null), undefined);
assert.equal(animationDisplayNameCapability({ ...service, service_api_version: 999, asset_metadata: undefined }), undefined);
for (const change of [{ supported: false }, { commands: [] }, { runtime_encoded: true }, { update_mode: "other" }, { omission_clears: false }]) {
  assert.equal(animationDisplayNameCapability({ ...service, asset_metadata: { animation_display_names: { ...names, ...change } } }), undefined);
}
for (const type of layout.event_types) assert.equal(supportsTimerSourceLayout(service, scene, type), true);
assert.equal(supportsTimerSourceLayout(service, scene, "time.local_schedule"), false);
assert.equal(supportsTimerSourceLayout(service, undefined, "time.scene_elapsed"), false);
assert.equal(supportsTimerSourceLayout({ ...service, timer_source_layout: undefined }, scene, "time.scene_elapsed"), false);
assert.equal(supportsTimerSourceLayout(service, { ...scene, timer_source_layout: null }, "time.scene_elapsed"), false);
assert.equal(supportsTimerSourceLayout(service, { ...scene, host_editing: false }, "time.scene_elapsed"), false);
assert.equal(supportsTimerSourceLayout(service, { ...scene, timer_source_layout: { ...layout, event_types: ["time.state_entry_elapsed"] } }, "time.scene_elapsed"), false);
assert.equal(supportsTimerSourceLayout(service, { ...scene, timer_source_layout: { ...layout, commands: [] } }, "time.scene_elapsed"), false);
const legacy = { ...scene, schema_version: 1, legacy_command_catalog: true, supported_commands: null };
assert.equal(supportsTimerSourceLayout(service, legacy, "time.scene_elapsed"), true);
assert.equal(supportsTimerSourceLayout({ ...service, state_scene_graph: { ...service.state_scene_graph, editor_layout_commands: [] } }, legacy, "time.scene_elapsed"), false);
assert.equal(supportsObjectCommand(service, scene, "object.set_kind"), true);
assert.equal(supportsObjectCommand(service, { ...scene, supported_commands: [command] }, "object.set_kind"), false);
console.log("Explicit animation-name, timer-source and shape-edit capability checks passed");
