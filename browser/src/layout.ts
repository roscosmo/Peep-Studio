import {
  controllerRoutes,
  cardHeight,
  cardRoutes,
  STATE_WIDTH,
  isStatePort,
  type StatePort,
} from "./stateConnections";
import type { DocumentResult, Scene, Point } from "./model";

export type Layout = {
  version: 1;
  scenes: Record<
    string,
    {
      machines: Record<string, Point>;
      states: Record<string, Point>;
      flows?: Record<string, Point>;
      entries?: Record<string, Point>;
      exposed?: Record<string, string[]>;
      connections?: Record<string, { target: string; port: StatePort }>;
    }
  >;
};
export const emptyLayout = (): Layout => ({ version: 1, scenes: {} });
export function readLayout(value: unknown): Layout {
  const source = value as Layout;
  if (
    !source ||
    source.version !== 1 ||
    !source.scenes ||
    typeof source.scenes !== "object" ||
    Array.isArray(source.scenes)
  )
    throw Error("Unsupported Studio layout file.");
  const scenes: Layout["scenes"] = {};
  for (const [id, scene] of Object.entries(source.scenes)) {
    if (!/^[a-z][a-z0-9_.-]{0,63}$/.test(id) || id === "__proto__")
      throw Error("Invalid layout Scene.");
    const copy: {
      machines: Record<string, Point>;
      states: Record<string, Point>;
      flows?: Record<string, Point>;
      entries?: Record<string, Point>;
      exposed?: Record<string, string[]>;
      connections?: Record<string, { target: string; port: StatePort }>;
    } = { machines: {}, states: {} };
    for (const kind of ["machines", "states", "flows", "entries"] as const) {
      if ((kind === "flows" || kind === "entries") && !scene[kind]) continue;
      if (kind === "flows" || kind === "entries") copy[kind] = {};
      const entries = scene?.[kind];
      if (!entries || typeof entries !== "object" || Array.isArray(entries))
        throw Error("Invalid layout positions.");
      for (const [key, p] of Object.entries(entries)) {
        if (
          !/^[a-z][a-z0-9_.-]{0,63}$/.test(key) ||
          key === "__proto__" ||
          !p ||
          !Number.isFinite(p.x) ||
          !Number.isFinite(p.y) ||
          Math.abs(p.x) > 1e7 ||
          Math.abs(p.y) > 1e7
        )
          throw Error("Invalid layout position.");
        copy[kind]![key] = { x: p.x, y: p.y };
      }
    }
    if (scene.connections !== undefined) {
      if (
        !scene.connections ||
        typeof scene.connections !== "object" ||
        Array.isArray(scene.connections)
      )
        throw Error("Invalid connection layout.");
      copy.connections = {};
      for (const [key, value] of Object.entries(scene.connections)) {
        if (
          !/^(?:entry:[a-z][a-z0-9_.-]{0,63}|route:[a-z][a-z0-9_.-]{0,63}:[a-z][a-z0-9_.-]{0,63})$/.test(
            key,
          ) ||
          !value ||
          typeof value.target !== "string" ||
          !/^[a-z][a-z0-9_.-]{0,63}$/.test(value.target) ||
          value.target === "__proto__" ||
          !isStatePort(value.port)
        )
          throw Error("Invalid connection layout.");
        copy.connections[key] = { target: value.target, port: value.port };
      }
    }
    if (scene.exposed !== undefined) {
      if (
        !scene.exposed ||
        typeof scene.exposed !== "object" ||
        Array.isArray(scene.exposed)
      )
        throw Error("Invalid exposed controls.");
      copy.exposed = {};
      for (const [state, items] of Object.entries(scene.exposed)) {
        if (
          !/^[a-z][a-z0-9_.-]{0,63}$/.test(state) ||
          !Array.isArray(items) ||
          !items.every((v) =>
            /^(BUTTON_[ABLR]|BUTTON_START|JOY_(UP|DOWN|LEFT|RIGHT)):(press|release)$/.test(
              v,
            ),
          )
        )
          throw Error("Invalid exposed controls.");
        copy.exposed[state] = [...new Set(items)];
      }
    }
    scenes[id] = copy;
  }
  return { version: 1, scenes };
}
export function statePositions(
  document: DocumentResult,
  scene: Scene,
  layout: Layout,
) {
  const stored =
    document.document.project.editor?.state_graph?.scenes?.[scene.scene_id]
      ?.nodes ?? {};
  const positions: Record<string, Point> = {};
  scene.machine_logic.machines.forEach((m, index) => {
    const base = scene.machine_logic.layout?.[m.machine_id] ?? {
      x: 80 + index * 700,
      y: 80,
    };
    m.states.forEach((id, i) => {
      positions[id] = layout.scenes[scene.scene_id]?.states[id] ??
        stored[id] ?? {
          x: base.x + 200 + (i % 2) * 300,
          y: base.y + 100 + Math.floor(i / 2) * 380,
        };
    });
  });
  return positions;
}
export function machineFrame(
  document: DocumentResult,
  scene: Scene,
  layout: Layout,
  id: string,
) {
  const machine = scene.machine_logic.machines.find(
    (m) => m.machine_id === id,
  )!;
  const positions = statePositions(document, scene, layout);
  const legacy = scene.machine_logic.layout?.[id] ?? {
    x: 80 + scene.machine_logic.machines.indexOf(machine) * 700,
    y: 80,
  };
  const base =
    layout.scenes[scene.scene_id]?.machines[id] ??
    (machine.states.length
      ? {
          x: Math.min(...machine.states.map((s) => positions[s].x)) - 200,
          y: Math.min(...machine.states.map((s) => positions[s].y)) - 100,
        }
      : legacy);
  const entry = layout.scenes[scene.scene_id]?.entries?.[id];
  const x = Math.min(
    entry ? entry.x - 25 : base.x,
    base.x,
    ...machine.states.map((s) => positions[s].x - 35),
  );
  const y = Math.min(
    entry ? entry.y - 60 : base.y,
    base.y,
    ...machine.states.map((s) => positions[s].y - 90),
  );
  const right = Math.max(
    x + 610,
    entry ? entry.x + 145 : x,
    ...machine.states.map((s) => positions[s].x + STATE_WIDTH + 50),
  );
  const bottom = Math.max(
    y + 350,
    entry ? entry.y + 65 : y,
    ...machine.states.map(
      (s) =>
        positions[s].y +
        cardHeight(
          controllerRoutes(
            cardRoutes(scene, s),
            layout.scenes[scene.scene_id]?.exposed?.[s],
          ),
        ) +
        50,
    ),
  );
  return { x, y, width: right - x, height: bottom - y };
}
export function placeMachine(
  layout: Layout,
  sceneId: string,
  id: string,
  point: Point,
): Layout {
  const copy = structuredClone(layout);
  copy.scenes[sceneId] ??= { machines: {}, states: {} };
  copy.scenes[sceneId].machines[id] = {
    x: Math.round(point.x),
    y: Math.round(point.y),
  };
  return copy;
}
export function moveItem(
  layout: Layout,
  document: DocumentResult,
  scene: Scene,
  kind: "state" | "machine" | "flow" | "entry",
  id: string,
  point: Point,
): Layout {
  const copy = structuredClone(layout);
  copy.scenes[scene.scene_id] ??= { machines: {}, states: {} };
  const result = copy.scenes[scene.scene_id];
  const next = { x: Math.round(point.x), y: Math.round(point.y) };
  if (kind === "entry") (result.entries ??= {})[id] = next;
  else if (kind === "flow") (result.flows ??= {})[id] = next;
  else if (kind === "state") result.states[id] = next;
  else {
    const frame = machineFrame(document, scene, layout, id),
      positions = statePositions(document, scene, layout);
    result.machines[id] = next;
    if (result.entries?.[id])
      result.entries[id] = {
        x: result.entries[id].x + next.x - frame.x,
        y: result.entries[id].y + next.y - frame.y,
      };
    for (const state of scene.machine_logic.machines.find(
      (m) => m.machine_id === id,
    )!.states)
      result.states[state] = {
        x: positions[state].x + next.x - frame.x,
        y: positions[state].y + next.y - frame.y,
      };
  }
  return copy;
}
export function pruneLayout(layout: Layout, document: DocumentResult): Layout {
  const copy = emptyLayout();
  for (const scene of document.document.scenes) {
    const old = layout.scenes[scene.scene_id];
    if (!old) continue;
    copy.scenes[scene.scene_id] = {
      ...(old.entries
        ? {
            entries: Object.fromEntries(
              Object.entries(old.entries).filter(([id]) =>
                scene.machine_logic.machines.some((m) => m.machine_id === id),
              ),
            ),
          }
        : {}),
      ...(old.exposed
        ? {
            exposed: Object.fromEntries(
              Object.entries(old.exposed).filter(([id]) =>
                scene.states.some((s) => s.state_id === id),
              ),
            ),
          }
        : {}),
      ...(old.connections
        ? {
            connections: Object.fromEntries(
              Object.entries(old.connections).filter(([key, value]) => {
                if (!scene.states.some((s) => s.state_id === value.target))
                  return false;
                const [kind, id, source] = key.split(":");
                return kind === "entry"
                  ? scene.machine_logic.machines.some(
                      (m) => m.machine_id === id,
                    )
                  : scene.machine_logic.routes.some(
                      (r) =>
                        r.route_id === id && r.from_states.includes(source),
                    );
              }),
            ),
          }
        : {}),
      ...(old.flows
        ? {
            flows: Object.fromEntries(
              Object.entries(old.flows).filter(([id]) =>
                scene.machine_logic.flowchart_links?.some(
                  (l) => l.flowchart_id === id,
                ),
              ),
            ),
          }
        : {}),
      machines: Object.fromEntries(
        Object.entries(old.machines).filter(([id]) =>
          scene.machine_logic?.machines.some((m) => m.machine_id === id),
        ),
      ),
      states: Object.fromEntries(
        Object.entries(old.states).filter(([id]) =>
          scene.states.some((s) => s.state_id === id),
        ),
      ),
    };
  }
  return copy;
}
export function initializeLayout(
  layout: Layout,
  document: DocumentResult,
): Layout {
  let copy = pruneLayout(layout, document);
  for (const scene of document.document.scenes)
    for (const machine of scene.machine_logic?.machines ?? []) {
      if (!copy.scenes[scene.scene_id]?.machines[machine.machine_id])
        copy = placeMachine(
          copy,
          scene.scene_id,
          machine.machine_id,
          machineFrame(document, scene, copy, machine.machine_id),
        );
    }
  return copy;
}
type Step = { kind: "layout" | "backend"; before: Layout; after: Layout };
// One chronological history, with backend operations only for semantic steps.
export class EditHistory {
  layout = emptyLayout();
  private steps: Step[] = [];
  private cursor = 0;
  private saved = JSON.stringify(this.layout);
  reset(layout: Layout) {
    this.layout = structuredClone(layout);
    this.steps = [];
    this.cursor = 0;
    this.markSaved();
  }
  markSaved(layout = this.layout) {
    this.saved = JSON.stringify(layout);
  }
  get dirty() {
    return JSON.stringify(this.layout) !== this.saved;
  }
  get canUndo() {
    return this.cursor > 0;
  }
  get canRedo() {
    return this.cursor < this.steps.length;
  }
  peek(direction: "undo" | "redo") {
    return this.steps[direction === "undo" ? this.cursor - 1 : this.cursor];
  }
  record(kind: Step["kind"], after: Layout) {
    if (
      kind === "layout" &&
      JSON.stringify(after) === JSON.stringify(this.layout)
    )
      return;
    this.steps.splice(this.cursor);
    this.steps.push({
      kind,
      before: structuredClone(this.layout),
      after: structuredClone(after),
    });
    this.cursor++;
    this.layout = structuredClone(after);
  }
  finish(direction: "undo" | "redo") {
    const step = this.peek(direction);
    if (!step) return;
    this.layout = structuredClone(
      direction === "undo" ? step.before : step.after,
    );
    this.cursor += direction === "undo" ? -1 : 1;
  }
}

export function setConnectionPort(
  layout: Layout,
  sceneId: string,
  edgeId: string,
  target: string,
  port: StatePort,
): Layout {
  const copy = structuredClone(layout);
  copy.scenes[sceneId] ??= { machines: {}, states: {} };
  (copy.scenes[sceneId].connections ??= {})[edgeId] = { target, port };
  return copy;
}
