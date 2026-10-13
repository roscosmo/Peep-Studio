import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { FlowchartPredicate, ProjectDocument, SceneDocument, StateAction, SceneMachineDeclaration } from "./types";
import type { ObjectEffectsCapability } from "./types";
import { effectAction, controllableTimerBindings } from "./machineFeatures";

export function WriteOwnership({ scene, document, ownerId, value, disabled, onChange }: {
  scene: SceneDocument; document: ProjectDocument; ownerId: string;
  value: Pick<SceneMachineDeclaration, "variable_writes" | "object_writes">; disabled: boolean;
  onChange: (value: Pick<SceneMachineDeclaration, "variable_writes" | "object_writes">) => void;
}) {
  const logic = scene.machine_logic!;
  const owners = [...logic.machines.map(machine => ({ id: machine.machine_id, ...machine })),
    ...(logic.flowcharts ?? []).map(chart => ({ id: chart.flowchart_id, ...chart }))].filter(owner => owner.id !== ownerId);
  return <details><summary>Write ownership</summary>
    {flowVariables(scene, document).map(variable => {
      const owned = value.variable_writes.some(write => write.scope === variable.variable_scope && write.variable_ref === variable.variable_id);
      const other = owners.find(owner => owner.variable_writes.some(write => write.scope === variable.variable_scope && write.variable_ref === variable.variable_id));
      return <label key={`${variable.variable_scope}:${variable.variable_id}`} title={other ? `Written by ${other.display_name}` : undefined}>
        <input type="checkbox" disabled={disabled || (!owned && !!other)} checked={owned} onChange={event => onChange({ ...value,
          variable_writes: event.target.checked ? [...value.variable_writes, { scope: variable.variable_scope, variable_ref: variable.variable_id }]
            : value.variable_writes.filter(write => write.scope !== variable.variable_scope || write.variable_ref !== variable.variable_id) })} />
        {variable.variable_scope === "package" ? "Project" : "Scene"}: {variable.display_name}{other ? ` (${other.display_name})` : ""}
      </label>;
    })}
    {scene.objects?.map((object, index) => <fieldset key={object.object_id}><legend>{object.display_name || `${object.kind} ${index + 1}`}</legend>
      {["x", "y", "visible", ...(object.kind === "sprite" ? ["visual_ref"] : [])].map(property => {
        const owned = value.object_writes.some(write => write.object_ref === object.object_id && write.properties.includes(property));
        const other = owners.find(owner => owner.object_writes.some(write => write.object_ref === object.object_id && write.properties.includes(property)));
        const selector = property === "visual_ref" && logic.presentation_selectors?.some(item => item.object_ref === object.object_id);
        const ownerName = other?.display_name ?? (selector ? "Appearance selector" : undefined);
        return <label key={property} title={ownerName ? `Written by ${ownerName}` : undefined}><input type="checkbox" disabled={disabled || (!owned && !!ownerName)} checked={owned} onChange={event => {
          const previous = value.object_writes.find(write => write.object_ref === object.object_id)?.properties ?? [];
          const properties = event.target.checked ? [...previous, property] : previous.filter(item => item !== property);
          onChange({ ...value, object_writes: [...value.object_writes.filter(write => write.object_ref !== object.object_id), ...(properties.length ? [{ object_ref: object.object_id, properties }] : [])] });
        }} />{({ x: "Horizontal position", y: "Vertical position", visible: "Visibility", visual_ref: "Appearance" })[property]}{ownerName ? ` (${ownerName})` : ""}</label>;
      })}
    </fieldset>)}
  </details>;
}

