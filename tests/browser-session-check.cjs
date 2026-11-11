const assert = require("node:assert/strict");

// Exercises the page-owned session with the real worker. This loads only the
// backend-consumer harness, never Studio's interface or a user's project.
module.exports = async function checkSession(win, model) {
  const evaluate = (code) => win.webContents.executeJavaScript(code);
  let document = await evaluate(`(async()=>{
    const NativeWorker=globalThis.Worker;
    globalThis.sessionTraffic={workers:0,initializations:0,operations:[]};
    globalThis.Worker=class extends NativeWorker {
      constructor(...args){super(...args);sessionTraffic.workers++;}
      postMessage(message,...args){
        if(message.kind==='init')sessionTraffic.initializations++;
        if(message.kind==='rpc')sessionTraffic.operations.push(message.request.operation);
        return super.postMessage(message,...args);
      }
    };
    const module=await import('/test-host.mjs');
    globalThis.firstSession=module.getBrowserSession();
    globalThis.secondSession=module.getBrowserSession();
    if(firstSession!==secondSession || firstSession.ready!==secondSession.ready)throw Error('Concurrent attachment split the session');
    await firstSession.ready;
    const {root}=await firstSession.runtime.transport('project.allocate');
    globalThis.sessionRoot=root;
    return firstSession.runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  })()`);
  const rpc = (operation, params) =>
    evaluate(
      `firstSession.runtime.rpc(${JSON.stringify(operation)},${JSON.stringify(params)})`,
    );
  const apply = async (commands) => {
    document = await rpc("project.apply_commands", {
      project_revision: document.project_revision,
      commands,
    });
  };
  const scene = () => document.document.scenes[0];
  const trigger = model.addTrigger(scene(), "start", "BUTTON_A", "press");
  await apply(trigger.commands);
  const unfinished = structuredClone(scene().machine_logic.routes);
  const before = await evaluate("sessionTraffic.operations.slice()");
  const identity = await evaluate(`(async()=>{
    const refreshed=await import('/test-host.mjs?interface-refresh=1');
    const session=refreshed.getBrowserSession();await session.ready;
    return {runtime:session.runtime===firstSession.runtime,preview:session.preview===firstSession.preview,ready:session.ready===firstSession.ready,traffic:sessionTraffic};
  })()`);
  assert.equal(identity.runtime, true);
  assert.equal(identity.preview, true);
  assert.equal(identity.ready, true);
  assert.equal(identity.traffic.workers, 1);
  assert.equal(identity.traffic.initializations, 1);
  assert.deepEqual(
    identity.traffic.operations,
    before,
    "Interface refresh sends no create/load/init or authoring commands",
  );

  const state = model.createState(scene(), "main", { x: 700, y: 200 });
  await apply(state.commands);
  assert.deepEqual(
    scene().machine_logic.routes,
    unfinished,
    "An unfinished trigger never blocks adding a destination",
  );
  await apply([model.connectRoute(scene(), trigger.id, state.id)]);
  document = await rpc("project.undo", {
    project_revision: document.project_revision,
  });
  assert.equal(
    model.routeDestination(scene().machine_logic.routes[0]),
    undefined,
  );
  document = await rpc("project.redo", {
    project_revision: document.project_revision,
  });
  assert.equal(
    model.routeDestination(scene().machine_logic.routes[0]),
    state.id,
    "Backend undo history survives interface refresh",
  );

  const preview = await evaluate(
    `firstSession.preview.start(${JSON.stringify(document)},'main')`,
  );
  const liveIdentity = await evaluate(`(async()=>{
    firstSession.preview.capture('BUTTON_A',true);
    const snapshot=firstSession.preview.snapshot;
    const refreshed=await import('/test-host.mjs?interface-refresh=2');
    const session=refreshed.getBrowserSession();await session.ready;
    return {sameSnapshot:session.preview.snapshot===snapshot,held:[...session.preview.held],generation:session.preview.snapshot.scope_input?.generation,workers:sessionTraffic.workers,initializations:sessionTraffic.initializations};
  })()`);
  assert.equal(liveIdentity.sameSnapshot, true);
  assert.deepEqual(liveIdentity.held, ["BUTTON_A"]);
  assert.equal(liveIdentity.generation, preview.scope_input?.generation);
  assert.equal(liveIdentity.workers, 1);
  assert.equal(liveIdentity.initializations, 1);
  const focusLoss = await evaluate(`(async()=>{
    const consumer=firstSession.preview;
    const requests=[];
    const original=firstSession.runtime.rpc.bind(firstSession.runtime);
    firstSession.runtime.rpc=(operation,params)=>{requests.push({operation,params});return original(operation,params);};
    try {
      consumer.held.clear();
      await consumer.synchronizeInputs();
      const before=consumer.snapshot;
      await consumer.advance(50);
      return {paused:consumer.paused,held:[...consumer.held],requests,generation:consumer.snapshot.scope_input?.generation,before,after:consumer.snapshot};
    } finally {firstSession.runtime.rpc=original;}
  })()`);
  assert.equal(focusLoss.paused, false);
  assert.deepEqual(focusLoss.held, []);
  assert.equal(focusLoss.generation, preview.scope_input?.generation);
  assert.equal(
    focusLoss.after.scene_elapsed_ms - focusLoss.before.scene_elapsed_ms,
    50,
    "Backend game clock advances after input focus loss",
  );
  if (preview.scope_input)
    assert.ok(
      focusLoss.requests.some(
        (r) =>
          r.operation === "project.preview_input_snapshot" &&
          r.params.held_sources.length === 0,
      ),
    );
  assert.ok(
    !focusLoss.requests.some((r) =>
      [
        "project.preview_suspend",
        "project.preview_resume",
        "project.preview_input",
      ].includes(r.operation),
    ),
    "Focus loss neither pauses nor invents gameplay release events",
  );
  const moved = await evaluate(
    `firstSession.preview.input('BUTTON_A',true,firstSession.preview.capture('BUTTON_A',true))`,
  );
  const scopedInputs = await evaluate(`(async()=>{
    const {PreviewHost}=await import('/test-host.mjs');
    const requests=[];
    const snapshot={project_revision:1,preview_revision:1,scope_input:{generation:9}};
    const consumer=new PreviewHost({rpc:async(operation,params)=>{requests.push({operation,params});return snapshot;}});
    consumer.snapshot=snapshot;
    consumer.capture('BUTTON_A',true);
    consumer.held.clear();
    await consumer.synchronizeInputs();
    consumer.capture('BUTTON_B',true);
    await consumer.synchronizeInputs();
    return {paused:consumer.paused,requests};
  })()`);
  assert.equal(scopedInputs.paused, false);
  assert.deepEqual(
    scopedInputs.requests
      .filter((r) => r.operation === "project.preview_input_snapshot")
      .map((r) => ({
        generation: r.params.focus_generation,
        held: r.params.held_sources,
      })),
    [
      { generation: 9, held: [] },
      { generation: 9, held: ["BUTTON_B"] },
    ],
    "Scoped consumers clear old buttons without losing a subsequent press or changing focus generation",
  );
  assert.ok(
    !scopedInputs.requests.some((r) =>
      ["project.preview_suspend", "project.preview_input"].includes(
        r.operation,
      ),
    ),
  );
  assert.equal(
    moved.machines.find((m) => m.machine_id === "main").state_id,
    state.id,
    "Existing preview continues on the same consumer",
  );
  console.log(
    "PASS: focus-loss input synchronization clears held buttons without suspend/resume or fake releases; subsequent A input still transitions the actual machine.",
  );
  await evaluate("firstSession.preview.stop()");
  await rpc("project.save", { project_revision: document.project_revision });
  const failureDelivery = await evaluate(`(()=>{
    const observed=[];
    const detach=firstSession.runtime.onFailure(()=>observed.push('detached listener'));
    detach();
    firstSession.runtime.onFailure(error=>observed.push(error.code));
    firstSession.runtime.close();
    firstSession.runtime.onFailure(error=>observed.push('reattached: '+error.code));
    return observed;
  })()`);
  assert.deepEqual(
    failureDelivery,
    ["BROWSER_BACKEND_UNAVAILABLE", "reattached: BROWSER_BACKEND_UNAVAILABLE"],
    "Worker failure is observable without waiting for an edit; detached interfaces receive nothing",
  );
  console.log(
    "PASS: repeated interface/module attachment retains one worker/init, unfinished project, backend undo history, preview snapshot, held input and focus generation; State creation, connection and Save still work.",
  );
};
