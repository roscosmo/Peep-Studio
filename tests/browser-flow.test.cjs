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
    ["scene.machines.set"],
  );
  assert.deepEqual(added.commands[0].machine_logic.routes,doc.document.scenes[0].machine_logic.routes);
  assert.deepEqual(added.commands[0].machine_logic.machines,doc.document.scenes[0].machine_logic.machines);
  assert.deepEqual(added.commands[0].machine_logic.flowcharts,[added.definition]);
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
test("unsupported flow bodies and Scene destinations are never flattened", () => {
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
  const before=JSON.stringify(unsupported);
  const attached=flow.attachFlow(s,"check",unsupported,"r")[0].route;
  assert.equal(attached.response.nodes.find(n=>n.kind==="call").flowchart_ref,"check");
  assert.equal(JSON.stringify(unsupported),before);
  const r = flow.attachFlow(s, "check", def, "r")[0].route;
  r.response.nodes.find((n) => n.node_id === "output_end_1").target_scene = "other_scene";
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

test("Blocked output connects independently and can be disconnected without changing Pass", () => {
 const doc=fixture(),s=doc.document.scenes[0],def=flow.checkFlow(flow.blankFlow("check"));
 s.machine_logic.routes=[flow.attachFlow(s,"check",def,"r")[0].route];
 const original=structuredClone(s.machine_logic.routes[0]);
 const connected=flow.connectBlockedOutput(s,"check","a")[0].route;
 assert.equal(flow.blockedDestination(connected,"check"),"a");
 assert.equal(model.routeDestination(connected),"b");
 assert.deepEqual(model.linearResponse(connected).actions,model.linearResponse(original).actions);
 assert.deepEqual(s.machine_logic.routes[0],original);
 s.machine_logic.routes=[connected];
 const disconnected=flow.connectBlockedOutput(s,"check")[0].route;
 assert.deepEqual(disconnected,original);
 assert.throws(()=>flow.connectBlockedOutput(s,"check","missing"),/same machine/);
});

test("Blocked output arrow and bend placement survive layout serialization",()=>{
 const doc=fixture(),s=doc.document.scenes[0];
 let saved=layout.emptyLayout();
 saved.scenes.main={machines:{},states:{},connections:{"blocked:r:a":{target:"b",port:"entry-top-left:left"}},
   arrowOrders:{"b:entry-top-left:left":["blocked:r:a"]},
   wireRoutes:{"blocked:r:a":{source:{x:10,y:20},points:[{x:10,y:70},{x:80,y:70}]}}};
 assert.deepEqual(layout.readLayout(saved),saved);
 assert.deepEqual(layout.pruneLayout(saved,doc),saved);
});

test("changing a check definition preserves its Blocked destination",()=>{
 const doc=fixture(),s=doc.document.scenes[0],def=flow.checkFlow(flow.blankFlow("check"));
 doc.document.project.flowchart_definitions=[def,flow.blankFlow("blank")];
 s.machine_logic.flowchart_links=[{flowchart_id:"check",definition_ref:"check"}];
 s.machine_logic.routes=[flow.attachFlow(s,"check",def,"r")[0].route];
 s.machine_logic.routes=[flow.connectBlockedOutput(s,"check","a")[0].route];
 const changes=flow.chooseDefinition(doc,s,"check","check");
 assert.equal(flow.blockedDestination(changes.filter(c=>c.kind==='scene.response.set').at(-1).route,"check"),"a");
 assert.throws(()=>flow.chooseDefinition(doc,s,"check","blank"),/Disconnect the Blocked output/);
});

test("unwired grid settings survive history and serialization then bind only on explicit connection",()=>{
 const doc=fixture(),scene=doc.document.scenes[0];
 scene.world={entities:[{entity_id:'enemy',display_name:'Enemy'}]};
 scene.machine_logic.flowchart_links=[{flowchart_id:'check',definition_ref:'check'}];
 const def=flow.gridCheckFlow(flow.blankFlow('check'));
 doc.document.project.flowchart_definitions=[def];
 const before=JSON.stringify(scene);
 const journal=new layout.EditHistory();journal.reset(layout.emptyLayout());
 const saved={version:1,scenes:{main:{machines:{},states:{},flowChecks:{check:{entityId:'enemy',direction:'left',includeObjects:false}}}}};
 journal.record('layout',saved);
 journal.finish('undo');assert.deepEqual(journal.layout,layout.emptyLayout());
 journal.finish('redo');assert.deepEqual(journal.layout,saved);
 assert.deepEqual(layout.readLayout(saved),saved);
 assert.deepEqual(layout.pruneLayout(saved,doc),saved);
 assert.equal(JSON.stringify(scene),before,'Configuration does not generate a route or edit source');
 const commands=flow.attachFlow(scene,'check',def,'r',saved.scenes.main.flowChecks.check);
 const graph=commands.find(c=>c.kind==='scene.machines.set').machine_logic;
 assert.deepEqual(graph.destinations[0],{destination_id:'cell_1',entity_ref:'enemy',cell:{kind:'adjacent',direction:'left'},include_actors:false});
 const route=commands.find(c=>c.kind==='scene.response.set').route;
 assert.equal(route.response.nodes.find(n=>n.kind==='call').arguments.cell,'cell_1');
 assert.equal(model.routeDestination(route),'b');
 assert.deepEqual(model.linearResponse(route).actions,model.linearResponse(scene.machine_logic.routes[0]).actions);
 assert.throws(()=>flow.attachFlow(scene,'check',def,'r',{entityId:'deleted',direction:'left',includeObjects:true}),/Choose an object/);
});


test("Blocked actions preserve both paths, reorder locally, and survive reconnect/delete",()=>{
 const doc=fixture(),s=doc.document.scenes[0],def=flow.checkFlow(flow.blankFlow('check'));
 s.machine_logic.flowchart_links=[{flowchart_id:'check',definition_ref:'check'}];
 s.machine_logic.routes=[flow.attachFlow(s,'check',def,'r')[0].route];
 s.machine_logic.routes=[flow.connectBlockedOutput(s,'check','a')[0].route];
 const apply=result=>{s.machine_logic.routes=[result.commands[0].route];return result;};
 const before=JSON.stringify(model.linearResponse(s.machine_logic.routes[0]).actions);
 const first=apply(visual.addMoveAction(s,'r',0,'blocked'));
 apply(visual.addMoveAction(s,'r',1,'blocked'));
 const r=()=>s.machine_logic.routes[0];
 assert.equal(visual.moveActions(r(),'blocked').length,2);
 assert.equal(JSON.stringify(model.linearResponse(r()).actions),before);
 assert.equal(flow.blockedDestination(r(),'check'),'a');
 assert.equal(model.routeDestination(r()),'b');
 const [a,b]=visual.moveActions(r(),'blocked');
 s.machine_logic.routes=[visual.updateMoveAction(s,'r',a.nodeId,a.index,{kind:'object.move_by',object_ref:'one',dx:1,dy:0}).at(-1).route];
 s.machine_logic.routes=[visual.updateMoveAction(s,'r',b.nodeId,b.index,{kind:'object.move_by',object_ref:'two',dx:2,dy:0}).at(-1).route];
 apply(visual.reorderAction(s,'r',a.nodeId,a.index,1));
 assert.deepEqual(visual.moveActions(r(),'blocked').map(a=>a.action.object_ref),['two','one']);
 assert.throws(()=>visual.reorderAction(s,'r',b.nodeId,b.index,1),/cannot move further/);
 s.machine_logic.routes=[flow.connectBlockedOutput(s,'check','b')[0].route];
 assert.equal(visual.moveActions(r(),'blocked').length,2);
 assert.equal(flow.blockedDestination(r(),'check'),'b');
 s.machine_logic.routes=[visual.removeMoveAction(s,'r',first.id,0)[0].route];
 assert.equal(visual.moveActions(r(),'blocked').length,1);
 assert.equal(model.routeDestination(r()),'b');
 assert.equal(flow.blockedDestination(r(),'check'),'b');
});

test("direct decision paths use the same action tools without crossing outcomes",()=>{
 const s=fixture().document.scenes[0];s.machine_logic.routes[0].response={root:'check',nodes:[
 {node_id:'check',kind:'decision',condition:{kind:'destination.clear',destination_ref:'left'},when_true:{label:'Clear',next:'yes'},when_false:{label:'Blocked',next:'no'}},
 {node_id:'yes',kind:'return',target_state:'a'},{node_id:'no',kind:'return',target_state:'b'}]};
 for(const phase of ['before','after','blocked'])s.machine_logic.routes=[visual.addMoveAction(s,'r',0,phase).commands[0].route];
 const route=s.machine_logic.routes[0];
 for(const phase of ['before','after','blocked']){const a=visual.moveActions(route,phase);assert.equal(a.length,1);assert.equal(visual.actionPhase(route,a[0].nodeId),phase);assert.throws(()=>visual.reorderAction(s,'r',a[0].nodeId,0,1),/cannot move further/);}
 assert.equal(model.linearResponse(route).blockedTerminal.target_state,'b');
 const a=visual.moveActions(route,'blocked')[0];s.machine_logic.routes=[visual.removeMoveAction(s,'r',a.nodeId,a.index)[0].route];
 assert.equal(model.linearResponse(s.machine_logic.routes[0]).decision.when_false.next,'no');
});


test("property checks retain their shape and labels across serialized key order",()=>{
 const def=flow.propertyCheckFlow(flow.blankFlow('health'));
 def.nodes[0].condition.operator='le';
 const reorder=value=>Array.isArray(value)?value.map(reorder):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([k,v])=>[k,reorder(v)])):value;
 const reopened=reorder(def);reopened.parameters.reverse();reopened.nodes.reverse();
 assert.equal(flow.editableFlow(reopened),true);
 assert.equal(flow.conditionLabel(reopened,{arguments:{value:'Health',limit:0}}),'Health ≤ 0');
 const bool=flow.propertyCheckFlow(flow.blankFlow('alive'),'bool');
 assert.equal(flow.conditionLabel(bool,{arguments:{value:'Alive',limit:false}}),'if not Alive');
 reopened.nodes.push({node_id:'extra',kind:'return',output_ref:'out'});
 assert.equal(flow.editableFlow(reopened),false);
});


