const { test } = require("node:test");
const assert = require("node:assert/strict");
const flow = require("../dist-test/browser-model/flowAuthoring.js");
const model = require("../dist-test/browser-model/model.js");
const visual = require("../dist-test/browser-model/visualAuthoring.js");
const layout = require("../dist-test/browser-model/layout.js");
function fixture() {
  const scene = {
    scene_id: "main",
    objects: [],
    states: [{ state_id: "a" }, { state_id: "b" }],
    machine_logic: {
      machines: [{ machine_id: "main", states: ["a", "b"] }],
      routes: [
        {
          route_id: "r",
          machine_ref: "main",
          from_states: ["a"],
          response: {
            root: "move",
            nodes: [
              {
                node_id: "move",
                kind: "actions",
                actions: [
                  {
                    kind: "object.move_by",
                    object_ref: "player",
                    dx: 8,
                    dy: 0,
                  },
                ],
                next: "end",
              },
              { node_id: "end", kind: "return", target_state: "b" },
            ],
          },
        },
      ],
    },
  };
  return {
    document: { project: { flowchart_definitions: [] }, scenes: [scene] },
  };
}
test("flow placement has no implicit connections, variables, or machines", () => {
  const doc = fixture(),
    before = JSON.stringify(doc);
  const added = flow.placeFlow(doc, doc.document.scenes[0]);
  assert.deepEqual(
    added.commands.map((c) => c.kind),
    ["project.flowchart.set", "scene.flowchart.link"],
  );
  assert.equal(added.definition.outputs.length, 1);
  assert.equal(added.definition.parameters.length, 0);
  assert.equal(JSON.stringify(doc), before);
});
test("inserting/removing a check and deleting its action preserve the authored path", () => {
  const doc = fixture(),
    s = doc.document.scenes[0],
    original = structuredClone(s.machine_logic.routes[0]);
  const def = flow.checkFlow(flow.blankFlow("check"));
  s.machine_logic.routes = [flow.attachFlow(s, "check", def, "r")[0].route];
  assert.equal(model.routeDestination(s.machine_logic.routes[0]), "b");
  assert.equal(visual.moveActions(s.machine_logic.routes[0]).length, 1);
  assert.equal(s.machine_logic.routes[0].response.root, "flow_call_1");
  const disconnected = model.disconnectRoute(s, "r").route;
  assert.equal(model.routeDestination(disconnected), undefined);
  s.machine_logic.routes = [disconnected];
  s.machine_logic.routes = [model.connectRoute(s, "r", "b").route];
  const removedAction = visual.removeMoveAction(s, "r", "move", 0)[0].route;
  assert.equal(model.routeDestination(removedAction), "b");
  assert.equal(model.linearResponse(removedAction).calls.length, 1);
  assert.deepEqual(
    flow.removeFlowFromRoute(s, "r", "check")[0].route,
    original,
  );
  const deleted = flow.removePlacement(s, "check")[0].route;
  assert.equal(
    model.routeDestination(deleted),
    undefined,
    "Deleting the flow node does not silently bypass its check",
  );
  assert.equal(
    visual.moveActions(deleted).length,
    1,
    "Disconnecting keeps authored actions",
  );
});
test("layout round-trips independent flow positions without gameplay changes", () => {
  const doc = fixture(),
    s = doc.document.scenes[0];
  s.machine_logic.flowchart_links = [
    { flowchart_id: "flow_1", definition_ref: "check" },
  ];
  const before = JSON.stringify(doc);
  const moved = layout.moveItem(
    layout.emptyLayout(),
    doc,
    s,
    "flow",
    "flow_1",
    { x: 231, y: 450 },
  );
  assert.deepEqual(layout.readLayout(moved), moved);
  assert.deepEqual(layout.pruneLayout(moved, doc), moved);
  assert.equal(JSON.stringify(doc), before);
});
test("unsupported flow bodies and extra branch destinations are never flattened", () => {
  const doc = fixture(),
    s = doc.document.scenes[0],
    def = flow.checkFlow(flow.blankFlow("check"));
  const unsupported = structuredClone(def);
  unsupported.nodes.push({
    node_id: "extra",
    kind: "return",
    output_ref: "out",
  });
  assert.equal(flow.editableFlow(unsupported), false);
  assert.throws(
    () => flow.attachFlow(s, "check", unsupported, "r"),
    /preserved/,
  );
  const r = flow.attachFlow(s, "check", def, "r")[0].route;
  r.response.nodes.find((n) => n.node_id === "blocked_1").target_state = "a";
  assert.equal(model.linearResponse(r), null);
});

test("save serialization order does not turn a supported check into a read-only flow", () => {
  const def = flow.checkFlow(flow.blankFlow("check"));
  def.parameters = def.parameters
    .map((p) => Object.fromEntries(Object.entries(p).reverse()))
    .reverse();
  const check = def.nodes.find((n) => n.kind === "decision");
  check.condition = Object.fromEntries(
    Object.entries(check.condition).reverse(),
  );
  assert.equal(flow.editableFlow(def), true);
});

test("condition labels use compact logical operators without changing source", () => {
  const def = flow.checkFlow(flow.blankFlow("check"));
  const call = {
    arguments: { value: { variable_ref: "movement_enabled" }, limit: 0 },
  };
  const check = def.nodes.find((n) => n.node_id === def.root);
  for (const [operator, symbol] of Object.entries({
    eq: "=",
    ne: "≠",
    lt: "<",
    le: "≤",
    gt: ">",
    ge: "≥",
  })) {
    check.condition.operator = operator;
    const original = JSON.stringify(def);
    assert.equal(
      flow.conditionLabel(def, call),
      `movement_enabled ${symbol} 0`,
    );
    assert.equal(JSON.stringify(def), original);
  }
});

test('Boolean labels express the checked truth value without rewriting logic',()=>{
 const def=flow.checkFlow(flow.blankFlow('check'));def.parameters=flow.checkParameters('bool');
 for(const [operator,limit,label] of [['eq',true,'if movement_enabled'],['eq',false,'if not movement_enabled'],['ne',true,'if not movement_enabled'],['ne',false,'if movement_enabled']]){
   def.nodes[0].condition.operator=operator;
   const call={arguments:{value:{variable_ref:'movement_enabled'},limit}},before=JSON.stringify({def,call});
   assert.equal(flow.conditionLabel(def,call),label);
   assert.equal(JSON.stringify({def,call}),before);
 }
 assert.equal(flow.conditionLabel(def,{arguments:{limit:true}}),'Choose variable');
});
