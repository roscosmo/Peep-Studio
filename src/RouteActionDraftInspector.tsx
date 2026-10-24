import { useAutomaticEditor } from "./useAutomaticEditor";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { FlowchartActions } from "./FlowchartFields";
import type { CanonicalControls } from "./canonicalEditing";
import type { StateAction, SceneDocument, ProjectDocument, ObjectEffectsCapability } from "./types";

export function RouteActionDraftInspector({ actions: saved, scene, document, ownerId, kinds, controls, effects, disabled, saveContext, onSave, onDirty }: {
  actions: StateAction[]; scene: SceneDocument; document: ProjectDocument; ownerId: string;
  kinds: string[]; controls: CanonicalControls; disabled: boolean;
  effects?: ObjectEffectsCapability;
  saveContext: AutomaticEditorContext;
  onSave: (actions: StateAction[]) => Promise<AutomaticSaveResult>;
  onDirty: (dirty: boolean) => void;
}) {
  const { value: actions, edit: setActions, error, retry } = useAutomaticEditor(saved, onSave, saveContext, onDirty);
  return <section className="inspector-section"><h3>Transition actions</h3>
    <p>Edits update automatically. Incomplete actions are kept; Run reports what needs attention.</p>
    <FlowchartActions draftMode actions={actions} scene={scene} document={document} ownerId={ownerId}
      kinds={kinds} controls={controls} effects={effects} effectOwner={ownerId} disabled={disabled} limit={8} onChange={setActions} />
    {error && <p role="alert">Edit not stored: {error} Your current fields are retained here. <button onClick={retry}>Retry saving edit</button></p>}
  </section>;
}
