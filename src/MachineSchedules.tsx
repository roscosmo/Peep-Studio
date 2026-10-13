import { Plus } from "lucide-react";
import type { EventBinding, SceneMachineLogic } from "./types";
import type { MachineFeatureControls } from "./machineFeatures";

const names: Record<string, string> = { daily: "Daily", today_offset: "Today plus days", next_occurrence: "Next occurrence", next_weekday: "Next weekday", weekly: "Selected weekdays" };
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function MachineSchedules({ bindings, logic, features, disabled, onChange }: {
  bindings: EventBinding[]; logic: SceneMachineLogic; features: MachineFeatureControls; disabled: boolean;
  onChange: (bindings: EventBinding[], logic: SceneMachineLogic) => void;
}) {
  const update = (index: number, binding: EventBinding) => onChange(bindings.map((item, i) => i === index ? binding : item), logic);
  const add = (eventType: string) => {
    const id = `schedule_${crypto.randomUUID().replaceAll("-", "")}`;
    const calendar = eventType === "time.local_schedule";
    onChange([...bindings, { binding_id: id, event_type: eventType, configuration: calendar
      ? { mode: features.calendar!.modes[0], time_of_day_seconds: 46800 }
      : { delay_ms: 1000, ...(features.relative!.modes.includes("one_shot") ? { mode: "one_shot" } : {}) } }],
      { ...logic, timer_receivers: { ...logic.timer_receivers, [id]: logic.machines[0]!.machine_id } });
  };
  return <div className="machine-schedules">{bindings.map((binding, index) => {
    const config = binding.configuration;
    const calendar = binding.event_type === "time.local_schedule";
    const editable = calendar ? !!features.calendar : !!features.relative;
    const set = (change: EventBinding["configuration"]) => update(index, { ...binding, configuration: { ...config, ...change } });
    const seconds = Number(config.time_of_day_seconds ?? 0);
    const clock = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(value => String(value).padStart(2, "0")).join(":");
    return <fieldset key={binding.binding_id} disabled={disabled || !editable}><legend>{calendar ? "Calendar" : binding.event_type === "time.state_entry_elapsed" ? "State-entry timer" : "Scene timer"} {index + 1}</legend>
      <label className="select-field">Recipient<select aria-label={`Schedule ${index + 1} recipient`} value={logic.timer_receivers[binding.binding_id] ?? ""} onChange={event => onChange(bindings, { ...logic, timer_receivers: { ...logic.timer_receivers, [binding.binding_id]: event.target.value || null } })}>
        {binding.event_type === "time.scene_elapsed" && <option value="">Scene handler</option>}{calendar && !logic.timer_receivers[binding.binding_id] && <option value="" disabled>Choose machine</option>}
        {logic.machines.map(machine => <option key={machine.machine_id} value={machine.machine_id}>{machine.display_name}</option>)}
      </select></label>
      {calendar ? <>
        <label className="select-field">Schedule<select aria-label={`Schedule ${index + 1} mode`} value={String(config.mode)} onChange={event => {
          const mode = event.target.value;
          update(index, { ...binding, configuration: { ...Object.fromEntries(Object.entries(config).filter(([key]) => !["day_offset", "weekday", "weekdays"].includes(key))), mode, time_of_day_seconds: seconds,
            ...(mode === "today_offset" ? { day_offset: 0 } : mode === "next_weekday" ? { weekday: 1 } : mode === "weekly" ? { weekdays: [1] } : {}) } });
        }}>{(features.calendar?.modes ?? [String(config.mode)]).map(mode => <option key={mode} value={mode}>{names[mode] ?? mode}</option>)}</select></label>
        <label>Local time<input aria-label={`Schedule ${index + 1} time`} type="time" step={1} value={clock} onChange={event => { if (event.target.value) { const [h = 0, m = 0, s = 0] = event.target.value.split(":").map(Number); set({ time_of_day_seconds: h * 3600 + m * 60 + s }); } }} /></label>
        {config.mode === "today_offset" && <label>Days from today<input type="number" step={1} min={features.calendar?.day_offset.minimum} max={features.calendar?.day_offset.maximum} value={Number(config.day_offset ?? 0)} onChange={event => set({ day_offset: Number(event.target.value) })} /></label>}
        {config.mode === "next_weekday" && <label>Weekday<select value={Number(config.weekday)} onChange={event => set({ weekday: Number(event.target.value) })}>{days.map((day, i) => <option key={day} value={i + 1}>{day}</option>)}</select></label>}
        {config.mode === "weekly" && <div>{days.map((day, i) => { const selected = config.weekdays as number[]; return <label key={day}><input type="checkbox" checked={selected.includes(i + 1)} disabled={selected.length === 1 && selected.includes(i + 1)} onChange={event => set({ weekdays: event.target.checked ? [...selected, i + 1] : selected.filter(value => value !== i + 1) })} />{day}</label>; })}</div>}
      </> : <>
        <label>Timer lifetime<select aria-label={`Schedule ${index + 1} lifetime`} value={binding.event_type} onChange={event => {
          const { start_policy, ...configuration } = config;
          update(index, { ...binding, event_type: event.target.value, configuration: event.target.value === "time.scene_elapsed" ? { ...configuration, start_policy: "scene_entry" } : configuration });
        }}><option value="time.scene_elapsed">Scene</option><option value="time.state_entry_elapsed" disabled={!logic.timer_receivers[binding.binding_id]}>Receiving state</option></select></label>
        <label>Interval (ms)<input aria-label={`Schedule ${index + 1} interval`} type="number" step={1} min={features.randomDelay?.minimum_ms ?? 10} max={features.randomDelay?.maximum_ms ?? 86400000} value={config.delay_ms} onChange={event => set({ delay_ms: Number(event.target.value) })} /></label>
        {(features.randomDelay || config.delay_max_ms !== undefined) && <fieldset disabled={!features.randomDelay}><legend>Random one-shot delay</legend>
          <label><input aria-label={`Schedule ${index + 1} random delay`} type="checkbox" checked={config.delay_max_ms !== undefined} disabled={config.mode === "periodic"} onChange={event => {
            if (event.target.checked) set({ delay_max_ms: config.delay_ms });
            else { const { delay_max_ms, ...configuration } = config; update(index, { ...binding, configuration }); }
          }} />Use inclusive minimum / maximum</label>
          {config.delay_max_ms !== undefined && <label>Maximum delay (ms)<input aria-label={`Schedule ${index + 1} maximum delay`} type="number" step={1}
            min={Math.max(Number(config.delay_ms), features.randomDelay?.minimum_ms ?? 0)} max={features.randomDelay?.maximum_ms}
            value={Number(config.delay_max_ms)} onChange={event => set({ delay_max_ms: Number(event.target.value) })} /></label>}
          <small>The interval above is the minimum. The backend samples once when armed; periodic random timers are not supported.</small>
        </fieldset>}
        <label>Recurrence<select aria-label={`Schedule ${index + 1} recurrence`} value={String(config.mode ?? "one_shot")} onChange={event => set({ mode: event.target.value })}>{(features.relative?.modes ?? [String(config.mode ?? "one_shot")]).map(mode => <option key={mode} value={mode} disabled={mode === "periodic" && config.delay_max_ms !== undefined}>{mode === "periodic" ? "Periodic" : "One shot"}</option>)}</select></label>
        {binding.event_type === "time.scene_elapsed" && <label>Start<select value={config.start_policy ?? "scene_entry"} onChange={event => set({ start_policy: event.target.value })}><option value="scene_entry">On scene entry</option><option value="action">By action</option></select></label>}
      </>}
    </fieldset>;
  })}
    {[["time.scene_elapsed", "Scene timer", features.relative], ["time.state_entry_elapsed", "State-entry timer", features.relative], ["time.local_schedule", "Calendar", features.calendar]].map(([type, label, capability]) => capability && typeof capability !== "string" && <button key={String(type)} className="button secondary" disabled={disabled || !logic.machines.length || bindings.length >= capability.maximum_combined_timers} onClick={() => add(String(type))}><Plus size={14} />{String(label)}</button>)}
  </div>;
}