test("target outcomes retain independent action paths when actions are added and removed",()=>{
 const s=fixture().document.scenes[0];s.machine_logic.routes[0].response={root:'find',nodes:[
 {node_id:'find',kind:'target',actor_ref:'player',group_ref:'enemies',target_id:'selected',when_found:{label:'Found',next:'yes'},when_missing:{label:'Nothing found',next:'no'}},
 {node_id:'yes',kind:'return',target_state:'a'},{node_id:'no',kind:'return',target_state:'b'}]};
 for(const phase of ['before','after','blocked'])s.machine_logic.routes=[visual.addMoveAction(s,'r',0,phase).commands[0].route];
 for(const phase of ['before','after','blocked']){
  const r=s.machine_logic.routes[0],a=visual.moveActions(r,phase);assert.equal(a.length,1);assert.equal(visual.actionPhase(r,a[0].nodeId),phase);
  s.machine_logic.routes=[visual.removeMoveAction(s,'r',a[0].nodeId,a[0].index)[0].route];
 }
 const query=s.machine_logic.routes[0].response.nodes.find(n=>n.kind==='target');
 assert.equal(query.when_found.next,'yes');assert.equal(query.when_missing.next,'no');
});


test("local flow edits keep existing output wiring and finish disconnected new outputs without changing State",()=>{
 const doc=fixture(),s=doc.document.scenes[0],def=flow.blankFlow('local');
 s.machine_logic.flowcharts=[def];
 s.machine_logic.routes=[flow.attachFlow(s,'local',def,'r')[0].route];
 const next={...def,outputs:[...def.outputs,{output_id:'missing',label:'Nothing found'}]};
 const changed=flow.updateFlowDefinition(s,'local',next)[0].machine_logic;
 const call=changed.routes[0].response.nodes.find(n=>n.kind==='call');
 assert.equal(call.continuations.out,'move');assert.deepEqual(changed.routes[0].response.nodes.find(n=>n.node_id===call.continuations.missing),{node_id:call.continuations.missing,kind:'return'});
 assert.equal(s.machine_logic.flowcharts[0].outputs.length,1);
});
test("internal flow wiring rejects loops and action deletion preserves its line",()=>{
 const graph=require('../dist-test/browser-model/flowGraph.js');
 const def={...flow.blankFlow('local'),root:'act',nodes:[{node_id:'act',kind:'actions',actions:[],next:'pass'},{node_id:'pass',kind:'return',output_ref:'out'}]};
 assert.throws(()=>graph.wireFlow(def,'act','next','act'),/loop/);
 assert.equal(graph.removeFlowNode(def,'act').root,'pass');
 assert.equal(def.root,'act');
});
test("local flow internal positions survive layout pruning",()=>{
 const doc=fixture(),s=doc.document.scenes[0];s.machine_logic.flowcharts=[flow.blankFlow('local')];
 const moved=layout.moveItem(layout.emptyLayout(),doc,s,'flow','local.node.check',{x:80,y:120});
 assert.deepEqual(layout.pruneLayout(moved,doc).scenes.main.flows['local.node.check'],{x:80,y:120});
});

