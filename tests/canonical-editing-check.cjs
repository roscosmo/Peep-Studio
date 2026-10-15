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
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { SceneObjectInspector } = require('../dist-test/src/SceneObjectInspector.js');
const { PresentationCondition } = require('../dist-test/src/PresentationSelectors.js');
const { TextTokenFields, textCommand } = require('../dist-test/src/BoundTextEditor.js');
const { boundTextEditingCapability, selectorEditingCapability } = require('../dist-test/src/presentationBindings.js');
const { reportMatchesProject } = require('../dist-test/src/admissionDiagnostics.js');
const { AdmissionPanel } = require('../dist-test/src/AdmissionPanel.js');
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
    await exercise('Variable appearance comparison', ({ scene, loaded, capability }) => {
      const selectors = structuredClone(scene.machine_logic.presentation_selectors);
      const rule = selectors.find(selector => selector.object_ref === 'status_hunger_hearts').rules[0];
      const tree = PresentationCondition({ value: rule.when, scene, document: loaded.document,
        capability: selectorEditingCapability(hello.scene_machines.presentation_selectors, capability.presentation_selectors),
        disabled: false, onChange: next => { rule.when = next; } });
      change(tree, 'Comparison integer', '24');
      return { commands: [{ kind: 'scene.presentation_selectors.set', scene_id: scene.scene_id, selectors }],
        verify: next => { assert.deepEqual(next.machine_logic.presentation_selectors, selectors); assert.deepEqual(next.objects, scene.objects); } };
    });
    await exercise('Bound-text style preservation and inspector rendering', ({ scene, loaded, capability }) => {
      const object = scene.objects.find(item => item.object_id === 'status_care_value');
      const markup = renderToStaticMarkup(createElement(SceneObjectInspector, { scene, object, label: 'Care mistakes',
        stateIds: [], ownership: null, frames: [], clips: [], busy: false, supports: () => true,
        runtimeTextProfile: capability.runtime_text_profile, boundText: boundTextEditingCapability(hello, capability),
        document: loaded.document, onApply: async () => true }));
      assert(markup.includes('Text variable') && markup.includes('package: care_mistakes'));
      return { commands: [textCommand(scene, object, { alignment: 'right' })],
        verify: next => assert.deepEqual(next.objects.find(item => item.object_id === object.object_id), { ...object, alignment: 'right' }) };
    });
    await exercise('Typed text token editing', ({ scene, loaded, capability }) => {
      const object = scene.objects.find(item => item.object_id === 'status_care_value');
      let token;
      const tree = TextTokenFields({ token: object.text[0], scene, document: loaded.document,
        capability: boundTextEditingCapability(hello, capability), disabled: false, onChange: next => { token = next; } });
      change(tree, 'Text variable', 'package:hunger');
      const text = [{ kind: 'literal', text: 'N=' }, token];
      return { commands: [textCommand(scene, object, { text })],
        verify: next => assert.deepEqual(next.objects.find(item => item.object_id === object.object_id), { ...object, text }) };
    });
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
    assert.equal(bytes.length, 94664);
    assert.equal(digest(bytes), 'b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7');
    const checked = await call('project.compatibility_report');
    assert.equal(checked.project_revision, revision);
    assert(reportMatchesProject(checked.report, loaded, hello));
    const analysis = checked.report.budgets.waiting_visual_sequences.scene_analyses.pet;
    assert.equal(analysis.analysis_strategy, 'individual_animation_profiles');
    assert.equal(analysis.static_appearance_combinations, false);
    assert.equal(analysis.profiles_evaluated, 4);
    assert.equal(analysis.working_set.text_bank_count, 2);
    assert.equal(analysis.working_set.text_binding_count, 1);
    assert(analysis.choices.some(choice => Object.values(choice.resources).some(resource => resource.used > resource.limit && resource.status === 'not_applicable_live_only')));
    const clip = loaded.document.animations.find(item => item.animation_id === 'poop.idle');
    const oversized = await call('project.apply_commands', { commands: [{ kind: 'animation.upsert', animation: { ...clip, frame_duration_ms: [1000, 990] } }] });
    assert(oversized.valid && oversized.build_issues.length > 0);
    const failure = await service.requestResult('project.build_package', { project_revision: revision });
    assert.equal(failure.ok, false); assert.equal(failure.error.code, 'PACKAGE_NOT_READY');
    const details = failure.error.details;
    assert.equal(details.project_revision, revision);
    assert.equal(details.compatibility_report.budgets.waiting_visual_sequences.status, 'blocked');
    assert(!failure.result && !details.package, 'Failed admission cannot expose an export candidate');
    assert(reportMatchesProject(details.compatibility_report, { ...loaded, ...oversized }, hello));
    const markup = renderToStaticMarkup(createElement(AdmissionPanel, { snapshot: { revision, generation: 1,
      project: { ...loaded, ...oversized }, service: hello, report: details.compatibility_report, issues: details.issues } }));
    assert(markup.includes('blocked') && markup.includes('combined_steps'));
    await call('project.undo');
    assert.equal(digest(Buffer.from((await call('project.build_package')).package.blob_base64, 'base64')), digest(bytes));
    assert.deepEqual(hashes(source), before);
    console.log('API85 canonical editing and actual failed-export reports passed; reviewed export identity and source hashes verified. No GUI or hardware verification.');
  } finally { service.stop(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
