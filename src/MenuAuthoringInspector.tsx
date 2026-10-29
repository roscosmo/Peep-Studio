import type { ExecutionScopes, SceneDocument } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { useAutomaticEditor } from "./useAutomaticEditor";
import { ExecutionScopesEditor } from "./ExecutionScopesEditor";
import { emptyMenuSetup } from "./menuAuthoring";

export function MenuAuthoringInspector({ scene, layout, disabled, saveContext, onSave, onDirty, onInspect }: {
  scene: SceneDocument; layout: SceneLayout; disabled: boolean; saveContext: AutomaticEditorContext;
  onSave: (layout: SceneLayout) => Promise<AutomaticSaveResult>; onDirty: (dirty: boolean) => void;
  onInspect: (machine: string) => void;
}) {
  const source = (layout.scopeDraft?.value as ExecutionScopes | undefined) ?? scene.machine_logic?.execution_scopes;
  const { value, edit, error, retry } = useAutomaticEditor(source, async next => {
    if (!next) return { ok: false, error: "Menu setup is missing." };
    return onSave({ ...layout, scopeDraft: { value: next } });
  }, saveContext, onDirty);
  return <section className="inspector-section">
    {value ? <ExecutionScopesEditor scene={scene} value={value} disabled={disabled} onChange={edit} onInspect={onInspect} />
      : <button type="button" className="button secondary" disabled={disabled} onClick={() => edit(emptyMenuSetup())}>Create gameplay/menu grouping</button>}
    {layout.scopeDraft && <p role="status">{layout.scopeDraft.problem ?? "Menu setup is unfinished. Assign its members and connections; your work is saved as a draft."}</p>}
    {error && <p role="alert">Edit not stored: {error} <button onClick={retry}>Retry saving edit</button></p>}
  </section>;
}
