import {flowPlacements} from "./flowPlacements";
import {behaviors, behaviorSelection, changeBehavior} from "./behaviorAuthoring";
import type {FlowCheckDraft} from "./layout";
import {bindGridCheck} from "./gridAuthoring";
import {destinationLabel} from "./gridAuthoring";
import {
  nextId,
  linearResponse,
  disconnectRoute,
  type Command,
  type DocumentResult,
  type FlowDefinition,
  type Route,
  type Scene,
  type Variable,
} from "./model";

export const operators = {
  eq: "=",
  ne: "≠",
  lt: "<",
  le: "≤",
  gt: ">",
  ge: "≥",
};
export function definitionFor(
  doc: DocumentResult,
  scene: Scene,
  alias: string,
) {
  const owner = uses(scene, alias).map(u => behaviorSelection(scene, u.route.route_id)?.behavior).find(Boolean);
  const graph = owner?.machine_logic ?? scene.machine_logic;
  const embedded = graph.flowcharts?.find(f => f.flowchart_id === alias);
  if (embedded) return embedded;
  const link = graph.flowchart_links?.find(l => l.flowchart_id === alias)
    ?? scene.machine_logic.flowchart_links?.find(l => l.flowchart_id === alias);
  return doc.document.project.flowchart_definitions?.find(f => f.flowchart_id === link?.definition_ref)
    ?? behaviors(scene).behaviors.flatMap(b => b.machine_logic.flowcharts ?? []).find(f => f.flowchart_id === alias);
}
export function updateFlowDefinition(scene: Scene, alias: string, definition: FlowDefinition): Command[] {
  const owner = behaviors(scene).behaviors.find(b => b.machine_logic.flowcharts?.some(f => f.flowchart_id === alias));
  if (owner) return changeBehavior(scene, owner.behavior_id, b => {
    b.machine_logic.flowcharts = b.machine_logic.flowcharts!.map(f => f.flowchart_id === alias ? {...definition, flowchart_id: alias} : f);
  });
  if (scene.machine_logic.flowcharts?.some(f => f.flowchart_id === alias)) return [{kind:'scene.machines.set', scene_id:scene.scene_id,
    machine_logic:{...scene.machine_logic, flowcharts:scene.machine_logic.flowcharts.map(f => f.flowchart_id === alias ? {...definition, flowchart_id:alias} : f)}}];
  return [{kind:'project.flowchart.set', definition}];
}

