const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar.js');
const { firmwareRoot, copyProject } = require('./backend-paths.cjs');
const { canonicalControls, newCanonicalAction, positionBounds } = require('../dist-test/src/canonicalEditing.js');
const { CanonicalActionFields } = require('../dist-test/src/CanonicalActionFields.js');
const { FlowchartCondition } = require('../dist-test/src/FlowchartFields.js');
const { machineFeatureControls } = require('../dist-test/src/machineFeatures.js');
const { MachineSchedules } = require('../dist-test/src/MachineSchedules.js');
const { machineLifetimeControls, canExitMachineRoute } = require('../dist-test/src/machineLifetime.js');
const source = path.join(firmwareRoot, 'examples/authoring/virtual_pet.peepproj');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
function hashes(root) {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(root, entry.name);
    return entry.isDirectory() ? hashes(file).map(([name, hash]) => [entry.name + '/' + name, hash]) : [[entry.name, digest(fs.readFileSync(file))]];
  }).sort(([a], [b]) => a.localeCompare(b));
}
function field(node, label) {
  if (Array.isArray(node)) return node.map(item => field(item, label)).find(Boolean);
  if (!node || typeof node !== 'object') return undefined;
  return node.props?.['aria-label'] === label ? node : field(node.props?.children, label);
}
function change(node, label, value, checked = false) {
  const control = field(node, label); assert(control, label);
  assert(!control.props.disabled, `${label} disabled`);
  control.props.onChange({ target: { value, checked } });
}
function timeRange(predicate) {
  if (predicate.time_of_day_range) return predicate;
  return [...(predicate.all ?? []), ...(predicate.any ?? []), ...(predicate.not ? [predicate.not] : [])].map(timeRange).find(Boolean);
}
const before = hashes(source);
const service = new AuthoringSidecar(firmwareRoot);
let revision, hello;
async function call(operation, params = {}) {
  const result = await service.request(operation, { ...(!['service.hello', 'project.load'].includes(operation) ? { project_revision: revision } : {}), ...params });
  revision = result.project_revision ?? revision; return result;
}
async function exercise(name, edit) {
  const fixture = copyProject();
  const loaded = await call('project.load', { path: fixture });
  const scene = loaded.document.scenes.find(item => item.machine_logic);
  const capability = loaded.scene_capabilities[scene.scene_id];
  const controls = canonicalControls(hello.scene_machines, capability);
  const original = structuredClone(loaded.document);
  const { commands, verify } = edit({ scene, loaded, controls, capability });
  const edited = await call('project.apply_commands', { commands });
  assert(edited.valid, `${name}: ${JSON.stringify(edited.issues)}`);
  verify(edited.document.scenes.find(item => item.scene_id === scene.scene_id));
  const expected = structuredClone(edited.document);
  assert.deepEqual((await call('project.undo')).document, original, `${name}: undo`);
  assert.deepEqual((await call('project.redo')).document, expected, `${name}: redo`);
  await call('project.save');
  assert.deepEqual((await call('project.load', { path: fixture })).document, expected, `${name}: save/reopen`);
  const built = await call('project.build_package');
  assert(built.package.blob_base64, `${name}: public export`);
  console.log(`${name}: inspector/helper edit, undo/redo, save/reopen and public export passed`);
}
(async () => {
  try {
    hello = await call('service.hello');
    await exercise('Signed placement and object inversion', ({ scene, capability }) => {
      const object = scene.objects[0];
      const bounds = positionBounds(hello, capability, object.width, object.height);
      assert(bounds.minX < 0);
      return { commands: [{ kind: 'object.set_defaults', scene_id: scene.scene_id, object_id: object.object_id, properties: { x: -5, y: -3, inverted: true } }],
        verify: next => { assert.deepEqual(next.objects[0].defaults, { ...object.defaults, x: -5, y: -3, inverted: true }); assert.deepEqual(next.machine_logic, scene.machine_logic); } };
    });
    await exercise('State inversion override', ({ scene }) => {
      const object = scene.objects[0], state = scene.states[0];
      const logic = structuredClone(scene.machine_logic);
      const owner = logic.machines.find(machine => machine.states.includes(state.state_id));
      const write = owner.object_writes.find(write => write.object_ref === object.object_id);
      if (write) write.properties.push('inverted'); else owner.object_writes.push({ object_ref: object.object_id, properties: ['inverted'] });
      return { commands: [{ kind: 'scene.machines.set', scene_id: scene.scene_id, machine_logic: logic },
        { kind: 'object_override.set', scene_id: scene.scene_id, object_id: object.object_id, state_id: state.state_id, properties: { inverted: true } }],
        verify: next => assert.equal(next.states.find(item => item.state_id === state.state_id).object_overrides.find(item => item.object_ref === object.object_id).inverted, true) };
    });
    await exercise('Random timer maximum', ({ scene, capability }) => {
      const index = scene.event_bindings.findIndex(binding => binding.configuration.delay_max_ms !== undefined);
      let bindings;
      const tree = MachineSchedules({ bindings: scene.event_bindings, logic: scene.machine_logic, features: machineFeatureControls(hello.scene_machines, capability), disabled: false, onChange: next => { bindings = next; } });
      const maximum = scene.event_bindings[index].configuration.delay_max_ms + 1000;
      change(tree, `Schedule ${index + 1} maximum delay`, String(maximum));
      return { commands: [{ kind: 'event_binding.update', scene_id: scene.scene_id, event_binding: bindings[index] }],
        verify: next => assert.deepEqual(next.event_bindings[index], { ...scene.event_bindings[index], configuration: { ...scene.event_bindings[index].configuration, delay_max_ms: maximum } }) };
    });
    await exercise('Midnight-wrapping local-time condition', ({ scene, loaded, controls }) => {
      const charts = structuredClone(scene.machine_logic.flowcharts);
      const chart = charts.find(item => item.nodes.some(node => node.kind === 'decision' && node.branches.some(branch => timeRange(branch.when))));
      const leaf = chart.nodes.flatMap(node => node.branches ?? []).map(branch => timeRange(branch.when)).find(Boolean);
      let value;
      change(FlowchartCondition({ value: leaf, scene, document: loaded.document, controls, disabled: false, maxDepth: 8, onChange: next => { value = next; } }), 'Local range start', '21:00:00');
      change(FlowchartCondition({ value, scene, document: loaded.document, controls, disabled: false, maxDepth: 8, onChange: next => { value = next; } }), 'Local range end', '08:00:00');
      Object.assign(leaf, value);
      return { commands: [{ kind: 'scene.flowcharts.set', scene_id: scene.scene_id, flowcharts: charts }], verify: next => assert.deepEqual(next.machine_logic.flowcharts, charts) };
    });
    await exercise('Time reconciliation binding', ({ scene }) => {
      const logic = structuredClone(scene.machine_logic);
      delete logic.time_reconcile;
      return { commands: [{ kind: 'scene.machines.set', scene_id: scene.scene_id, machine_logic: logic }], verify: next => assert.deepEqual(next.machine_logic, logic) };
    });
    await exercise('Finite clip policy and addressed completion', ({ scene, loaded, controls }) => {
      const charts = structuredClone(scene.machine_logic.flowcharts);
      const chart = charts.find(item => item.nodes.some(node => node.actions?.some(action => action.kind === 'object.play_clip' && action.completion)));
      const action = chart.nodes.flatMap(node => node.actions ?? []).find(action => action.kind === 'object.play_clip' && action.completion);
      assert(newCanonicalAction('object.play_clip', scene, loaded.document, chart.flowchart_id, controls));
      let updated;
      const tree = CanonicalActionFields({ action, scene, document: loaded.document, owner: chart.flowchart_id, controls, disabled: false, onChange: next => { updated = next; } });
      change(tree, 'Clip end policy', action.end_policy === 'restore' ? 'hold_last' : 'restore');
      assert.deepEqual(updated.completion, action.completion);
      Object.assign(action, updated);
      return { commands: [{ kind: 'scene.flowcharts.set', scene_id: scene.scene_id, flowcharts: charts }], verify: next => assert.deepEqual(next.machine_logic.flowcharts, charts) };
    });
    await exercise('Persistent Scene inversion action', ({ scene, loaded, controls }) => {
      const logic = structuredClone(scene.machine_logic);
      const route = logic.routes.find(item => item.actions?.some(action => action.kind === 'scene.set_inversion'));
      const index = route.actions.findIndex(action => action.kind === 'scene.set_inversion');
      const tree = CanonicalActionFields({ action: route.actions[index], scene, document: loaded.document, owner: route.machine_ref, controls, disabled: false, onChange: next => { route.actions[index] = next; } });
      change(tree, 'Inversion mode', 'inverted');
      return { commands: [{ kind: 'scene.machines.set', scene_id: scene.scene_id, machine_logic: logic }], verify: next => assert.deepEqual(next.machine_logic, logic) };
    });
    const loaded = await call('project.load', { path: copyProject() });
    const scene = loaded.document.scenes[0];
    const lifetime = machineLifetimeControls(hello, loaded.scene_capabilities[scene.scene_id]);
    assert(canExitMachineRoute(scene.machine_logic, scene.machine_logic.routes.find(route => route.event_ref === 'poop_due'), lifetime));
    assert(canExitMachineRoute(scene.machine_logic, scene.machine_logic.routes.find(route => route.event_ref === 'meal_finished'), lifetime));
    const built = await call('project.build_package');
    const bytes = Buffer.from(built.package.blob_base64, 'base64');
    assert.equal(bytes.length, 92664);
    assert.equal(digest(bytes), '899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d');
    assert.deepEqual(hashes(source), before);
    console.log('Step-2 canonical editing passed; unchanged canonical export identity and source hashes verified. No GUI or hardware verification.');
  } finally { service.stop(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
