const test=require('node:test');const assert=require('node:assert/strict');
const behavior=require('../dist-test/browser-model/behaviorAuthoring.js');const model=require('../dist-test/browser-model/model.js');const layout=require('../dist-test/browser-model/layout.js');
const source=()=>({scene_id:'main',display_name:'Main',states:[{state_id:'start',display_name:'Start',object_overrides:[]}],objects:[],input_actions:[],world:{entities:[{entity_id:'enemy',display_name:'Enemy',position:{x:1,y:1},position_writer:null,visual_ref:null}],map:{asset_ref:'world',cell_width:16,cell_height:16,occupancy:[]}},machine_logic:{model:'parallel',seed:1,machines:[{machine_id:'main',display_name:'Main',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}],routes:[],events:[],input_receivers:{},timer_receivers:{}}});
function attached(){const s=source(),created=behavior.attachBehavior(s,'enemy');s.machine_logic=created.commands[1].machine_logic;return s;}
test('behaviour creation adds an empty definition without states, routes, destinations or senders',()=>{const s=attached(),b=behavior.behaviors(s).behaviors[0];assert.deepEqual(b.states,[]);assert.deepEqual(b.machine_logic.routes,[]);assert.deepEqual(b.interface.inputs,[]);assert.equal(b.machine_logic.machines[0].entry_state,null);assert.equal(s.machine_logic.machines.length,1);assert.equal(s.machine_logic.routes.length,0);});
test('canvas projection is idempotent and leaves source identities intact',()=>{const s=attached(),before=JSON.stringify(s),view=behavior.behaviorScene(s);assert.deepEqual(behavior.behaviorScene(view),view);assert.equal(s.machine_logic.machines.length,1);assert.equal(view.machine_logic.machines.length,2);assert.equal(JSON.stringify(s),before);});
test('State placement translates to its definition without creating ordinary States or backend layout nodes',()=>{const s=attached(),view=behavior.behaviorScene(s),placed=model.createState(view,'behavior.behavior_1.self',{x:20,y:30});const commands=behavior.translateBehaviorCommands(s,placed.commands);assert.equal(commands.length,1);const graph=commands[0].machine_logic;assert.equal(graph.machines.length,1);assert.deepEqual(graph.instance_behaviors.behaviors[0].machine_logic.machines[0].states,['state_1']);assert.equal(graph.instance_behaviors.behaviors[0].machine_logic.machines[0].entry_state,null);assert.equal(graph.instance_behaviors.behaviors[0].states[0].state_id,'state_1');assert.ok(!JSON.stringify(graph).includes('behavior.behavior_'));});
test('editing projected definition preserves ordinary logic and updates shared name',()=>{const s=attached(),commands=behavior.changeBehavior(behavior.behaviorScene(s),'behavior_1',b=>b.machine_logic.machines[0].display_name='Left-right patrol');const translated=behavior.translateBehaviorCommands(s,commands)[0].machine_logic;assert.deepEqual(translated.machines,s.machine_logic.machines);assert.equal(translated.instance_behaviors.behaviors[0].machine_logic.machines[0].display_name,'Left-right patrol');});
test('behaviour layout survives cleanup and file parsing independently of source',()=>{const s=attached(),doc={document:{project:{},scenes:[s]}},l={version:1,scenes:{main:{machines:{'behavior.behavior_1.self':{x:600,y:50}},states:{}}}};assert.deepEqual(layout.readLayout(layout.pruneLayout(l,doc)),l);});

