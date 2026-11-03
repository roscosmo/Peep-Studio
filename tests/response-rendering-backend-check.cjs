const assert = require('node:assert/strict');
const React = require('react'), { renderToString } = require('react-dom/server');
const { ReactFlowProvider } = require('@xyflow/react');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { copyProject, firmwareRoot } = require('./backend-paths.cjs');
const { MachineMap, MachineStateCard } = require('../dist-test/src/MachineMapView');
const { SceneMachinesInspector } = require('../dist-test/src/SceneMachines');
const { EventResponseCanvas, EventResponseInspector } = require('../dist-test/src/EventResponseView');
const { SharedBehaviorInspector } = require('../dist-test/src/SharedBehaviorInspector');
const { sharedScene, sharedDefinitions } = require('../dist-test/src/sharedBehavior');
const { responseGeometry } = require('../dist-test/src/eventResponse');
const { FlowchartCanvas } = require('../dist-test/src/Flowcharts');
const backend = new AuthoringSidecar(firmwareRoot);
let current, rendered = 0;
async function call(op, params = {}) {
  const reply = await backend.requestResult(op, { ...(!['service.hello', 'project.load'].includes(op) && current ? { project_revision: current.project_revision } : {}), ...params });
  assert.equal(reply.ok, true, JSON.stringify(reply.error));
  if (reply.result.document) current = reply.result;
  return reply.result;
}
function render(component, props) { return renderToString(React.createElement(ReactFlowProvider, null, React.createElement(component, props))); }
(async () => { try {
  const hello = await call('service.hello');
  const projectPath = copyProject('examples/authoring/dungeon.peepproj');
  await call('project.load', { path: projectPath });
  const document = current.document, before = JSON.stringify(document);
  for (const scene of document.scenes) {
    for (const selection of [{ kind: 'scene' }, ...scene.machine_logic.machines.map(m => ({ kind: 'machine', id: m.machine_id }))])
      render(SceneMachinesInspector, { scene, document, capability: hello.scene_machines, selection, disabled: false, onApply: async () => false, onClear: async () => false });
    for (const display of [scene, ...sharedDefinitions(scene).map(d => sharedScene(scene, d, scene.machine_logic.instance_behaviors.instances.find(i => i.behavior_ref === d.behavior_id)?.instance_id))]) {
      render(MachineMap, { scene: display, document, preview: null, selection: { kind: 'scene' }, onSelect() {} });
      for (const route of display.machine_logic.routes) {
        render(MachineStateCard, { data: { scene: display, stateId: route.from_states[0], selection: { kind: 'scene' }, onSelect() {}, onAdd() {}, initial: true, active: false, presentation: 'basic', inputs: [], compact: false } });
        if (!route.response) continue;
        const selection = { kind: 'machineRoute', id: route.route_id };
        const responseHtml = render(EventResponseCanvas, { scene: display, route, selection, onSelect() {} });
        assert.doesNotMatch(responseHtml, /\(unset\)|Choose actor|undefined/, `${display.scene_id}/${route.route_id} resolves authored operands`);
        for (const node of route.response.nodes) render(EventResponseInspector, { scene: display, route, selection: { ...selection, nodeId: node.node_id }, onSelect() {} });
        assert.deepEqual(responseGeometry(route.response).problems, []);
        if (display === scene) render(SceneMachinesInspector, { scene, document, capability: hello.scene_machines, selection, disabled: false, onApply: async () => { throw Error('Inspection must not edit'); }, onClear: async () => false });
        rendered++;
      }
    }
    for (const definition of sharedDefinitions(scene)) for (const route of definition.machine_logic.routes)
      render(SharedBehaviorInspector, { scene, definition, selection: { kind: 'machineRoute', id: route.route_id }, onSelect() {}, disabled: false, document, capability: hello.scene_machines.instance_behaviors, onApplyLogic: async () => false, onApply: async () => false });
    for (const chart of scene.machine_logic.flowcharts || []) render(FlowchartCanvas, { chart, scene, document, selection: { kind: 'scene' }, preview: null, onSelect() {}, disabled: true, onMove() {} });
  }
  assert.equal(JSON.stringify(document), before, 'Every renderer/inspector preserves the complete source');
  const scene = document.scenes[0], route = scene.machine_logic.routes.find(r => r.response?.nodes.some(n => n.kind === 'decision'));
  const changed = structuredClone(route); changed.response.nodes.find(n => n.kind === 'decision').label += ' (roundtrip test)';
  await call('project.apply_commands', { commands: [{ kind: 'scene.response.set', scene_id: scene.scene_id, route: changed }] });
  const savedRoute = () => current.document.scenes[0].machine_logic.routes.find(r => r.route_id === route.route_id);
  assert.deepEqual(savedRoute(), changed);
  await call('project.undo'); assert.deepEqual(savedRoute(), route);
  await call('project.redo'); assert.deepEqual(savedRoute(), changed);
  await call('project.undo'); await call('project.save'); await call('project.load', { path: projectPath });
  assert.deepEqual(savedRoute(), route);
  for (const original of document.scenes) assert.deepEqual(current.document.scenes.find(s => s.scene_id === original.scene_id).machine_logic, original.machine_logic);
  console.log(`${rendered} ordinary/shared responses render with their cards and inspectors; callable flows render; inspection is immutable; public response edit/Undo/Redo/save/reopen preserves both rooms.`);
} finally { backend.stop(); } })().catch(error => { console.error(error); process.exitCode = 1; });
