import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import type { ProjectDocument, SceneDocument, PresentationPredicate, PresentationSelector, PresentationSelectorCapability, PresentationRule } from "./types";
import { presentationVariables } from "./presentationBindings";

function firstCondition(scene: SceneDocument): PresentationPredicate {
  const machine = scene.machine_logic!.machines[0]!;
  return { machine_ref: machine.machine_id, state_ref: machine.entry_state };
}

export function PresentationCondition({ value, scene, document, capability, disabled, onChange, depth = 1 }: {
  document: ProjectDocument;
  value: PresentationPredicate; scene: SceneDocument; capability: PresentationSelectorCapability;
  disabled: boolean; onChange: (value: PresentationPredicate) => void; depth?: number;
}) {
  const comparison = capability.variable_comparison;
  const variables = presentationVariables(document, scene).filter(v => comparison?.scopes.includes(v.variable_scope)
    && comparison.operators[v.value_type]?.length);
  const variable = "variable_ref" in value ? variables.find(v => v.variable_scope === value.variable_scope && v.variable_id === value.variable_ref) : undefined;
  const mode = "variable_ref" in value ? "variable" : "machine_ref" in value ? "state" : "all" in value ? "all" : "any" in value ? "any" : "not" in value ? "not" : "unknown";
  const literalSupported = "variable_ref" in value && variable && (variable.value_type === "bool"
    ? typeof value.value === "boolean" : typeof value.value === "number" && Number.isInteger(value.value));
  if (mode === "unknown" || (mode === "variable" && (!variable || !literalSupported || !comparison?.operators[variable.value_type]?.includes((value as { operator: string }).operator)))) {
    return <div className="selector-condition"><small>Unsupported condition — preserved unchanged</small><pre>{JSON.stringify(value, null, 2)}</pre></div>;
  }
  const children = "all" in value ? value.all : "any" in value ? value.any : "not" in value ? [value.not] : [];
  const replaceChildren = (items: PresentationPredicate[]) => onChange(mode === "all" ? { ...value, all: items } : mode === "any" ? { ...value, any: items } : { ...value, not: items[0]! });
  return <div className="selector-condition">
    <select aria-label="Condition type" disabled={disabled} value={mode} onChange={event => {
      if (event.target.value === "variable") {
        const v = variables[0]!;
        onChange({ variable_scope: v.variable_scope, variable_ref: v.variable_id, operator: comparison!.operators[v.value_type][0]!, value: v.value_type === "bool" ? false : 0 });
        return;
      }
      const base = firstCondition(scene);
      onChange(event.target.value === "state" ? base : event.target.value === "not" ? { not: base }
        : event.target.value === "all" ? { all: [base, base] } : { any: [base, base] });
    }}>
      <option value="state">State is</option>
      {variables.length > 0 && <option value="variable">Variable comparison</option>}
      <option value="all" disabled={depth >= capability.maximum_predicate_depth}>All</option>
      <option value="any" disabled={depth >= capability.maximum_predicate_depth}>Any</option>
      <option value="not" disabled={depth >= capability.maximum_predicate_depth}>Not</option>
    </select>
    {"variable_ref" in value && variable && comparison ? <>
      <select aria-label="Comparison variable" disabled={disabled} value={`${value.variable_scope}:${value.variable_ref}`} onChange={event => {
        const v = variables.find(item => `${item.variable_scope}:${item.variable_id}` === event.target.value)!;
        onChange({ ...value, variable_scope: v.variable_scope, variable_ref: v.variable_id, operator: comparison.operators[v.value_type][0]!, value: v.value_type === "bool" ? false : 0 });
      }}>{variables.map(v => <option key={`${v.variable_scope}:${v.variable_id}`} value={`${v.variable_scope}:${v.variable_id}`}>{v.variable_scope}: {v.variable_id}</option>)}</select>
      <select aria-label="Comparison operator" disabled={disabled} value={value.operator} onChange={event => onChange({ ...value, operator: event.target.value })}>
        {comparison.operators[variable.value_type].map(op => <option key={op} value={op}>{op}</option>)}
      </select>
      {variable.value_type === "bool" ? <input aria-label="Comparison boolean" type="checkbox" disabled={disabled} checked={value.value === true} onChange={event => onChange({ ...value, value: event.target.checked })} />
        : <input aria-label="Comparison integer" type="number" step={1} disabled={disabled} value={Number(value.value)} onChange={event => {
          const next = Number(event.target.value);
          if (event.target.value.trim() && Number.isInteger(next)) onChange({ ...value, value: next });
        }} />}
    </> : "machine_ref" in value ? <>
      <select aria-label="Behavior" disabled={disabled} value={value.machine_ref} onChange={event => {
        const machine = scene.machine_logic!.machines.find(item => item.machine_id === event.target.value)!;
        onChange({ ...value, machine_ref: machine.machine_id, state_ref: machine.entry_state });
      }}>{scene.machine_logic!.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}</select>
      <select aria-label="State" disabled={disabled} value={value.state_ref} onChange={event => onChange({ ...value, state_ref: event.target.value })}>
        {scene.machine_logic!.machines.find(machine => machine.machine_id === value.machine_ref)?.states.map(id =>
          <option key={id} value={id}>{scene.states?.find(state => state.state_id === id)?.display_name ?? "Unnamed state"}</option>)}
      </select>
    </> : <div className="selector-conditions">{children.map((child, index) => <div key={index}>
      <PresentationCondition value={child} scene={scene} document={document} capability={capability} disabled={disabled} depth={depth + 1}
        onChange={next => replaceChildren(children.map((item, i) => i === index ? next : item))} />
      {mode !== "not" && <button className="icon-button" title="Remove condition" disabled={disabled || children.length <= 2}
        onClick={() => replaceChildren(children.filter((_, i) => i !== index))}><Trash2 size={14} /></button>}
    </div>)}{mode !== "not" && <button className="icon-button" title="Add condition" disabled={disabled || children.length >= capability.maximum_boolean_children}
      onClick={() => replaceChildren([...children, firstCondition(scene)])}><Plus size={14} /></button>}</div>}
  </div>;
}