test("flow sockets stay on borders and survive layout save/read",()=>{
 const {borderPoint,flowSocket}=require('../dist-test/browser-model/flowBorder.js');
 assert.deepEqual(borderPoint({x:.4,y:1.2}),{x:.4,y:1});
 assert.deepEqual(borderPoint({x:-.2,y:.3}),{x:0,y:.3});
 const doc=fixture(),scene=doc.document.scenes[0],def=flow.blankFlow('local');
 scene.machine_logic.flowcharts=[def];
 const original=layout.emptyLayout(),source=JSON.stringify(doc);
 const moved=layout.moveItem(original,doc,scene,'flow','local.socket.out',{x:.4,y:1});
 const reopened=layout.readLayout(JSON.parse(JSON.stringify(layout.pruneLayout(moved,doc))));
 assert.deepEqual(reopened.scenes.main.flows['local.socket.out'],{x:.4,y:1});
 assert.deepEqual(flowSocket(def,'out',{out:reopened.scenes.main.flows['local.socket.out']}),{x:.4,y:1});
 assert.equal(JSON.stringify(doc),source);assert.deepEqual(original,layout.emptyLayout());
});

test('repair only disconnected caller outputs; preserve actions and wiring',()=>{
 const doc=fixture(),s=doc.document.scenes[0],def=flow.blankFlow('local');
 def.outputs.push({output_id:'missing',label:'Nothing found'});
 s.machine_logic.flowcharts=[def];
 s.machine_logic.routes=[flow.attachFlow(s,'local',def,'r')[0].route];
 const call=s.machine_logic.routes[0].response.nodes.find(n=>n.kind==='call');
 call.continuations.missing='unconnected';
 const before=structuredClone(s);
 const fixed=flow.repairDisconnectedFlowOutputs(s)[0].machine_logic;
 const repaired=fixed.routes[0].response.nodes.find(n=>n.kind==='call');
 assert.equal(repaired.continuations.out,call.continuations.out);
 assert.deepEqual(fixed.routes[0].response.nodes.filter(n=>n.node_id!==call.node_id).slice(0,-1),s.machine_logic.routes[0].response.nodes.filter(n=>n.node_id!==call.node_id && n.node_id!=='output_end_1'));
 assert.ok(!fixed.routes[0].response.nodes.some(n=>n.node_id==='output_end_1'));
 assert.deepEqual(s,before);
 assert.deepEqual(flow.repairDisconnectedFlowOutputs({...s,machine_logic:fixed}),[]);
 call.continuations.missing='deleted_real_node';
 const broken=flow.repairDisconnectedFlowOutputs(s)[0].machine_logic.routes[0].response;
 assert.equal(broken.nodes.find(n=>n.kind==='call').continuations.missing,'deleted_real_node');
});

