import assert from "node:assert/strict";
import { ScopePreviewConsumer } from "../src/scopePreviewConsumer";

async function run() {
  let generation = 1, pending = false, audioPending = false;
  let stopSucceeds = true;
  let publications = 0;
  const calls: Array<{ op: string; params: Record<string, unknown> }> = [];
  const state = () => ({ project_revision: 2, preview_revision: 3, scope_input: { generation },
    scope_audio: { epochs: { gameplay: 0 }, admission: { gameplay: true }, pending_stop: audioPending ? { token: 9, scopes: ["gameplay"] } : null },
    scope_menu: { pending: pending ? { token: 8 } : null } });
  const consumer = new ScopePreviewConsumer(async (op, params) => {
    calls.push({ op, params });
    if (op === "service.hello") return { scene_machines: { execution_scopes: { preview_adapter: { version: 1, host_preview: true } } } };
    if (op === "project.load") return { document: { scenes: [{ machine_logic: { execution_scopes: {} } }] } };
    if (op === "project.preview_input" && params.logical_source === "BUTTON_B" && params.event_kind !== "release") {
      pending = true; audioPending = true; generation++;
    }
    if (op === "project.preview_audio_stop_complete") { assert.equal(params.audio_token, 9); audioPending = false; }
    if (op === "project.preview_menu_finish") { assert(!audioPending); pending = false; generation++; }
    return state();
  }, { play: async () => {}, stop: async scopes => { calls.push({ op: "actual-stop", params: { scopes } }); return stopSucceeds; } }, snapshot => {
    assert(!snapshot.scope_menu?.pending); assert(!snapshot.scope_audio?.pending_stop); publications++;
  });
  await consumer.request("service.hello", {}); await consumer.request("project.load", {});
  await consumer.request("project.preview_reset", { project_revision: 2 });
  assert.deepEqual(calls.find(c => c.op === "project.preview_reset")!.params.scope_host, { version: 1 });
  // The second input waits behind a focus transfer, but must retain generation 1.
  const first = consumer.request("project.preview_input", { logical_source: "BUTTON_B", project_revision: 2 });
  const second = consumer.request("project.preview_input", { logical_source: "JOY_DOWN", project_revision: 2 });
  await Promise.all([first, second]);
  const inputs = calls.filter(c => c.op === "project.preview_input");
  assert.equal(inputs[1]!.params.focus_generation, 1);
  assert(calls.findIndex(c => c.op === "actual-stop") < calls.findIndex(c => c.op === "project.preview_audio_stop_complete"));
  assert(calls.findIndex(c => c.op === "project.preview_audio_stop_complete") < calls.findIndex(c => c.op === "project.preview_menu_finish"));
  await consumer.request("project.apply_commands", { project_revision: 2 });
  assert(calls.findIndex(c => c.op === "project.preview_suspend") < calls.findIndex(c => c.op === "project.apply_commands"));
  await consumer.request("project.preview_reset", { project_revision: 2 });
  stopSucceeds = false;
  const finished = calls.filter(c => c.op === "project.preview_menu_finish").length;
  const published = publications;
  await assert.rejects(consumer.request("project.preview_input", { logical_source: "BUTTON_B", project_revision: 2 }), /could not be stopped/);
  assert.equal(calls.filter(c => c.op === "project.preview_menu_finish").length, finished);
  assert.equal(calls.filter(c => c.op === "project.preview_audio_stop_complete").at(-1)!.params.success, false);
  assert.equal(publications, published, "Failed focus transfer must not publish a committed frame");
  console.log("Scoped consumer preserves enqueue generations and stops audio before acknowledgement/replacement.");
}
async function audioLatency() {
  let revision = 1, sequence = 0, queued = false, fetches = 0;
  const played: number[] = [], published: number[] = [];
  let releaseAudio!: () => void, fetchStarted!: () => void;
  const heldAudio = new Promise<void>(resolve => { releaseAudio = resolve; });
  const started = new Promise<void>(resolve => { fetchStarted = resolve; });
  const state = () => ({ project_revision: revision, preview_revision: 1, scope_input: { generation: 1 },
    scope_audio: { epochs: { menu: 0 }, admission: { menu: true } }, scope_menu: { pending: null } });
  const consumer = new ScopePreviewConsumer(async (op) => {
    if (op === "service.hello") return { scene_machines: { execution_scopes: { preview_adapter: { version: 1, host_preview: true } } } };
    if (op === "project.load" || op === "project.apply_commands") {
      if (op === "project.apply_commands") revision++;
      return { document: { scenes: [{ machine_logic: { execution_scopes: {} } }] } };
    }
    if (op === "project.preview_input") { sequence++; queued = true; }
    if (op === "project.preview_audio_take") {
      const audio_commands = queued ? [{ cue_id: "menu-tick", volume: 255, audio_scope: "menu", audio_epoch: 0, audio_sequence: sequence }] : [];
      queued = false; return { ...state(), audio_commands };
    }
    if (op === "project.audio_audition") {
      fetches++; fetchStarted(); await heldAudio; return { audio: { wav_base64: "sound" } };
    }
    return state();
  }, { play: async command => { played.push(command.audio_sequence); }, stop: async () => true }, () => published.push(sequence));
  await consumer.request("service.hello", {}); await consumer.request("project.load", {});
  await consumer.request("project.preview_reset", {});
  const first = consumer.request("project.preview_input", { logical_source: "JOY_DOWN" });
  await started;
  assert.equal(published.at(-1), 1, "Selection must publish while sound decoding is still blocked");
  assert.deepEqual(played, []);
  releaseAudio(); await first;
  await consumer.request("project.preview_input", { logical_source: "JOY_UP" });
  assert.equal(fetches, 1, "Repeated menu sound must reuse this revision's audio");
  assert.deepEqual(played, [1, 2], "Cache bytes, not playback commands: each delivery plays once");
  await consumer.request("project.apply_commands", {}); await consumer.request("project.preview_reset", {});
  await consumer.request("project.preview_input", { logical_source: "JOY_DOWN" });
  assert.equal(fetches, 2, "Editing invalidates audio from the old revision");
  await consumer.request("project.load", {}); await consumer.request("project.preview_reset", {});
  await consumer.request("project.preview_input", { logical_source: "JOY_UP" });
  assert.equal(fetches, 3, "Loading a project invalidates audio even if its revision number is reused");
  console.log("Menu latency: committed frame precedes audio, cached cue reuse, revision/reload invalidation and once-only playback passed.");
}
void run().then(audioLatency).catch(error => { console.error(error); process.exitCode = 1; });
