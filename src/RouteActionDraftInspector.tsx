import { useEffect, useState } from "react";
import { FlowchartActions } from "./FlowchartFields";
import type { CanonicalControls } from "./canonicalEditing";
import type { StateAction, SceneDocument, ProjectDocument, ObjectEffectsCapability } from "./types";

export function RouteActionDraftInspector({ actions: saved, scene, document, ownerId, kinds, controls, effects, disabled, onSave, onApply, onDiscard, onDirty }: {
  actions: StateAction[]; scene: SceneDocument; document: ProjectDocument; ownerId: string;
  kinds: string[]; controls: CanonicalControls; disabled: boolean;
  effects?: ObjectEffectsCapability;
  onSave: (actions: StateAction[]) => Promise<boolean>; onApply: () => Promise<boolean>;
  onDiscard: () => Promise<boolean>; onDirty: (dirty: boolean) => void;
}) {
  const [actions, setActions] = useState(saved);
  const dirty = JSON.stringify(actions) !== JSON.stringify(saved);
  useEffect(() => { setActions(saved); }, [saved]);
  useEffect(() => { onDirty(dirty); return () => onDirty(false); }, [dirty, onDirty]);
  return <section className="inspector-section"><h3>Transition actions</h3>
    <p>Draft — preview still uses the applied transition. Write ownership remains with its machine.</p>
    <FlowchartActions actions={actions} scene={scene} document={document} ownerId={ownerId}
      kinds={kinds} controls={controls} effects={effects} effectOwner={ownerId} disabled={disabled} limit={8} onChange={setActions} />
    <button disabled={disabled || !dirty} onClick={() => void onSave(actions)}>Save action edits</button>
    <button disabled={disabled || dirty} onClick={() => void onApply()}>Apply to runtime</button>
    <button disabled={disabled} onClick={() => void onDiscard()}>Discard draft</button>
  </section>;
}