test("actions before a custom-output flow remain editable with unfinished destinations", () => {
  const scene=fixture().document.scenes[0],route=scene.machine_logic.routes[0];
  route.response={root:'check',nodes:[
    {node_id:'check',kind:'call',flowchart_ref:'health',arguments:{},continuations:{out:'unconnected',output_1:'defeat'}},
    {node_id:'defeat',kind:'return',target_state:'b'},
  ]};
  const original=structuredClone(route.response);
  const first=visual.addMoveAction(scene,'r',0,'before');
  route.response=first.commands[0].route.response;
  assert.equal(route.response.root,first.id);
  assert.equal(route.response.nodes.find(n=>n.node_id===first.id).next,'check');
  assert.deepEqual(route.response.nodes.filter(n=>n.node_id!==first.id),original.nodes);
  const second=visual.addMoveAction(scene,'r',1,'before');
  route.response=second.commands[0].route.response;
  const changed=visual.updateMoveAction(scene,'r',first.id,0,{kind:'play_sfx',cue_ref:'hit'});
  route.response=changed.at(-1).route.response;
  assert.equal(visual.moveActions(route,'before')[0].action.cue_ref,'hit');
  const reordered=visual.reorderActionTo(scene,'r','before',0,1);
  route.response=reordered.commands[0].route.response;
  assert.equal(visual.moveActions(route,'before')[1].action.cue_ref,'hit');
  assert.deepEqual(route.response.nodes.find(n=>n.node_id==='check'),original.nodes[0]);
  for(const slot of [...visual.moveActions(route,'before')].reverse()){
    route.response=visual.removeMoveAction(scene,'r',slot.nodeId,slot.index)[0].route.response;
  }
  assert.deepEqual(route.response,original);
});
