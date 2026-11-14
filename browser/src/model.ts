export type Point = { x: number; y: number };
export type FlowDefinition = {
  flowchart_id: string;
  display_name: string;
  parameters: {
    parameter_id: string;
    type: string;
    access?: string;
    value_type?: string;
  }[];
  outputs: { output_id: string; label?: string }[];
  root: string;
  nodes: NonNullable<Route["response"]>["nodes"];
  [key: string]: unknown;
};
export type Variable = {
  variable_id: string;
  value_type: "int32" | "bool";
  initial: number | boolean;
  minimum?: number;
  maximum?: number;
};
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
  flowchart_links?: { flowchart_id: string; definition_ref: string }[];
  flowcharts?: FlowDefinition[];
  layout?: Record<string, Point>;
  [key: string]: unknown;
};
export type Scene = {
  objects: SceneObject[];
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
      flowchart_definitions?: FlowDefinition[];
      variable_model?: string;
      package_variables?: Variable[];
      editor?: {
        state_graph?: {
          scenes?: Record<string, { nodes?: Record<string, Point> }>;
        };
      };
    };
    scenes: Scene[];
    assets?: SpriteAsset[];
    animations?: AnimationClip[];
    map_assets?: import("./mapAuthoring").MapAsset[];
    compiled_asset_frames?: SpriteFrame[];
    audio_cues?: { cue_id: string }[];
  };
  execution_issues?: Issue[];
  build_issues?: Issue[];
  issues?: Issue[];
  scene_capabilities?: Record<string, { supported_commands?: string[] }>;
};
export type Command = Record<string, unknown>;
export type AnimationClip = {animation_id:string;display_name?:string;frame_refs:string[];frame_duration_ms:number[];loop_policy:string};
export type SceneObject = {
  animation_ref?:string; text?:string | Record<string,unknown>[]; font_id?:string; scale?:number; alignment?:"left"|"center"|"right"; line_direction?:"down_right"|"up_right";
  object_id: string;
  display_name?: string;
  kind: string;
  width: number;
  height: number;
  z_order: number;
  layer: string;
  defaults: {
    x: number;
    y: number;
    visible: boolean;
    visual_ref?: string;
    inverted?: boolean;
  };
};
export type SpriteAsset = {
  asset_id: string;
  display_name?: string;
  asset_type: string;
  source_path: string;
  source_format: string;
  frames: {
    frame_id: string;
    display_name?: string;
    source_rect?: { x: number; y: number; width: number; height: number };
    pivot_x: number;
    pivot_y: number;
  }[];
};
export type SpriteFrame = {
  asset_id: string;
  frame_id: string;
  width: number;
  height: number;
  row_stride_bytes: number;
  pixels_base64: string;
  mask_base64: string;
  opaque: boolean;
};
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
export function createMachine(scene: Scene) {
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
  return {
    id,
    commands: [
      { kind: "scene.machine.set", scene_id: scene.scene_id, machine },
    ],
  };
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
export function linearResponse(route: Route) {
  const response = route.response;
  if (!response) return null;
  const visited = new Set<string>();
  const actions: typeof response.nodes = [];
  const calls: typeof response.nodes = [];
  const beforeActions:typeof response.nodes=[],afterActions:typeof response.nodes=[];
  let id = response.root;
  while (!visited.has(id)) {
    if (id === "unconnected") {
      const terminal = response.nodes.find((n) => n.kind === "return" && !visited.has(n.node_id));
      return terminal &&
        !terminal.target_scene &&
        !terminal.scene_exit_ref &&
        visited.size + 1 === response.nodes.length
        ? { actions, beforeActions, afterActions, calls, terminal, connected: false }
        : null;
    }
    visited.add(id);
    const node = response.nodes.find((n) => n.node_id === id);
    if (!node) return null;
    if (node.kind === "return")
      return !node.target_scene &&
        !node.scene_exit_ref &&
        visited.size === response.nodes.length
        ? { actions, beforeActions, afterActions, calls, terminal: node, connected: true }
        : null;
    // The first flow slice admits an explicit Pass path and optional Blocked
    // terminal. Arbitrary branching calls remain preserved, never flattened.
    if (node.kind === "call" && calls.length === 0) {
      const exits = node.continuations as Record<string, string> | undefined;
      if (
        !exits ||
        typeof exits.out !== "string" ||
        Object.keys(exits).some((k) => k !== "out" && k !== "blocked")
      )
        return null;
      if (exits.blocked) {
        const blocked = response.nodes.find((n) => n.node_id === exits.blocked);
        if (
          !blocked ||
          blocked.kind !== "return" ||
          blocked.target_state ||
          blocked.target_scene ||
          blocked.scene_exit_ref ||
          exits.blocked === exits.out
        )
          return null;
        visited.add(blocked.node_id);
      }
      calls.push(node);
      id = exits.out;
      continue;
    }
    if (
      node.kind !== "actions" ||
      !Array.isArray(node.actions) ||
      typeof node.next !== "string"
    )
      return null;
    actions.push(node);
    (calls.length?afterActions:beforeActions).push(node);
    id = node.next;
  }
  return null;
}
export function routeDestination(route: Route): string | null | undefined {
  const chain = linearResponse(route);
  return chain?.connected ? (chain.terminal.target_state ?? null) : undefined;
}
export function isSimpleRoute(route: Route) {
  return !!linearResponse(route);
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
  const response = structuredClone(route.response!);
  const chain = linearResponse(route)!;
  const terminal = response.nodes.find(
    (n) => n.node_id === chain.terminal.node_id,
  )!;
  delete terminal.target_state;
  if (target) terminal.target_state = target;
  if (response.root === "unconnected") response.root = terminal.node_id;
  response.nodes.forEach((n) => {
    if (n.next === "unconnected") n.next = terminal.node_id;
    if (
      n.kind === "call" &&
      (n.continuations as Record<string, string>).out === "unconnected"
    )
      (n.continuations as Record<string, string>).out = terminal.node_id;
  });
  return {
    kind: "scene.response.set",
    scene_id: scene.scene_id,
    route: { ...route, response },
  };
}

export function disconnectRoute(scene: Scene, id: string): Command {
  const route = scene.machine_logic.routes.find((r) => r.route_id === id);
  if (!route) throw Error("Trigger no longer exists.");
  if (!isSimpleRoute(route))
    throw Error(
      "This response contains logic that this first browser editor cannot edit yet. It has been preserved.",
    );
  const response = structuredClone(route.response!);
  const chain = linearResponse(route)!;
  const last = (chain.calls.length?chain.afterActions:chain.actions).at(-1);
  if (last)
    response.nodes.find((n) => n.node_id === last.node_id)!.next =
      "unconnected";
  else if (chain.calls.length)
    (
      response.nodes.find((n) => n.node_id === chain.calls[0].node_id)!
        .continuations as Record<string, string>
    ).out = "unconnected";
  else response.root = "unconnected";
  return {
    kind: "scene.response.set",
    scene_id: scene.scene_id,
    route: { ...route, response },
  };
}
