const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  operationError,
} = require("../dist-test/browser-model/operationErrors.js");
const {
  projectSessionTransition: transition,
  sessionDocument,
  canRunProjectOperation,
} = require("../dist-test/browser-model/projectSession.js");

test("opening and cancelling another project keeps the same unsaved document", () => {
  const document = { dirty: true, execution_issues: [{ code: "UNFINISHED" }] };
  const editing = transition({ phase: "empty" }, { type: "loaded", document });
  const choosing = transition(editing, { type: "choose" });
  assert.equal(choosing.phase, "choosing");
  assert.equal(sessionDocument(choosing), document);
  assert.equal(
    transition(choosing, { type: "choose" }).phase,
    "choosing",
    "Open is not a toggle that secretly returns to editing",
  );
  const returned = transition(choosing, { type: "return" });
  assert.equal(returned.phase, "editing");
  assert.equal(returned.document, document);
  const updated = { ...document, project_revision: 2 };
  assert.equal(
    transition(choosing, { type: "updated", document: updated }).phase,
    "choosing",
    "A finishing save must not dismiss Open",
  );
});

test("load failure and lost backend never expose cached project controls", () => {
  const document = { project_revision: 7 };
  let state = transition({ phase: "empty" }, { type: "loaded", document });
  state = transition(state, {
    type: "loading",
    label: "Opening another project",
  });
  assert.equal(sessionDocument(state), null);
  state = transition(state, { type: "lost", reason: "Load failed" });
  assert.equal(sessionDocument(state), null);
  assert.equal(
    transition(state, { type: "return" }),
    state,
    "Recovery cannot return to a stale canvas",
  );
  assert.equal(
    transition(state, { type: "updated", document }),
    state,
    "A late edit cannot revive a lost session",
  );
  const reopened = transition(state, {
    type: "loaded",
    document: { project_revision: 8 },
  });
  assert.equal(reopened.phase, "editing");
  assert.equal(sessionDocument(reopened).project_revision, 8);
  const lost = transition(reopened, {
    type: "lost",
    reason: "Backend restarted",
  });
  assert.equal(sessionDocument(lost), null);
});

test("a fresh page cannot enter a workspace without loading a project", () => {
  const empty = { phase: "empty" };
  assert.equal(sessionDocument(empty), null);
  assert.equal(transition(empty, { type: "choose" }), empty);
  assert.equal(transition(empty, { type: "return" }), empty);
  assert.equal(transition(empty, { type: "updated", document: {} }), empty);
});

test("queued edits are discarded after loss or replacement, even if another project is now open", () => {
  const editing = { phase: "editing", document: { dirty: true } };
  assert.equal(canRunProjectOperation(editing, 2, 2), true);
  assert.equal(
    canRunProjectOperation(transition(editing, { type: "choose" }), 2, 2),
    true,
  );
  assert.equal(
    canRunProjectOperation({ phase: "lost", reason: "Restarted" }, 2, 3),
    false,
  );
  assert.equal(
    canRunProjectOperation({ phase: "loading", label: "Opening" }, 2, 3),
    false,
  );
  assert.equal(canRunProjectOperation(editing, 2, 3), false);
  assert.equal(canRunProjectOperation(editing, 3, 3), true);
});

test("worker failure requires refresh rather than readiness or a dismissible editing block", () => {
  const failure = operationError(
    new Error("BROWSER_BACKEND_UNAVAILABLE: Browser backend stopped"),
  );
  assert.equal(failure.sessionLost, true);
  assert.equal(failure.backendUnavailable, true);
  assert.equal(failure.showProblems, false);
});

test("lost sessions and failed edits do not masquerade as unfinished logic", () => {
  const lost = operationError(
    Object.assign(new Error("load a project before this operation"), {
      code: "PROJECT_NOT_LOADED",
    }),
  );
  assert.equal(lost.sessionLost, true);
  assert.equal(lost.showProblems, false);
  assert.match(lost.guidance, /Reopen a saved project/);
  assert.equal(
    operationError(
      new Error("PROJECT_NOT_LOADED: load a project before this operation"),
    ).sessionLost,
    true,
  );
  const unrelated = operationError(
    Object.assign(new Error("Revision changed"), {
      code: "PROJECT_REVISION_STALE",
    }),
  );
  assert.equal(unrelated.showProblems, false);
  assert.equal(unrelated.message, "Revision changed");
});
test("Run refusal still opens the actual readiness diagnostics", () => {
  assert.equal(
    operationError(
      Object.assign(new Error("Finish execution requirements"), {
        code: "PREVIEW_NOT_READY",
      }),
    ).showProblems,
    true,
  );
  assert.equal(
    operationError(
      new Error("PREVIEW_NOT_READY: Finish execution requirements"),
    ).showProblems,
    true,
  );
});

test('audio preparation reports callable graph failures as logic problems',()=>{
 const failure=operationError(new Error('AUDIO_AUDITION_FAILED: scenes[main].machine_logic.routes[response_5].response: Missing edge, cycle or excessive path work in callable graph'));
 assert.equal(failure.title,'A flowchart connection prevents Run');
 assert.equal(failure.showProblems,true);
 assert.match(failure.message,/response_5/);
 assert.equal(operationError(new Error('AUDIO_AUDITION_FAILED: invalid waveform')).showProblems,false);
});
