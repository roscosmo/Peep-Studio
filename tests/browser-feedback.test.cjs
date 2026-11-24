const test = require("node:test");
const assert = require("node:assert/strict");
const {
  authoringFeedback,
  issueTarget,
} = require("../dist-test/browser-model/authoringFeedback.js");
const {
  connectRoute,
  disconnectRoute,
} = require("../dist-test/browser-model/model.js");
function fixture() {
  const route = {
    route_id: "response_1",
    machine_ref: "controls",
    event_ref: "a",
    from_states: ["idle"],
    response: {
      root: "unconnected",
      nodes: [{ node_id: "destination", kind: "return" }],
    },
  };
  return {
    document: {
      scenes: [
        {
          scene_id: "main",
          display_name: "Main",
          states: [{ state_id: "idle", display_name: "Waiting" }],
          input_actions: [
            { action_id: "a", logical_source: "BUTTON_A", event_kind: "press" },
          ],
          machine_logic: {
            machines: [
              {
                machine_id: "controls",
                display_name: "Player controls",
                states: ["idle"],
              },
            ],
            events: [],
            routes: [route],
          },
        },
      ],
    },
    issues: [],
    execution_issues: [
      {
        code: "TERMINAL_ORDER_UNAVAILABLE",
        path: "scenes",
        message: "scene[main].routes[response_1].response: unknown root",
      },
    ],
  };
}
test("unwired feedback uses authored names and retains original diagnostics without mutating source", () => {
  const doc = fixture(),
    before = JSON.stringify(doc);
  const feedback = authoringFeedback(doc);
  assert.equal(feedback.errors.length, 0);
  assert.equal(feedback.unfinished.length, 1);
  const item = feedback.unfinished[0];
  assert.equal(item.title, "A pressed has no destination yet");
  assert.equal(item.location, "Main / Player controls / Waiting");
  assert.deepEqual(item.stateIds, ["idle"]);
  assert.equal(item.routeId, "response_1");
  assert.deepEqual(item.technical, doc.execution_issues);
  assert.equal(JSON.stringify(doc), before);
});
test("all unfinished routes are listed even if backend reports only the first; identical ids resolve in the correct Scene", () => {
  const doc = fixture();
  const other = structuredClone(doc.document.scenes[0]);
  other.scene_id = "room2";
  other.display_name = "Room 2";
  doc.document.scenes.push(other);
  const issue = {
    ...doc.execution_issues[0],
    message: "scene[room2].routes[response_1].response: unknown root",
  };
  doc.execution_issues = [issue, issue];
  const feedback = authoringFeedback(doc);
  assert.equal(feedback.unfinished.length, 2);
  assert.equal(feedback.unfinished[0].technical.length, 0);
  assert.equal(feedback.unfinished[1].technical.length, 1);
  assert.deepEqual(issueTarget(doc, issue), {
    sceneId: "room2",
    routeId: "response_1",
  });
});
test("unknown roots and unrelated failures are not disguised as unfinished connections", () => {
  const doc = fixture();
  doc.execution_issues.push({
    code: "TERMINAL_ORDER_UNAVAILABLE",
    path: "scenes",
    message: "scene[main].routes[response_1].response: invalid writer",
  });
  assert.equal(authoringFeedback(doc).errors.length, 1);
  doc.document.scenes[0].machine_logic.routes[0].response.root = "misspelled";
  assert.equal(authoringFeedback(doc).unfinished.length, 0);
  assert.equal(authoringFeedback(doc).errors.length, 2);
});
test("connecting or Stay clears unfinished feedback; undo and disconnected action paths restore it", () => {
  const doc = fixture(),
    scene = doc.document.scenes[0],
    original = structuredClone(scene.machine_logic.routes[0]);
  scene.machine_logic.routes[0] = connectRoute(scene, "response_1", null).route;
  doc.execution_issues = [];
  assert.equal(authoringFeedback(doc).unfinished.length, 0);
  scene.machine_logic.routes[0] = original;
  assert.equal(authoringFeedback(doc).unfinished.length, 1);
  scene.machine_logic.routes[0] = connectRoute(
    scene,
    "response_1",
    "idle",
  ).route;
  const response = scene.machine_logic.routes[0].response;
  response.root = "move";
  response.nodes.push({
    node_id: "move",
    kind: "actions",
    actions: [],
    next: "destination",
  });
  scene.machine_logic.routes[0] = disconnectRoute(scene, "response_1").route;
  assert.match(
    authoringFeedback(doc).unfinished[0].guidance,
    /actions are still/,
  );
});

test('Run readiness identifies the authored Scene and distinguishes missing machine, State and Start wiring',()=>{
 const {describeSceneIssue}=require('../dist-test/browser-model/authoringFeedback.js');
 const issue={code:'TERMINAL_ORDER_UNAVAILABLE',path:'scenes[garden]',message:'Connect at least one machine initial State before Run'};
 const s={scene_id:'garden',display_name:'Courtyard',states:[],objects:[],input_actions:[]},doc={document:{scenes:[s]}};
 const before=JSON.stringify(doc);let result=describeSceneIssue(doc,issue);assert.equal(result.message,'Courtyard: add a machine before Run.');assert.equal(result.readiness.kind,'machine');assert.deepEqual(result.technical,[issue]);assert.equal(result.path,issue.path);assert.equal(JSON.stringify(doc),before);
 s.machine_logic={machines:[{machine_id:'m',display_name:'Player logic',states:[],entry_state:null}],routes:[],events:[]};result=describeSceneIssue(doc,issue);assert.equal(result.message,'Courtyard / Player logic: add a State before Run.');assert.equal(result.readiness.machineId,'m');assert.equal(result.readiness.kind,'state');
 s.states=[{state_id:'arrival',display_name:'Arrival'}];s.machine_logic.machines[0].states=['arrival'];result=describeSceneIssue(doc,issue);assert.equal(result.message,'Courtyard / Player logic: connect an initial State before Run.');assert.match(result.guidance,/Start marker/);assert.equal(result.readiness.kind,'entry');
 const unknown={code:'FUTURE_FAILURE',path:'scenes[garden]',message:'A different failure'};result=describeSceneIssue(doc,unknown);assert.equal(result.message,'Courtyard: A different failure');assert.equal(result.readiness,undefined);assert.deepEqual(result.technical,[unknown]);
});

test('parallel backend readiness reports consolidate one Scene repair and retain both exact diagnostics',()=>{
 const doc={document:{scenes:[{scene_id:'garden',display_name:'Courtyard',objects:[],input_actions:[],states:[{state_id:'arrival'}],machine_logic:{machines:[{machine_id:'m',display_name:'Player logic',states:['arrival'],entry_state:null}],routes:[],events:[]}}]},execution_issues:[{code:'TERMINAL_ORDER_UNAVAILABLE',path:'scenes[garden]',message:'Connect at least one machine initial State before Run'}],target_issues:[{code:'AUTHORING_MACHINE_REQUIRED',path:'scenes[garden].machine_logic.machines',message:'The current map/machine execution profile requires a configured machine; source editing does not'}]};
 const before=JSON.stringify(doc),feedback=authoringFeedback(doc);assert.equal(feedback.errors.length,1);assert.equal(feedback.errors[0].readiness.kind,'entry');assert.equal(feedback.errors[0].technical.length,2);assert.deepEqual(feedback.errors[0].technical,[...doc.execution_issues,...doc.target_issues]);assert.equal(JSON.stringify(doc),before);
});
