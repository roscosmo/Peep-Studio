const test=require('node:test'),assert=require('node:assert/strict');
const {variableFields,variableCommand}=require('../dist-test/browser-model/variableAuthoring.js');
const doc={document:{project:{package_variables:[]}}};
test('creates typed integers with authored bounds without mutating the document',()=>{
 const before=JSON.stringify(doc),fields={name:'Health',type:'int32',initial:'10',minimum:'0',maximum:'10'};
 const commands=variableCommand(doc,fields);
 assert.deepEqual(commands,[{kind:'project.variables.enable'},{kind:'package_variable.add',variable:{variable_id:'health',value_type:'int32',initial:10,minimum:0,maximum:10}}]);
 assert.equal(JSON.stringify(doc),before);
});
test('Boolean definitions omit integer bounds and preserve false',()=>{
 const commands=variableCommand(doc,{...variableFields(),name:'enabled',type:'bool',initial:'false'});
 assert.deepEqual(commands[1].variable,{variable_id:'enabled',value_type:'bool',initial:false});
});
test('invalid bounds, fractional values and out-of-range initial values cannot submit',()=>{
 const f={...variableFields(),name:'health'};
 for(const patch of [{minimum:'5',maximum:'4'},{initial:'101'},{initial:'0.5'},{minimum:''},{maximum:'2147483648'}])assert.throws(()=>variableCommand(doc,{...f,...patch}));
});
test('updates retain stable identity and reject missing/duplicate variables',()=>{
 const v={variable_id:'health',value_type:'int32',initial:10,minimum:0,maximum:10};
 const d={document:{project:{variable_model:'scoped_v1',package_variables:[v]}}};
 assert.deepEqual(variableCommand(d,{...variableFields(v),initial:'5'},'health'),[{kind:'package_variable.update',variable:{...v,initial:5}}]);
 assert.throws(()=>variableCommand(d,variableFields(v)));
 assert.throws(()=>variableCommand(d,variableFields(v),'missing'));
});

const {planVariableTypeChange}=require('../dist-test/browser-model/variableTypeChange.js');
const flows=require('../dist-test/browser-model/flowAuthoring.js');
function typedFixture(){return {document:{project:{package_variables:[{variable_id:'enabled',value_type:'int32',initial:0}],flowchart_definitions:[flows.checkFlow(flows.blankFlow('check'))]},scenes:[{scene_id:'main',machine_logic:{flowchart_links:[{flowchart_id:'f',definition_ref:'check'}],routes:[{route_id:'r',response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'f',arguments:{value:{variable_scope:'package',variable_ref:'enabled'},limit:0}}]}}]}}]}};}
test('conversion updates check types and values without mutating source',()=>{
 const d=typedFixture(),before=JSON.stringify(d),plan=planVariableTypeChange(d,'enabled','bool');
 assert.equal(plan.commands[0].definition.parameters[0].value_type,'bool');assert.equal(plan.commands[1].route.response.nodes[0].arguments.limit,false);
 assert.ok(flows.editableFlow(plan.commands[0].definition));assert.equal(JSON.stringify(d),before);
});
test('ambiguous comparisons and unhandled uses are refused',()=>{
 const d=typedFixture();d.document.scenes[0].machine_logic.routes[0].response.nodes[0].arguments.limit=5;
 assert.throws(()=>planVariableTypeChange(d,'enabled','bool'),/0 or 1/);
 d.document.scenes[0].machine_logic.routes[0].response.nodes[0].arguments.limit=0;
 d.document.extra={variable_ref:'enabled'};assert.throws(()=>planVariableTypeChange(d,'enabled','bool'),/Another use/);
});
test('shared flow inputs for other variables are not rewritten',()=>{
 const d=typedFixture(),r=structuredClone(d.document.scenes[0].machine_logic.routes[0]);r.route_id='other';r.response.nodes[0].arguments.value.variable_ref='other';d.document.scenes[0].machine_logic.routes.push(r);
 assert.throws(()=>planVariableTypeChange(d,'enabled','bool'),/shared/);
});

test('selecting a Boolean variable converts every occurrence in the same route',()=>{
 const {bindCheckVariable}=require('../dist-test/browser-model/variableTypeChange.js');
 const d=typedFixture(),scene=d.document.scenes[0];d.document.project.package_variables[0].value_type='bool';d.document.project.package_variables[0].initial=false;
 const call=structuredClone(scene.machine_logic.routes[0].response.nodes[0]);call.node_id='second';call.arguments.limit=1;scene.machine_logic.routes[0].response.nodes.push(call);
 const commands=bindCheckVariable(d,scene,'f','enabled');assert.equal(commands.length,2);
 assert.deepEqual(commands[1].route.response.nodes.map(n=>n.arguments.limit),[false,true]);
});