export function PresentationSelectors({ scene, document, capability, disabled, onApply }: {
  scene: SceneDocument; document: ProjectDocument; capability: PresentationSelectorCapability;
  disabled: boolean; onApply: (selectors: PresentationSelector[]) => Promise<boolean>;
}) {
  const source = scene.machine_logic?.presentation_selectors;
  const [draft, setDraft] = useState<PresentationSelector[]>(source ?? []);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { setDraft(source ?? []); setDirty(false); }, [source, scene.scene_id]);
  const sprites = (scene.objects ?? []).filter(object => object.kind === "sprite");
  const edit = (next: PresentationSelector[]) => { setDraft(next); setDirty(true); };
  const update = (index: number, change: Partial<PresentationSelector>) => edit(draft.map((item, i) => i === index ? { ...item, ...change } : item));
  const outputs = (objectId: string) => {
    const object = sprites.find(item => item.object_id === objectId);
    const frames = (document.assets ?? []).flatMap(asset => asset.frames.map((frame, index) => {
      const size = document.compiled_asset_frames?.find(item => item.frame_id === frame.frame_id) ?? frame.source_rect;
      return { id: frame.frame_id, name: frame.display_name || `${asset.display_name || "Sprite"} / frame ${index + 1}`,
        width: size?.width, height: size?.height };
    })).filter(frame => frame.width === object?.width && frame.height === object?.height);
    const ids = new Set(frames.map(frame => frame.id));
    return [
      ...(document.animations ?? []).filter(clip => clip.loop_policy === "loop" && clip.frame_refs.length > 0
        && clip.frame_refs.length <= capability.maximum_clip_steps && new Set(clip.frame_refs).size <= capability.maximum_clip_frames
        && clip.frame_refs.every(id => ids.has(id)))
        .map((clip, index) => ({ value: `animation:${clip.animation_id}`, name: clip.display_name || `Animation ${index + 1}` })),
      ...frames.map(frame => ({ value: `frame:${frame.id}`, name: frame.name })),
    ];
  };
  const outputRule = (value: string, source: PresentationRule = {}): PresentationRule => {
    const { animation_ref: _animation, visual_ref: _visual, ...rest } = source;
    return { ...rest, ...(value.startsWith("animation:") ? { animation_ref: value.slice(10) } : { visual_ref: value.slice(6) }) };
  };
  const available = sprites.filter(sprite => !draft.some(item => item.object_ref === sprite.object_id) && outputs(sprite.object_id).length > 0);
  return <section className="presentation-selectors" onClick={event => event.stopPropagation()}>
    <header><h3>Sprite appearance</h3><div>
      <button className="button secondary" disabled={disabled || !available.length || draft.length >= capability.maximum_selectors} onClick={() => {
        const object = available[0]!;
        edit([...draft, { selector_id: `selector_${crypto.randomUUID().replaceAll("-", "")}`, object_ref: object.object_id,
          rules: [outputRule(outputs(object.object_id)[0]!.value)] }]);
      }}><Plus size={16} /> Appearance</button>
      <button className="button primary" disabled={disabled || !dirty} onClick={() => void onApply(draft).then(ok => { if (ok) setDirty(false); })}><Save size={16} /> Apply</button>
    </div></header>
    {draft.map((selector, index) => <div className="selector-editor" key={selector.selector_id}>
      <header><label>Sprite <select aria-label="Sprite" value={selector.object_ref} disabled={disabled} onChange={event => {
        const object_ref = event.target.value;
        update(index, { object_ref, rules: selector.rules.map(rule => outputRule(outputs(object_ref)[0]!.value, rule)) });
      }}>{sprites.filter(sprite => sprite.object_id === selector.object_ref || available.includes(sprite)).map((sprite, i) =>
        <option key={sprite.object_id} value={sprite.object_id}>{sprite.display_name || `Sprite ${i + 1}`}</option>)}</select></label>
      <button className="icon-button danger" title="Remove appearance" disabled={disabled} onClick={() => edit(draft.filter((_, i) => i !== index))}><Trash2 size={16} /></button></header>
      {selector.rules.map((rule, ruleIndex) => {
        const fallback = ruleIndex === selector.rules.length - 1;
        const changeRule = (next: PresentationRule) => update(index, { rules: selector.rules.map((item, i) => i === ruleIndex ? next : item) });
        const move = (offset: number) => {
          const rules = [...selector.rules];
          [rules[ruleIndex], rules[ruleIndex + offset]] = [rules[ruleIndex + offset]!, rules[ruleIndex]!]; update(index, { rules });
        };
        return <div className="selector-rule" key={ruleIndex}>
          <strong>{fallback ? "Otherwise" : `${ruleIndex + 1}. When`}</strong>
          {rule.when && <PresentationCondition value={rule.when} scene={scene} document={document} capability={capability} disabled={disabled} onChange={when => changeRule({ ...rule, when })} />}
          <select aria-label="Appearance" disabled={disabled} value={rule.animation_ref ? `animation:${rule.animation_ref}` : `frame:${rule.visual_ref}`}
            onChange={event => changeRule(outputRule(event.target.value, rule))}>
            {outputs(selector.object_ref).map(output => <option key={output.value} value={output.value}>{output.name}</option>)}
          </select>
          {!fallback && <div className="selector-rule-tools">
            <button className="icon-button" title="Move rule up" disabled={disabled || ruleIndex === 0} onClick={() => move(-1)}><ArrowUp size={14} /></button>
            <button className="icon-button" title="Move rule down" disabled={disabled || ruleIndex >= selector.rules.length - 2} onClick={() => move(1)}><ArrowDown size={14} /></button>
            <button className="icon-button" title="Remove rule" disabled={disabled} onClick={() => update(index, { rules: selector.rules.filter((_, i) => i !== ruleIndex) })}><Trash2 size={14} /></button>
          </div>}
        </div>;
      })}
      <button className="button secondary" disabled={disabled || selector.rules.length >= capability.maximum_rules || !scene.machine_logic?.machines.length}
        onClick={() => update(index, { rules: [...selector.rules.slice(0, -1), { ...selector.rules.at(-1)!, when: firstCondition(scene) }, selector.rules.at(-1)!] })}><Plus size={14} /> Rule</button>
    </div>)}
  </section>;
}
