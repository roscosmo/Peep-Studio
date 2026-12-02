const {test}=require('node:test'),assert=require('node:assert/strict');
const c=require('../dist-test/condition-model/flowConditions.js'),data=require('../dist-test/condition-model/flowData.js'),w=require('../dist-test/condition-model/logicWorkspace.js'),f=require('../dist-test/condition-model/flowAuthoring.js');
const check=(id='check')=>({node_id:id,kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'score'},operator:'eq',value:0},when_true:{label:'True',next:'pass'},when_false:{label:'False',next:'pass'}});
const scene=()=>({scene_id:'main',display_name:'Main',states:[{state_id:'start',display_name:'Start',object_overrides:[]}],objects:[],input_actions:[{action_id:'a',logical_source:'BUTTON_A',event_kind:'press'}],world:{map:{asset_ref:'map'},entities:[{entity_id:'player',display_name:'Player',properties:[{name:'Active',type:'bool',value:true}]}]},machine_logic:{model:'scene_machines_v1',machines:[{machine_id:'main',display_name:'Main',entry_state:'start',states:['start'],variable_writes:[],object_writes:[]}],events:[],routes:[{route_id:'route',machine_ref:'main',event_ref:'a',from_states:['start'],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',arguments:{},continuations:{out:'end'}},{node_id:'end',kind:'return',target_state:'start'}]}}],input_receivers:{a:'main'},timer_receivers:{},flowcharts:[f.blankFlow('flow')]}});
const publish=(s,plan)=>({...s,machine_logic:plan.commands.find(c=>c.kind==='scene.machines.set')?.machine_logic??s.machine_logic});

test('ordinary send actions can be reinserted while callable-only restrictions still reject atomically',()=>{
 const cap=require('../dist-test/condition-model/targetCapabilities.js'),staged=require('../dist-test/condition-model/stagedActions.js');
 const yes={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true},no={author_save:false,strict_preview:false,build_supported:false,installed_runtime:false};
 cap.setTargetAuthoring({version:1,target_profile_id:'hw6',contexts:{ordinary_response:yes,typed_callable_flow:yes,shared_behavior:yes},actions:{send_and_typed_input:{ordinary_response:yes,shared_behavior:yes,typed_callable_flow:no},variables_objects_world_and_facing:{all_contexts:yes}}});
 const source=scene(),doc={document:{project:{},scenes:[source]}},layout={version:1,scenes:{}},value={kind:'send_event',machine_ref:'main',event_ref:'turn_event'},target={edgeId:'internal:flow:entry:next',fraction:.5,flow:{alias:'flow',source:'entry',port:'next',point:{x:200,y:100}}};
 const before=JSON.stringify({source,layout,value});assert.throws(()=>staged.insertStagedAction(source,layout,target,value,undefined,doc),/execution context/);assert.equal(JSON.stringify({source,layout,value}),before);
 source.machine_logic.flowcharts[0].layout={responseLocal:true};const result=staged.insertStagedAction(source,layout,target,value,undefined,doc),graph=result.commands.filter(c=>c.kind==='scene.machines.set').at(-1).machine_logic;
 assert.ok(graph.flowcharts[0].nodes.some(n=>n.actions?.some(a=>a.kind==='send_event'&&a.event_ref==='turn_event')));assert.equal(layout.logicWorkspaces,undefined);assert.equal(value.event_ref,'turn_event');
});

test('action sequences are decorations on one routed line, not independent route endpoints',()=>{
 const {internalFlowRoutes}=require('../dist-test/condition-model/flowRoutes.js');
 const d={...f.blankFlow('flow'),root:'one',nodes:[{node_id:'one',kind:'actions',actions:[],next:'two'},{node_id:'two',kind:'actions',actions:[],next:'pass'},{node_id:'pass',kind:'return',output_ref:'out'}]},before=JSON.stringify(d),size={width:720,height:300};
 const a=internalFlowRoutes(d,{}, {},size);assert.equal(a.routes.length,1);assert.equal(a.routes[0].source,'entry');assert.equal(a.routes[0].target,'pass');assert.deepEqual(a.routes[0].actions.map(a=>a.nodeId),['one','two']);assert.equal(a.routes[0].wireSource,'two');assert.equal(a.routes[0].wirePort,'next');
 const b=internalFlowRoutes(d,{one:{x:620,y:240},two:{x:10,y:50}}, {},size);assert.deepEqual(b.routes[0].points,a.routes[0].points);assert.ok(b.routes[0].actions[0].fraction<b.routes[0].actions[1].fraction);
 const moved=internalFlowRoutes(d,{}, {},size,{'entry:next':{source:a.routes[0].points[0],points:[{x:100,y:150},{x:100,y:70},{x:600,y:70},{x:600,y:150}]}});assert.notDeepEqual(moved.actionPositions,a.actionPositions);assert.equal(JSON.stringify(d),before);
});

test('shared action tails appear once after a junction and action movement cannot move the junction',()=>{
 const {internalFlowRoutes}=require('../dist-test/condition-model/flowRoutes.js');
 const d={...f.blankFlow('flow'),root:'check',nodes:[{...check(),when_true:{next:'tail'},when_false:{next:'tail'}},{node_id:'tail',kind:'actions',actions:[],next:'pass'},{node_id:'pass',kind:'return',output_ref:'out'}]},size={width:720,height:300},a=internalFlowRoutes(d,{}, {},size),b=internalFlowRoutes(d,{tail:{x:600,y:260}}, {},size);
 assert.equal(a.routes.flatMap(r=>r.actions).filter(v=>v.nodeId==='tail').length,1);assert.deepEqual(a.joins.get('tail').point,b.joins.get('tail').point);assert.ok(a.routes.some(r=>r.id==='join:tail'&&r.actions[0].nodeId==='tail'));
});
test('sliding an action without changing its predecessor is layout-only; reordering is explicit',()=>{
 const {sameFlowActionSlot}=require('../dist-test/condition-model/stagedActions.js'),d={root:'one',nodes:[{node_id:'one',kind:'actions',next:'two'},{node_id:'two',kind:'actions',next:'pass'},{node_id:'pass',kind:'return'}]};
 assert.equal(sameFlowActionSlot(d,'one','entry','next'),true);assert.equal(sameFlowActionSlot(d,'two','one','next'),true);assert.equal(sameFlowActionSlot(d,'two','entry','next'),false);assert.equal(sameFlowActionSlot(d,'one','join','one'),true);
});

test('data labels avoid node faces, stay inside the chart and follow route adjustments',()=>{
 const {placeFlowDataLabel:place}=require('../dist-test/condition-model/flowDataLabels.js');
 const values=[{id:'found',label:'Found Enemies',type:'Object',origin:'Find'}],size={width:720,height:300},node={x:90,y:90,width:200,height:58};
 for(const points of [[{x:290,y:114},{x:430,y:114},{x:430,y:60},{x:680,y:60}],[{x:290,y:114},{x:530,y:114},{x:530,y:220},{x:680,y:220}]]){
  const label=place(points,values,size,[node]);assert.ok(label);const r=label.rect;
  assert.ok(r.x>=0&&r.x+r.width<=size.width&&r.y>=44&&r.y+r.height<=size.height);
  assert.ok(!(r.x<node.x+node.width&&r.x+r.width>node.x&&r.y<node.y+node.height&&r.y+r.height>node.y));
 }
});

test('authored internal route sections override automatic routing without changing source or endpoints',()=>{
 const {internalFlowRoutes}=require('../dist-test/condition-model/flowRoutes.js'),{moveSection}=require('../dist-test/condition-model/transitionRouting.js');
 const d={...f.blankFlow('flow'),root:'find',nodes:[{node_id:'find',kind:'target',when_found:{label:'Found',next:'pass'},when_missing:{label:'Nothing found',next:'unconnected'}},{node_id:'pass',kind:'return',output_ref:'out'}]},positions={find:{x:90,y:90}},sockets={out:{x:1,y:.2}},size={width:720,height:300},before=JSON.stringify(d);
 const initial=internalFlowRoutes(d,positions,sockets,size).routes.find(r=>r.id==='find:when_found');
 const index=initial.points.findIndex((a,i)=>i>0&&i<initial.points.length-2&&a.x===initial.points[i+1].x),i=index>=0?index:1;
 const q=initial.points[i],edited=moveSection(initial.points,i,{x:q.x+65,y:q.y+45});
 const route=internalFlowRoutes(d,positions,sockets,size,{'find:when_found':{source:edited[0],points:edited.slice(1,-1)}}).routes.find(r=>r.id==='find:when_found');
 assert.notEqual(route.path,initial.path);assert.deepEqual(route.points[0],initial.points[0]);assert.deepEqual(route.points.at(-1),initial.points.at(-1));assert.equal(JSON.stringify(d),before);
});

test('reselecting an authored property keeps the reference identity and ownership',()=>{
 const source=scene(),def=structuredClone(source.machine_logic.flowcharts[0]);def.nodes.push(check());
 const first=c.configureProperty(source,def,'check',c.conditionProperties(source,def)[0]);
 const second=c.configureProperty(source,first,'check',c.conditionProperties(source,first)[0]);
 assert.deepEqual(second,first);
});

test('detaching a condition preserves an independently authored destination',()=>{
 const source=scene(),def=structuredClone(source.machine_logic.flowcharts[0]);
 source.machine_logic.destinations=[{destination_id:'cell',entity_ref:'player',cell:{kind:'adjacent',direction:'left'},include_actors:true}];
 def.nodes.push({...check(),condition:{kind:'destination.clear',destination_ref:'cell'}});
 const configured=c.configureCell(source,def,'check','player','left',true);
 assert.equal(c.conditionBindings(configured).check.destinationOwned,false);
 let plan=w.planWorkspaceEdit(source,w.emptyWorkspace(),f.updateFlowDefinition(source,'flow',{...configured,root:'check'}));
 const live=publish(source,plan),view=w.workspaceScene(live,plan.workspace);
 plan=w.planWorkspaceEdit(live,plan.workspace,f.updateFlowDefinition(view,'flow',{...view.machine_logic.flowcharts[0],root:'unconnected'}));
 assert.equal(publish(live,plan).machine_logic.destinations[0].destination_id,'cell');
});

test('loaded nested-call continuations participate in retargeting and data propagation',()=>{
 const graph=require('../dist-test/condition-model/flowGraph.js');
 const def={root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'nested',continuations:{done:'tail'}},{node_id:'tail',kind:'return',output_ref:'out'}]};
 assert.equal(graph.flowPorts(def.nodes[0])[0].id,'continuation:done');
 const incoming=[{id:'received:Amount',label:'Received Amount',type:'Integer',origin:'Event hit'}];
 assert.deepEqual(data.flowDataEdges(def,incoming)['call:continuation:done'],incoming);
 assert.equal(graph.wireFlow(def,'call','continuation:done',null).nodes[0].continuations.done,'unconnected');
 assert.equal(graph.removeFlowNode(def,'tail').nodes[0].continuations.done,'unconnected');
});

test('received-value cues require an actual matching typed receiver and call binding',()=>{
 const source=scene(),route=source.machine_logic.routes[0],def=source.machine_logic.flowcharts[0];
 route.route_id='behavior.enemy.hit';route.event_ref='hit';
 source.machine_logic.instance_behaviors={version:3,behaviors:[{behavior_id:'enemy',interface:{input_arguments:{hit:{Amount:'int32'}}},machine_logic:{routes:[{...route,route_id:'hit'}]}}],instances:[]};
 def.parameters=[{parameter_id:'amount',type:'int32'}];route.response.nodes[0].arguments={amount:{received_argument_ref:'Amount'}};
 assert.equal(data.flowReceivedData(source,def)[0].label,'Received Amount');
 def.parameters[0].type='boolean';assert.deepEqual(data.flowReceivedData(source,def),[]);
 def.parameters[0].type='int32';route.response.nodes[0].arguments={amount:7};assert.deepEqual(data.flowReceivedData(source,def),[]);
});
test('check type conversion retains node identity and both branch destinations, without changing its incoming edge',()=>{
 const def={...f.blankFlow('flow'),root:'check',nodes:[check(),...f.blankFlow('flow').nodes]};let next=c.changeCheckType(def,'check','find');assert.equal(next.root,'check');assert.equal(next.nodes[0].when_found.next,'pass');assert.equal(next.nodes[0].when_missing.next,'pass');assert.equal(next.nodes[0].target_id,'check');next=c.changeCheckType(next,'check','cell');assert.equal(next.nodes[0].when_true.next,'pass');assert.equal(next.nodes[0].when_false.next,'pass');assert.equal(next.nodes[0].condition.kind,'destination.clear');
});
test('a configured loose cell publishes no declarations; attachment and last-link detachment project exactly its reference',()=>{
 const source=scene(),def=structuredClone(source.machine_logic.flowcharts[0]);def.nodes.push(check());let configured=c.configureCell(source,def,'check','player','left',true),plan=w.planWorkspaceEdit(source,w.emptyWorkspace(),f.updateFlowDefinition(source,'flow',configured));assert.deepEqual(plan.commands,[]);assert.equal(source.machine_logic.destinations,undefined);let view=w.workspaceScene(source,plan.workspace);configured={...view.machine_logic.flowcharts[0],root:'check'};plan=w.planWorkspaceEdit(source,plan.workspace,f.updateFlowDefinition(view,'flow',configured));const live=publish(source,plan);assert.equal(live.machine_logic.destinations[0].cell.direction,'left');view=w.workspaceScene(live,plan.workspace);plan=w.planWorkspaceEdit(live,plan.workspace,f.updateFlowDefinition(view,'flow',{...view.machine_logic.flowcharts[0],root:'unconnected'}));assert.equal(publish(live,plan).machine_logic.destinations.length,0);assert.equal(w.workspaceScene(publish(live,plan),plan.workspace).machine_logic.flowcharts[0].layout.conditionBindings.check.destination.entity_ref,'player');
});
test('Boolean entity properties configure before a caller binding and stay local until the condition connects',()=>{
 const source=scene(),def=structuredClone(source.machine_logic.flowcharts[0]);def.nodes.push(check());const options=c.conditionProperties(source,def);assert.equal(options[0].type,'bool');const configured=c.configureProperty(source,def,'check',options[0]);assert.equal(configured.nodes.at(-1).condition.value,false);let plan=w.planWorkspaceEdit(source,w.emptyWorkspace(),f.updateFlowDefinition(source,'flow',configured));assert.deepEqual(plan.commands,[]);const view=w.workspaceScene(source,plan.workspace);plan=w.planWorkspaceEdit(source,plan.workspace,f.updateFlowDefinition(view,'flow',{...view.machine_logic.flowcharts[0],root:'check'}));const live=publish(source,plan);assert.equal(live.machine_logic.world_references[0].target.property_id,'Active');assert.equal(live.machine_logic.world_references[0].target.value_type,'bool');
});
test('captured object data exists only on Found paths and disappears at a join reached without that capture',()=>{
 const def={root:'query',nodes:[{node_id:'query',kind:'target',target_id:'enemy',actor_ref:'player',group_ref:'enemies',when_found:{next:'tail'},when_missing:{next:'tail'}},{node_id:'tail',kind:'actions',actions:[],next:'end'},{node_id:'end',kind:'return',output_ref:'out'}]};let edges=data.flowDataEdges(def,[],id=>id==='enemies'?'Enemies':id);assert.equal(edges['query:when_found'][0].label,'Found Enemies');assert.deepEqual(edges['query:when_missing'],[]);assert.deepEqual(edges['tail:next'],[]);assert.deepEqual(edges['join:tail'],[]);def.nodes[0].when_missing.next='end';edges=data.flowDataEdges(def);assert.equal(edges['tail:next'][0].type,'Object');
});
test('received values remain typed and available through a response, without synthesizing values or carrying captured results out of a call',()=>{
 const incoming=[{id:'received:Amount',label:'Received Amount',type:'Integer',origin:'Event hit'}],def={root:'check',nodes:[check(),{node_id:'pass',kind:'return',output_ref:'out'}]};const edges=data.flowDataEdges(def,incoming);assert.deepEqual(edges['check:when_true'],incoming);assert.deepEqual(edges['check:when_false'],incoming);assert.match(data.dataCueText(incoming),/Received Amount.*Integer/);assert.equal(data.flowDataEdges(def)['check:when_true'].length,0);
});


test('data label attachment tracks its own route and persists through layout pruning',()=>{
 const {placeFlowDataLabel,attachedFlowDataLabel,flowLabelAttachment}=require('../dist-test/condition-model/flowDataLabels.js');
 const data=[{id:'found',label:'Found Enemies',type:'Object',origin:'Find'}],points=[{x:300,y:100},{x:680,y:100}],size={width:720,height:300};
 const label=placeFlowDataLabel(points,data,size,[{x:100,y:75,width:200,height:60},{x:320,y:160,width:300,height:5}]);
 assert.ok(label);assert.equal(label.anchor.y,100);assert.ok(Math.abs(label.rect.y-100)<30);
 const saved=flowLabelAttachment(points,{x:580,y:190});assert.equal(saved.y,90);
 const moved=attachedFlowDataLabel(points,data,saved);assert.ok(Math.abs(moved.anchor.x-580)<1);assert.equal(moved.y,190);
 const rerouted=attachedFlowDataLabel([{x:300,y:170},{x:680,y:170}],data,saved);assert.equal(rerouted.rect.y-moved.rect.y,70);
 const vertical=attachedFlowDataLabel([{x:500,y:60},{x:500,y:260}],data,{x:500,y:-1});assert.equal(vertical.rect.x,508);
 const layout=require('../dist-test/condition-model/layout.js'),source=scene();source.machine_logic.flow_links=[{flowchart_id:'flow',machine_ref:'main'}];
 const doc={document:{project:{},scenes:[source]}};
 // The standard point metadata is enough to round-trip fractional route attachment.
 const original={version:1,scenes:{main:{machines:{},states:{},flows:{'flow.label.entry.next':saved}}}};
 assert.deepEqual(layout.pruneLayout(layout.readLayout(original),doc).scenes.main.flows['flow.label.entry.next'],saved);
});

test('labels preserve freely dragged distance on either side of horizontal, vertical and diagonal routes',()=>{
 const {attachedFlowDataLabel:place,flowLabelAttachment:attach}=require('../dist-test/condition-model/flowDataLabels.js');
 const data=[{id:'found',label:'Found Enemies',type:'Object',origin:'Find'}];
 for(const [points,center] of [
  [[{x:100,y:180},{x:700,y:180}],{x:400,y:60}],
  [[{x:100,y:180},{x:700,y:180}],{x:400,y:300}],
  [[{x:400,y:0},{x:400,y:400}],{x:220,y:200}],
  [[{x:400,y:0},{x:400,y:400}],{x:580,y:200}],
  [[{x:0,y:0},{x:400,y:400}],{x:100,y:300}],
 ]){
  const saved=attach(points,center),label=place(points,data,saved);
  assert.ok(Math.abs(label.x-center.x)<1&&Math.abs(label.y-center.y)<1);
  assert.ok(Math.abs(saved.y)>100,'distance must not collapse to a side flag');
 }
 const points=[{x:100,y:180},{x:700,y:180}];
 for(const side of [-1,1]){const label=place(points,data,{x:500,y:side});assert.equal(label.y,180+side*16);}
});

test('individual Find branches resolve and disconnect without deleting their sibling or configured actions',()=>{
 const {flowTransition,internalFlowRoutes}=require('../dist-test/condition-model/flowRoutes.js'),{reconnectFlowWire}=require('../dist-test/condition-model/flowWireGestures.js');
 const d={...f.blankFlow('flow'),root:'find',outputs:[{output_id:'found',label:'Out'},{output_id:'missing',label:'Nothing'}],nodes:[{node_id:'find',kind:'target',when_found:{label:'Found',next:'hit'},when_missing:{label:'Nothing found',next:'miss'}},{node_id:'hit',kind:'actions',actions:[{kind:'set_variable',operation:'add',variable_ref:'score',value:1}],next:'pass'},{node_id:'pass',kind:'return',output_ref:'found'},{node_id:'miss',kind:'return',output_ref:'missing'}]},before=JSON.stringify(d);
 for(const line of internalFlowRoutes(d,{}, {},{width:720,height:420}).routes){const selected=flowTransition(d,line.id);assert.ok(selected,line.id);assert.equal(selected.target,line.target);assert.deepEqual(selected.actions,line.actions.map(a=>a.nodeId));}
 const edge=flowTransition(d,'find:when_missing'),next=reconnectFlowWire(d,edge.source,edge.port,null);
 assert.equal(next.nodes.find(n=>n.node_id==='find').when_found.next,'hit');assert.equal(next.nodes.find(n=>n.node_id==='find').when_missing.next,'unconnected');assert.deepEqual(next.nodes.find(n=>n.node_id==='hit'),d.nodes.find(n=>n.node_id==='hit'));assert.deepEqual(next.outputs,[d.outputs[0]]);assert.equal(JSON.stringify(d),before);assert.equal(flowTransition(next,'find:when_missing'),null);
});

test('shared-tail incoming branches and their common continuation remain distinct selections',()=>{
 const {flowTransition,internalFlowRoutes}=require('../dist-test/condition-model/flowRoutes.js'),{reconnectFlowWire}=require('../dist-test/condition-model/flowWireGestures.js');
 const d={...f.blankFlow('flow'),root:'check',nodes:[{...check(),when_true:{label:'True',next:'tail'},when_false:{label:'False',next:'tail'}},{node_id:'tail',kind:'actions',actions:[{kind:'request_render'}],next:'pass'},{node_id:'pass',kind:'return',output_ref:'out'}]};
 for(const line of internalFlowRoutes(d,{}, {},{width:720,height:420}).routes){const selected=flowTransition(d,line.id);assert.ok(selected,line.id);assert.equal(selected.target,line.target);}
 const edge=flowTransition(d,'check:when_false'),next=reconnectFlowWire(d,edge.source,edge.port,null);
 assert.equal(next.nodes[0].when_true.next,'tail');assert.equal(next.nodes[0].when_false.next,'unconnected');assert.deepEqual(next.nodes[1],d.nodes[1]);assert.equal(flowTransition(next,'join:tail'),null);
 const common=flowTransition(d,'join:tail'),removed=reconnectFlowWire(d,common.source,common.port,null);assert.equal(removed.nodes[0].when_true.next,'unconnected');assert.equal(removed.nodes[0].when_false.next,'unconnected');assert.deepEqual(removed.nodes[1],d.nodes[1]);
});
