const {test}=require("node:test"),assert=require("node:assert/strict");
const {checkedCells,cleanUnusedCells}=require("../dist-test/browser-model/checkedCells.js");
const {gridCheckFlow,blankFlow}=require("../dist-test/browser-model/flowAuthoring.js");
function fixture(){
 const destinations=["left","stale","right","player"].map((id,i)=>({destination_id:id,entity_ref:i===3?"player":"enemy",cell:{kind:"adjacent",direction:i<2?"left":"right"},include_actors:true}));
 const route={route_id:"turn",response:{root:"pre",nodes:[
 {node_id:"pre",kind:"actions",actions:[],next:"check"},
 {node_id:"check",kind:"call",flowchart_ref:"leftFlow",arguments:{cell:"left"},continuations:{out:"move",blocked:"blocked"}},
 {node_id:"move",kind:"actions",actions:[{kind:"destination.move",destination_ref:"left"}],next:"end"},
 {node_id:"blocked",kind:"actions",actions:[],next:"stop"},
 {node_id:"end",kind:"return"},{node_id:"stop",kind:"return"}]}};
 const scene={scene_id:"main",world:{entities:[{entity_id:"enemy",display_name:"Enemy"}]},machine_logic:{routes:[route],destinations,flowchart_links:[{flowchart_id:"leftFlow",definition_ref:"clear"}]}};
 const doc={document:{project:{flowchart_definitions:[gridCheckFlow(blankFlow("clear"))]},scenes:[scene]}};
 return {doc,scene,route};
}
test("only successful upstream check is offered, not stale or other route cells",()=>{
 const {doc,scene,route}=fixture();
 assert.deepEqual(checkedCells(doc,scene,route,"move"),[{id:"left",label:"Enemy · left"}]);
 assert.deepEqual(checkedCells(doc,scene,route,"pre"),[]);
 assert.deepEqual(checkedCells(doc,scene,route,"blocked"),[]);
});
test("non-cell callable never supplies a checked cell",()=>{
 const {doc,scene,route}=fixture();doc.document.project.flowchart_definitions=[blankFlow("clear")];
 assert.deepEqual(checkedCells(doc,scene,route,"move"),[]);
});
test("cleanup retains existing actions, other routes and unknown references without mutating source",()=>{
 const {doc,scene,route}=fixture();
 scene.machine_logic.routes.push({route_id:"other",response:{nodes:[{actions:[{destination_ref:"right"}]}]}});
 scene.machine_logic.future={reference:"player"};
 const before=JSON.stringify(doc),commands=[{kind:"scene.response.set",scene_id:"main",route}];
 const result=cleanUnusedCells(doc,scene,commands);
 assert.deepEqual(result.at(-1).machine_logic.destinations.map(d=>d.destination_id),["left","right","player"]);
 assert.equal(JSON.stringify(doc),before);
 assert.equal(commands.length,1);
});
test("deleting a check retains a cell still used by an action",()=>{
 const {doc,scene,route}=fixture();
 const next=structuredClone(route);next.response.root="move";next.response.nodes=next.response.nodes.filter(n=>n.node_id!=="check"&&n.node_id!=="pre");
 const result=cleanUnusedCells(doc,scene,[{kind:"scene.response.set",scene_id:"main",route:next},{kind:"scene.flowchart.unlink",scene_id:"main",flowchart_id:"leftFlow"}]);
 assert.deepEqual(result.at(-1).machine_logic.destinations.map(d=>d.destination_id),["left"]);
});
test("cleanup skips unknown command shapes and leaves already-bound unavailable selection intact",()=>{
 const {doc,scene,route}=fixture();route.response.nodes.find(n=>n.node_id==="move").actions[0].destination_ref="stale";
 const commands=[{kind:"future.command"}];assert.equal(cleanUnusedCells(doc,scene,commands),commands);
 const result=cleanUnusedCells(doc,scene,[{kind:"scene.response.set",scene_id:"main",route}]);
 assert.deepEqual(result.at(-1).machine_logic.destinations.map(d=>d.destination_id),["left","stale"]);
});
