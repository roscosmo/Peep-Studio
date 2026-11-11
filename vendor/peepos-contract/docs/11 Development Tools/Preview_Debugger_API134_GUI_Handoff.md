# API134 authoring and browser debugger: consolidated GUI handoff

Qualified 2026-11-06 against backend HEAD ac2d542 plus this test/harness/documentation change. Service API remains 134. No production execution, firmware, canonical source or Studio files change in this qualification.

## Integration contract

Read fresh service.hello and the effective per-project/per-Scene capabilities. preview_debugging is capability version 6; the debugger command schema remains v1. An API number alone does not grant every operation to every project.

- Existing projects retain their execution contract. Do not silently migrate the pet, dungeon or user projects.
- The new startup/terminal-order/shared-trigger/typed-flow model is opt-in. See [[Machine_Startup_and_Participation]], [[Terminal_Order_Execution]], [[Shared_Trigger_Precedence]] and [[Typed_Callable_Flows]].
- Project-linked flows and behaviors retain explicit links, instance bindings and independent-copy operations. See [[Project_Flow_Library]] and [[Project_Behavior_Library]]. Do not hide compiler bridges in authored graphs or detach links automatically.
- Debugging is host preview for the admitted terminal_order_v1 response-graph subset. New-model authoring and preview support do not imply device export support. Existing canonical device-export paths retain their own readiness checks.
- Strict Run remains required. Unfinished source can be edited and saved; invalid executable work is refused. Draft Run with gap recovery is future work.

## Bottom-up Studio debugger workflow

1. Open/create source using its explicit execution contract. Show readiness issues at their authored paths, without fabricating missing connections.
2. Offer ordinary Run and a separate Logic debug choice. For startup debugging call project.preview_reset with debug_mode logic/state/run, including the existing scope_host negotiation when required. Do not run startup first and replay it.
3. Machine initialization is atomic. Logic/State startup pauses at the Scene-entry boundary before the Scene Activated response executes. Show the initial committed view and the pending operation separately.
4. While paused, allow explicit input submission through project.preview_debug command input. One command/transaction is pending at a time. Do not silently enqueue ordinary preview input behind it.
5. Logic Step advances to an authored decision/action/call/return/terminal checkpoint. State Step advances to the next handler boundary, including Stay. Continue settles the current command and its queued work, unless a breakpoint interrupts it; it is not an unbounded live simulation.
6. Display the service's executed checkpoints and returned values. Never reevaluate checks in JavaScript to manufacture trace results.
7. Abort discards pending work. Stop aborts pending work and returns control to ordinary preview. Neither edits authored source.

Full command fields, error behavior and snapshot formats are in [[Preview_Debugger_Foundation]] and the discovered schema. Use the returned project_revision, preview_revision and debug_revision. Mutating debugger commands advance the cursor; inspect does not. Stale cursors are rejected.

## What the graph should show

Keep the familiar event -> decision -> branch actions -> State/Stay terminal structure. State changes become observable at the terminal under terminal_order_v1; earlier checks/actions see the prior State and earlier candidate writes. Queued recipients execute after the sender's response. A flow call is inline control flow with caller-connected exits, not another event delivery.

Show one selected send and its actual receiver/instance. Multiple conditional handlers are possible responses, not multiple deliveries. Reveal unrelated connections only when selected. Do not clone a whole behavior panel for every alternative branch.

Bind visual breakpoints to returned locations, not guessed compiler IDs. Supported kinds include handler, decision, action, call, flow_return, terminal, time, timer and lifecycle. Preserve instance filters. Unknown locations are refused; the limit is 64 breakpoints.

Expose three distinct concepts:

- Committed State/values and last committed framebuffer.
- Pending candidate State/values at the paused checkpoint.
- Executed evidence, including the selected branch and its actual evaluated operands.

A handler boundary is not necessarily a committed transaction: a later queued recipient may fail and roll back candidate work. Publish display/audio only according to the committed service result. Preparation or a pending action is not proof that the screen or audio changed.

Typed calls expose supplied bindings/access, values and caller continuations. Decisions expose supported variable, inventory, machine-State, time and spatial operands sampled during execution. Before evaluation, missing evidence means not evaluated; short-circuited checks must not be labelled false. Stored object values are not a raster preview. Inspect must not rerun queries or execute actions.

