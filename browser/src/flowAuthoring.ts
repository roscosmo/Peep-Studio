import {continuationNext,retargetContinuation} from './continuations';
import {actionData,bindFlowActionCalls,claimFlowActionWrites} from './flowActions';
import {cleanFlowEndpoints,cleanFlowGraphEndpoints} from './flowEndpoints';
import {editableFlowEnds} from './flowEnds';
import {reattachResponse} from './stateTransitions';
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
  const embedded = graph.flowcharts?.find(f => f.flowchart_id === alias)
    ?? scene.machine_logic.flowcharts?.find(f => f.flowchart_id === alias);
  if (embedded) return editableFlowEnds(embedded);
  const link = graph.flowchart_links?.find(l => l.flowchart_id === alias)
    ?? scene.machine_logic.flowchart_links?.find(l => l.flowchart_id === alias);
  const definition = doc.document.project.flowchart_definitions?.find(f => f.flowchart_id === link?.definition_ref)
    ?? behaviors(scene).behaviors.flatMap(b => b.machine_logic.flowcharts ?? []).find(f => f.flowchart_id === alias);
  return definition && editableFlowEnds(definition);
}
/** Only repair absent caller outputs and Studio's disconnected sentinel.
 * Arbitrary dangling node IDs and unfinished internal edges remain diagnostics. */
