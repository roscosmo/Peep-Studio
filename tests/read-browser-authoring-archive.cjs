const assert=require('node:assert/strict');
module.exports=saved=>{
 const files=require('../scripts/install-browser-runtime.cjs').unzip(Buffer.from(saved.archive,'base64')),project=JSON.parse(files.get('project.json'));
 const nativeScenes=project.scene_sources.map(path=>JSON.parse(files.get(path))),scenes=structuredClone(nativeScenes),layout=JSON.parse(files.get('.peep-studio-browser.json'));
 // Assertions about the authored chart read the saved editor record. Keep the
 // native payload separately so tests can prove no callable source was emitted.
 for(const scene of scenes)for(const record of Object.values(layout.logicWorkspaces?.[scene.scene_id]?.ordinaryFlows??{})){
  const graph=record.scope?scene.machine_logic.instance_behaviors.behaviors.find(b=>b.behavior_id===record.scope).machine_logic:scene.machine_logic;
  assert.ok(!graph.flowcharts?.some(d=>d.flowchart_id===record.definition.flowchart_id));
  graph.flowcharts=[...graph.flowcharts??[],record.definition];
  for(const c of record.calls){const r=graph.routes.find(r=>r.route_id===c.route);assert.ok(!r.response.nodes.some(n=>n.node_id===c.call.node_id));r.response.nodes=r.response.nodes.filter(n=>!c.nodes.includes(n.node_id));if(c.root)r.response.root=c.call.node_id;for(const e of c.incoming){const n=r.response.nodes.find(n=>n.node_id===e.node);if(e.port==='next')n.next=c.call.node_id;else if(e.port.startsWith('continuation:'))n.continuations[e.port.slice(13)]=c.call.node_id;else n[e.port].next=c.call.node_id;}r.response.nodes.splice(c.index,0,c.call);}
 }
 return {project,scenes,nativeScenes,layout};
};