## Time, lifecycle and browser ownership

Disable the ordinary automatic preview tick/input pump while the debugger owns execution. Offer an explicit Advance time control (0..600000 ms) and use command advance. Continue does not advance wall time on its own. Timers and completion deliveries are processed by the existing executor with bounded ordering.

Use debugger suspend/resume/host for the supported lifecycle boundaries. Keep focus generations, held-input snapshots and actual audio-stop acknowledgements. Do not fake an acknowledgement to make stepping continue. Menu/shell owner operations are atomic checkpoints; their internal implementation is not an action-by-action graph.

Serialize all requests through the same browser worker queue. Do not run a second JavaScript game engine or independently advance animation while Python execution is paused. On source edits, honor returned preview-preservation/invalidation semantics; do not keep a pending cursor tied to old execution source.

## Demonstrated qualification

The browser PoC now builds disposable ordinary-machine and map projects through public operations, saves/reopens them, and runs the same debugger scenarios in native Python and Pyodide. It does not rewrite the canonical fixtures or user projects.

On desktop Edge/Chromium with Pyodide 0.29.3, the following passed with matching native results:

- Paused startup and committed startup response.
- Explicit input, Logic Step, retained inspection, Abort and rollback.
- Decision breakpoint, typed flow arguments, State Step and final settlement.
- Evaluated variable and checked-destination evidence; map movement.
- Explicit timer advance and stale-cursor rejection.
- Normal-versus-debugged committed variables/States/frame parity and unchanged saved source.

The existing browser checks also passed for canonical pet and dungeon: compiled egg bytes and three sampled frames match native Python, editing and unfinished save/reopen work, invalid Run/build are refused, and menu open/back, metadata/visual edits, undo and archive download/fresh-worker reopen pass.

| Fixture | Bytes | Native/browser egg SHA256 |
| --- | ---: | --- |
| Canonical pet | 94664 | b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7 |
| Canonical dungeon | 85280 | bb594b74c7000db9984af0c0d4508989ac9a068833acf180ce0b910014e2e660 |

A separate native regression run passed 215 tests covering debugging, startup, lifecycle, typed calls/libraries, shared behavior/precedence, map execution, menu scopes and existing compatibility. This is a targeted suite, not a claim that every repository test passed.

The browser run exercises the worker/service through Playwright. It is not qualification of Studio's future graphical debugger UI. Shared-instance, menu-lifecycle and audio-receipt debugger detail have native regression coverage; the new browser debugger scenarios do not individually exercise every such path. Android debugger usability/performance remains to be tested on-device. Earlier Android normal-preview testing does not qualify debugger stepping. No firmware timing, STOP2 or hardware equivalence is inferred from browser success.

## Stale-test audit and remaining issue

27 older discovery tests used historical service API numbers. They now compare with the current service version; the execution-semantics test retains its explicit API134 contract check. Capability/profile assertions were corrected only where the current implementation demonstrates support. Specific unsupported response/export cases remain rejected.

26 of those 27 targeted tests pass. The remaining historical installed-SFX fixture test expects 54696 bytes and SHA256 af1fe2d09a3b527b47a640a355be318f29a37380315c9ee5e7ad53cea5feff9c, but the current fixture generates 54544 bytes. Service output matches the direct current compiler output, but that does not establish equivalence to the historical hardware-tested artifact. The golden assertions remain unchanged and failing. Resolve fixture provenance separately before claiming that historical qualification; do not bless a new hash merely to clear the test.

## Evidence and next GUI acceptance

Reproduce using tools/authoring/browser_poc/README.md. Local evidence is in build/browser_debug_qualification/manifest.json, browser-results.json and browser-smoke.png. Generated evidence and fixture archives are build outputs, not source or user projects.

GUI can now integrate the published debugger contract. Acceptance should use an empty opt-in machine project, then a map project: pause before startup, apply input, step a decision, follow a typed call and return, stop at a visual breakpoint, inspect pending/committed values, abort, advance a timer and Continue to settlement. Repeat on Android and verify focus/audio lifecycle acknowledgements. Do not enable legacy entry stepping, raw operand coverage, Draft Run, or new-contract device export based on this qualification.
