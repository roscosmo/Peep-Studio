import { Children, isValidElement, type SelectHTMLAttributes } from "react";
import type { StateAction } from "./types";

// Editor drafts only: no target is inferred from whatever happens to exist first.
export function newActionDraft(kind: string): StateAction | undefined {
  switch (kind) {
    case "world.set": case "world.add": case "world.min": case "world.max": return { kind, reference_ref: "", value: 0 };
    case "world.copy": case "world.subtract": return { kind, reference_ref: "", source_ref: "" };
    case "facing.set": return { kind, reference_ref: "", direction: "" };
    case "destination.move": return { kind, destination_ref: "" };
    case "interact_ahead": return { kind, entity_ref: "", facing_ref: "" };
    case "menu.open": return { kind, menu_ref: "" };
    case "menu.close": return { kind };
    case "set_variable": return { kind, variable_scope: "scene", variable_ref: "", operation: "assign", value: 0 };
    case "play_sfx": return { kind, cue_ref: "" };
    case "run_flowchart": return { kind, flowchart_ref: "" };
    case "send_event": return { kind, machine_ref: "", event_ref: "" };
    case "emit_output": return { kind, event_ref: "" };
    case "start_timer": case "restart_timer": case "cancel_timer": return { kind, timer_ref: "" };
    case "object.set_visibility": return { kind, object_ref: "", visible: true };
    case "object.set_position": return { kind, object_ref: "", x: 0, y: 0 };
    case "object.move_by": return { kind, object_ref: "", dx: 0, dy: 0 };
    case "object.select_visual": return { kind, object_ref: "", visual_ref: "" };
    case "object.set_frame": return { kind, object_ref: "", frame_ref: "" };
    case "object.clear_frame": case "object.cancel_clip": return { kind, object_ref: "" };
    case "object.play_clip": return { kind, object_ref: "", animation_ref: "", end_policy: "" };
    case "object.set_inversion": return { kind, object_ref: "", mode: "" };
    case "scene.set_inversion": return { kind, mode: "" };
    case "object.play_effect": return { kind, object_ref: "", effect: "", duration_ms: 200, step_ms: 50, amplitude: 0 };
    default: return undefined;
  }
}

// Only missing draft choices, not a second semantic validator. PeepOS validates
// references, ownership, numeric limits and runtime compatibility on application.
export function actionDraftIssue(action: StateAction): string | undefined {
  if (action.kind === "menu.open" && action.menu_ref === undefined) return undefined; // Legacy scoped Menu action.
  if (action.kind === "send_event" && action.machine_ref && action.instance_ref) return "Choose one recipient: a machine or an instance.";
  if (action.kind === "menu.close" && action.disposition !== "confirm" && action.disposition !== "cancel") return "Choose Confirm or Cancel for Close menu.";
  if (action.kind === "studio.unconfigured") return "Choose a type for this ? action.";
  const fields = newActionDraft(action.kind);
  if (!fields) return undefined;
  const missing = Object.entries(fields).filter(([key, value]) => value === "" && !action[key as keyof StateAction]
    && !(key === "visual_ref" && action.animation_ref) && !(key === "machine_ref" && action.instance_ref)).map(([key]) => ({
      menu_ref: "Menu component", variable_ref: "variable", cue_ref: "sound cue", timer_ref: "timer", object_ref: "object", flowchart_ref: "flowchart",
      machine_ref: "receiving machine", event_ref: "event", visual_ref: "appearance", frame_ref: "frame",
      animation_ref: "clip", end_policy: "playback end policy", mode: "polarity", effect: "effect",
      reference_ref: "property binding", source_ref: "source property", direction: "direction", destination_ref: "checked destination", entity_ref: "actor", facing_ref: "facing binding",
    }[key] ?? key));
  return missing.length ? `Choose ${missing.join(", ")}. Create missing targets using their existing authoring tools, then select them here.` : undefined;
}

export function ActionDraftSelect({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const hasValue = Children.toArray(children).some(child => isValidElement<{ value?: unknown }>(child) && child.props.value === props.value);
  return <select {...props}>{!hasValue && <option value={props.value as string ?? ""} disabled>Choose {props["aria-label"] ?? "target"}…</option>}{children}</select>;
}
