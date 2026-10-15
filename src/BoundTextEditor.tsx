import { useEffect, useState } from "react";
import { presentationVariables } from "./presentationBindings";
import type { BoundTextCapability, ProjectDocument, RuntimeTextProfile, SceneDocument, SceneObject, TextToken } from "./types";

export function TextTokenFields({ token, capability, document, scene, disabled, onChange }: {
  token: TextToken; capability: BoundTextCapability; document: ProjectDocument; scene: SceneDocument;
  disabled: boolean; onChange: (token: TextToken) => void;
}) {
  if (!capability.token_kinds.includes(token.kind)) return <pre>Unsupported token — preserved unchanged: {JSON.stringify(token)}</pre>;
  if (token.kind === "literal") return <label>Literal text<textarea aria-label="Token literal" value={token.text} disabled={disabled}
    onChange={event => onChange({ ...token, text: event.target.value })} /></label>;
  if (token.kind === "variable") {
    const variables = presentationVariables(document, scene).filter(v => capability.scopes.includes(v.variable_scope));
    const key = `${token.variable_scope}:${token.variable_ref}`;
    return <label>Variable<select aria-label="Text variable" disabled={disabled} value={key} onChange={event => {
      const v = variables.find(item => `${item.variable_scope}:${item.variable_id}` === event.target.value)!;
      onChange({ ...token, variable_scope: v.variable_scope, variable_ref: v.variable_id });
    }}>
      {!variables.some(v => `${v.variable_scope}:${v.variable_id}` === key) && <option value={key}>{key} (unavailable; preserved)</option>}
      {variables.map(v => <option key={`${v.variable_scope}:${v.variable_id}`} value={`${v.variable_scope}:${v.variable_id}`}>{v.variable_scope}: {v.variable_id}</option>)}
    </select></label>;
  }
  return <pre>Unsupported token — preserved unchanged: {JSON.stringify(token)}</pre>;
}

export function textCommand(scene: SceneDocument, object: SceneObject, fields: Partial<SceneObject>) {
  return { kind: "object.set_text", scene_id: scene.scene_id, object_id: object.object_id,
    text: object.text, font_id: object.font_id, scale: object.scale, alignment: object.alignment,
    width: object.width, height: object.height, ...fields };
}

export function BoundTextEditor({ scene, document, object, profile, capability, busy, onApply }: {
  scene: SceneDocument; document: ProjectDocument; object: SceneObject; profile: RuntimeTextProfile;
  capability: BoundTextCapability; busy: boolean; onApply: (commands: Record<string, unknown>[]) => Promise<boolean>;
}) {
  const initial = () => ({ text: object.text ?? "", width: object.width, height: object.height,
    scale: object.scale ?? profile.scale.minimum, alignment: object.alignment ?? "left" });
  const [draft, setDraft] = useState(initial);
  useEffect(() => setDraft(initial()), [object, profile]);
  const tokens = Array.isArray(draft.text) ? draft.text : null;
  const editTokens = (next: TextToken[]) => setDraft({ ...draft, text: next });
  const variables = presentationVariables(document, scene).filter(v => capability.scopes.includes(v.variable_scope));
  return <div className="runtime-text-editor">
    <p>Text bindings are resolved by PeepOS. Apply validates declared variable ranges, box fit and shared memory.</p>
    {tokens ? <>
      {tokens.map((token, index) => <div key={index}>
        <TextTokenFields token={token} capability={capability} document={document} scene={scene} disabled={busy}
          onChange={next => editTokens(tokens.map((item, i) => i === index ? next : item))} />
        <button type="button" disabled={busy || index === 0} onClick={() => {
          const next = [...tokens]; [next[index - 1], next[index]] = [next[index]!, next[index - 1]!]; editTokens(next);
        }}>Move token up</button>
        <button type="button" disabled={busy} onClick={() => editTokens(tokens.filter((_, i) => i !== index))}>Remove token</button>
      </div>)}
      <button type="button" disabled={busy || !capability.token_kinds.includes("literal") || tokens.length >= capability.maximum_tokens}
        onClick={() => editTokens([...tokens, { kind: "literal", text: "" }])}>Add literal</button>
      <button type="button" disabled={busy || !capability.token_kinds.includes("variable") || !variables.length || tokens.length >= capability.maximum_tokens}
        onClick={() => { const v = variables[0]!; editTokens([...tokens, { kind: "variable", variable_scope: v.variable_scope, variable_ref: v.variable_id }]); }}>Add variable</button>
      <small>{tokens.length} / {capability.maximum_tokens} tokens. Braces in literals stay literal.</small>
    </> : <>
      <label>Literal text<textarea aria-label="Literal text" value={draft.text as string} disabled={busy} onChange={event => setDraft({ ...draft, text: event.target.value })} /></label>
      <button type="button" disabled={busy || !capability.token_kinds.includes("literal")} onClick={() => editTokens([{ kind: "literal", text: draft.text as string }])}>Use typed tokens</button>
    </>}
    <div className="runtime-text-fields">
      {(["width", "height", "scale"] as const).map(field => <label key={field}>{field}<input aria-label={`Text ${field}`} type="number" step={1}
        min={field === "scale" ? profile.scale.minimum : profile.bounds[field].minimum}
        max={field === "scale" ? profile.scale.maximum : profile.bounds[field].maximum}
        value={draft[field]} disabled={busy} onChange={event => setDraft({ ...draft, [field]: Number(event.target.value) })} /></label>)}
      <label>Alignment<select aria-label="Text alignment" disabled={busy} value={draft.alignment} onChange={event => setDraft({ ...draft, alignment: event.target.value as typeof draft.alignment })}>
        {profile.alignment.map(value => <option key={value} value={value}>{value}</option>)}
      </select></label>
    </div>
    <button className="button primary" type="button" disabled={busy || JSON.stringify(draft) === JSON.stringify(initial())}
      onClick={() => void onApply([textCommand(scene, object, draft)])}>Apply text</button>
  </div>;
}
