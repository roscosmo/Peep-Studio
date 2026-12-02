import type { ServiceHello } from "./types";
import { supportsNativeCreation } from "./sceneCapabilities";

export function newProjectParameters(path: string, service: ServiceHello | null) {
  if (service?.authoring_foundation?.create_value !== "incremental_v1" || !supportsNativeCreation(service))
    throw new Error("New projects require the updated authoring backend. Restart Studio and check its API connection.");
  return { path, authoring_mode: "incremental_v1", scene_schema_version: 2,
    create_initial_scene: true, initial_scene_id: "main" };
}
