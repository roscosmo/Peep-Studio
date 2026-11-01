import type { CanonicalCapabilities, ProjectDocument, SceneDocument, StateAction, ServiceHello, SceneCapabilities, MachineExportProfile, FlowchartPredicate } from "./types";

// Editing uses the intersection of global and selected-Scene discovery, never API numbers.
export function canonicalControls(service?: CanonicalCapabilities, local?: CanonicalCapabilities | null) {
  const clips = service?.object_clips, localClips = local?.object_clips;
  const time = service?.local_time_conditions, localTime = local?.local_time_conditions;
  const inversion = service?.object_inversion, localInversion = local?.object_inversion;
  const scene = service?.scene_inversion, localScene = local?.scene_inversion;
  const localEvents = local?.event_addressing ?? (local as { instance_behaviors?: { event_addressing?: CanonicalCapabilities["event_addressing"] } } | undefined)?.instance_behaviors?.event_addressing;
  const spatialLocal = (local as { flowcharts?: CanonicalCapabilities } | undefined)?.flowcharts ?? local;
  const world = service?.world_properties, localWorld = spatialLocal?.world_properties ?? local?.world_properties;
  const worldKinds = Array.isArray(world?.action_kinds) ? world.action_kinds as string[] : [];
  const localWorldKinds = Array.isArray(localWorld?.action_kinds) ? localWorld.action_kinds as string[] : [];
  return {
    worldActions: world?.host_editing && localWorld?.host_editing ? worldKinds.filter(kind => localWorldKinds.includes(kind)) : [],
    ...({ spatial: Object.fromEntries((["facing", "destinations", "interactions", "camera"] as const).map(key => [key, service?.[key]?.host_editing === true && spatialLocal?.[key]?.host_editing === true])) } as { spatial?: Record<string, boolean> }),
    ...(service?.event_addressing?.instance_send?.host_editing && localEvents?.instance_send?.host_editing ? { instanceEvents: true } : {}),
    clips: clips?.host_editing && localClips?.host_editing && clips.target_kind === "sprite" && localClips.target_kind === "sprite" ? { ...localClips,
      action_kinds: localClips.action_kinds.filter(kind => clips.action_kinds.includes(kind)),
      end_policies: localClips.end_policies.filter(kind => clips.end_policies.includes(kind)),
      maximum_steps: Math.min(clips.maximum_steps, localClips.maximum_steps) } : undefined,
    time: time?.host_editing && localTime?.host_editing && time.reconciliation_field === localTime.reconciliation_field ? { ...localTime,
      predicate_kinds: localTime.predicate_kinds.filter(kind => time.predicate_kinds.includes(kind)),
      commands: localTime.commands.filter(kind => time.commands.includes(kind)) } : undefined,
    inversion: inversion?.status === "available" && localInversion?.status === "available" && inversion.property === "inverted" && localInversion.property === "inverted" ? { ...localInversion,
      modes: localInversion.modes.filter(mode => inversion.modes.includes(mode)),
      object_kinds: localInversion.object_kinds.filter(kind => inversion.object_kinds.includes(kind)),
      state_overrides: inversion.state_overrides && localInversion.state_overrides } : undefined,
    sceneInversion: scene?.host_editing && localScene?.host_editing && scene.property === "inversion" && localScene.property === "inversion" ? { ...localScene,
      modes: localScene.modes.filter(mode => scene.modes.includes(mode)) } : undefined,
  };
}
export type CanonicalControls = ReturnType<typeof canonicalControls>;

export function positionBounds(service: ServiceHello | null, scene: SceneCapabilities | null | undefined, width: number, height: number) {
  const clipping = service?.scene_object_authoring?.object_clipping;
  if (scene?.host_editing && ["scene_objects", "scene_machines_v1"].includes(scene.execution_model)
    && clipping?.status === "available" && Number.isInteger(clipping.coordinate_min) && Number.isInteger(clipping.coordinate_max)) {
    return { minX: clipping.coordinate_min, minY: clipping.coordinate_min, maxX: clipping.coordinate_max, maxY: clipping.coordinate_max };
  }
  return { minX: 0, minY: 0, maxX: Math.max(0, 168 - width), maxY: Math.max(0, 144 - height) };
}

export function ownedObjects(scene: SceneDocument, ownerId: string | undefined, property: string) {
  const logic = scene.machine_logic;
  const owner = [...(logic?.machines ?? []).map(item => ({ id: item.machine_id, writes: item.object_writes })),
    ...(logic?.flowcharts ?? []).map(item => ({ id: item.flowchart_id, writes: item.object_writes }))].find(item => item.id === ownerId);
  return scene.objects?.filter(object => owner?.writes.some(write => write.object_ref === object.object_id && write.properties.includes(property))) ?? [];
}

