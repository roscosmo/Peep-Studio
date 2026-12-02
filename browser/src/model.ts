import {continuationNext,retargetContinuation} from './continuations';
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
  background?: {mode:import("./sceneBackground").BackgroundMode};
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
  preview_snapshot?: import("./preview").Preview;
  preview_update_reason?: string | null;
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
      entry_scene: string|null;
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
    audio_cues?: import("./audioAuthoring").AudioCue[];
    audio_assets?: import("./audioAuthoring").AudioAsset[];
  };
  execution_issues?: Issue[];
  target_issues?: Issue[];
  target_authoring?: import('./targetCapabilities').TargetAuthoring;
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
  const scope = machineId.startsWith("behavior.") ? machineId.slice(0,machineId.lastIndexOf(".")+1) : "";
  const id = scope + nextId("state",scene.states.filter(s=>s.state_id.startsWith(scope)).map(s=>s.state_id.slice(scope.length)));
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
// Recognize the editable response: ordered actions, one check, and independent
// success/failure action paths. Reject cycles and unrelated nodes rather than flattening them.
export function linearResponse(route: Route) {
  const response=route.response;
  if(!response)return null;
  type N=typeof response.nodes[number];
  const visited=new Set<string>(),beforeActions:N[]=[],afterActions:N[]=[],blockedActions:N[]=[],calls:N[]=[];
  let decision:N|undefined,blockedTerminal:N|undefined,blockedConnected=false;
  const walk=(start:string,actions:N[])=>{
    let id=start;
    while(!visited.has(id)){
      if(id==='unconnected')return {connected:false,terminal:undefined};
      const node=response.nodes.find(n=>n.node_id===id);if(!node)return null;
      visited.add(id);
      if(node.kind==='return')return (node.target_scene||node.scene_exit_ref)&&(!node.target_scene||!node.scene_exit_ref||node.target_state)?null:{connected:true,terminal:node};
      if(node.kind!=='actions'||!Array.isArray(node.actions)||typeof node.next!=='string')return null;
      actions.push(node);id=node.next;
    }
    return null;
  };
  let id=response.root;
  while(!visited.has(id)){
    const node=response.nodes.find(n=>n.node_id===id);
    if(node?.kind==='actions'){
      if(!Array.isArray(node.actions)||typeof node.next!=='string')return null;
      visited.add(id);beforeActions.push(node);id=node.next;continue;
    }
    let pass=id;
    if(node?.kind==='call'||node?.kind==='decision'||node?.kind==='target'){
      visited.add(id);
      let blocked:string|undefined;
      if(node.kind==='call'){
        const exits=node.continuations as Record<string,string>|undefined;
        if(!exits||!continuationNext(exits.out)||Object.keys(exits).some(k=>k!=='out'&&k!=='blocked'))return null;
        calls.push(node);pass=continuationNext(exits.out);blocked=continuationNext(exits.blocked);
      }else{
        decision=node;pass=(node[node.kind==='target'?'when_found':'when_true'] as {next:string})?.next;blocked=(node[node.kind==='target'?'when_missing':'when_false'] as {next:string})?.next;
        if(typeof pass!=='string'||typeof blocked!=='string')return null;
      }
      if(blocked){const path=walk(blocked,blockedActions);if(!path)return null;blockedTerminal=path.terminal;blockedConnected=path.connected;}
    }
    const path=walk(pass,afterActions);if(!path)return null;
    let terminal=path.terminal;
    // Retain the existing disconnected-terminal representation without connecting it.
    if(!terminal)terminal=response.nodes.find(n=>n.kind==='return'&&!visited.has(n.node_id));
    if(terminal&&!path.connected)visited.add(terminal.node_id);
    if(!terminal||((terminal.target_scene||terminal.scene_exit_ref)&&(!terminal.target_scene||!terminal.scene_exit_ref||terminal.target_state))||visited.size!==response.nodes.length)return null;
    return {actions:[...beforeActions,...afterActions],beforeActions,afterActions,blockedActions,calls,decision,terminal,blockedTerminal,connected:path.connected,blockedConnected};
  }
  return null;
}
export function routeDestination(route: Route): string | null | undefined {
  const chain = linearResponse(route);
  return chain?.connected ? (chain.terminal.scene_exit_ref ? 'exit:'+String(chain.terminal.scene_exit_ref) : chain.terminal.target_scene ? 'scene:'+String(chain.terminal.target_scene) : chain.terminal.target_state ?? null) : undefined;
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
  ) ?? (scene.states.some(s=>s.state_id===stateId)?{machine_id:'studio.workspace'}:undefined);
  if (!owner) throw Error("This State no longer exists.");
  const existing = scene.input_actions.find(
    (a) =>
      a.logical_source === source && (a.event_kind ?? "press") === eventKind,
  );
  if (
    existing &&
    scene.machine_logic.input_receivers[existing.action_id] &&
    scene.machine_logic.input_receivers[existing.action_id] !== owner.machine_id && owner.machine_id!=='studio.workspace'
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
  const targetOwner=scene.machine_logic.machines.find(m=>m.states.includes(target??''));
  if (target && owner && targetOwner && owner!==targetOwner)
    throw Error("A local transition must target a State in this machine.");
  const response = structuredClone(route.response!);
  const chain = linearResponse(route)!;
  const terminal = response.nodes.find(
    (n) => n.node_id === chain.terminal.node_id,
  )!;
  delete terminal.target_state;
  delete terminal.target_scene;delete terminal.scene_exit_ref;
  if (target) terminal.target_state = target;
  if (response.root === "unconnected") response.root = terminal.node_id;
  response.nodes.forEach((n) => {
    if (n.next === "unconnected" && !chain.blockedActions.some(a=>a.node_id===n.node_id)) n.next = terminal.node_id;
    if((n.kind==='target'||n.kind==='decision')&&(n[n.kind==='target'?'when_found':'when_true'] as {next:string}).next==='unconnected')(n[n.kind==='target'?'when_found':'when_true'] as {next:string}).next=terminal.node_id;
    if (
      n.kind === "call" &&
      continuationNext((n.continuations as Record<string, unknown>).out) === "unconnected"
    )
      (n.continuations as Record<string, unknown>).out = retargetContinuation((n.continuations as Record<string, unknown>).out,terminal.node_id);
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
  const terminal=response.nodes.find(n=>n.node_id===chain.terminal.node_id)!;delete terminal.scene_exit_ref;delete terminal.target_scene;
  const last = (chain.calls.length||chain.decision?chain.afterActions:chain.actions).at(-1);
  if (last)
    response.nodes.find((n) => n.node_id === last.node_id)!.next =
      "unconnected";
  else if (chain.calls.length) {
    const exits=response.nodes.find(n=>n.node_id===chain.calls[0].node_id)!.continuations as Record<string,unknown>;
    exits.out=retargetContinuation(exits.out,'unconnected');
  }
  else if(chain.decision){const node=response.nodes.find(n=>n.node_id===chain.decision!.node_id)!;(node[node.kind==='target'?'when_found':'when_true'] as {next:string}).next="unconnected";}
  else response.root = "unconnected";
  return {
    kind: "scene.response.set",
    scene_id: scene.scene_id,
    route: { ...route, response },
  };
}
