import type { ProjectLoadResult, ServiceHello } from "./types";
import { machineFeaturesExportable } from "./machineFeatures";
import { canonicalFeaturesExportable } from "./canonicalEditing";
import { presentationBindingsExportable } from "./presentationBindings";
import { worldReadiness } from "./worldAuthoring";

export function canBuildProject(service: ServiceHello | null, project: ProjectLoadResult | null): boolean {
  if (!project?.valid || !service?.operations.includes("project.build_package")) return false;
  const scenes = project.document?.scenes ?? [];
  if (scenes.some(scene => scene.machine_logic?.map_scene)) {
    const profile = service.package_export?.map_profile;
    return !!profile && profile.export && profile.status === "development_restricted"
      && profile.build_operation === "project.build_package" && profile.readiness_operation === "project.validate" && profile.readiness_field === "build_issues"
      && service.package_export?.container_versions.includes(profile.container_version) === true
      && Array.isArray(project.build_issues) && project.build_issues.length === 0
      && scenes.every(scene => { const capability = project.scene_capabilities?.[scene.scene_id];
        return !!scene.machine_logic?.map_scene && capability?.execution_model === profile.execution_model && capability.egg_export === true
          && capability.export_ready === true && capability.export_readiness_scope === "whole_project" && capability.export_profile_id === profile.profile_id;
      });
  }
  if (worldReadiness(project.document, service, "export").length) return false;
  if (scenes.some(scene => scene.machine_logic !== undefined)) {
    const machines = service.scene_machines;
    const profile = machines?.export_profile;
    const advertised = service.package_export;
    const packageProfile = advertised?.machine_profile;
    return machines?.export === true && machines.runtime === true && profile !== undefined
      && profile.status === "development_restricted" && profile.execution_model === "scene_machines_v1"
      && advertised?.operation === "project.build_package"
      && advertised.container_versions.includes(profile.container_version)
      && packageProfile?.profile_id === profile.profile_id && packageProfile.profile_revision === profile.profile_revision
      && packageProfile.execution_model === profile.execution_model && packageProfile.container_version === profile.container_version
      && Array.isArray(project.build_issues) && project.build_issues.length === 0
      && (scenes.length <= 1 || (profile.scene_replacement === true && packageProfile.scene_replacement === true
        && machines.scene_replacement?.export === true && machines.scene_replacement.runtime === true))
      && scenes.every(scene => {
        const capability = project.scene_capabilities?.[scene.scene_id];
        const selectors = (scene.machine_logic?.presentation_selectors?.length ?? 0) > 0;
        const flowcharts = (scene.machine_logic?.flowcharts?.length ?? 0) > 0;
        const audio = (project.document?.audio_assets?.length ?? 0) > 0 || (project.document?.audio_cues?.length ?? 0) > 0;
        return scene.machine_logic !== undefined && capability?.execution_model === profile.execution_model
          && machineFeaturesExportable(scene, machines, capability, [profile, packageProfile])
          && canonicalFeaturesExportable(scene, [profile, packageProfile])
          && presentationBindingsExportable(scene, project.document!, [profile, packageProfile])
          && capability.egg_export === true && capability.export_ready === true
          && capability.export_readiness_scope === "whole_project" && capability.export_profile_id === profile.profile_id
          && capability.scene_machines?.export === true
          && (scenes.length <= 1 || (capability.machine_scene_replacement?.export === true && capability.machine_scene_replacement.runtime === true))
          && (!scene.machine_logic?.machines?.some(machine => machine.retain_state) || (
            machines.retain_state?.runtime === true && machines.retain_state.export === true
            && capability.retain_state?.runtime === true && capability.retain_state.export === true
            && profile.retain_state === true && packageProfile.retain_state === true))
          && (!scene.machine_logic?.scene_activated || (machines.scene_activated?.runtime === true
            && machines.scene_activated.export === true && capability.scene_activated?.runtime === true
            && capability.scene_activated.export === true && profile.scene_activated === true && packageProfile.scene_activated === true))
          && (!flowcharts || (machines.flowcharts?.export === true && machines.flowcharts.runtime === true
            && capability.flowcharts?.export === true && capability.flowcharts.runtime === true))
          && (!audio || (profile.resident_audio && packageProfile.resident_audio))
          && (!selectors || (machines.presentation_selectors?.export === true
            && capability.presentation_selectors?.export === true));
      });
  }
  if (!scenes.some(scene => scene.schema_version === 2)) return true;
  const advertised = service.package_export;
  const multiScene = scenes.length > 1;
  const requiresAudio = (project.document?.audio_assets?.length ?? 0) > 0
    || (project.document?.audio_cues?.length ?? 0) > 0;
  const packageAudio = advertised?.v2_profile?.audio_profile;
  const authoringAudio = service.scene_object_authoring?.audio_export;
  const audioExportReady = !requiresAudio || (
    advertised?.v2_profile?.audio === true
    && packageAudio?.supported === true
    && packageAudio.capability === "audio.sampled_sfx"
    && authoringAudio?.supported === true
    && authoringAudio.capability === packageAudio.capability
  );
  return service.scene_object_authoring?.egg_export === true
    && service.scene_object_authoring.export_requires_project_readiness === true
    && (!multiScene || service.scene_object_authoring.multi_scene_export === true)
    && advertised?.operation === "project.build_package"
    && advertised.container_versions.includes(2)
    && !!advertised.v2_profile?.profile_id
    && audioExportReady
    && !project.build_issues?.length
    && scenes.every(scene => {
      const capability = project.scene_capabilities?.[scene.scene_id];
      return capability?.egg_export === true && capability.export_ready === true
        && (!multiScene || capability.multi_scene_export === true)
        && capability.export_readiness_scope === "whole_project"
        && capability.export_profile_id === advertised.v2_profile?.profile_id
        && (!requiresAudio || (
          capability.audio_export?.supported === true
          && capability.audio_export.capability === packageAudio?.capability
        ));
    });
}
