import assert from "node:assert/strict";
import { automaticVariableOwnership } from "../src/automaticVariableOwnership";
import { synchronizeDrafts, type AuthoringSnapshot } from "../src/synchronizeDrafts";
import { authoringProblems } from "../src/AuthoringProblems";
import { addRouteActionDraft } from "../src/routeActionDraft";
import { parseStudioLayout, type SceneLayout } from "../electron/studioLayout";
import type { SceneDocument, StateAction } from "../src/types";

const scene = { scene_id: "main", display_name: "Main", input_actions: [{ action_id: "a", logical_source: "BUTTON_A" }], states: [{ state_id: "start", display_name: "Start" }],
  machine_logic: { machines: [{ machine_id: "m", display_name: "Test", variable_writes: [], object_writes: [], states: ["start"], entry_state: "start" }], events: [], input_receivers: { a: "m" }, routes: [
    { route_id: "r1", machine_ref: "m", event_ref: "a", from_states: ["start"], actions: [] },
    { route_id: "r2", machine_ref: "m", event_ref: "b", from_states: ["start"], actions: [] },
  ] } } as unknown as SceneDocument;
const action: StateAction = { kind: "set_variable", variable_scope: "package", variable_ref: "level", operation: "assign", value: 2 };
const owned = automaticVariableOwnership(scene, "m", [action, action]);
assert.deepEqual(owned.machine_logic!.machines[0].variable_writes, [{ scope: "package", variable_ref: "level" }]);
assert.deepEqual(scene.machine_logic!.machines[0].variable_writes, []);
const conflict = structuredClone(scene);
conflict.machine_logic!.machines.push({ ...owned.machine_logic!.machines[0], machine_id: "other", display_name: "Other" });
assert.throws(() => automaticVariableOwnership(conflict, "m", [action]), /already written by Other/);

async function run(rejectFirst: boolean) {
  const first = addRouteActionDraft(scene, { nodes: {}, paths: {} }, "r1", 0);
  const second = addRouteActionDraft(scene, first.layout, "r2", 0);
  second.layout.checks[second.id].chart.nodes[0].actions = [action];
  first.layout.checks[first.id].chart.nodes[0].actions = rejectFirst ? [{ ...action, variable_ref: "missing" }] : [{ ...action, variable_ref: "" }];
  // addRouteActionDraft preserves references to prior records.
  const requested = second.layout;
  let current = { project_revision: 1, studio_layout_revision: 1, document: { scenes: [scene] }, studio_layout: { version: 1, scenes: {} } } as unknown as AuthoringSnapshot;
  const attempts: string[] = [];
  const result = await synchronizeDrafts(current, "main", requested, {
    supports: () => true,
    apply: async params => {
      const logic = (params.commands as any[])[0].machine_logic;
      const missing = logic.routes.some((route: any) => route.actions?.some((item: any) => item.variable_ref === "missing"));
      attempts.push(missing ? "missing" : "valid");
      const edit = params.studio_layout_edit as { layout: SceneLayout };
      current = { ...current, project_revision: current.project_revision + (missing ? 0 : 1), studio_layout_revision: current.studio_layout_revision! + 1,
        document: missing ? current.document : { ...current.document, scenes: [{ ...scene, machine_logic: logic }] },
        studio_layout: { version: 1, scenes: { main: missing ? params.studio_draft_edit as SceneLayout : edit.layout } } } as AuthoringSnapshot;
      return { ...current, ...(missing ? { studio_sync_error: "Unknown variable missing" } : {}) } as any;
    },
    layout: async params => {
      current = { ...current, studio_layout_revision: current.studio_layout_revision! + 1, studio_layout_only: true, studio_layout: { version: 1, scenes: { main: params.layout } } };
      return current as any;
    },
  });
  assert.deepEqual(attempts, rejectFirst ? ["missing", "valid"] : ["valid"]);
  assert.equal(result.studio_layout_only, false, "final metadata save must not hide earlier accepted semantic changes");
  assert(!result.studio_layout!.scenes.main.checks![second.id]);
  assert.match(result.studio_layout!.scenes.main.checks![first.id].problem!, rejectFirst ? /Unknown variable/ : /Choose variable/);
  assert.equal(result.document!.scenes![0].machine_logic!.routes[1].actions![0].variable_ref, "level");
  assert.equal(authoringProblems(result.document, result.studio_layout).length, 1);
  assert.match(authoringProblems(result.document, result.studio_layout)[0].label, /Start.*BUTTON_A/);
  assert.deepEqual(parseStudioLayout(result.studio_layout), result.studio_layout, "diagnostics survive metadata serialization");
  assert(requested.checks[first.id] && requested.checks[second.id], "never mutate the caller's drafts");
}
void Promise.all([run(false), run(true)]).then(() => console.log("Draft synchronization: unclaimed writers, conflicts, independent acceptance, targeted persisted diagnostics and final snapshot passed"))
  .catch(error => { console.error(error); process.exitCode = 1; });
