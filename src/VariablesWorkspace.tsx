import { Box, Variable } from "lucide-react";
import { ScopedVariableEditor } from "./ScopedVariableEditor";
import type { PreviewSnapshot, SceneDocument, ScopedVariablesCapability, StateVariable } from "./types";

export function VariablesWorkspace({ scenes, packageVariables, variableModel, capability, preview, disabled, onEnable, onApply }: {
  scenes: SceneDocument[];
  packageVariables: StateVariable[];
  variableModel?: string;
  capability?: ScopedVariablesCapability;
  preview: PreviewSnapshot | null;
  disabled: boolean;
  onEnable: () => Promise<boolean>;
  onApply: (commands: Array<Record<string, unknown>>) => Promise<boolean>;
}) {
  const enabled = capability !== undefined && variableModel === capability.model;
  const deviceSupported = capability?.runtime === true && capability.export === true;
  if (!enabled) return <section className="variables-workspace-pane">
    <div className="variables-workspace-empty">
      <Variable size={42} aria-hidden="true" />
      <strong>Project variables</strong>
      <span>Keep values across scenes or reset them whenever a scene opens.</span>
      <button className="button primary" type="button" disabled={disabled || capability === undefined
        || scenes.length === 0 || scenes.some(scene => scene.schema_version !== 2)} onClick={() => void onEnable()}>
        Enable variables
      </button>
      <small>{deviceSupported ? "Supported by the selected device profile." : "Available for host preview; the selected device profile cannot export variables."}</small>
    </div>
  </section>;

  const limit = capability.maximum_combined_variables_per_scene;
  const maxSceneCount = Math.max(0, ...scenes.map(scene => scene.variables?.length ?? 0));
  return <section className="variables-workspace-pane">
    <header className="variables-workspace-header">
      <div><Variable size={24} aria-hidden="true" /><span><strong>Variables</strong><small>Values used by conditions and effects</small></span></div>
      <span className="variables-host-status">{deviceSupported ? "Device supported" : "Preview only"}</span>
    </header>
    <div className="variables-workspace-scroll">
      <section className="variables-scope-section project-values">
        <div className="variables-scope-heading"><Box size={18} /><span><strong>Across scenes</strong><small>Kept while moving through the project</small></span>
          <code>{packageVariables.length}</code></div>
        <ScopedVariableEditor scope="package" variables={packageVariables}
          combinedCount={packageVariables.length + maxSceneCount} limit={limit} disabled={disabled} onApply={onApply} />
        {preview && Object.keys(preview.package_variables ?? {}).length > 0 && <LiveValues title="Current emulator values" values={preview.package_variables ?? {}} />}
      </section>
      {scenes.map(scene => {
        const variables = scene.variables ?? [];
        const active = preview?.scene.scene_id === scene.scene_id;
        return <section className="variables-scope-section" key={scene.scene_id}>
          <div className="variables-scope-heading"><Variable size={18} /><span><strong>{scene.display_name}</strong><small>Reset whenever this scene opens fresh</small></span>
            <code>{variables.length}</code></div>
          <ScopedVariableEditor scope="scene" sceneId={scene.scene_id} variables={variables}
            combinedCount={variables.length + packageVariables.length} limit={limit} disabled={disabled} onApply={onApply} />
          {active && Object.keys(preview.variables).length > 0 && <LiveValues title="Current emulator values" values={preview.variables} />}
        </section>;
      })}
    </div>
  </section>;
}

function LiveValues({ title, values }: { title: string; values: Record<string, number | boolean> }) {
  return <div className="variables-live-values"><strong>{title}</strong>
    <dl>{Object.entries(values).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{String(value)}</dd></div>)}</dl>
  </div>;
}
