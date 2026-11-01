import type { SceneDocument } from "./types";
import { spatialDescription } from "./spatialAuthoring";
/** Presentation only; never evaluate or rewrite authored logic. */
const name = (value: unknown) => typeof value === "string" ? value.replaceAll("_", " ") : value === undefined ? "(unset)" : String(value);
export function describeWorldAction(action: { kind: string; [key: string]: unknown }): string | null {
  if (action.kind === "menu.open") return action.menu_ref ? `Open ${name(action.menu_ref).replace(/^./, c => c.toUpperCase())}` : "Open menu";
  if (action.kind === "menu.close") return action.disposition === "confirm" ? "Confirm selection and close menu" : "Cancel selection and close menu";
  if (!action.kind.startsWith("world.") && !action.kind.startsWith("property.")) return null;
  if (action.kind.endsWith(".compare")) return null;
  const target = name(action.reference_ref ?? action.property_ref), source = name(action.source_ref);
  switch (action.kind.split(".")[1]) {
    case "set": return `Set ${target} to ${String(action.value)}`;
    case "copy": return `Copy ${source} → ${target}`;
    case "add": return typeof action.value === "number" && action.value < 0 ? `Subtract ${-action.value} from ${target}` : `Add ${String(action.value)} to ${target}`;
    case "subtract": return `Subtract ${source} from ${target}`;
    case "min": return `Keep ${target} at most ${String(action.value)}`;
    case "max": return `Keep ${target} at least ${String(action.value)}`;
    default: return `${action.kind} · ${target}`;
  }
}
export function describeWorldCheck(check: Record<string, unknown>, scene?: SceneDocument): string | null {
  if (scene) { const spatial = spatialDescription(scene, check); if (spatial) return spatial; }
  if (check.kind === "adjacency.compare") return `Self beside Target (${name(check.query_ref)}): ${typeof check.value === "boolean" && ["eq", "ne"].includes(String(check.operator)) ? (check.operator === "eq" ? check.value : !check.value) ? "yes" : "no" : "unsupported comparison"}`;
  const op = ({ eq: "equals", ne: "does not equal", lt: "is less than", le: "is at most", gt: "is greater than", ge: "is at least" } as Record<string, string>)[String(check.operator)] ?? String(check.operator);
  if (check.kind === "collision.compare") return `Collision query ${name(check.query_ref)}: ${check.operator === "eq" && typeof check.value === "boolean" ? check.value ? "blocked" : "clear" : `blocked ${op} ${check.value}`}`;
  if (check.kind === "world.compare" || check.kind === "property.compare") return `${name(check.reference_ref ?? check.property_ref)} ${op} ${check.value}`;
  return null;
}
