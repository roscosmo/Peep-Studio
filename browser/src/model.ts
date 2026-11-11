export type Point = { x: number; y: number };
export type State = {
  state_id: string;
  display_name: string;
  object_overrides: unknown[];
};
export type Machine = {
  machine_id: string;
  display_name: string;
  states: string[];
  entry_state: string | null;
  variable_writes: unknown[];
  object_writes: unknown[];
  [key: string]: unknown;
};
export type Route = {
  route_id: string;
  machine_ref: string;
  event_ref: string;
  from_states: string[];
  trigger_scope?: string;
  response?: {
    root: string;
    nodes: {
      node_id: string;
      kind: string;
      target_state?: string;
      [key: string]: unknown;
    }[];
  };
  [key: string]: unknown;
};
export type Logic = {
  model: string;
  seed: number;
  machines: Machine[];
  routes: Route[];
  events: unknown[];
  input_receivers: Record<string, string>;
  timer_receivers: Record<string, string>;
  layout?: Record<string, Point>;
  [key: string]: unknown;
};
export type Scene = {
  scene_id: string;
  display_name: string;
  states: State[];
  machine_logic: Logic;
  input_actions: {
    action_id: string;
    logical_source: string;
    event_kind?: string;
  }[];
  [key: string]: unknown;
};
export type Issue = { code: string; message: string; path?: string };
export type DocumentResult = {
  project_revision: number;
  preview_revision: number;
  preview_update?:
    | "preserved"
    | "visual_updated"
    | "restart_required"
    | "not_started";
  dirty: boolean;
  can_undo: boolean;
  can_redo: boolean;
  document: {
    project: {
      project_id: string;
      project_name: string;
      execution_semantics: string;
      entry_scene: string;
      editor?: {
        state_graph?: {
          scenes?: Record<string, { nodes?: Record<string, Point> }>;
        };
      };
    };
    scenes: Scene[];
    audio_cues?: { cue_id: string }[];
  };
  execution_issues?: Issue[];
  build_issues?: Issue[];
  issues?: Issue[];
  scene_capabilities?: Record<string, { supported_commands?: string[] }>;
};
export type Command = Record<string, unknown>;
export function nextId(prefix: string, used: string[]) {
  let n = 1;
  while (used.includes(`${prefix}_${n}`)) n++;
  return `${prefix}_${n}`;
}
export function graphCommand(scene: Scene, graph: Logic): Command {
  return {
    kind: "scene.machines.set",
    scene_id: scene.scene_id,
    machine_logic: graph,
  };
}
export function layoutGraph(
  scene: Scene,
  positions: Record<string, Point>,
): Logic {
  return {
    ...scene.machine_logic,
    layout: { ...scene.machine_logic.layout, ...positions },
  };
}
export function positionCommand(
  scene: Scene,
  id: string,
  point: Point,
): Command {
  return {
    kind: "editor.state_graph.set_node_position",
    scene_id: scene.scene_id,
    node_id: id,
    x: Math.round(point.x),
    y: Math.round(point.y),
  };
}
export function createMachine(scene: Scene, point: Point) {
  const id = nextId(
    "machine",
    scene.machine_logic.machines.map((m) => m.machine_id),
  );
  const machine: Machine = {
    machine_id: id,
    display_name: "New machine",
    states: [],
    entry_state: null,
    variable_writes: [],
    object_writes: [],
  };
  const graph = layoutGraph(scene, {
    [id]: { x: Math.round(point.x), y: Math.round(point.y) },
  });
  graph.machines = [...graph.machines, machine];
  return { id, commands: [graphCommand(scene, graph)] };
}
export function createState(scene: Scene, machineId: string, point: Point) {
  const owner = scene.machine_logic.machines.find(
    (m) => m.machine_id === machineId,
  );
  if (!owner) throw Error("Choose a machine for the State.");
  const id = nextId(
    "state",
    scene.states.map((s) => s.state_id),
  );
  const graph = { ...scene.machine_logic };
  graph.machines = graph.machines.map((m) =>
    m === owner ? { ...m, states: [...m.states, id] } : m,
  );
  return {
    id,
    commands: [
      {
        kind: "state.add",
        scene_id: scene.scene_id,
        state: {
          state_id: id,
          display_name: "New State",
          object_overrides: [],
        },
      },
      graphCommand(scene, graph),
      positionCommand(scene, id, point),
    ],
  };
}
export function routeDestination(route: Route): string | null | undefined {
  const response = route.response;
  if (
    !response ||
    response.nodes.length !== 1 ||
    response.root !== response.nodes[0]?.node_id ||
    response.nodes[0]?.kind !== "return"
  )
    return undefined;
  return response.nodes[0].target_state ?? null;
}
export function isSimpleRoute(route: Route): boolean {
  const response = route.response;
  return (
    routeDestination(route) !== undefined ||
    !!(
      response?.root === "unconnected" &&
      response.nodes.length === 1 &&
      response.nodes[0].node_id === "destination" &&
      response.nodes[0].kind === "return"
    )
  );
}
export function addTrigger(
  scene: Scene,
  stateId: string,
  source: string,
  eventKind: string,
) {
  const owner = scene.machine_logic.machines.find((m) =>
    m.states.includes(stateId),
  );
  if (!owner) throw Error("State has no machine.");
  const existing = scene.input_actions.find(
    (a) =>
      a.logical_source === source && (a.event_kind ?? "press") === eventKind,
  );
  if (
    existing &&
    scene.machine_logic.input_receivers[existing.action_id] &&
    scene.machine_logic.input_receivers[existing.action_id] !== owner.machine_id
  )
    throw Error(
      "This physical input belongs to another machine. Choose a different input.",
    );
  const actionId =
    existing?.action_id ??
    nextId(
      "input",
      scene.input_actions.map((a) => a.action_id),
    );
  if (
    scene.machine_logic.routes.some(
      (r) =>
        r.machine_ref === owner.machine_id &&
        r.event_ref === actionId &&
        r.from_states.includes(stateId),
    )
  )
    throw Error("This State already has that trigger.");
  const id = nextId(
    "response",
    scene.machine_logic.routes.map((r) => r.route_id),
  );
  const route: Route = {
    route_id: id,
    machine_ref: owner.machine_id,
    event_ref: actionId,
    from_states: [stateId],
    trigger_scope: "state",
    response: {
      root: "unconnected",
      nodes: [{ node_id: "destination", kind: "return" }],
    },
  };
  const graph = {
    ...scene.machine_logic,
    input_receivers: {
      ...scene.machine_logic.input_receivers,
      [actionId]: owner.machine_id,
    },
    routes: [...scene.machine_logic.routes, route],
  };
  const commands: Command[] = existing
    ? []
    : [
        {
          kind: "input_action.add",
          scene_id: scene.scene_id,
          input_action: {
            action_id: actionId,
            logical_source: source,
            event_kind: eventKind,
          },
        },
      ];
  commands.push(graphCommand(scene, graph));
  return { id, commands };
}
export function connectRoute(
  scene: Scene,
  id: string,
  target: string | null,
): Command {
  const route = scene.machine_logic.routes.find((r) => r.route_id === id);
  if (!route) throw Error("Trigger no longer exists.");
  if (!isSimpleRoute(route))
    throw Error(
      "This response contains logic that this first browser editor cannot edit yet. It has been preserved.",
    );
  const owner = scene.machine_logic.machines.find(
    (m) => m.machine_id === route.machine_ref,
  );
  if (target && !owner?.states.includes(target))
    throw Error("A local transition must target a State in this machine.");
  return {
    kind: "scene.response.set",
    scene_id: scene.scene_id,
    route: {
      ...route,
      response: {
        root: "destination",
        nodes: [
          {
            node_id: "destination",
            kind: "return",
            ...(target ? { target_state: target } : {}),
          },
        ],
      },
    },
  };
}
export function disconnectRoute(scene: Scene, id: string): Command {
  const route = scene.machine_logic.routes.find((r) => r.route_id === id);
  if (!route) throw Error("Trigger no longer exists.");
  if (!isSimpleRoute(route))
    throw Error(
      "This response contains logic that this first browser editor cannot edit yet. It has been preserved.",
    );
  return {
    kind: "scene.response.set",
    scene_id: scene.scene_id,
    route: {
      ...route,
      response: {
        root: "unconnected",
        nodes: [{ node_id: "destination", kind: "return" }],
      },
    },
  };
}
