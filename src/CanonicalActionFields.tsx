import type { ProjectDocument, SceneDocument, StateAction } from "./types";
import { finiteClips, ownedObjects, type CanonicalControls } from "./canonicalEditing";
import { ActionDraftSelect } from "./actionDraft";

export function CanonicalActionFields({ action, scene, document, owner, controls, disabled, onChange, draftMode = false }: {
  draftMode?: boolean;
  action: StateAction; scene: SceneDocument; document: ProjectDocument; owner?: string;
  controls: CanonicalControls; disabled: boolean; onChange: (action: StateAction) => void;
}) {
  const logic = scene.machine_logic!;
  const inversion = action.kind.endsWith("set_inversion");
  const targets = ownedObjects(scene, owner, inversion ? "inverted" : "visual_ref")
    .filter(object => inversion ? controls.inversion?.object_kinds.includes(object.kind) : object.kind === "sprite");
  const clips = finiteClips(document, scene, action.object_ref, controls.clips?.maximum_steps ?? 0);
  const modes = action.kind === "scene.set_inversion" ? controls.sceneInversion?.modes : controls.inversion?.modes;
  return <fieldset disabled={disabled}><legend>{inversion ? "Persistent polarity" : "Finite sprite playback"}</legend>
    {action.object_ref !== undefined && <label>Object<ActionDraftSelect aria-label="Clip or inversion object" value={action.object_ref} onChange={event => {
      const object_ref = event.target.value;
      const candidates = finiteClips(document, scene, object_ref, controls.clips?.maximum_steps ?? 0);
      const clip = candidates.find(item => item.animation_id === action.animation_ref) ?? (draftMode ? undefined : candidates[0]);
      onChange({ ...action, object_ref, ...(action.kind === "object.play_clip" && clip ? { animation_ref: clip.animation_id } : {}) });
    }}>
      {!!action.object_ref && !targets.some(object => object.object_id === action.object_ref) && <option value={action.object_ref} disabled>{action.object_ref} (check write ownership)</option>}
      {targets.map(object => <option key={object.object_id} value={object.object_id} disabled={!draftMode && action.kind === "object.play_clip" && !finiteClips(document, scene, object.object_id, controls.clips?.maximum_steps ?? 0).length}>{object.display_name ?? object.object_id}</option>)}
    </ActionDraftSelect></label>}
    {inversion && <label>Polarity<ActionDraftSelect aria-label="Inversion mode" value={action.mode} onChange={event => onChange({ ...action, mode: event.target.value })}>
      {!!action.mode && !modes?.includes(action.mode!) && <option value={action.mode} disabled>{action.mode} (unavailable)</option>}
      {modes?.map(mode => <option key={mode} value={mode}>{mode}</option>)}
    </ActionDraftSelect><small>Persistent inversion; not a timed invert effect.</small></label>}
    {action.kind === "object.play_clip" && <>
      <label>Clip<ActionDraftSelect aria-label="Finite clip" value={action.animation_ref} onChange={event => onChange({ ...action, animation_ref: event.target.value })}>
        {!!action.animation_ref && !clips.some(clip => clip.animation_id === action.animation_ref) && <option value={action.animation_ref} disabled>{action.animation_ref} (incompatible or missing)</option>}
        {clips.map(clip => <option key={clip.animation_id} value={clip.animation_id}>{clip.display_name ?? clip.animation_id}</option>)}
      </ActionDraftSelect></label>
      <label>After playback<ActionDraftSelect aria-label="Clip end policy" value={action.end_policy} onChange={event => onChange({ ...action, end_policy: event.target.value })}>
        {!!action.end_policy && !controls.clips?.end_policies.includes(action.end_policy!) && <option value={action.end_policy} disabled>{action.end_policy} (unavailable)</option>}
        {controls.clips?.end_policies.map(policy => <option key={policy} value={policy}>{policy === "restore" ? "Restore underlying appearance" : policy === "hold_last" ? "Hold last frame" : policy}</option>)}
      </ActionDraftSelect></label>
      <label><input aria-label="Clip completion enabled" type="checkbox" checked={!!action.completion} disabled={!action.completion && (!logic.machines.length || !logic.events.length)} onChange={event => {
        if (event.target.checked) onChange({ ...action, completion: { machine_ref: logic.machines[0]!.machine_id, event_ref: logic.events[0]!.event_id } });
        else { const { completion, ...rest } = action; onChange(rest); }
      }} />Send event on natural completion</label>
      {action.completion && <>
        <label>Machine<ActionDraftSelect aria-label="Clip completion machine" value={action.completion.machine_ref} onChange={event => onChange({ ...action, completion: { ...action.completion!, machine_ref: event.target.value } })}>
          {logic.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
        </ActionDraftSelect></label>
        <label>Event<ActionDraftSelect aria-label="Clip completion event" value={action.completion.event_ref} onChange={event => onChange({ ...action, completion: { ...action.completion!, event_ref: event.target.value } })}>
          {logic.events.map(event => <option key={event.event_id} value={event.event_id}>{event.display_name}</option>)}
        </ActionDraftSelect></label>
      </>}
      <small>Plays once. Cancellation or replacement does not send completion. Appearance write ownership is required.</small>
    </>}
  </fieldset>;
}