test("repair registers existing call and Self cell without changing states, responses, instances or source",()=>{
 const s=attached(),b=behavior.behaviors(s).behaviors[0];
 s.machine_logic.flowchart_links=[{flowchart_id:"left",definition_ref:"shared_left"}];
 s.machine_logic.destinations=[{destination_id:"cell",entity_ref:"enemy",cell:{kind:"adjacent",direction:"left"},include_actors:true}];
 b.machine_logic.routes=[{route_id:"turn",response:{root:"call",nodes:[{node_id:"call",kind:"call",flowchart_ref:"left",arguments:{cell:"cell"},continuations:{out:"move",blocked:"blocked"}},{node_id:"move",kind:"actions",actions:[{kind:"destination.move",destination_ref:"cell"}],next:"end"},{node_id:"end",kind:"return",target_state:"left"},{node_id:"blocked",kind:"return",target_state:"right"}]}}];
 const before=JSON.stringify(s),result=behavior.repairBehaviorReferences(s)[0],fixed=result.machine_logic.instance_behaviors.behaviors[0];
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(fixed.machine_logic.routes,b.machine_logic.routes);
 assert.deepEqual(fixed.states,b.states);
 assert.deepEqual(result.machine_logic.instance_behaviors.instances,behavior.behaviors(s).instances);
 assert.deepEqual(fixed.machine_logic.flowchart_links,s.machine_logic.flowchart_links);
 assert.deepEqual(fixed.destinations,[{destination_id:"cell",cell:{kind:"adjacent",direction:"left"},include_actors:true}]);
 assert.deepEqual(behavior.repairBehaviorReferences({...s,machine_logic:result.machine_logic}),[]);
});
test("repair never converts another object's cell to Self or overwrites existing local definitions",()=>{
 const s=attached(),b=behavior.behaviors(s).behaviors[0];
 s.machine_logic.flowchart_links=[{flowchart_id:"left",definition_ref:"scene_definition"}];
 s.machine_logic.destinations=[{destination_id:"cell",entity_ref:"player",cell:{kind:"adjacent",direction:"left"},include_actors:true}];
 b.machine_logic.flowchart_links=[{flowchart_id:"left",definition_ref:"local_definition"}];
 b.machine_logic.routes=[{response:{nodes:[{kind:"call",flowchart_ref:"left",arguments:{cell:"cell"}}]}}];
 assert.deepEqual(behavior.repairBehaviorReferences(s),[]);
});
test("normal behavior edits register bindings atomically and explicit direction changes update Self",()=>{
 const s=attached(),b=behavior.behaviors(s).behaviors[0];
 s.machine_logic.flowchart_links=[{flowchart_id:"left",definition_ref:"clear"}];
 s.machine_logic.destinations=[{destination_id:"cell",entity_ref:"enemy",cell:{kind:"adjacent",direction:"left"},include_actors:true}];
 const route={route_id:"behavior.behavior_1.turn",machine_ref:"behavior.behavior_1.self",event_ref:"behavior.behavior_1.turn",from_states:[],response:{root:"call",nodes:[{node_id:"call",kind:"call",flowchart_ref:"left",arguments:{cell:"cell"}}]}};
 const command=behavior.translateBehaviorCommands(s,[{kind:"scene.response.set",scene_id:"main",route}])[0];
 const next={...s,machine_logic:command.machine_logic},updated=structuredClone(next.machine_logic);
 updated.destinations[0].cell.direction="right";
 const changed=behavior.translateBehaviorCommands(next,[{kind:"scene.machines.set",scene_id:"main",machine_logic:updated}]).at(-1);
 assert.equal(changed.machine_logic.instance_behaviors.behaviors[0].destinations[0].cell.direction,"right");
});

test('input names reuse first spelling without case sensitivity',()=>{
 let s=attached();let b=behavior.behaviors(s).behaviors[0];b.machine_logic.machines[0].states=['left','right'];
 s.machine_logic=behavior.addBehaviorInput(s,b.behavior_id,'left','','Take turn')[0].machine_logic;
 s.machine_logic=behavior.addBehaviorInput(s,b.behavior_id,'right','',' tAKE TURN ')[0].machine_logic;
 b=behavior.behaviors(s).behaviors[0];
 assert.equal(b.interface.inputs.length,1);assert.equal(b.machine_logic.events[0].display_name,'Take turn');
 assert.equal(b.machine_logic.routes[0].event_ref,b.machine_logic.routes[1].event_ref);
 assert.throws(()=>behavior.addBehaviorInput(s,b.behavior_id,'right','','TAKE TURN'),/already handles/);
});
test('duplicate repair preserves responses and retargets senders and bridges',()=>{
 const {consolidateBehaviorInputs}=require('../dist-test/browser-model/behaviorInputs.js');
 const s=attached(),b=behavior.behaviors(s).behaviors[0],instance=behavior.behaviors(s).instances[0].instance_id;
 b.interface.inputs=['first','second'];b.machine_logic.events=[{event_id:'first',display_name:'Take turn'},{event_id:'second',display_name:'TAKE TURN'}];
 b.machine_logic.routes=[{route_id:'a',machine_ref:'self',event_ref:'first',from_states:['left'],response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:'right'}]}},{route_id:'b',machine_ref:'self',event_ref:'second',from_states:['right'],response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:'left'}]}}];
 s.machine_logic.routes=[{route_id:'send',response:{nodes:[{actions:[{kind:'send_event',instance_ref:instance,event_ref:'second'}]}]}}];
 behavior.behaviors(s).bridges=[{instance_ref:instance,target_event_ref:'second',event_ref:'ordinary'}];
 const before=JSON.stringify(s),commands=consolidateBehaviorInputs(s,{document:{project:{},scenes:[s]}}),graph=commands[0].machine_logic,fixed=graph.instance_behaviors.behaviors[0];
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(fixed.machine_logic.routes.map(r=>r.response),b.machine_logic.routes.map(r=>r.response));
 assert.deepEqual(fixed.machine_logic.routes.map(r=>r.event_ref),['first','first']);
 assert.equal(graph.routes[0].response.nodes[0].actions[0].event_ref,'first');
 assert.equal(graph.instance_behaviors.bridges[0].target_event_ref,'first');
 assert.equal(graph.instance_behaviors.bridges[0].event_ref,'ordinary');
 b.machine_logic.routes[1].from_states=['left'];
 assert.throws(()=>consolidateBehaviorInputs(s,{document:{project:{},scenes:[s]}}),/same State/);
});
