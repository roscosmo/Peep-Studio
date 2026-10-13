import type { SceneCapabilities, SceneMachinesCapability, StateAction, SceneDocument, MachineExportProfile, EventBinding, SceneMachineLogic, CallableFlowchart } from "./types";
import { canonicalControls } from "./canonicalEditing";

export function machineFeatureControls(service?: SceneMachinesCapability, scene?: SceneCapabilities | null) {
  const effects = service?.object_effects;
  const localEffects = scene?.object_effects;
  const calendar = service?.calendar_schedules;
  const localCalendar = scene?.calendar_schedules;
  const relative = service?.relative_timers;
  const localRelative = scene?.relative_timers;
  return {
    ...canonicalControls(service, scene),
    randomDelay: relative?.host_editing && localRelative?.host_editing && relative.random_delay?.host_editing && localRelative.random_delay?.host_editing
      && [relative.random_delay, localRelative.random_delay].every(cap => cap.mode === "one_shot" && cap.minimum_field === "delay_ms" && cap.maximum_field === "delay_max_ms")
      ? { ...localRelative.random_delay, minimum_ms: Math.max(relative.random_delay.minimum_ms, localRelative.random_delay.minimum_ms),
        maximum_ms: Math.min(relative.random_delay.maximum_ms, localRelative.random_delay.maximum_ms) } : undefined,
    effects: effects?.host_editing && localEffects?.host_editing ? {
      ...localEffects,
      kinds: localEffects.kinds.filter(kind => effects.kinds.includes(kind)),
      maximum_duration_ms: Math.min(effects.maximum_duration_ms, localEffects.maximum_duration_ms),
      maximum_step_ms: Math.min(effects.maximum_step_ms, localEffects.maximum_step_ms),
      maximum_amplitude: Math.min(effects.maximum_amplitude, localEffects.maximum_amplitude),
    } : undefined,
    calendar: calendar?.host_editing && localCalendar?.host_editing ? {
      ...localCalendar, modes: localCalendar.modes.filter(mode => calendar.modes.includes(mode)),
      maximum_combined_timers: Math.min(calendar.maximum_combined_timers, localCalendar.maximum_combined_timers),
    } : undefined,
    relative: relative?.host_editing && localRelative?.host_editing ? {
      ...localRelative, modes: localRelative.modes.filter(mode => relative.modes.includes(mode)),
      maximum_combined_timers: Math.min(relative.maximum_combined_timers, localRelative.maximum_combined_timers),
    } : undefined,
  };
}
export type MachineFeatureControls = ReturnType<typeof machineFeatureControls>;

export function relativeTimerBindings<T extends { event_type: string }>(bindings: T[]) {
  return bindings.filter(binding => binding.event_type === "time.scene_elapsed" || binding.event_type === "time.state_entry_elapsed");
}

export function controllableTimerBindings<T extends { event_type: string }>(bindings: T[]) {
  return bindings.filter(binding => binding.event_type === "time.scene_elapsed");
}

export function incompatibleTimerActions(scene: SceneDocument) {
  const timers = new Set(controllableTimerBindings(scene.event_bindings ?? []).map(binding => binding.binding_id));
  const issues: Array<{ label: string; routeId?: string }> = [];
  const check = (actions: StateAction[], location: string, routeId?: string) => actions.forEach((action, index) => {
    if (!["start_timer", "restart_timer", "cancel_timer"].includes(action.kind) || timers.has(action.timer_ref!)) return;
    const timerIndex = scene.event_bindings?.findIndex(binding => binding.binding_id === action.timer_ref) ?? -1;
    const timer = timerIndex < 0 ? "Missing timer" : `Schedule ${timerIndex + 1}`;
    const command = { start_timer: "Start", restart_timer: "Restart", cancel_timer: "Cancel" }[action.kind];
    issues.push({ label: `${location}, action ${index + 1}: ${command} references ${timer}. Timer controls require a scene timer.`, routeId });
  });
  scene.machine_logic?.routes.forEach((route, index) => {
    const machine = scene.machine_logic?.machines.find(item => item.machine_id === route.machine_ref)?.display_name ?? "Scene";
    check(route.actions ?? [], `${machine}, transition ${index + 1}`, route.route_id);
    route.outcomes?.forEach((outcome, i) => check(outcome.actions, `${machine}, transition ${index + 1}, outcome ${i + 1}`, route.route_id));
  });
  scene.machine_logic?.flowcharts?.forEach(chart => chart.nodes.forEach((node, index) => {
    if (node.kind === "actions") check(node.actions, `${chart.display_name}, node ${index + 1}`);
  }));
  return issues;
}