function finishDisconnectedOutputs(route: Route, call: NonNullable<Route['response']>['nodes'][number], outputs: FlowDefinition['outputs']) {
  const continuations = {...call.continuations as Record<string,unknown>};
  let changed = false;
  for (const output of outputs) {
    const destination = continuationNext(continuations[output.output_id]);
    if (destination && destination !== 'unconnected') continue;
    const node_id = nextId('output_end', route.response!.nodes.map(n=>n.node_id));
    route.response!.nodes.push({node_id,kind:'return'});
    continuations[output.output_id] = retargetContinuation(continuations[output.output_id],node_id);
    changed = true;
  }
  if (changed) call.continuations = continuations;
  return changed;
}
export function repairDisconnectedFlowOutputs(scene: Scene): Command[] {
  if(!scene.machine_logic)return [];
  const graph = structuredClone(scene.machine_logic);
  let changed = false;
  const repair = (logic: Scene['machine_logic']) => {
    for (const route of logic.routes) for (const call of [...route.response?.nodes ?? []]) {
      if (call.kind !== 'call') continue;
      const definition = logic.flowcharts?.find(f=>f.flowchart_id===call.flowchart_ref);
      if (definition) changed = finishDisconnectedOutputs(route,call,definition.outputs) || changed;
    }
  };
  repair(graph);
  const clean = (logic: Scene['machine_logic']) => {
    logic.routes = logic.routes.map(route=>{
      const next = cleanFlowEndpoints(route);
      if (next!==route) changed=true;
      return next;
    });
  };
  clean(graph);
  for (const behavior of behaviors({...scene,machine_logic:graph}).behaviors) {repair(behavior.machine_logic);clean(behavior.machine_logic);}
  const finished=cleanFlowGraphEndpoints(graph);
  changed ||= JSON.stringify(finished)!==JSON.stringify(graph);
  return changed ? [{kind:'scene.machines.set',scene_id:scene.scene_id,machine_logic:finished}] : [];
}
export function updateFlowDefinition(scene: Scene, alias: string, definition: FlowDefinition): Command[] {
  const updateGraph=(graph:Scene['machine_logic'])=>{
    graph.flowcharts=graph.flowcharts!.map(f=>f.flowchart_id===alias?{...definition,flowchart_id:alias}:f);
      bindFlowActionCalls(graph,definition);
    for(const route of graph.routes)for(const node of route.response?.nodes??[]){
      if(node.kind!=='call'||node.flowchart_ref!==alias)continue;
      finishDisconnectedOutputs(route,node,definition.outputs);
    }
  };
  const owner = behaviors(scene).behaviors.find(b => b.machine_logic.flowcharts?.some(f => f.flowchart_id === alias));
  if (owner) return changeBehavior(scene, owner.behavior_id, b => updateGraph(b.machine_logic));
  if (scene.machine_logic.flowcharts?.some(f => f.flowchart_id === alias)) {
    const graph=structuredClone(scene.machine_logic);updateGraph(graph);
    let staged={...scene,machine_logic:graph};const extra:Command[]=[];
    for(const use of uses(staged,alias))for(const c of claimFlowActionWrites(staged,definition,use.route.route_id)){if(c.kind==='scene.machines.set')staged={...staged,machine_logic:c.machine_logic as Scene['machine_logic']};else extra.push(c);}
    return [...extra,{kind:'scene.machines.set',scene_id:scene.scene_id,machine_logic:staged.machine_logic}];
  }
  // Preserve explicitly shared definitions already authored by previous versions.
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
  if (isGridFlow(def) || isPropertyFlow(def)) return true;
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
export function propertyCheckFlow(def:FlowDefinition,valueType:"int32"|"bool"="int32"):FlowDefinition {
 const flow=checkFlow(def);
 flow.parameters=[{parameter_id:"value",type:"property",access:"read",value_type:valueType},{parameter_id:"limit",type:valueType==='bool'?'boolean':'int32'}];
 flow.nodes[0].condition={kind:"property.compare",property_ref:{parameter_ref:"value"},operator:"eq",value:{parameter_ref:"limit"}};
 return flow;
}
export function isPropertyFlow(def?:FlowDefinition):boolean {
 if(!def)return false;
 const type=def.parameters.find(p=>p.parameter_id==='value')?.value_type==='bool'?'bool':'int32';
 const expected=propertyCheckFlow(blankFlow(def.flowchart_id),type);
 const condition=def.nodes.find(n=>n.node_id===def.root)?.condition as Record<string,unknown>|undefined;
 if(!condition||!Object.hasOwn(operators,String(condition.operator)))return false;
 expected.nodes[0].condition={...(expected.nodes[0].condition as object),operator:condition.operator};
 const same=(a:unknown,b:unknown):boolean=>{
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
  const left=a as Record<string,unknown>,right=b as Record<string,unknown>;
  return Object.keys(left).length===Object.keys(right).length&&Object.keys(right).every(k=>Object.hasOwn(left,k)&&same(left[k],right[k]));
 };
 return def.parameters.length===2&&expected.parameters.every(p=>same(def.parameters.find(x=>x.parameter_id===p.parameter_id),p))&&def.outputs.length===2&&expected.outputs.every(o=>same(def.outputs.find(x=>x.output_id===o.output_id),o))&&def.root===expected.root&&def.nodes.length===3&&expected.nodes.every(n=>same(def.nodes.find(x=>x.node_id===n.node_id),n));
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
// Compatibility/test fixture for an existing one-check flowchart, not a palette tool.
export function conditionFlow(def:FlowDefinition):FlowDefinition {
 return {...def,display_name:'Condition',parameters:[],layout:{...(def.layout as object??{}),conditionComponent:true},outputs:[{output_id:'out',label:'True'},{output_id:'blocked',label:'False'}],root:'condition',nodes:[{node_id:'condition',kind:'decision',label:'Condition',condition:{binding:{variable_scope:'package',variable_ref:'unconfigured'},operator:'eq',value:0},when_true:{label:'True',next:'pass'},when_false:{label:'False',next:'blocked'}},{node_id:'pass',kind:'return',output_ref:'out'},{node_id:'blocked',kind:'return',output_ref:'blocked'}]};
}
export function placeFlow(_doc: DocumentResult, scene: Scene, empty=false) {
  const id=nextId("flow",flowPlacements(scene).map(f=>f.flowchart_id));
  const local={...blankFlow(id),layout:{responseLocal:true}};
  const definition=empty?{...local,outputs:[],root:"unconnected",nodes:[]}:local;
  return {id,definition,commands:[{kind:"scene.machines.set",scene_id:scene.scene_id,machine_logic:{...scene.machine_logic,flowcharts:[...(scene.machine_logic.flowcharts??[]),definition]}}] as Command[]};
}

function routeCommand(scene: Scene, route: Route): Command {
  return { kind: "scene.response.set", scene_id: scene.scene_id, route };
}
function defaultArguments(def: FlowDefinition) {
  return {...(def.parameters.some(p=>p.parameter_id==="limit") ? { limit: def.parameters.find(p=>p.parameter_id==="limit")?.type==="boolean"?false:0 } : {}),...actionData(def).actionBindings};
}
export function attachFlow(
  scene: Scene,
  alias: string,
  def: FlowDefinition,
  routeId: string,
  draft?: FlowCheckDraft,
): Command[] {

  const existing=uses(scene,alias);
  if(existing.length===1&&!existing[0].route.from_states.length)return reattachResponse(scene,routeId,existing[0].route.route_id);
  if (existing.length)
    throw Error(
      "This flowchart placement already has an input. Place another and choose the existing definition to share its logic.",
    );
  const route = scene.machine_logic.routes.find((r) => r.route_id === routeId);
  const chain = route && linearResponse(route);
  if (!route || !chain || chain.calls.length)
    throw Error(
      "Choose a transition without an existing flowchart for this first check.",
    );
  // Newly placed flows adopt their caller's local scope. Existing shared links stay intact.
  const scopeOwner=behaviorSelection(scene,routeId);
  let scopeCommand:Command|undefined;
  if(scopeOwner&&scene.machine_logic.flowcharts?.some(f=>f.flowchart_id===alias)){
    const graph=structuredClone(scene.machine_logic);
    const all=graph.instance_behaviors as ReturnType<typeof behaviors>;
    const owner=all.behaviors.find(b=>b.behavior_id===scopeOwner.behavior.behavior_id)!;
    owner.machine_logic.flowcharts=[...(owner.machine_logic.flowcharts??[]),def];
    graph.flowcharts=graph.flowcharts!.filter(f=>f.flowchart_id!==alias);
    scene={...scene,machine_logic:graph};
    scopeCommand={kind:'scene.machines.set',scene_id:scene.scene_id,machine_logic:graph};
  }
  const response = structuredClone(route.response!);
  const id = nextId(
    "flow_call",
    response.nodes.map((n) => n.node_id),
  );
  const continuations: Record<string, string> = { out: response.root };
  for(const output of def.outputs.filter(o=>o.output_id!=="out")) {
    const terminal=nextId("output_end",response.nodes.map(n=>n.node_id));
    response.nodes.push({node_id:terminal,kind:"return"});
    continuations[output.output_id]=terminal;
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
  const staged={...scene,machine_logic:{...scene.machine_logic,routes:scene.machine_logic.routes.map(r=>r.route_id===routeId?connected:r)}};
  return [...(scopeCommand?[scopeCommand]:[]),routeCommand(scene, connected),...(!scopeOwner?claimFlowActionWrites(staged,def,routeId):[])];
}
// Adding a condition deliberately gives every use the same two output meanings:
// Pass preserves its authored continuation; Blocked ends without a State change.
export function addCondition(
  doc: DocumentResult,
  definitionId: string,
  kind: "variable"|"grid"|"property" = "variable",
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
  if(response.root===call.node_id)response.root=continuationNext(exits.out);
  response.nodes.forEach(n=>{if(n.next===call.node_id)n.next=continuationNext(exits.out);});
  response.nodes = response.nodes.filter(
    (n) => n.node_id !== call.node_id && n.node_id !== continuationNext(exits.blocked),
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
        // Subsequent ownership commands replace the complete graph. Stage the
        // newly selected link so they cannot restore the previous definition.
        flowcharts: scene.machine_logic.flowcharts?.filter(f=>f.flowchart_id!==alias),
        flowchart_links: [...(scene.machine_logic.flowchart_links??[]).filter(l=>l.flowchart_id!==alias),{flowchart_id:alias,definition_ref:definitionId}],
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
  kind: "variable"|"grid"|"property" = "variable",
) {
  const def = (kind==="grid"?gridCheckFlow:kind==="property"?propertyCheckFlow:checkFlow)(
    blankFlow(
      nextId(
        "flow",
        (doc.document.project.flowchart_definitions ?? []).map(
          (f) => f.flowchart_id,
        ),
      ),
    ),
  );
  def.display_name = kind==="grid"?"Cell clear":kind==="property"?"Object property":"Variable check";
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
  if (!def) return "Missing flowchart";
  if (!def.parameters.length) {
    const checks=def.nodes.filter(n=>n.kind==='decision'||n.kind==='target');
    if(checks.length>1)return `${checks.length} checks`;
    const node=checks[0];if(!node)return def.nodes.some(n=>n.kind==='send_input')?'Send event':'In / Out';
    if(node.kind==='target')return 'Check group in range';
    const c=node.condition as {kind?:string;destination_ref?:string;property_ref?:string;binding?:{variable_ref?:string};operator:keyof typeof operators;value:number|boolean};
    if(c.kind==='destination.clear')return scene?`${destinationLabel(scene,c.destination_ref)} - clear`:'Cell clear';
    const name=c.binding?.variable_ref??c.property_ref??'Choose value';
    return typeof c.value==='boolean'?`if ${(c.operator==='eq'?c.value:!c.value)?'':'not '}${name}`:`${name} ${operators[c.operator]??'='} ${c.value}`;
  }
  if(isGridFlow(def))return scene?`${destinationLabel(scene,(call?.arguments as {cell?:string})?.cell)} · clear`:"Cell clear";
  if(isPropertyFlow(def)){
    const args=call?.arguments as {value?:string;limit?:number|boolean}|undefined;
    const op=(def.nodes.find(n=>n.node_id===def.root)?.condition as {operator:keyof typeof operators}).operator;
    const name=args?.value??"Choose property";
    return typeof args?.limit==='boolean' ? `if ${ (op==='eq'?args.limit:!args.limit)?'':'not '}${name}` : `${name} ${operators[op]} ${args?.limit??0}`;
  }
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
    const targetOwner=scene.machine_logic.machines.find(m=>m.states.includes(target??''));
    if(target&&(!scene.states.some(s=>s.state_id===target)||targetOwner&&owner&&targetOwner!==owner))throw Error('Choose a State in the same machine or a staged State.');
    const response = structuredClone(route.response!);
    const id = linearResponse(route)?.blockedTerminal?.node_id;
    const end = response.nodes.find(n => n.node_id === id);
    if (!end || end.kind !== "return" || (end.target_scene && !end.scene_exit_ref))
      throw Error("This output contains other logic; its wiring was preserved.");
    delete end.target_state;
    delete end.target_scene;delete end.scene_exit_ref;
    if (target) end.target_state = target;
    return routeCommand(scene, {...route,response});
  });
}
export function connectFlowOutput(scene:Scene,alias:string,output:string,target:string):Command[]{
 return uses(scene,alias).map(({route,call})=>{
  const owner=scene.machine_logic.machines.find(m=>m.machine_id===route.machine_ref),targetOwner=scene.machine_logic.machines.find(m=>m.states.includes(target));
  if(!scene.states.some(s=>s.state_id===target)||owner&&targetOwner&&owner!==targetOwner)throw Error('Choose a State in this machine or a staged State.');
  const response=structuredClone(route.response!),c=response.nodes.find(n=>n.node_id===call.node_id)!,exits=c.continuations as Record<string,unknown>;
  let node=response.nodes.find(n=>n.node_id===continuationNext(exits[output]));const seen=new Set<string>();
  while(node&&typeof node.next==='string'&&!seen.has(node.node_id)){seen.add(node.node_id);node=response.nodes.find(n=>n.node_id===node!.next);}
  if(node&&node.kind!=='return')throw Error('This output contains branching logic; it was preserved.');
  if(!node){node={node_id:nextId('output_end',response.nodes.map(n=>n.node_id)),kind:'return'};response.nodes.push(node);exits[output]=retargetContinuation(exits[output],node.node_id);}
  if(node.target_scene&&!node.scene_exit_ref)throw Error('This compatibility Scene ending has been preserved.');
  delete node.target_scene;delete node.scene_exit_ref;
  node.target_state=target;return routeCommand(scene,{...route,response});
 });
}
