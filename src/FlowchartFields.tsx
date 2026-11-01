import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useContext } from "react";
import { MenuNavigationContext } from "./MenuNavigationContext";
import type { FlowchartPredicate, ProjectDocument, SceneDocument, StateAction, SceneMachineDeclaration } from "./types";
import type { ObjectEffectsCapability } from "./types";
import { effectAction, controllableTimerBindings } from "./machineFeatures";
import { canonicalActionNames, canonicalActionSupported, newCanonicalAction, type CanonicalControls } from "./canonicalEditing";
import { CanonicalActionFields } from "./CanonicalActionFields";
import { newActionDraft, actionDraftIssue, ActionDraftSelect } from "./actionDraft";
import { machineActionDescription } from "./machineMap";
import { SpatialActionFields } from "./SpatialActionFields";
import { WorldActionFields, worldActionNames } from "./WorldActionFields";
import { spatialActionNames } from "./spatialAuthoring";
import { changeEventRecipient, instanceInputs, instanceLabel } from "./eventRouting";

function MenuWorkspaceButton({ exists }: { exists: boolean }) {
  const open = useContext(MenuNavigationContext);
  return open ? <button type="button" onClick={open}>{exists ? "Edit Menu pages" : "Create Menu component"}</button> : null;
}

export function WriteOwnership({ scene, document, ownerId, value, disabled, onChange, controls }: {
  controls?: CanonicalControls;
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
      {["x", "y", "visible", ...(object.kind === "sprite" ? ["visual_ref"] : []), ...(controls?.inversion?.object_kinds.includes(object.kind) ? ["inverted"] : [])].map(property => {
        const owned = value.object_writes.some(write => write.object_ref === object.object_id && write.properties.includes(property));
        const other = owners.find(owner => owner.object_writes.some(write => write.object_ref === object.object_id && write.properties.includes(property)));
        const selector = property === "visual_ref" && logic.presentation_selectors?.some(item => item.object_ref === object.object_id);
        const ownerName = other?.display_name ?? (selector ? "Appearance selector" : undefined);
        return <label key={property} title={ownerName ? `Written by ${ownerName}` : undefined}><input type="checkbox" disabled={disabled || (!owned && !!ownerName)} checked={owned} onChange={event => {
          const record = value.object_writes.find(write => write.object_ref === object.object_id);
          const previous = record?.properties ?? [];
          const properties = event.target.checked ? [...previous, property] : previous.filter(item => item !== property);
          onChange({ ...value, object_writes: [...value.object_writes.filter(write => write.object_ref !== object.object_id), ...(properties.length ? [{ ...record, object_ref: object.object_id, properties }] : [])] });
        }} />{({ x: "Horizontal position", y: "Vertical position", visible: "Visibility", visual_ref: "Appearance", inverted: "Inversion" })[property]}{ownerName ? ` (${ownerName})` : ""}</label>;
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
export function FlowchartCondition({ value, scene, document, disabled, onChange, depth = 1, maxDepth, controls }: {
  controls?: CanonicalControls;
  value: FlowchartPredicate; scene: SceneDocument; document: ProjectDocument; disabled: boolean;
  onChange: (value: FlowchartPredicate) => void; depth?: number; maxDepth: number;
}) {
  const variables = flowVariables(scene, document);
  const timeKinds = controls?.time?.commands.includes("scene.flowcharts.set") ? controls.time.predicate_kinds.filter(kind => ["time_available", "time_of_day_range"].includes(kind)) : [];
  const mode = "time_available" in value ? "time_available" : "time_of_day_range" in value ? "time_of_day_range" : "machine_ref" in value ? "state" : "variable_ref" in value ? "variable" : "all" in value ? "all" : "any" in value ? "any" : "not";
  if (!["machine_ref", "variable_ref", "all", "any", "not", ...timeKinds].some(key => key in value)) {
    return <p className="field-help">This condition is preserved unchanged. Its editor is not available yet.</p>;
  }
  const children = "all" in value ? value.all : "any" in value ? value.any : "not" in value ? [value.not] : [];
  const updateChildren = (items: FlowchartPredicate[]) => onChange(mode === "all" ? { ...value, all: items } : mode === "any" ? { ...value, any: items } : { ...value, not: items[0]! });
  const variable = "variable_ref" in value ? variables.find(item => item.variable_id === value.variable_ref && item.variable_scope === (value.variable_scope ?? "scene")) : undefined;
  return <div className="flow-condition">
    <select aria-label="Condition type" disabled={disabled} value={mode} onChange={event => {
      if (event.target.value === "time_available") { onChange({ time_available: true }); return; }
      if (event.target.value === "time_of_day_range") { onChange({ time_of_day_range: { start_seconds: 28800, end_seconds: 72000 } }); return; }
      const base = initialPredicate(scene);
      const first = variables[0];
      onChange(event.target.value === "state" ? base : event.target.value === "variable" && first
        ? { variable_scope: first.variable_scope, variable_ref: first.variable_id, operator: "eq", value: first.initial }
        : event.target.value === "not" ? { not: base } : event.target.value === "all" ? { all: [base, base] } : { any: [base, base] });
    }}><option value="state">State is</option><option value="variable" disabled={!variables.length}>Variable</option>
      {timeKinds.map(kind => <option key={kind} value={kind}>{kind === "time_available" ? "Local time available" : "Local time range"}</option>)}
      {["all", "any", "not"].map(kind => <option key={kind} value={kind} disabled={depth >= maxDepth}>{kind === "all" ? "All" : kind === "any" ? "Any" : "Not"}</option>)}</select>
    {"time_available" in value ? <small>True when local time is available. Use Not for unavailable time.</small> : "time_of_day_range" in value ? <>
      {(["start_seconds", "end_seconds"] as const).map(key => <label key={key}>{key === "start_seconds" ? "From (inclusive)" : "Until (exclusive)"}<input aria-label={key === "start_seconds" ? "Local range start" : "Local range end"} type="time" step={1} disabled={disabled}
        value={new Date(value.time_of_day_range[key] * 1000).toISOString().slice(11, 19)} onChange={event => {
          if (!event.target.value) return;
          const [h = 0, m = 0, s = 0] = event.target.value.split(":").map(Number);
          onChange({ ...value, time_of_day_range: { ...value.time_of_day_range, [key]: h * 3600 + m * 60 + s } });
        }} /></label>)}
      <small>May wrap midnight. Endpoints must differ. Evaluated only when this flowchart is called; use schedules for boundary events.</small>
    </> : "machine_ref" in value ? <>
      <select aria-label="Machine" disabled={disabled} value={value.machine_ref} onChange={event => {
        const machine = scene.machine_logic!.machines.find(item => item.machine_id === event.target.value)!;
        onChange({ machine_ref: machine.machine_id, state_ref: machine.entry_state });
      }}>{scene.machine_logic!.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</select>
      <select aria-label="Condition state" disabled={disabled} value={value.state_ref} onChange={event => onChange({ ...value, state_ref: event.target.value })}>
        {scene.machine_logic!.machines.find(machine => machine.machine_id === value.machine_ref)?.states.map(id => <option key={id} value={id}>{scene.states?.find(state => state.state_id === id)?.display_name ?? "Unnamed state"}</option>)}
      </select>
    </> : "variable_ref" in value ? <>
      <select aria-label="Condition variable" disabled={disabled} value={`${value.variable_scope ?? "scene"}:${value.variable_ref}`} onChange={event => {
        const next = variables.find(item => `${item.variable_scope}:${item.variable_id}` === event.target.value);
        if (!next) { onChange({ ...value, variable_scope: "scene", variable_ref: "" }); return; }
        onChange({ variable_scope: next.variable_scope, variable_ref: next.variable_id, operator: "eq", value: next.initial });
      }}><option value="scene:">Choose variable…</option>{variables.map(item => <option key={`${item.variable_scope}:${item.variable_id}`} value={`${item.variable_scope}:${item.variable_id}`}>{item.variable_scope === "package" ? "Project" : "Scene"}: {item.display_name}</option>)}</select>
      <select aria-label="Comparison" disabled={disabled} value={value.operator} onChange={event => onChange({ ...value, operator: event.target.value })}>
        {(typeof variable?.initial === "boolean" ? ["eq", "ne"] : ["eq", "ne", "lt", "le", "gt", "ge"]).map((operator) => <option key={operator} value={operator}>{({ eq: "Equals", ne: "Does not equal", lt: "Less than", le: "At most", gt: "Greater than", ge: "At least" })[operator]}</option>)}
      </select>
      {typeof value.value === "boolean" ? <input aria-label="Condition value" type="checkbox" disabled={disabled} checked={value.value} onChange={event => onChange({ ...value, value: event.target.checked })} />
        : <input aria-label="Condition value" type="number" step={1} disabled={disabled} value={value.value} onChange={event => onChange({ ...value, value: Number(event.target.value) })} />}
    </> : <div className="flow-condition-children">{children.map((child, index) => <div key={index}>
      <FlowchartCondition value={child} scene={scene} document={document} disabled={disabled} controls={controls} depth={depth + 1} maxDepth={maxDepth} onChange={next => updateChildren(children.map((item, i) => i === index ? next : item))} />
      {mode !== "not" && <button className="icon-button" title="Remove condition" disabled={disabled || children.length <= 2} onClick={() => updateChildren(children.filter((_, i) => i !== index))}><Trash2 size={14} /></button>}
    </div>)}{mode !== "not" && <button className="icon-button" title="Add condition" disabled={disabled || children.length >= 8} onClick={() => updateChildren([...children, initialPredicate(scene)])}><Plus size={14} /></button>}</div>}
  </div>;
}

const actionNames: Record<string, string> = { run_flowchart: "Call flowchart", send_event: "Send event", set_variable: "Change variable", play_sfx: "Play sound", request_render: "Request render", start_timer: "Start timer", restart_timer: "Restart timer", cancel_timer: "Cancel timer", "object.select_visual": "Select appearance", "object.set_position": "Set position", "object.move_by": "Move", "object.set_visibility": "Set visibility", "object.set_frame": "Set frame", "object.clear_frame": "Clear frame" };
Object.assign(actionNames, { "menu.open": "Open menu", "menu.close": "Close menu" });
Object.assign(actionNames, spatialActionNames);
Object.assign(actionNames, worldActionNames);
export function FlowchartActions({ actions, scene, document, kinds: advertisedKinds, disabled, limit, onChange, effectOwner, effects, controls, ownerId, draftMode = false }: {
  draftMode?: boolean;
  controls?: CanonicalControls; ownerId?: string;
  effectOwner?: string; effects?: ObjectEffectsCapability;
  actions: StateAction[]; scene: SceneDocument; document: ProjectDocument; kinds: string[];
  disabled: boolean; limit: number; onChange: (actions: StateAction[]) => void;
}) {
  const logic = scene.machine_logic!;
  const kinds = [...new Set([...advertisedKinds, ...(controls?.worldActions ?? []), ...Object.keys(spatialActionNames).filter(kind => controls?.spatial?.[kind === "facing.set" ? "facing" : kind === "destination.move" ? "destinations" : "interactions"])])];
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
    if (kind in worldActionNames) return controls?.worldActions?.includes(kind) ? newActionDraft(kind) : undefined;
    if (kind in spatialActionNames) return controls?.spatial?.[kind === "facing.set" ? "facing" : kind === "destination.move" ? "destinations" : "interactions"] ? newActionDraft(kind) : undefined;
    if ((kind === "menu.open" || kind === "menu.close") && kinds.includes(kind)) return kind === "menu.open" && scene.machine_logic?.execution_scopes ? { kind, hide_world: true } : newActionDraft(kind);
    if (kind === "request_render") return undefined;
    if (draftMode) {
      if (!kinds.includes(kind) || (kind in canonicalActionNames && !canonicalActionSupported(kind, controls)) || (kind === "object.play_effect" && !effects)) return undefined;
      return newActionDraft(kind);
    }
    if (kind in canonicalActionNames) return newCanonicalAction(kind, scene, document, ownerId ?? effectOwner, controls);
    if (!(kind in actionNames) && kind !== "object.play_effect") return undefined;
    if (kind === "object.play_effect") return effects && effectTargets[0] && effects.kinds[0] ? effectAction(effectTargets[0].object_id, effects.kinds[0]) : undefined;
    if (kind === "run_flowchart") return logic.flowcharts?.[0] && { kind, flowchart_ref: logic.flowcharts[0].flowchart_id };
    if (kind === "send_event") return newActionDraft(kind);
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
  const unavailableReason = (kind: string): string | undefined => {
    if (defaultAction(kind)) return undefined;
    if (kind in canonicalActionNames) {
      if (!canonicalActionSupported(kind, controls)) return "not available in this editing context";
      if (kind === "scene.set_inversion") return "requires Scene inversion write ownership";
      if (kind === "object.set_inversion") return "requires a compatible object and Inversion write ownership";
      return kind === "object.cancel_clip" ? "requires a sprite and Appearance write ownership" : "requires a compatible clip, sprite and Appearance write ownership";
    }
    if (kind === "object.play_effect") return !effects ? "not available in this editing context" : "requires a sprite with effect write ownership";
    if (kind === "run_flowchart") return "create a flowchart first";
    if (kind === "send_event") return !logic.machines.length ? "create a receiving machine first" : "create an event first";
    if (kind === "set_variable") return "create a variable first";
    if (kind === "play_sfx") return "add a sound cue first";
    if (kind.endsWith("_timer")) return "create a controllable Scene timer first";
    if (kind === "object.select_visual" || kind === "object.set_frame") return "requires a sprite and compatible artwork";
    if (kind.startsWith("object.")) return "create a compatible object first";
    return "editor not available yet";
  };
  return <div className="flow-actions">{actions.map((action, index) => {
    if (action.kind === "menu.open" || action.kind === "menu.close") return <fieldset key={index} disabled={disabled}>
      <legend>{index + 1}. {action.kind === "menu.open" ? "Open menu" : "Close menu"}</legend>
      {actionDraftIssue(action) && <p role="status">{actionDraftIssue(action)}</p>}
      {action.kind === "menu.open" && (action.menu_ref !== undefined || scene.menu_component) ? <>
        <label>Menu component<ActionDraftSelect aria-label="Menu component" value={action.menu_ref ?? ""}
          onChange={event => onChange(actions.map((item, i) => i === index ? { kind: "menu.open", menu_ref: event.target.value } : item))}>
          {scene.menu_component && <option value={scene.menu_component.menu_id}>{scene.menu_component.menu_id.replaceAll("_", " ").replace(/^./, c => c.toUpperCase())}</option>}
        </ActionDraftSelect></label>
        <MenuWorkspaceButton exists={!!scene.menu_component} />
        <p>Opens the component from this input. Its pages handle navigation, choices and closing.</p>
      </> : action.kind === "menu.open" ? <label><input type="checkbox" checked={action.hide_world !== false}
        onChange={event => onChange(actions.map((item, i) => i === index ? { ...item, hide_world: event.target.checked } : item))} />Hide gameplay objects</label>
        : <label>Result<select value={action.disposition ?? ""} onChange={event => onChange(actions.map((item, i) => i === index ? { ...item, disposition: event.target.value as "confirm" | "cancel" } : item))}>
          <option value="">Choose result…</option><option value="confirm">Confirm selection</option><option value="cancel">Cancel selection</option>
        </select></label>}
      <small>Must be the only action on an ordinary, deterministic transition. Choose Stay in current state; menu actions cannot change or re-enter a State or Scene.</small>
      <button type="button" onClick={() => onChange(actions.filter((_, i) => i !== index))}>Delete action</button>
    </fieldset>;
    if (action.kind === "request_render") return null; // Keep backend plumbing unchanged in the record.
    if (action.kind === "studio.unconfigured") return <fieldset key={index}><legend>{index + 1}. ? Choose action</legend>
      <ActionDraftSelect aria-label="Action type" disabled={disabled} value="" onChange={event => {
        const next = defaultAction(event.target.value); if (next) onChange(actions.map((item, i) => i === index ? next : item));
      }}><option value="">Choose action…</option>{kinds.filter(kind => kind !== "request_render").map(kind => { const reason = unavailableReason(kind); return <option key={kind} value={kind} disabled={!!reason}>{kind === "menu.open" ? "Open menu" : kind === "menu.close" ? "Close menu" : canonicalActionNames[kind] ?? actionNames[kind] ?? kind}{reason ? ` — ${reason}` : ""}</option>; })}</ActionDraftSelect>
      <button disabled={disabled} onClick={() => onChange(actions.filter((_, i) => i !== index))}>Delete action</button>
    </fieldset>;
    const canonical = action.kind in canonicalActionNames;
    if ((canonical && (!kinds.includes(action.kind) || !canonicalActionSupported(action.kind, controls))) || (!canonical && !(action.kind in actionNames) && action.kind !== "object.play_effect")) {
      return <fieldset key={index}><legend>{index + 1}. {action.kind}</legend>
        <p>{machineActionDescription(scene, action)}</p>
        <details><summary>Authored fields</summary><dl>{Object.entries(action).filter(([key]) => key !== "kind").map(([key, value]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{typeof value === "object" ? JSON.stringify(value) : String(value)}</dd></div>)}</dl></details>
        <p className="field-help">Preserved unchanged. Its editor is not available yet.</p></fieldset>;
    }
    const change = (next: StateAction) => onChange(actions.map((item, i) => i === index ? next : item));
    const move = (offset: number) => { const next = [...actions]; [next[index], next[index + offset]] = [next[index + offset]!, next[index]!]; onChange(next); };
    return <fieldset key={index}><legend>{index + 1}. {action.kind === "object.play_effect" ? "Play sprite effect" : canonicalActionNames[action.kind] ?? actionNames[action.kind] ?? action.kind}</legend>
      {draftMode && actionDraftIssue(action) && <p className="field-help" role="status">{actionDraftIssue(action)}</p>}
      {canonical && controls && <CanonicalActionFields draftMode={draftMode} action={action} scene={scene} document={document} controls={controls} owner={ownerId ?? effectOwner} disabled={disabled} onChange={change} />}
      {action.kind in spatialActionNames && <SpatialActionFields scene={scene} action={action} disabled={disabled || !defaultAction(action.kind)} onChange={change} />}
      {action.kind in worldActionNames && <WorldActionFields scene={scene} action={action} owner={ownerId ?? effectOwner} disabled={disabled || !defaultAction(action.kind)} onChange={change} />}
      {action.kind === "run_flowchart" && <ActionDraftSelect aria-label="Called flowchart" disabled={disabled} value={action.flowchart_ref} onChange={event => change({ ...action, flowchart_ref: event.target.value })}>{logic.flowcharts?.map(chart => <option key={chart.flowchart_id} value={chart.flowchart_id}>{chart.display_name}</option>)}</ActionDraftSelect>}
      {action.kind === "send_event" && <>
        <ActionDraftSelect aria-label="Recipient" disabled={disabled} value={action.instance_ref ? `instance:${action.instance_ref}` : action.machine_ref ? `machine:${action.machine_ref}` : ""} onChange={event => change(changeEventRecipient(action, event.target.value))}>
          {logic.machines.map(machine => <option key={machine.machine_id} value={`machine:${machine.machine_id}`}>{machine.display_name} · Machine</option>)}
          {(controls?.instanceEvents || action.instance_ref) && logic.instance_behaviors?.instances.map(instance => <option key={String(instance.instance_id)} value={`instance:${instance.instance_id}`}>{instanceLabel(scene, String(instance.instance_id))} · Instance</option>)}
        </ActionDraftSelect>
        <ActionDraftSelect aria-label="Sent event" disabled={disabled || (!action.machine_ref && !action.instance_ref)} value={action.event_ref} onChange={event => change({ ...action, event_ref: event.target.value })}>{(action.instance_ref ? instanceInputs(scene, action.instance_ref) : logic.events).map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}</ActionDraftSelect>
        <small>{action.instance_ref ? `Instance: ${action.instance_ref}` : `Machine: ${action.machine_ref || "unselected"}`} · Event: {action.event_ref || "unselected"}</small>
      </>}
      {action.kind === "set_variable" && <>
        <ActionDraftSelect aria-label="Written variable" disabled={disabled} value={`${action.variable_scope ?? "scene"}:${action.variable_ref}`} onChange={event => { const variable = variables.find(item => `${item.variable_scope}:${item.variable_id}` === event.target.value)!; change({ kind: action.kind, variable_ref: variable.variable_id, variable_scope: variable.variable_scope, operation: "assign", value: variable.initial }); }}>{variables.map(variable => <option key={`${variable.variable_scope}:${variable.variable_id}`} value={`${variable.variable_scope}:${variable.variable_id}`}>{variable.variable_scope === "package" ? "Project" : "Scene"}: {variable.display_name}</option>)}</ActionDraftSelect>
        <ActionDraftSelect aria-label="Variable operation" disabled={disabled} value={action.operation} onChange={event => { const { value, ...rest } = action; change(event.target.value === "reset" ? { ...rest, operation: "reset" } : { ...rest, operation: event.target.value, value: value ?? variables.find(item => item.variable_id === action.variable_ref && item.variable_scope === (action.variable_scope ?? "scene"))?.initial ?? 0 }); }}><option value="assign">Set</option><option value="add" disabled={typeof variables.find(item => item.variable_id === action.variable_ref && item.variable_scope === (action.variable_scope ?? "scene"))?.initial === "boolean"}>Add</option><option value="reset">Reset</option></ActionDraftSelect>
        {action.operation !== "reset" && (typeof action.value === "boolean" ? <input aria-label="Variable value" type="checkbox" disabled={disabled} checked={action.value} onChange={event => change({ ...action, value: event.target.checked })} /> : <input aria-label="Variable value" type="number" step={1} disabled={disabled} value={action.value ?? 0} onChange={event => change({ ...action, value: Number(event.target.value) })} />)}
      </>}
      {action.kind === "play_sfx" && <ActionDraftSelect aria-label="Sound" disabled={disabled} value={action.cue_ref} onChange={event => change({ ...action, cue_ref: event.target.value })}>{document.audio_cues?.map((cue, i) => <option key={cue.cue_id} value={cue.cue_id}>{cue.display_name || `Sound ${i + 1}`}</option>)}</ActionDraftSelect>}
      {action.timer_ref !== undefined && <ActionDraftSelect aria-label="Timer" disabled={disabled} value={action.timer_ref} onChange={event => change({ ...action, timer_ref: event.target.value })}>{!!action.timer_ref && !timers.some(timer => timer.binding_id === action.timer_ref) && <option value={action.timer_ref} disabled>Incompatible timer reference</option>}{timers.map(timer => <option key={timer.binding_id} value={timer.binding_id}>Scene timer {(scene.event_bindings?.indexOf(timer) ?? 0) + 1}</option>)}</ActionDraftSelect>}
      {!canonical && action.object_ref !== undefined && <ActionDraftSelect aria-label="Object" disabled={disabled || (action.kind === "object.play_effect" && !effects)} value={action.object_ref} onChange={event => change({ ...action, object_ref: event.target.value })}>{(action.kind === "object.play_effect" ? effectTargets : scene.objects)?.filter(object => !["object.select_visual", "object.set_frame", "object.clear_frame"].includes(action.kind) || object.kind === "sprite").map((object, i) => <option key={object.object_id} value={object.object_id}>{object.display_name || `${object.kind} ${i + 1}`}</option>)}</ActionDraftSelect>}
      {action.kind === "object.play_effect" && <fieldset className="sprite-effect-fields" disabled={disabled || !effects || !effectOwner}><legend>Sprite effect</legend>
        <label>Effect<ActionDraftSelect aria-label="Sprite effect" value={action.effect} onChange={event => change({ ...action, effect: event.target.value, amplitude: event.target.value === "shake" ? 2 : 0 })}>{(effects?.kinds ?? [action.effect!]).map(kind => <option key={kind} value={kind}>{kind === "invert" ? "Invert" : "Shake"}</option>)}</ActionDraftSelect></label>
        <label>Duration (ms)<input aria-label="Effect duration" type="number" min={1} step={1} max={effects?.maximum_duration_ms} value={action.duration_ms} onChange={event => change({ ...action, duration_ms: Number(event.target.value) })} /></label>
        <label>Step (ms)<input aria-label="Effect step" type="number" min={1} step={1} max={effects?.maximum_step_ms} value={action.step_ms} onChange={event => change({ ...action, step_ms: Number(event.target.value) })} /></label>
        {action.effect === "shake" && <label>Amplitude<input aria-label="Shake amplitude" type="number" min={1} step={1} max={effects?.maximum_amplitude} value={action.amplitude} onChange={event => change({ ...action, amplitude: Number(event.target.value) })} /></label>}
        <label><input aria-label="Completion event" type="checkbox" checked={!!action.completion} disabled={!logic.events.length} onChange={event => { const { completion, ...rest } = action; change(event.target.checked ? { ...rest, completion: { machine_ref: effectOwner!, event_ref: logic.events[0]!.event_id } } : rest); }} />Completion event</label>
        {action.completion && <>
          <ActionDraftSelect aria-label="Completion recipient" value={action.completion.machine_ref} onChange={event => change({ ...action, completion: { ...action.completion!, machine_ref: event.target.value } })}>{logic.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</ActionDraftSelect>
          <ActionDraftSelect aria-label="Completion event name" value={action.completion.event_ref} onChange={event => change({ ...action, completion: { ...action.completion!, event_ref: event.target.value } })}>{logic.events.map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}</ActionDraftSelect>
        </>}
      </fieldset>}
      {action.kind === "object.select_visual" && <ActionDraftSelect aria-label="Selected appearance" disabled={disabled} value={action.animation_ref ? `animation:${action.animation_ref}` : `frame:${action.visual_ref}`} onChange={event => { const { animation_ref, visual_ref, ...rest } = action; change(event.target.value.startsWith("animation:") ? { ...rest, animation_ref: event.target.value.slice(10) } : { ...rest, visual_ref: event.target.value.slice(6) }); }}>
        {compatibleClips(action.object_ref).map((clip, i) => <option key={clip.animation_id} value={`animation:${clip.animation_id}`}>{clip.display_name || `Animation ${i + 1}`}</option>)}
        {compatibleFrames(action.object_ref).map(frame => <option key={frame.id} value={`frame:${frame.id}`}>{frame.name}</option>)}
      </ActionDraftSelect>}
      {action.kind === "object.set_frame" && <ActionDraftSelect aria-label="Frame" disabled={disabled} value={action.frame_ref} onChange={event => change({ ...action, frame_ref: event.target.value })}>{compatibleFrames(action.object_ref).map(frame => <option key={frame.id} value={frame.id}>{frame.name}</option>)}</ActionDraftSelect>}
      {action.kind === "object.set_visibility" && <label><input type="checkbox" disabled={disabled} checked={action.visible} onChange={event => change({ ...action, visible: event.target.checked })} /> Visible</label>}
      {(action.kind === "object.set_position" ? ["x", "y"] as const : action.kind === "object.move_by" ? ["dx", "dy"] as const : []).map(key => <label key={key}>{key}<input type="number" step={1} disabled={disabled} value={action[key] ?? 0} onChange={event => change({ ...action, [key]: Number(event.target.value) })} /></label>)}
      <div className="flow-inline-tools"><button className="icon-button" title="Move action up" disabled={disabled || index === 0} onClick={() => move(-1)}><ArrowUp size={14} /></button><button className="icon-button" title="Move action down" disabled={disabled || index === actions.length - 1} onClick={() => move(1)}><ArrowDown size={14} /></button><button className="icon-button danger" title="Delete action" disabled={disabled} onClick={() => onChange(actions.filter((_, i) => i !== index))}><Trash2 size={14} /></button></div>
    </fieldset>;
  })}<ActionDraftSelect aria-label="Add action" disabled={disabled || actions.length >= limit} value="" onChange={event => { const action = defaultAction(event.target.value); if (action) onChange([...actions, action]); }}><option value="">Add action...</option>{kinds.filter(kind => defaultAction(kind)).map(kind => <option key={kind} value={kind}>{kind === "object.play_effect" ? "Play sprite effect" : canonicalActionNames[kind] ?? actionNames[kind] ?? kind}</option>)}</ActionDraftSelect></div>;
}