export function timerControlCommandConflicts(scene: SceneDocument, commands: Record<string, unknown>[]) {
  let draft = { ...scene, event_bindings: [...(scene.event_bindings ?? [])] };
  for (const command of commands) {
    if (command.scene_id !== scene.scene_id) continue;
    if (command.kind === "scene.machines.set") draft = { ...draft, machine_logic: command.machine_logic as SceneMachineLogic };
    if (command.kind === "scene.machines.clear") draft = { ...draft, machine_logic: undefined };
    if (["event_binding.add", "event_binding.update"].includes(String(command.kind))) {
      const binding = command.event_binding as EventBinding;
      draft.event_bindings = draft.event_bindings.some(item => item.binding_id === binding.binding_id)
        ? draft.event_bindings.map(item => item.binding_id === binding.binding_id ? binding : item) : [...draft.event_bindings, binding];
    }
    if (command.kind === "event_binding.delete") draft.event_bindings = draft.event_bindings.filter(item => item.binding_id !== command.binding_id);
    if (draft.machine_logic && ["scene.flowcharts.set", "scene.flowcharts.clear"].includes(String(command.kind))) {
      draft = { ...draft, machine_logic: { ...draft.machine_logic, flowcharts: command.kind === "scene.flowcharts.clear" ? [] : command.flowcharts as CallableFlowchart[] } };
    }
  }
  return incompatibleTimerActions(draft);
}

export function effectAction(objectRef: string, kind = "invert"): StateAction {
  return { kind: "object.play_effect", object_ref: objectRef, effect: kind, duration_ms: 10000, step_ms: 120, amplitude: kind === "shake" ? 2 : 0 };
}

export function machineFeaturesExportable(scene: SceneDocument, service: SceneMachinesCapability, local: SceneCapabilities | undefined, profiles: MachineExportProfile[]) {
  const actions = (scene.machine_logic?.routes ?? []).flatMap(route => [...(route.actions ?? []), ...(route.outcomes ?? []).flatMap(outcome => outcome.actions)]);
  const effects = actions.filter(action => action.kind === "object.play_effect");
  const calendar = scene.event_bindings?.some(binding => binding.event_type === "time.local_schedule");
  const periodic = relativeTimerBindings(scene.event_bindings ?? []).some(binding => binding.configuration.mode === "periodic");
  return (!effects.length || (service.object_effects?.runtime === true && service.object_effects.export === true
    && local?.object_effects?.runtime === true && local.object_effects.export === true
    && profiles.every(profile => profile.object_effects === true && effects.every(action => profile.object_effect_kinds?.includes(action.effect!)))))
    && (!calendar || (service.calendar_schedules?.runtime === true && service.calendar_schedules.export === true
      && local?.calendar_schedules?.runtime === true && local.calendar_schedules.export === true
      && profiles.every(profile => profile.calendar_schedules === true)))
    && (!periodic || (service.relative_timers?.periodic?.runtime === true && service.relative_timers.periodic.export === true
      && local?.relative_timers?.periodic?.runtime === true && local.relative_timers.periodic.export === true
      && profiles.every(profile => profile.relative_timer_modes?.includes("periodic"))));
}
