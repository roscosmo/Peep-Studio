import type { TriggerSketch } from "../electron/studioLayout";
import type { SceneDocument } from "./types";
import type { MachineFeatureControls } from "./machineFeatures";
import { useAutomaticEditor } from "./useAutomaticEditor";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { triggerNames } from "./triggerSketch";

export function TriggerSketchInspector({ draft, scene, features, context, onSave, onDirty, onRemove }: {
  draft: TriggerSketch; scene: SceneDocument; features: MachineFeatureControls; context: AutomaticEditorContext;
  onSave: (draft: TriggerSketch) => Promise<AutomaticSaveResult>; onDirty: (dirty: boolean) => void;
  onRemove?: () => void;
}) {
  const { value, edit, error } = useAutomaticEditor(draft, onSave, context, onDirty);
  const change = (patch: Partial<TriggerSketch>) => edit({ ...value, ...patch, pending: true, problem: undefined });
  const config = value.configuration;
  const set = (key: string, entry: unknown) => change({ configuration: { ...config, [key]: entry } });
  const calendar = value.kind === "time.local_schedule";
  const modes = calendar ? features.calendar?.modes : features.relative?.modes;
  const seconds = config.time_of_day_seconds;
  const clock = typeof seconds === "number" ? [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, "0")).join(":") : "";
  return <section className="inspector-section"><h3>{triggerNames[value.kind]}</h3>
    <label>Name<input value={value.name} maxLength={96} onChange={event => change({ name: event.target.value })} /></label>
    {value.kind !== "event" && <>
      <label>Receiving machine<select value={value.machine ?? ""} onChange={event => change({ machine: event.target.value })}><option value="">Choose machine…</option>
        {scene.machine_logic?.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
      </select></label>
      <label>{calendar ? "Schedule" : "Recurrence"}<select value={String(config.mode ?? "")} onChange={event => change({ configuration: Object.fromEntries([...Object.entries(config).filter(([key]) => !["mode", "day_offset", "weekday", "weekdays"].includes(key)), ["mode", event.target.value]]) })}>
        <option value="">Choose…</option>{modes?.map(mode => <option key={mode} value={mode}>{mode.replaceAll("_", " ")}</option>)}
      </select></label>
      {calendar ? <label>Local time<input type="time" step={1} value={clock} onChange={event => { const parts = event.target.value.split(":").map(Number); set("time_of_day_seconds", event.target.value ? parts[0] * 3600 + parts[1] * 60 + (parts[2] ?? 0) : undefined); }} /></label>
        : <label>Duration (ms)<input type="number" value={String(config.delay_ms ?? "")} onChange={event => set("delay_ms", event.target.value === "" ? undefined : Number(event.target.value))} /></label>}
      {calendar && config.mode === "today_offset" && <label>Days from today<input type="number" value={String(config.day_offset ?? "")} onChange={event => set("day_offset", event.target.value === "" ? undefined : Number(event.target.value))} /></label>}
      {calendar && ["next_weekday", "weekly"].includes(String(config.mode)) && <div>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => <label key={day}><input type={config.mode === "weekly" ? "checkbox" : "radio"} checked={config.mode === "weekly" ? ((config.weekdays as number[]) ?? []).includes(i + 1) : config.weekday === i + 1} onChange={event => set(config.mode === "weekly" ? "weekdays" : "weekday", config.mode === "weekly" ? event.target.checked ? [...((config.weekdays as number[]) ?? []), i + 1] : ((config.weekdays as number[]) ?? []).filter(n => n !== i + 1) : i + 1)} />{day}</label>)}</div>}
      {value.kind === "time.scene_elapsed" && <label>Start<select value={String(config.start_policy ?? "")} onChange={event => set("start_policy", event.target.value)}><option value="">Choose…</option><option value="scene_entry">On Scene entry</option><option value="action">By action</option></select></label>}
    </>}
    <p>{value.pending ? value.problem ?? "Incomplete configuration is saved with the project." : "Available in trigger and action selectors. No connections are added automatically."}</p>
    {error && <p role="alert">Edit not stored: {error}</p>}
    {onRemove && <button type="button" disabled={!context.ready} onClick={onRemove}>Delete unconfigured trigger</button>}
  </section>;
}
