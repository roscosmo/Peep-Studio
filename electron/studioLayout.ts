import { readFile, writeFile, rename, lstat, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type LayoutPoint = { x: number; y: number };
export type LayoutPath = {
  signature: string;
  rails: Array<{ axis: "x" | "y"; value: number }>;
  tokenPositions?: { condition?: number; guards?: number[]; actions?: number[] };
  targetHandle?: "entry-top-left" | "entry-top-right" | "entry-bottom-left" | "entry-bottom-right";
  targetSide?: "left" | "right" | "top" | "bottom";
};
export type LayoutSize = { width: number; height: number };
// Opaque authoring draft, not a runtime schema. The service validates on activation.
export type CheckSketch = { problem?: string; routeId?: string; definitionOnly?: boolean; chart: { flowchart_id: string; display_name: string; root: string; nodes: any[]; variable_writes: any[]; object_writes: any[]; [key: string]: any }; source?: { state: string; input: string }; target?: { state: string; handle: string } };
export type TriggerSketch = { kind: "event" | "time.scene_elapsed" | "time.state_entry_elapsed" | "time.local_schedule"; name: string; machine?: string; configuration: Record<string, unknown>; pending: boolean; problem?: string };
export type ScopeDraft = { value: Record<string, unknown>; problem?: string };
export type MenuDraft = { value: Record<string, unknown> | null; problem?: string };
// A complete authoring attachment awaiting a public runtime binding. It does not
// require a Player or manufacture a machine just to satisfy the runtime schema.
export type MapAttachment = { asset: string; backgrounds: [number, number]; collision: number; objects: number };
export type ObjectCatalog = { types: Record<string, { name: string; artwork: string; base: "player" | "custom" }>; assignments: Record<string, string> };
export type SceneLayout = { objectCatalog?: ObjectCatalog; nodes: Record<string, LayoutPoint>; paths: Record<string, LayoutPath>; frames?: Record<string, LayoutSize>; checks?: Record<string, CheckSketch>; triggers?: Record<string, TriggerSketch>; scopeDraft?: ScopeDraft; sharedDraft?: ScopeDraft; spatialDraft?: ScopeDraft; worldDraft?: ScopeDraft; mapAttachment?: MapAttachment; menuDraft?: MenuDraft };
export type StudioLayout = { version: 1; scenes: Record<string, SceneLayout>; mapNames?: Record<string, string> };
export const STUDIO_LAYOUT_FILE = ".peep-studio-layout.json";
export const emptyStudioLayout = (): StudioLayout => ({ version: 1, scenes: {} });

function object(value: unknown): Record<string, any> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid Studio layout object");
  return value as Record<string, any>;
}
function keys(value: Record<string, any>, allowed: string[]) {
  if (Object.keys(value).some(key => !allowed.includes(key))) throw new Error("Unknown Studio layout field; refusing to discard it");
}
function entries(value: unknown) {
  const result = Object.entries(object(value));
  if (result.length > 20000 || result.some(([key]) => !/^[a-zA-Z0-9_.:-]{1,512}$/.test(key)
    || ["__proto__", "constructor", "prototype"].includes(key))) throw new Error("Invalid Studio layout identifier");
  return result;
}
function coordinate(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > 100000) throw new Error("Invalid Studio layout coordinate");
  return value;
}
function fraction(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0.02 || value > 0.98) throw new Error("Invalid diagram token position");
  return value;
}
export function parseStudioLayout(value: unknown): StudioLayout {
  const root = object(value); keys(root, ["version", "scenes", "mapNames"]);
  if (root.version !== 1) throw new Error("Unsupported Studio layout version; the file has not been changed");
  const mapNames = root.mapNames === undefined ? undefined : Object.fromEntries(entries(root.mapNames).map(([id, name]) => {
    if (typeof name !== "string" || !name.trim() || name.length > 512) throw new Error("Enter a map name between 1 and 512 characters.");
    return [id, name.trim()];
  }));
  const scenes = Object.fromEntries(entries(root.scenes).map(([id, raw]) => {
    const scene = object(raw); keys(scene, ["nodes", "paths", "frames", "checks", "triggers", "scopeDraft", "sharedDraft", "spatialDraft", "worldDraft", "mapAttachment", "menuDraft", "objectCatalog"]);
    let objectCatalog: ObjectCatalog | undefined;
    if (scene.objectCatalog !== undefined) {
      const catalog = object(scene.objectCatalog); keys(catalog, ["types", "assignments"]);
      object(catalog.types); object(catalog.assignments);
      if (JSON.stringify(catalog).length > 262144) throw new Error("Object type catalog is too large");
      for (const raw of Object.values(catalog.types)) {
        const type = object(raw); keys(type, ["name", "artwork", "base"]);
        if (typeof type.name !== "string" || !type.name.trim() || typeof type.artwork !== "string" || !["player", "custom"].includes(type.base)) throw new Error("Invalid object type");
      }
      if (Object.values(catalog.assignments).some(id => typeof id !== "string")) throw new Error("Invalid object type assignment");
      objectCatalog = structuredClone(catalog) as ObjectCatalog;
    }
    let mapAttachment: MapAttachment | undefined;
    if (scene.mapAttachment !== undefined) {
      const map = object(scene.mapAttachment); keys(map, ["asset", "backgrounds", "collision", "objects"]);
      if (typeof map.asset !== "string" || !map.asset.length || map.asset.length > 512
        || !Array.isArray(map.backgrounds) || map.backgrounds.length !== 2
        || ![...map.backgrounds, map.collision, map.objects].every(id => Number.isSafeInteger(id) && id > 0))
        throw new Error("Invalid Scene map attachment");
      mapAttachment = structuredClone(map) as MapAttachment;
    }
    let worldDraft: ScopeDraft | undefined;
    if (scene.worldDraft !== undefined) {
      const draft = object(scene.worldDraft); keys(draft, ["value", "problem"]);
      const value = object(draft.value); keys(value, ["map", "player", "objects", "deleted"]); object(value.map);
      if (value.player !== undefined) object(value.player);
      if (value.deleted !== undefined && (!Array.isArray(value.deleted) || value.deleted.some((id: unknown) => typeof id !== "string"))) throw new Error("Invalid object deletion identities");
      if (value.objects !== undefined) for (const [id, entry] of entries(value.objects)) { const placement = object(entry); if (placement.objectId !== id) throw new Error("Invalid object placement identity"); }
      if (JSON.stringify(value).length > 262144 || (draft.problem !== undefined && (typeof draft.problem !== "string" || draft.problem.length > 16384))) throw new Error("Invalid map setup draft");
      worldDraft = structuredClone(draft) as ScopeDraft;
    }
    let menuDraft: MenuDraft | undefined;
    if (scene.menuDraft !== undefined) {
      const draft = object(scene.menuDraft); keys(draft, ["value", "problem"]);
      if (draft.value !== null) object(draft.value);
      if (JSON.stringify(draft.value).length > 262144 || (draft.problem !== undefined && (typeof draft.problem !== "string" || draft.problem.length > 16384))) throw new Error("Invalid Menu component draft");
      menuDraft = structuredClone(draft) as MenuDraft;
    }
    let spatialDraft: ScopeDraft | undefined;
    if (scene.spatialDraft !== undefined) {
      const draft = object(scene.spatialDraft); keys(draft, ["value", "problem"]);
      const value = object(draft.value); keys(value, ["map_scene", "destinations", "interactables"]);
      if (JSON.stringify(value).length > 262144 || (draft.problem !== undefined && (typeof draft.problem !== "string" || draft.problem.length > 16384))) throw new Error("Invalid Scene component draft");
      spatialDraft = structuredClone(draft) as ScopeDraft;
    }
    let sharedDraft: ScopeDraft | undefined;
    if (scene.sharedDraft !== undefined) {
      const draft = object(scene.sharedDraft); keys(draft, ["value", "problem"]);
      const value = object(draft.value);
      for (const field of ["behaviors", "instances", "bridges"]) if (!Array.isArray(value[field])) throw new Error("Invalid behavior draft");
      if (JSON.stringify(value).length > 262144 || (draft.problem !== undefined && (typeof draft.problem !== "string" || draft.problem.length > 16384))) throw new Error("Invalid behavior draft");
      sharedDraft = structuredClone(draft) as ScopeDraft;
    }
    let scopeDraft: ScopeDraft | undefined;
    if (scene.scopeDraft !== undefined) {
      const draft = object(scene.scopeDraft); keys(draft, ["value", "problem"]);
      object(draft.value);
      const value = draft.value;
      if (value.version !== 1) throw new Error("Unsupported menu draft version");
      for (const name of ["gameplay", "menu"]) {
        const group = object(value[name]);
        for (const member of ["machines", "instances", "objects"]) if (!Array.isArray(group[member]) || group[member].length > 20000
          || group[member].some((id: unknown) => typeof id !== "string" || id.length > 512)) throw new Error("Invalid menu draft membership");
      }
      const mappings = object(value.menu.input_receivers);
      for (const address of [...Object.values(mappings), value.menu.entry_receiver, value.menu.confirm_receiver].filter(address => address !== undefined)) {
        const row = object(address);
        if (typeof row.machine_ref !== "string" || typeof row.event_ref !== "string" || row.machine_ref.length > 512 || row.event_ref.length > 512) throw new Error("Invalid menu draft receiver");
      }
      if (JSON.stringify(draft.value).length > 262144 || (draft.problem !== undefined && (typeof draft.problem !== "string" || draft.problem.length > 16384))) throw new Error("Invalid menu draft");
      scopeDraft = structuredClone(draft) as ScopeDraft;
    }
    const triggers = scene.triggers === undefined ? undefined : Object.fromEntries(entries(scene.triggers).map(([id, rawTrigger]) => {
      const draft = object(rawTrigger); keys(draft, ["kind", "name", "machine", "configuration", "pending", "problem"]);
      if (!["event", "time.scene_elapsed", "time.state_entry_elapsed", "time.local_schedule"].includes(draft.kind)
        || typeof draft.name !== "string" || draft.name.length > 512 || typeof draft.pending !== "boolean"
        || (draft.machine !== undefined && (typeof draft.machine !== "string" || draft.machine.length > 512))
        || (draft.problem !== undefined && (typeof draft.problem !== "string" || draft.problem.length > 16384))) throw new Error("Invalid trigger draft");
      object(draft.configuration);
      if (JSON.stringify(draft.configuration).length > 16384) throw new Error("Trigger configuration is too large");
      return [id, structuredClone(draft) as TriggerSketch];
    }));
    const checks = scene.checks === undefined ? undefined : Object.fromEntries(entries(scene.checks).map(([key, rawCheck]) => {
      const check = object(rawCheck); keys(check, ["chart", "source", "target", "definitionOnly", "routeId", "problem"]);
      if (check.problem !== undefined && (typeof check.problem !== "string" || check.problem.length > 16384)) throw new Error("Invalid draft diagnostic");
      if (check.routeId !== undefined && (typeof check.routeId !== "string" || check.routeId.length > 512)) throw new Error("Invalid action draft route");
      if (check.definitionOnly !== undefined && typeof check.definitionOnly !== "boolean") throw new Error("Invalid flowchart draft kind");
      const chart = object(check.chart);
      if (chart.flowchart_id !== key || typeof chart.display_name !== "string" || typeof chart.root !== "string"
        || !Array.isArray(chart.nodes) || chart.nodes.length > 1024 || !Array.isArray(chart.variable_writes) || !Array.isArray(chart.object_writes)
        || chart.nodes.some((node: any) => !node || typeof node.node_id !== "string" || !["decision", "actions", "return"].includes(node.kind)
          || (node.kind === "actions" && (!Array.isArray(node.actions) || typeof node.next !== "string"))
          || (node.kind === "decision" && (!Array.isArray(node.branches) || typeof node.default !== "string"
            || node.branches.some((branch: any) => !branch || typeof branch.next !== "string" || !branch.when || typeof branch.when !== "object"))))
        || JSON.stringify(chart).length > 262144) throw new Error("Invalid check draft");
      for (const field of ["source", "target"] as const) if (check[field] !== undefined) {
        const endpoint = object(check[field]); keys(endpoint, field === "source" ? ["state", "input"] : ["state", "handle"]);
        if (Object.values(endpoint).some(value => typeof value !== "string" || value.length > 512)
          || typeof endpoint.state !== "string" || typeof endpoint[field === "source" ? "input" : "handle"] !== "string") throw new Error("Invalid check connection");
      }
      return [key, structuredClone(check) as CheckSketch];
    }));
    const frames = scene.frames === undefined ? undefined : Object.fromEntries(entries(scene.frames).map(([key, value]) => {
      if (!key.startsWith("machine:") && !key.startsWith("flowchart:")) throw new Error("Invalid diagram frame identifier");
      const size = object(value); keys(size, ["width", "height"]);
      const width = coordinate(size.width), height = coordinate(size.height);
      if (width <= 0 || height <= 0) throw new Error("Invalid machine frame size");
      return [key, { width, height }];
    }));
    const nodes = Object.fromEntries(entries(scene.nodes).map(([key, rawPoint]) => {
      const p = object(rawPoint); keys(p, ["x", "y"]);
      return [key, { x: coordinate(p.x), y: coordinate(p.y) }];
    }));
    const paths = Object.fromEntries(entries(scene.paths).map(([key, rawPath]) => {
      const p = object(rawPath); keys(p, ["signature", "rails", "tokenPositions", "targetHandle", "targetSide"]);
      if (typeof p.signature !== "string" || p.signature.length > 65536 || !Array.isArray(p.rails) || p.rails.length > 128) throw new Error("Invalid diagram path");
      const rails = p.rails.map((rawRail: unknown) => {
        const rail = object(rawRail); keys(rail, ["axis", "value"]);
        if (rail.axis !== "x" && rail.axis !== "y") throw new Error("Invalid diagram bend axis");
        return { axis: rail.axis as "x" | "y", value: coordinate(rail.value) };
      });
      if (p.targetHandle !== undefined && !["entry-top-left", "entry-top-right", "entry-bottom-left", "entry-bottom-right"].includes(p.targetHandle)) throw new Error("Invalid diagram socket");
      if (p.targetSide !== undefined && !["left", "right", "top", "bottom"].includes(p.targetSide)) throw new Error("Invalid diagram side");
      let tokens: LayoutPath["tokenPositions"];
      if (p.tokenPositions !== undefined) {
        const t = object(p.tokenPositions); keys(t, ["condition", "guards", "actions"]);
        tokens = {};
        if (t.condition !== undefined) tokens.condition = fraction(t.condition);
        for (const name of ["guards", "actions"] as const) if (t[name] !== undefined) {
          if (!Array.isArray(t[name]) || t[name].length > 128) throw new Error("Invalid diagram tokens");
          tokens[name] = t[name].map(fraction);
        }
      }
      return [key, { signature: p.signature, rails, ...(tokens ? { tokenPositions: tokens } : {}),
        ...(p.targetHandle ? { targetHandle: p.targetHandle } : {}), ...(p.targetSide ? { targetSide: p.targetSide } : {}) } as LayoutPath];
    }));
    return [id, { nodes, paths, ...(objectCatalog ? { objectCatalog } : {}), ...(frames ? { frames } : {}), ...(checks ? { checks } : {}), ...(triggers ? { triggers } : {}), ...(scopeDraft ? { scopeDraft } : {}), ...(sharedDraft ? { sharedDraft } : {}), ...(spatialDraft ? { spatialDraft } : {}), ...(worldDraft ? { worldDraft } : {}), ...(mapAttachment ? { mapAttachment } : {}), ...(menuDraft ? { menuDraft } : {}) }];
  }));
  return { version: 1, scenes, ...(mapNames ? { mapNames } : {}) };
}

export function withMapName(layout: StudioLayout, assetId: string, name: unknown): StudioLayout {
  return parseStudioLayout({ ...layout, mapNames: { ...layout.mapNames, [assetId]: name } });
}

export async function readStudioLayout(root: string): Promise<StudioLayout> {
  const file = path.join(root, STUDIO_LAYOUT_FILE);
  try {
    const info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink() || info.size > 4 * 1024 * 1024) throw new Error("Invalid Studio layout file");
    return parseStudioLayout(JSON.parse(await readFile(file, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyStudioLayout();
    throw error;
  }
}
export async function writeStudioLayout(root: string, layout: StudioLayout): Promise<void> {
  const text = JSON.stringify(parseStudioLayout(layout), null, 2) + "\n";
  if (Buffer.byteLength(text) > 4 * 1024 * 1024) throw new Error("Studio layout is too large to save");
  const file = path.join(root, STUDIO_LAYOUT_FILE);
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, text, { encoding: "utf8", flag: "wx" });
    await rename(temporary, file);
  } finally {
    await unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; });
  }
}
