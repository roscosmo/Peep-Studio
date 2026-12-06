const {test}=require('node:test'),assert=require('node:assert/strict');
const p=require('../dist-test/condition-model/authoringAvailability.js'),cap=require('../dist-test/condition-model/targetCapabilities.js'),actions=require('../dist-test/condition-model/flowActions.js'),staged=require('../dist-test/condition-model/stagedActions.js');
const yes={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true},no={...yes,installed_runtime:false};
cap.setTargetAuthoring({version:3,contexts:{ordinary_response:yes,shared_behavior:yes,typed_callable_flow:yes},actions:Object.fromEntries(['variables_objects_world_and_facing','send_and_typed_input','typed_send_and_input_apply','animated_move','play_sfx_play_clip_and_effects'].map(k=>[k,{all_contexts:yes}]).concat([['projectile_launch',{ordinary_response:yes,shared_behavior:no,typed_callable_flow:no}],['runtime_camera',{all_contexts:no}],['world_layer_group_visibility',{all_contexts:no}]])),conditions:{variable_world_facing_collision_distance_destination:{ordinary_response:yes,shared_behavior:yes},probability:{ordinary_response:yes,shared_behavior:yes}}});
const scene=(mode='white')=>({scene_id:'main',background:{mode},objects:[],states:[],variables:[],event_bindings:[],world:{entities:[]},machine_logic:{machines:[],routes:[],flowcharts:[]}}),ids=xs=>xs.map(x=>x[0]);
test('White/Black condition menus contain only Variable and Probability, regardless of old map entities',()=>{
 for(const mode of ['white','black']){const s=scene(mode);s.world.entities.push({entity_id:'retained',display_name:'Retained'});assert.deepEqual(ids(p.availableConditions(s,'ordinary_response')),['variable','probability']);}
});
test('Map intent, empty attachment and legacy binding all keep map checks available',()=>{
 const expected=['variable','property','cell','facing','distance','probability','find'];
 for(const s of [scene('map'),{...scene(),world:{map:{asset_ref:'map'},entities:[]}}])assert.deepEqual(ids(p.availableConditions(s,'ordinary_response')),expected);
 assert.ok(!ids(p.availableConditions(scene('map'),'shared_behavior')).includes('variable'));
 assert.ok(!ids(p.availableConditions(scene('map'),'shared_behavior')).includes('distance'));
 assert.match(p.conditionUnavailableReason(scene(),'cell','ordinary_response'),/Map scene/);
 assert.match(p.conditionUnavailableReason(scene(),'machineState','ordinary_response'),/runtime/);
});
test('general actions remain available with no resources; map tools and unsupported target kinds are filtered',()=>{
 const kinds=ids(p.availableActions(scene(),'ordinary_response','transition'));
 assert.equal(kinds.length,18);
 for(const id of ['play_sfx','object.move_by','object.set_position','set_variable','start_timer','request_render','send_event'])assert.ok(kinds.includes(id),id);
 for(const id of ['facing.set','destination.move','world.add','movement.start','studio.group','camera.follow','visibility.world'])assert.ok(!kinds.includes(id),id);
 const map=ids(p.availableActions(scene('map'),'ordinary_response','transition'));
 for(const id of ['facing.set','destination.move','world.add','movement.start','studio.group','projectile.launch'])assert.ok(map.includes(id),id);
 assert.ok(!map.includes('camera.follow'));assert.ok(!map.includes('visibility.world'));
 assert.equal(p.actionCatalog.length,41);
});
test('resource creation does not change relevance; detaching/re-attaching changes choices without changing source',()=>{
 const s=scene('map');s.machine_logic.flowcharts=[{flowchart_id:'kept',layout:{responseLocal:true},root:'check',nodes:[{node_id:'check',condition:{kind:'destination.clear',destination_ref:'old'},when_true:{next:'act'}},{node_id:'act',kind:'actions',actions:[{kind:'destination.move',destination_ref:'old'}]}]}];
 const source=JSON.stringify(s.machine_logic),choices=ids(p.availableActions(s,'ordinary_response','transition'));
 s.world.entities.push({entity_id:'player',display_name:'Player'});s.objects.push({object_id:'art'});s.variables.push({variable_id:'score'});
 assert.deepEqual(ids(p.availableActions(s,'ordinary_response','transition')),choices);
 s.background.mode='white';assert.match(p.actionUnavailableReason(s,'destination.move','ordinary_response'),/preserved/);
 s.background.mode='map';assert.deepEqual(ids(p.availableActions(s,'ordinary_response','transition')),choices);assert.equal(JSON.stringify(s.machine_logic),source);
});
test('local Flow permissions use ordinary response capabilities; transition composition tools keep their placement requirement',()=>{
 const s=scene('map'),d={flowchart_id:'one-off',layout:{responseLocal:true},nodes:[],parameters:[],outputs:[]};
 assert.deepEqual(ids(actions.availableFlowActions(s,d)),ids(p.availableActions(s,'ordinary_response','flow')));
 const transition=ids(p.availableActions(s,'ordinary_response','transition')),flow=ids(p.availableActions(s,'ordinary_response','flow'));
 assert.deepEqual(transition.filter(id=>!flow.includes(id)),['movement.start','studio.group']);
 for(const id of ['object.move_by','play_sfx','destination.move'])assert.ok(flow.includes(id));
});
test('unfinished action owner is used only by its inspector adapter, never added as runtime ownership',()=>{
 const s=scene('map'),draft={position:{x:1,y:2},value:{kind:'play_sfx',cue_ref:'missing'}},before=JSON.stringify({s,draft});
 const ordinary=staged.actionEditingScene(s,'draft',draft,'main'),behavior=staged.actionEditingScene(s,'draft',draft,'behavior.actor.self');
 assert.equal(ordinary.route.machine_ref,'main');assert.equal(behavior.route.machine_ref,'behavior.actor.self');assert.equal(behavior.route.route_id,'behavior.actor.draft');assert.equal(JSON.stringify({s,draft}),before);assert.equal(s.machine_logic.routes.length,0);
});