export function flowVariables(scene: SceneDocument, document: ProjectDocument) {
  return [...(scene.variables ?? []).map(value => ({ ...value, display_name: value.variable_id, variable_scope: "scene" as const })),
    ...(document.project?.package_variables ?? []).map(value => ({ ...value, display_name: value.variable_id, variable_scope: "package" as const }))];
}
export function initialPredicate(scene: SceneDocument): FlowchartPredicate {
  const machine = scene.machine_logic!.machines[0]!;
  return { machine_ref: machine.machine_id, state_ref: machine.entry_state };
}
export function FlowchartCondition({ value, scene, document, disabled, onChange, depth = 1, maxDepth }: {
  value: FlowchartPredicate; scene: SceneDocument; document: ProjectDocument; disabled: boolean;
  onChange: (value: FlowchartPredicate) => void; depth?: number; maxDepth: number;
}) {
  const variables = flowVariables(scene, document);
  const mode = "machine_ref" in value ? "state" : "variable_ref" in value ? "variable" : "all" in value ? "all" : "any" in value ? "any" : "not";
  if (!["machine_ref", "variable_ref", "all", "any", "not"].some(key => key in value)) {
    return <p className="field-help">This condition is preserved unchanged. Its editor is not available yet.</p>;
  }
  const children = "all" in value ? value.all : "any" in value ? value.any : "not" in value ? [value.not] : [];
  const updateChildren = (items: FlowchartPredicate[]) => onChange(mode === "all" ? { all: items } : mode === "any" ? { any: items } : { not: items[0]! });
  const variable = "variable_ref" in value ? variables.find(item => item.variable_id === value.variable_ref && item.variable_scope === (value.variable_scope ?? "scene")) : undefined;
  return <div className="flow-condition">
    <select aria-label="Condition type" disabled={disabled} value={mode} onChange={event => {
      const base = initialPredicate(scene);
      const first = variables[0];
      onChange(event.target.value === "state" ? base : event.target.value === "variable" && first
        ? { variable_scope: first.variable_scope, variable_ref: first.variable_id, operator: "eq", value: first.initial }
        : event.target.value === "not" ? { not: base } : event.target.value === "all" ? { all: [base, base] } : { any: [base, base] });
    }}><option value="state">State is</option><option value="variable" disabled={!variables.length}>Variable</option>
      {["all", "any", "not"].map(kind => <option key={kind} value={kind} disabled={depth >= maxDepth}>{kind === "all" ? "All" : kind === "any" ? "Any" : "Not"}</option>)}</select>
    {"machine_ref" in value ? <>
      <select aria-label="Machine" disabled={disabled} value={value.machine_ref} onChange={event => {
        const machine = scene.machine_logic!.machines.find(item => item.machine_id === event.target.value)!;
        onChange({ machine_ref: machine.machine_id, state_ref: machine.entry_state });
      }}>{scene.machine_logic!.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</select>
      <select aria-label="Condition state" disabled={disabled} value={value.state_ref} onChange={event => onChange({ ...value, state_ref: event.target.value })}>
        {scene.machine_logic!.machines.find(machine => machine.machine_id === value.machine_ref)?.states.map(id => <option key={id} value={id}>{scene.states?.find(state => state.state_id === id)?.display_name ?? "Unnamed state"}</option>)}
      </select>
    </> : "variable_ref" in value ? <>
      <select aria-label="Condition variable" disabled={disabled} value={`${value.variable_scope ?? "scene"}:${value.variable_ref}`} onChange={event => {
        const next = variables.find(item => `${item.variable_scope}:${item.variable_id}` === event.target.value)!;
        onChange({ variable_scope: next.variable_scope, variable_ref: next.variable_id, operator: "eq", value: next.initial });
      }}>{variables.map(item => <option key={`${item.variable_scope}:${item.variable_id}`} value={`${item.variable_scope}:${item.variable_id}`}>{item.variable_scope === "package" ? "Project" : "Scene"}: {item.display_name}</option>)}</select>
      <select aria-label="Comparison" disabled={disabled} value={value.operator} onChange={event => onChange({ ...value, operator: event.target.value })}>
        {(typeof variable?.initial === "boolean" ? ["eq", "ne"] : ["eq", "ne", "lt", "le", "gt", "ge"]).map((operator) => <option key={operator} value={operator}>{({ eq: "Equals", ne: "Does not equal", lt: "Less than", le: "At most", gt: "Greater than", ge: "At least" })[operator]}</option>)}
      </select>
      {typeof value.value === "boolean" ? <input aria-label="Condition value" type="checkbox" disabled={disabled} checked={value.value} onChange={event => onChange({ ...value, value: event.target.checked })} />
        : <input aria-label="Condition value" type="number" step={1} disabled={disabled} value={value.value} onChange={event => onChange({ ...value, value: Number(event.target.value) })} />}
    </> : <div className="flow-condition-children">{children.map((child, index) => <div key={index}>
      <FlowchartCondition value={child} scene={scene} document={document} disabled={disabled} depth={depth + 1} maxDepth={maxDepth} onChange={next => updateChildren(children.map((item, i) => i === index ? next : item))} />
      {mode !== "not" && <button className="icon-button" title="Remove condition" disabled={disabled || children.length <= 2} onClick={() => updateChildren(children.filter((_, i) => i !== index))}><Trash2 size={14} /></button>}
    </div>)}{mode !== "not" && <button className="icon-button" title="Add condition" disabled={disabled || children.length >= 8} onClick={() => updateChildren([...children, initialPredicate(scene)])}><Plus size={14} /></button>}</div>}
  </div>;
}

const actionNames: Record<string, string> = { run_flowchart: "Call flowchart", send_event: "Send event", set_variable: "Change variable", play_sfx: "Play sound", request_render: "Request render", start_timer: "Start timer", restart_timer: "Restart timer", cancel_timer: "Cancel timer", "object.select_visual": "Select appearance", "object.set_position": "Set position", "object.move_by": "Move", "object.set_visibility": "Set visibility", "object.set_frame": "Set frame", "object.clear_frame": "Clear frame" };
export function FlowchartActions({ actions, scene, document, kinds, disabled, limit, onChange, effectOwner, effects }: {
  effectOwner?: string; effects?: ObjectEffectsCapability;
  actions: StateAction[]; scene: SceneDocument; document: ProjectDocument; kinds: string[];
  disabled: boolean; limit: number; onChange: (actions: StateAction[]) => void;
}) {
  const logic = scene.machine_logic!;
  const effectTargets = scene.objects?.filter(object => object.kind === "sprite" && logic.machines.find(machine => machine.machine_id === effectOwner)?.effect_writes?.includes(object.object_id)) ?? [];
  const timers = controllableTimerBindings(scene.event_bindings ?? []);
  const variables = flowVariables(scene, document);
  const frames = (document.assets ?? []).flatMap(asset => asset.frames.map((frame, index) => {
    const size = document.compiled_asset_frames?.find(item => item.frame_id === frame.frame_id) ?? frame.source_rect;
    return { id: frame.frame_id, name: frame.display_name || `${asset.display_name} / ${index + 1}`, width: size?.width, height: size?.height };
  }));
  const compatibleFrames = (objectId?: string) => {
    const object = scene.objects?.find(item => item.object_id === objectId);
    return frames.filter(frame => frame.width === object?.width && frame.height === object?.height);
  };
  const compatibleClips = (objectId?: string) => {
    const ids = new Set(compatibleFrames(objectId).map(frame => frame.id));
    return (document.animations ?? []).filter(clip => clip.loop_policy === "loop" && clip.frame_refs.length > 0 && clip.frame_refs.every(id => ids.has(id)));
  };
  const defaultAction = (kind: string): StateAction | undefined => {
    if (!(kind in actionNames) && kind !== "object.play_effect") return undefined;
    if (kind === "object.play_effect") return effects && effectTargets[0] && effects.kinds[0] ? effectAction(effectTargets[0].object_id, effects.kinds[0]) : undefined;
    if (kind === "run_flowchart") return logic.flowcharts?.[0] && { kind, flowchart_ref: logic.flowcharts[0].flowchart_id };
    if (kind === "send_event") return logic.events[0] && logic.machines[0] && { kind, machine_ref: logic.machines[0].machine_id, event_ref: logic.events[0].event_id };
    if (kind === "set_variable") return variables[0] && { kind, variable_scope: variables[0].variable_scope, variable_ref: variables[0].variable_id, operation: "assign", value: variables[0].initial };
    if (kind === "play_sfx") return document.audio_cues?.[0] && { kind, cue_ref: document.audio_cues[0].cue_id };
    if (kind.endsWith("_timer")) return timers[0] && { kind, timer_ref: timers[0].binding_id };
    if (kind.startsWith("object.")) {
      const object = scene.objects?.find(item => !["object.select_visual", "object.set_frame", "object.clear_frame"].includes(kind) || item.kind === "sprite");
      if (!object) return undefined;
      const base = { kind, object_ref: object.object_id };
      const clip = compatibleClips(object.object_id)[0]; const frame = compatibleFrames(object.object_id)[0];
      if (kind === "object.select_visual") return clip ? { ...base, animation_ref: clip.animation_id } : frame && { ...base, visual_ref: frame.id };
      if (kind === "object.set_frame") return frame && { ...base, frame_ref: frame.id };
      if (kind === "object.set_visibility") return { ...base, visible: true };
      if (kind === "object.set_position") return { ...base, x: 0, y: 0 };
      if (kind === "object.move_by") return { ...base, dx: 1, dy: 0 };
      return base;
    }
    return kind === "request_render" ? { kind } : undefined;
  };
  return <div className="flow-actions">{actions.map((action, index) => {
    if (!(action.kind in actionNames) && action.kind !== "object.play_effect") {
      return <fieldset key={index}><legend>{index + 1}. {action.kind}</legend>
        <p className="field-help">Preserved unchanged. Its editor is not available yet.</p></fieldset>;
    }
    const change = (next: StateAction) => onChange(actions.map((item, i) => i === index ? next : item));
    const move = (offset: number) => { const next = [...actions]; [next[index], next[index + offset]] = [next[index + offset]!, next[index]!]; onChange(next); };
    return <fieldset key={index}><legend>{index + 1}. {action.kind === "object.play_effect" ? "Play sprite effect" : actionNames[action.kind] ?? action.kind}</legend>
      {action.kind === "run_flowchart" && <select aria-label="Called flowchart" disabled={disabled} value={action.flowchart_ref} onChange={event => change({ ...action, flowchart_ref: event.target.value })}>{logic.flowcharts?.map(chart => <option key={chart.flowchart_id} value={chart.flowchart_id}>{chart.display_name}</option>)}</select>}
      {action.kind === "send_event" && <>
        <select aria-label="Recipient" disabled={disabled} value={action.machine_ref} onChange={event => change({ ...action, machine_ref: event.target.value })}>{logic.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</select>
        <select aria-label="Sent event" disabled={disabled} value={action.event_ref} onChange={event => change({ ...action, event_ref: event.target.value })}>{logic.events.map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}</select>
      </>}
      {action.kind === "set_variable" && <>
        <select aria-label="Written variable" disabled={disabled} value={`${action.variable_scope ?? "scene"}:${action.variable_ref}`} onChange={event => { const variable = variables.find(item => `${item.variable_scope}:${item.variable_id}` === event.target.value)!; change({ kind: action.kind, variable_ref: variable.variable_id, variable_scope: variable.variable_scope, operation: "assign", value: variable.initial }); }}>{variables.map(variable => <option key={`${variable.variable_scope}:${variable.variable_id}`} value={`${variable.variable_scope}:${variable.variable_id}`}>{variable.variable_scope === "package" ? "Project" : "Scene"}: {variable.display_name}</option>)}</select>
        <select aria-label="Variable operation" disabled={disabled} value={action.operation} onChange={event => { const { value, ...rest } = action; change(event.target.value === "reset" ? { ...rest, operation: "reset" } : { ...rest, operation: event.target.value, value: value ?? variables.find(item => item.variable_id === action.variable_ref && item.variable_scope === (action.variable_scope ?? "scene"))?.initial ?? 0 }); }}><option value="assign">Set</option><option value="add" disabled={typeof variables.find(item => item.variable_id === action.variable_ref && item.variable_scope === (action.variable_scope ?? "scene"))?.initial === "boolean"}>Add</option><option value="reset">Reset</option></select>
        {action.operation !== "reset" && (typeof action.value === "boolean" ? <input aria-label="Variable value" type="checkbox" disabled={disabled} checked={action.value} onChange={event => change({ ...action, value: event.target.checked })} /> : <input aria-label="Variable value" type="number" step={1} disabled={disabled} value={action.value ?? 0} onChange={event => change({ ...action, value: Number(event.target.value) })} />)}
      </>}
      {action.kind === "play_sfx" && <select aria-label="Sound" disabled={disabled} value={action.cue_ref} onChange={event => change({ ...action, cue_ref: event.target.value })}>{document.audio_cues?.map((cue, i) => <option key={cue.cue_id} value={cue.cue_id}>{cue.display_name || `Sound ${i + 1}`}</option>)}</select>}
      {action.timer_ref !== undefined && <select aria-label="Timer" disabled={disabled} value={action.timer_ref} onChange={event => change({ ...action, timer_ref: event.target.value })}>{!timers.some(timer => timer.binding_id === action.timer_ref) && <option value={action.timer_ref} disabled>Incompatible timer reference</option>}{timers.map(timer => <option key={timer.binding_id} value={timer.binding_id}>Scene timer {(scene.event_bindings?.indexOf(timer) ?? 0) + 1}</option>)}</select>}
      {action.object_ref !== undefined && <select aria-label="Object" disabled={disabled || (action.kind === "object.play_effect" && !effects)} value={action.object_ref} onChange={event => change({ ...action, object_ref: event.target.value })}>{(action.kind === "object.play_effect" ? effectTargets : scene.objects)?.filter(object => !["object.select_visual", "object.set_frame", "object.clear_frame"].includes(action.kind) || object.kind === "sprite").map((object, i) => <option key={object.object_id} value={object.object_id}>{object.display_name || `${object.kind} ${i + 1}`}</option>)}</select>}
      {action.kind === "object.play_effect" && <fieldset className="sprite-effect-fields" disabled={disabled || !effects || !effectOwner}><legend>Sprite effect</legend>
        <label>Effect<select aria-label="Sprite effect" value={action.effect} onChange={event => change({ ...action, effect: event.target.value, amplitude: event.target.value === "shake" ? 2 : 0 })}>{(effects?.kinds ?? [action.effect!]).map(kind => <option key={kind} value={kind}>{kind === "invert" ? "Invert" : "Shake"}</option>)}</select></label>
        <label>Duration (ms)<input aria-label="Effect duration" type="number" min={1} step={1} max={effects?.maximum_duration_ms} value={action.duration_ms} onChange={event => change({ ...action, duration_ms: Number(event.target.value) })} /></label>
        <label>Step (ms)<input aria-label="Effect step" type="number" min={1} step={1} max={effects?.maximum_step_ms} value={action.step_ms} onChange={event => change({ ...action, step_ms: Number(event.target.value) })} /></label>
        {action.effect === "shake" && <label>Amplitude<input aria-label="Shake amplitude" type="number" min={1} step={1} max={effects?.maximum_amplitude} value={action.amplitude} onChange={event => change({ ...action, amplitude: Number(event.target.value) })} /></label>}
        <label><input aria-label="Completion event" type="checkbox" checked={!!action.completion} disabled={!logic.events.length} onChange={event => { const { completion, ...rest } = action; change(event.target.checked ? { ...rest, completion: { machine_ref: effectOwner!, event_ref: logic.events[0]!.event_id } } : rest); }} />Completion event</label>
        {action.completion && <>
          <select aria-label="Completion recipient" value={action.completion.machine_ref} onChange={event => change({ ...action, completion: { ...action.completion!, machine_ref: event.target.value } })}>{logic.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</select>
          <select aria-label="Completion event name" value={action.completion.event_ref} onChange={event => change({ ...action, completion: { ...action.completion!, event_ref: event.target.value } })}>{logic.events.map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}</select>
        </>}
      </fieldset>}
      {action.kind === "object.select_visual" && <select aria-label="Selected appearance" disabled={disabled} value={action.animation_ref ? `animation:${action.animation_ref}` : `frame:${action.visual_ref}`} onChange={event => { const { animation_ref, visual_ref, ...rest } = action; change(event.target.value.startsWith("animation:") ? { ...rest, animation_ref: event.target.value.slice(10) } : { ...rest, visual_ref: event.target.value.slice(6) }); }}>
        {compatibleClips(action.object_ref).map((clip, i) => <option key={clip.animation_id} value={`animation:${clip.animation_id}`}>{clip.display_name || `Animation ${i + 1}`}</option>)}
        {compatibleFrames(action.object_ref).map(frame => <option key={frame.id} value={`frame:${frame.id}`}>{frame.name}</option>)}
      </select>}
      {action.kind === "object.set_frame" && <select aria-label="Frame" disabled={disabled} value={action.frame_ref} onChange={event => change({ ...action, frame_ref: event.target.value })}>{compatibleFrames(action.object_ref).map(frame => <option key={frame.id} value={frame.id}>{frame.name}</option>)}</select>}
      {action.kind === "object.set_visibility" && <label><input type="checkbox" disabled={disabled} checked={action.visible} onChange={event => change({ ...action, visible: event.target.checked })} /> Visible</label>}
      {(action.kind === "object.set_position" ? ["x", "y"] as const : action.kind === "object.move_by" ? ["dx", "dy"] as const : []).map(key => <label key={key}>{key}<input type="number" step={1} disabled={disabled} value={action[key] ?? 0} onChange={event => change({ ...action, [key]: Number(event.target.value) })} /></label>)}
      <div className="flow-inline-tools"><button className="icon-button" title="Move action up" disabled={disabled || index === 0} onClick={() => move(-1)}><ArrowUp size={14} /></button><button className="icon-button" title="Move action down" disabled={disabled || index === actions.length - 1} onClick={() => move(1)}><ArrowDown size={14} /></button><button className="icon-button danger" title="Delete action" disabled={disabled} onClick={() => onChange(actions.filter((_, i) => i !== index))}><Trash2 size={14} /></button></div>
    </fieldset>;
  })}<select aria-label="Add action" disabled={disabled || actions.length >= limit} value="" onChange={event => { const action = defaultAction(event.target.value); if (action) onChange([...actions, action]); }}><option value="">Add action...</option>{kinds.filter(kind => defaultAction(kind)).map(kind => <option key={kind} value={kind}>{kind === "object.play_effect" ? "Play sprite effect" : actionNames[kind] ?? kind}</option>)}</select></div>;
}