export function finiteClips(document: ProjectDocument, scene: SceneDocument, objectId: string | undefined, maximum: number) {
  const object = scene.objects?.find(item => item.object_id === objectId);
  if (!object || object.kind !== "sprite") return [];
  const frames = (document.assets ?? []).flatMap(asset => asset.frames).filter(frame => {
    const size = document.compiled_asset_frames?.find(item => item.frame_id === frame.frame_id) ?? frame.source_rect;
    return size?.width === object?.width && size?.height === object?.height;
  });
  const ids = new Set(frames.map(frame => frame.frame_id));
  return (document.animations ?? []).filter(clip => clip.frame_refs.length > 0 && clip.frame_refs.length <= maximum && clip.frame_refs.every(id => ids.has(id)));
}

export const canonicalActionNames: Record<string, string> = {
  "object.play_clip": "Play finite clip", "object.cancel_clip": "Cancel finite clip",
  "object.set_inversion": "Set object inversion", "scene.set_inversion": "Set Scene inversion",
};
export function canonicalActionSupported(kind: string, controls?: CanonicalControls) {
  if (kind === "scene.set_inversion") return !!controls?.sceneInversion?.modes.length;
  if (kind === "object.set_inversion") return !!controls?.inversion?.modes.length;
  return !!controls?.clips?.action_kinds.includes(kind);
}
export function newCanonicalAction(kind: string, scene: SceneDocument, document: ProjectDocument, owner: string | undefined, controls?: CanonicalControls): StateAction | undefined {
  if (!canonicalActionSupported(kind, controls)) return undefined;
  if (kind === "scene.set_inversion") return scene.machine_logic?.machines.find(item => item.machine_id === owner)?.scene_writes?.includes("inversion")
    ? { kind, mode: controls!.sceneInversion!.modes[0] } : undefined;
  if (kind === "object.set_inversion") {
    const object = ownedObjects(scene, owner, "inverted").find(item => controls!.inversion!.object_kinds.includes(item.kind));
    return object ? { kind, object_ref: object.object_id, mode: controls!.inversion!.modes[0] } : undefined;
  }
  const targets = ownedObjects(scene, owner, "visual_ref").filter(item => item.kind === "sprite");
  if (kind === "object.cancel_clip") return targets[0] ? { kind, object_ref: targets[0].object_id } : undefined;
  for (const object of targets) {
    const clip = finiteClips(document, scene, object.object_id, controls!.clips!.maximum_steps)[0];
    if (clip && controls!.clips!.end_policies[0]) return { kind, object_ref: object.object_id, animation_ref: clip.animation_id, end_policy: controls!.clips!.end_policies[0] };
  }
  return undefined;
}

// Feature admission only. The shared compatibility report remains responsible
// for behavior validation and every resource/budget calculation.
export function canonicalFeaturesExportable(scene: SceneDocument, profiles: MachineExportProfile[]) {
  const logic = scene.machine_logic;
  const actions = [...(logic?.routes ?? []).flatMap(route => [...(route.actions ?? []), ...(route.outcomes ?? []).flatMap(outcome => outcome.actions)]),
    ...(logic?.flowcharts ?? []).flatMap(chart => chart.nodes.flatMap(node => node.kind === "actions" ? node.actions : []))];
  const timePredicate = (predicate: FlowchartPredicate): boolean => "time_available" in predicate || "time_of_day_range" in predicate
    || ("all" in predicate && predicate.all.some(timePredicate)) || ("any" in predicate && predicate.any.some(timePredicate)) || ("not" in predicate && timePredicate(predicate.not));
  const time = logic?.flowcharts?.some(chart => chart.nodes.some(node => node.kind === "decision" && node.branches.some(branch => timePredicate(branch.when))));
  const invertedObjects = new Set([
    ...(scene.objects ?? []).filter(object => object.defaults.inverted === true).map(object => object.object_id),
    ...(scene.states ?? []).flatMap(state => (state.object_overrides ?? []).filter(override => override.inverted !== undefined).map(override => override.object_ref)),
    ...actions.filter(action => action.kind === "object.set_inversion").map(action => action.object_ref!),
  ]);
  return profiles.length > 0 && profiles.every(profile =>
    (!time || profile.local_time_conditions === true)
    && (!logic?.time_reconcile || profile.time_reconciliation === true)
    && (!scene.event_bindings?.some(binding => binding.configuration.delay_max_ms !== undefined) || profile.random_delay_timers === true)
    && actions.every(action => !(action.kind in canonicalActionNames) || (profile.action_kinds?.includes(action.kind) === true
      && (action.kind === "scene.set_inversion" ? profile.scene_inversion === true
        : action.kind === "object.set_inversion" ? profile.object_inversion?.modes.includes(action.mode!) === true
        : profile.object_clips === true)))
    && [...invertedObjects].every(id => profile.object_inversion?.status === "available"
      && profile.object_inversion.object_kinds.includes(scene.objects?.find(object => object.object_id === id)?.kind ?? "")
      && (!scene.states?.some(state => state.object_overrides?.some(override => override.object_ref === id && override.inverted !== undefined)) || profile.object_inversion.state_overrides)));
}
