import type { PlacementOwnership, RenderElement, SceneCapabilities, SceneDocument, ServiceHello } from "./types.js";
import { menuCommandSupported } from "./menuComponent";

export function animationDisplayNameCapability(service: ServiceHello | null) {
  const capability = service?.asset_metadata?.animation_display_names;
  return service?.operations.includes("project.apply_commands") && capability?.supported
    && capability.commands.includes("animation.upsert") && capability.runtime_encoded === false
    && capability.update_mode === "replace_record" && capability.omission_clears
    ? capability : undefined;
}

export function supportsTimerSourceLayout(service: ServiceHello | null, scene: SceneCapabilities | undefined, eventType: string): boolean {
  const command = "editor.state_graph.set_node_position";
  return service?.operations.includes("project.apply_commands") === true && scene?.host_editing === true
    && (scene.legacy_command_catalog ? service.state_scene_graph?.editor_layout_commands?.includes(command) === true
      : scene.supported_commands?.includes(command) === true)
    && [service.timer_source_layout, scene.timer_source_layout].every(capability =>
      capability?.supported === true && capability.editor_only && capability.runtime_encoded === false
      && capability.commands.includes(command) && capability.node_id_format === "timer-{binding_id}"
      && capability.event_types.includes(eventType));
}

export function usesSceneObjects(scene: SceneDocument | null, capability?: SceneCapabilities): boolean {
  return scene?.schema_version === 2 || capability?.execution_model === "scene_objects";
}

export function canEditLegacyScene(scene: SceneDocument | null, capability?: SceneCapabilities): boolean {
  return scene !== null && !usesSceneObjects(scene, capability)
    && (capability === undefined || (capability.host_editing && capability.legacy_command_catalog));
}

export function canPreviewSceneObjects(service: ServiceHello | null, capability?: SceneCapabilities): boolean {
  return service?.scene_object_authoring?.execution_model === "scene_objects"
    && supportsObjectModel(service, capability, "host_preview") && capability?.host_preview === true;
}

// Machines use the shared object authoring surface, but retain their own runtime/export model.
function supportsObjectModel(service: ServiceHello | null, capability: SceneCapabilities | undefined,
  operation: "host_editing" | "host_preview"): boolean {
  if (capability?.execution_model === "scene_objects") return true;
  return capability?.execution_model === "scene_machines_v1"
    && service?.scene_machines?.[operation] === true
    && capability.scene_machines?.[operation] === true;
}

export function supportsObjectCommand(service: ServiceHello | null, capability: SceneCapabilities | undefined, command: string): boolean {
  if (command.startsWith("scene.menu.")) return menuCommandSupported(service, capability, command);
  return service?.operations.includes("project.apply_commands") === true
    && service.scene_object_authoring?.execution_model === "scene_objects"
    && (command !== "object.rename" || (service.scene_object_authoring.display_names?.supported === true
      && service.scene_object_authoring.display_names.command === command
      && capability?.object_display_names === true))
    && service.scene_object_authoring.commands.includes(command)
    && supportsObjectModel(service, capability, "host_editing") && capability?.host_editing === true
    && capability.supported_commands?.includes(command) === true;
}

export function supportsNativeCreation(service: ServiceHello | null): boolean {
  return service?.scene_creation?.supported_versions.includes(2) === true
    && service.scene_creation.version_parameter === "scene_schema_version"
    && service.scene_creation.project_operation === "project.create"
    && service.scene_creation.scene_command === "scene.add";
}

export function supportsStateManagement(service: ServiceHello | null, capability: SceneCapabilities | undefined, command: string): boolean {
  return supportsObjectCommand(service, capability, command)
    && service?.scene_object_authoring?.state_management_commands?.includes(command) === true;
}

export function supportsLocalGraphCommand(service: ServiceHello | null, capability: SceneCapabilities | undefined, command: string): boolean {
  return supportsObjectCommand(service, capability, command)
    && service?.scene_object_authoring?.local_graph_commands?.includes(command) === true
    && capability?.local_graph_commands?.includes(command) === true;
}

export function supportsSceneConnection(service: ServiceHello | null, capability: SceneCapabilities | undefined, command: string): boolean {
  return supportsObjectCommand(service, capability, command)
    && service?.scene_object_authoring?.scene_connection_commands === true
    && capability?.scene_connection_commands === true
    && service.scene_object_authoring.connection_commands?.includes(command) === true
    && capability.connection_commands?.includes(command) === true
    && (capability.execution_model === "scene_machines_v1"
      ? capability.scene_entry_modes?.includes("fresh_machine_states") === true
      : service.scene_object_authoring.scene_entry_modes?.includes("fresh_default") === true
        && capability.scene_entry_modes?.includes("fresh_default") === true)
    && Array.isArray(service.scene_object_authoring.scene_exit_action_kinds)
    && Array.isArray(capability.scene_exit_action_kinds);
}

// Presentation adapter only: defaults are displayed verbatim; state resolution stays in the host.
export function baseObjectRows(scene: SceneDocument, ownership?: PlacementOwnership["scenes"][string] | null): RenderElement[] {
  if (!usesSceneObjects(scene)) return scene.render_models?.[0]?.elements ?? [];
  return (ownership?.objects ?? []).map(({ object_id, display_name: _name, defaults, animation_ref: _clip, text, ...geometry }) => ({
    // Token text is rendered in the backend framebuffer, never resolved in this geometry adapter.
    ...geometry, ...defaults, element_id: object_id, ...(typeof text === "string" ? { text } : {}),
  }));
}