export function uses(scene: Scene, alias: string) {
  return scene.machine_logic.routes.flatMap((route) =>
    (route.response?.nodes ?? [])
      .filter((n) => n.kind === "call" && n.flowchart_ref === alias)
      .map((call) => ({ route, call })),
  );
}
export function editableFlow(def?: FlowDefinition) {
  if (!def) return false;
  if (
    def.parameters.length === 0 &&
    def.outputs.length === 1 &&
    def.outputs[0].output_id === "out" &&
    def.nodes.length === 1 &&
    def.nodes[0].kind === "return" &&
    def.nodes[0].output_ref === "out" &&
    def.root === def.nodes[0].node_id
  )
    return true;
  if (isGridFlow(def)) return true;
  const check = def.nodes.find((n) => n.node_id === def.root);
  const condition = check?.condition as
    | { binding?: unknown; operator?: string; value?: unknown }
    | undefined;
  const parameterRef = (value: unknown, id: string) =>
    !!value &&
    typeof value === "object" &&
    Object.keys(value).length === 1 &&
    (value as { parameter_ref?: string }).parameter_ref === id;
  return (
    def.nodes.length === 3 &&
    def.outputs.length === 2 &&
    def.outputs.some((o) => o.output_id === "out") &&
    def.outputs.some((o) => o.output_id === "blocked") &&
    def.parameters.length === 2 &&
    checkParameters(def.parameters.find(p=>p.parameter_id==="value")?.value_type==="bool"?"bool":"int32").every((expected) => {
      const actual = def.parameters.find(
        (p) => p.parameter_id === expected.parameter_id,
      );
      return (
        !!actual &&
        Object.keys(actual).length === Object.keys(expected).length &&
        Object.entries(expected).every(
          ([k, v]) => (actual as Record<string, unknown>)[k] === v,
        )
      );
    }) &&
    check?.kind === "decision" &&
    !!condition &&
    Object.keys(condition).length === 3 &&
    parameterRef(condition.binding, "value") &&
    parameterRef(condition.value, "limit") &&
    Object.hasOwn(operators, condition.operator ?? "") &&
    (check.when_true as { next?: string })?.next === "pass" &&
    (check.when_false as { next?: string })?.next === "blocked" &&
    def.nodes.some(
      (n) =>
        n.node_id === "pass" && n.kind === "return" && n.output_ref === "out",
    ) &&
    def.nodes.some(
      (n) =>
        n.node_id === "blocked" &&
        n.kind === "return" &&
        n.output_ref === "blocked",
    )
  );
}
export function gridCheckFlow(def:FlowDefinition):FlowDefinition {
  const flow=checkFlow(def);
  flow.parameters=[{parameter_id:"cell",type:"destination",access:"read"}];
  flow.nodes[0].label="Cell clear";
  flow.nodes[0].condition={kind:"destination.clear",destination_ref:{parameter_ref:"cell"}};
  return flow;
}
export function isGridFlow(def?:FlowDefinition):boolean {
  if(!def)return false;
  const expected=gridCheckFlow(blankFlow(def.flowchart_id));
  const same=(actual:unknown,wanted:unknown):boolean=>{
    if(actual===wanted)return true;
    if(!actual||!wanted||typeof actual!=="object"||typeof wanted!=="object")return false;
    const a=actual as Record<string,unknown>,b=wanted as Record<string,unknown>;
    return Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(key=>Object.hasOwn(a,key)&&same(a[key],b[key]));
  };
  return same(def.parameters,expected.parameters)&&def.root===expected.root&&
    same(def.outputs,expected.outputs)&&def.nodes.length===expected.nodes.length&&
    expected.nodes.every(node=>same(def.nodes.find(n=>n.node_id===node.node_id),node));
}
export function checkParameters(valueType:"int32"|"bool"="int32") {
  return [
    {
      parameter_id: "value",
      type: "variable",
      access: "read",
      value_type: valueType,
    },
    { parameter_id: "limit", type: valueType === "bool" ? "boolean" : "int32" },
  ];
}
export function blankFlow(id: string): FlowDefinition {
  return {
    flowchart_id: id,
    display_name: "New flowchart",
    parameters: [],
    outputs: [{ output_id: "out", label: "Out" }],
    root: "pass",
    nodes: [{ node_id: "pass", kind: "return", output_ref: "out" }],
  };
}
export function checkFlow(def: FlowDefinition): FlowDefinition {
  return {
    ...def,
    parameters: checkParameters(),
    outputs: [
      { output_id: "out", label: "Pass" },
      { output_id: "blocked", label: "Blocked" },
    ],
    root: "check",
    nodes: [
      {
        node_id: "check",
        kind: "decision",
        label: "Compare variable",
        condition: {
          binding: { parameter_ref: "value" },
          operator: "eq",
          value: { parameter_ref: "limit" },
        },
        when_true: { label: "True", next: "pass" },
        when_false: { label: "False", next: "blocked" },
      },
      { node_id: "pass", kind: "return", output_ref: "out" },
      { node_id: "blocked", kind: "return", output_ref: "blocked" },
    ],
  };
}
export function placeFlow(doc: DocumentResult, scene: Scene) {
  const def = blankFlow(
    nextId(
      "flow",
      (doc.document.project.flowchart_definitions ?? []).map(
        (f) => f.flowchart_id,
      ),
    ),
  );
  const id = nextId("flow", [
    ...flowPlacements(scene).map((l) => l.flowchart_id),
    ...(scene.machine_logic.flowcharts ?? []).map((f) => f.flowchart_id),
  ]);
  return {
    id,
    definition: def,
    commands: [
      { kind: "project.flowchart.set", definition: def },
      {
        kind: "scene.flowchart.link",
        scene_id: scene.scene_id,
        flowchart_id: id,
        definition_ref: def.flowchart_id,
      },
    ] as Command[],
  };
}
function routeCommand(scene: Scene, route: Route): Command {
  return { kind: "scene.response.set", scene_id: scene.scene_id, route };
}
function defaultArguments(def: FlowDefinition) {
  return def.parameters.some(p=>p.parameter_id==="limit") ? { limit: def.parameters.find(p=>p.parameter_id==="limit")?.type==="boolean"?false:0 } : {};
}
export function attachFlow(
  scene: Scene,
  alias: string,
  def: FlowDefinition,
  routeId: string,
  draft?: FlowCheckDraft,
): Command[] {
  if (!editableFlow(def))
    throw Error(
      "This flow needs a broader output editor. Its definition is preserved.",
    );
  if (uses(scene, alias).length)
    throw Error(
      "This flowchart placement already has an input. Place another and choose the existing definition to share its logic.",
    );
  const route = scene.machine_logic.routes.find((r) => r.route_id === routeId);
  const chain = route && linearResponse(route);
  if (!route || !chain || chain.calls.length)
    throw Error(
      "Choose a transition without an existing flowchart for this first check.",
    );
  const response = structuredClone(route.response!);
  const id = nextId(
    "flow_call",
    response.nodes.map((n) => n.node_id),
  );
  const continuations: Record<string, string> = { out: response.root };
  if (def.outputs.some((o) => o.output_id === "blocked")) {
    const blocked = nextId(
      "blocked",
      response.nodes.map((n) => n.node_id),
    );
    response.nodes.push({ node_id: blocked, kind: "return" });
    continuations.blocked = blocked;
  }
  response.nodes.push({
    node_id: id,
    kind: "call",
    flowchart_ref: alias,
    arguments: defaultArguments(def),
    continuations,
  });
  response.root = id;
  const connected = {...route,response};
  if(isGridFlow(def)&&draft?.entityId){
    const staged={...scene,machine_logic:{...scene.machine_logic,routes:scene.machine_logic.routes.map(r=>r.route_id===routeId?connected:r)}};
    return bindGridCheck(staged,alias,draft.entityId,draft.direction,draft.includeObjects);
  }
  return [routeCommand(scene, connected)];
}
// Adding a condition deliberately gives every use the same two output meanings:
// Pass preserves its authored continuation; Blocked ends without a State change.
export function addCondition(
  doc: DocumentResult,
  definitionId: string,
  kind: "variable"|"grid" = "variable",
): Command[] {
  const def = doc.document.project.flowchart_definitions?.find(
    (f) => f.flowchart_id === definitionId,
  );
  if (!editableFlow(def) || !def || def.parameters.length)
    throw Error("Select a blank flowchart to add its first condition.");
  const checked=kind==="grid"?gridCheckFlow(def):checkFlow(def);
  const commands: Command[] = [
    { kind: "project.flowchart.set", definition: checked },
  ];
  for (const scene of doc.document.scenes)
    for (const route of scene.machine_logic.routes) {
      const response = structuredClone(route.response);
      if (!response) continue;
      let changed = false;
      for (const call of [...response.nodes]) {
        if (
          call.kind !== "call" ||
          definitionFor(doc, scene, String(call.flowchart_ref))
            ?.flowchart_id !== definitionId
        )
          continue;
        const exits = call.continuations as Record<string, string>;
        if (Object.keys(exits).length !== 1 || !exits.out)
          throw Error(
            "A use of this flowchart has different outputs; its wiring was preserved.",
          );
        const id = nextId(
          "blocked",
          response.nodes.map((n) => n.node_id),
        );
        response.nodes.push({ node_id: id, kind: "return" });
        call.continuations = { ...exits, blocked: id };
        call.arguments = defaultArguments(checked);
        changed = true;
      }
      if (changed) commands.push(routeCommand(scene, { ...route, response }));
    }
  return commands;
}
export function setArguments(
  scene: Scene,
  alias: string,
  patch: Record<string, unknown>,
): Command[] {
  return uses(scene, alias).map(({ route, call }) => {
    const response = structuredClone(route.response!);
    response.nodes.find((n) => n.node_id === call.node_id)!.arguments = {
      ...(call.arguments as object),
      ...patch,
    };
    return routeCommand(scene, { ...route, response });
  });
}
export function removeFlowFromRoute(
  scene: Scene,
  routeId: string,
  alias: string,
): Command[] {
  const route = scene.machine_logic.routes.find((r) => r.route_id === routeId)!;
  const chain = linearResponse(route);
  const call = chain?.calls.find((c) => c.flowchart_ref === alias);
  if (!chain || !call)
    throw Error(
      "This response has additional branching logic. It has been preserved.",
    );
  if(chain.blockedActions.length)throw Error("Remove the Blocked branch actions before removing or replacing this flowchart.");
  const response = structuredClone(route.response!);
  const exits = call.continuations as Record<string, string>;
  if(response.root===call.node_id)response.root=exits.out;
  response.nodes.forEach(n=>{if(n.next===call.node_id)n.next=exits.out;});
  response.nodes = response.nodes.filter(
    (n) => n.node_id !== call.node_id && n.node_id !== exits.blocked,
  );
  return [routeCommand(scene, { ...route, response })];
}
function removeEmbeddedFlow(scene: Scene, alias: string): Command[] {
  const owner=behaviors(scene).behaviors.find(b=>b.machine_logic.flowcharts?.some(f=>f.flowchart_id===alias));
  if(owner)return changeBehavior(scene,owner.behavior_id,b=>{b.machine_logic.flowcharts=b.machine_logic.flowcharts!.filter(f=>f.flowchart_id!==alias);});
  if(scene.machine_logic.flowcharts?.some(f=>f.flowchart_id===alias))return [{kind:"scene.machines.set",scene_id:scene.scene_id,machine_logic:{...scene.machine_logic,flowcharts:scene.machine_logic.flowcharts.filter(f=>f.flowchart_id!==alias)}}];
  return [];
}
export function removePlacement(scene: Scene, alias: string): Command[] {
  return [
    ...removeEmbeddedFlow(scene, alias),
    ...uses(scene, alias).map((u) => {
      const bare = removeFlowFromRoute(scene, u.route.route_id, alias)[0]
        .route as Route;
      const next = {
        ...scene,
        machine_logic: {
          ...scene.machine_logic,
          routes: scene.machine_logic.routes.map((r) =>
            r === u.route ? bare : r,
          ),
        },
      };
      return disconnectRoute(next, u.route.route_id);
    }),
    ...(scene.machine_logic.flowchart_links?.some(l=>l.flowchart_id===alias)
      ? [{kind:"scene.flowchart.unlink",scene_id:scene.scene_id,flowchart_id:alias}] : []),
  ];
}
export function chooseDefinition(
  doc: DocumentResult,
  scene: Scene,
  alias: string,
  definitionId: string,
): Command[] {
  const def = doc.document.project.flowchart_definitions?.find(
    (f) => f.flowchart_id === definitionId,
  );
  if (!def || !editableFlow(def))
    throw Error(
      "This definition needs a broader flow editor. It has been preserved.",
    );
  const currentUses = uses(scene, alias);
  if (!def.outputs.some(o=>o.output_id==="blocked") && currentUses.some(u=>blockedDestination(u.route,alias)))
    throw Error("Disconnect the Blocked output before choosing a flowchart without that output.");
  const commands: Command[] = [...removeEmbeddedFlow(scene,alias), ...currentUses.flatMap((u) =>
    removeFlowFromRoute(scene, u.route.route_id, alias),
  )];
  commands.push({
    kind: "scene.flowchart.link",
    scene_id: scene.scene_id,
    flowchart_id: alias,
    definition_ref: definitionId,
  });
  for (const u of currentUses) {
    const bare = commands.find(
      (c) =>
        c.kind === "scene.response.set" &&
        (c.route as Route).route_id === u.route.route_id,
    )!.route as Route;
    const s = {
      ...scene,
      machine_logic: {
        ...scene.machine_logic,
        routes: scene.machine_logic.routes.map((r) =>
          r === u.route ? bare : r,
        ),
      },
    };
    const attached = attachFlow(s, alias, def, u.route.route_id);
    const blockedTarget = blockedDestination(u.route,alias);
    if (blockedTarget) {
      const route = attached[0].route as Route;
      const nextScene = {...s,machine_logic:{...s.machine_logic,routes:s.machine_logic.routes.map(r=>r.route_id===route.route_id?route:r)}};
      commands.push(...connectBlockedOutput(nextScene,alias,blockedTarget));
    } else commands.push(...attached);
  }
  return commands;
}
export function createCheckPreset(
  doc: DocumentResult,
  scene: Scene,
  alias: string,
  kind: "variable"|"grid" = "variable",
) {
  const def = (kind==="grid"?gridCheckFlow:checkFlow)(
    blankFlow(
      nextId(
        "flow",
        (doc.document.project.flowchart_definitions ?? []).map(
          (f) => f.flowchart_id,
        ),
      ),
    ),
  );
  def.display_name = kind==="grid"?"Cell clear":"Variable check";
  const next = structuredClone(doc);
  (next.document.project.flowchart_definitions ??= []).push(def);
  return [
    { kind: "project.flowchart.set", definition: def },
    ...chooseDefinition(next, scene, alias, def.flowchart_id),
  ];
}
export function createVariable(
  doc: DocumentResult,
  name: string,
  initial: number,
): { id: string; commands: Command[] } {
  const id = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, "_");
  if (!/^[a-z][a-z0-9_.-]{0,63}$/.test(id))
    throw Error("Give the variable a name starting with a letter.");
  if (
    (doc.document.project.package_variables ?? []).some(
      (v) => v.variable_id === id,
    )
  )
    throw Error("That variable already exists. Choose it from the list.");
  if (
    !Number.isInteger(initial) ||
    initial < -2147483648 ||
    initial > 2147483647
  )
    throw Error("Initial value must be a whole number in the supported range.");
  const variable: Variable = {
    variable_id: id,
    value_type: "int32",
    minimum: -2147483648,
    maximum: 2147483647,
    initial,
  };
  return {
    id,
    commands: [
      ...(doc.document.project.variable_model === "scoped_v1"
        ? []
        : [{ kind: "project.variables.enable" }]),
      { kind: "package_variable.add", variable },
    ],
  };
}
export function conditionLabel(
  def: FlowDefinition | undefined,
  call?: NonNullable<Route["response"]>["nodes"][number],
  scene?: Scene,
) {
  if (!def?.parameters.length) return "In → Out";
  if(isGridFlow(def))return scene?`${destinationLabel(scene,(call?.arguments as {cell?:string})?.cell)} · clear`:"Cell clear";
  const args = call?.arguments as
    | { value?: { variable_ref: string }; limit?: number | boolean }
    | undefined;
  const check = def.nodes.find((n) => n.node_id === def.root);
  const op = (check?.condition as any)?.operator as keyof typeof operators;
  if(def.parameters.find(p=>p.parameter_id==='value')?.value_type==='bool'&&typeof args?.limit==='boolean'&&(op==='eq'||op==='ne')){
    if(!args.value?.variable_ref)return "Choose variable";
    const positive=op==='eq'?args.limit:!args.limit;
    return `if ${positive?'':'not '}${args.value.variable_ref}`;
  }
  return `${args?.value?.variable_ref ?? "Choose variable"} ${operators[op] ?? "?"} ${args?.limit ?? 0}`;
}

// Blocked is a separate continuation: changing it never edits the Pass chain.
export function blockedDestination(route: Route, alias: string): string | undefined {
  const call = route.response?.nodes.find(n => n.kind === "call" && n.flowchart_ref === alias);
  const end = call ? linearResponse(route)?.blockedTerminal : undefined;
  return end?.kind === "return" ? end.target_state : undefined;
}
export function connectBlockedOutput(scene: Scene, alias: string, target?: string): Command[] {
  const instances = uses(scene, alias);
  if (!instances.length) throw Error("Connect the flowchart input first.");
  return instances.map(({route,call}) => {
    const owner = scene.machine_logic.machines.find(m => m.machine_id === route.machine_ref);
    if (target && !owner?.states.includes(target)) throw Error("Choose a State in the same machine.");
    const response = structuredClone(route.response!);
    const id = linearResponse(route)?.blockedTerminal?.node_id;
    const end = response.nodes.find(n => n.node_id === id);
    if (!end || end.kind !== "return" || end.target_scene || end.scene_exit_ref)
      throw Error("This output contains other logic; its wiring was preserved.");
    delete end.target_state;
    if (target) end.target_state = target;
    return routeCommand(scene, {...route,response});
  });
}
