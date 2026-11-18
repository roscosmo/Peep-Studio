# API151 Animated Move and projectile Studio handoff

Status: public authoring, preview and development map export are connected. HW6
operator checks passed for the Animated Move reference fixture on 2026-11-17 and
the sword/bow projectile fixture on 2026-11-18. Discovery now reports
`hardware_validation: reference_fixture_tested` and the respective date. This is
fixture qualification, not a guarantee for arbitrary games or all devices.

## Distribution and adoption

PeepOS repository: https://github.com/roscosmo/PeepOS
Contract export: `contracts/export-manifest.json` (manifest version unchanged).
Browser service API: **151**; service protocol and worker transport: **1**.

This change prepares a release; it does not claim a published URL. After commit
and push, run `publish-browser-backend.yml` with that full source SHA. The workflow
builds the committed source, tests the actual worker and publishes a prerelease
only after general, Animated Move and projectile qualification pass. Its summary
contains the exact release URL, three download links and ZIP SHA-256. The release
manifest and acceptance evidence identify source and compatible contract SHA.
Studio must pin that revision, import its contract snapshot and adopt its bundle
together. Do not use an older API143 bundle with these newer contracts.

The local `qualification_candidate` is deliberately not publishable. Its base
commit is provenance, not a claim that pending changes are already committed.
Use the workflow's committed artifact for the GUI handoff. No local OS checkout
access is needed or allowed for Studio integration.

## Animated Move: author the action and its completion

1. Place a world actor with its visual, collision policy and facing presentation.
2. In its movement response, author a destination and the corresponding clear/
   blocked decision. Choose **Animated Move** on the accepted branch, using the
   same destination. Keep blocked behavior explicit.
3. Edit destination, duration and optional walk clip on the move definition.
   Expose slide, clip and supported repeat/timing choices from the schema; do not
   require authors to assemble a timeline or create forwarding events.
4. Connect the completion input to the arrival response: pickups, subsequent
   turns or other authored actions. Completion is separate from launching the
   move. An action following launch is not implicitly an arrival action.

Public operations are `scene.animated_move.set` / `.remove`; launch action is
`movement.start` with `move_ref`; busy condition is `movement.busy`. Ordinary
moves are under `machine_logic.animated_moves`. Reusable behavior editing uses
`behavior_ref`, a Self actor and a local completion input. Each instance has its
own movement state and completion; using one shared definition does not serialize
all instances. Callable-flow Starts remain unsupported.

Occupancy commits to the destination at acceptance. Presentation slides from the
origin, with camera follow using the interpolated position. Arrival is delivered
after the final presentation receipt. New movement gestures while busy are
ignored, not queued for later; menu and shell remain available. Pause freezes the
remaining move and restores it on return. Restart/Scene replacement cancels the
old activation. Do not create a new State transition from a Studio animation-end
callback: the backend owns completion and ordering.

To move two enemies together, launch both without waiting for the first arrival.
To move them sequentially, launch the next from the previous arrival response.
Show these actual connections; do not infer serialization from canvas layout.
Use separate busy and completion indications rather than a global "animation busy".

## Projectile: selection, travel, then impact

1. Place the shooter and a separate non-occupying projectile visual. Bind the
   owner's object access and the target group explicitly.
2. Add a projectile definition with shooter, visual, named direction or facing,
   range, terrain/blocker policy and travel time per cell. Eight directions use
   the existing diagonal corner rules.
3. Add **Launch projectile** to the attack response and connect Hit, Miss and
   Blocked completion inputs to game logic. Configure an optional typed impact
   input for the captured target. Damage remains authored receiver logic, not a
   universal projectile damage field.
4. Put turn progression on the intended completion response. Show hit/blocked/
   miss outcomes separately and expose the selected target input/arguments.

Public operations are `scene.projectile.set` / `.remove`; action is
`projectile.launch` with `projectile_ref`. Definitions are under
`machine_logic.projectiles`. Ordinary terminal-order machine responses are
supported. Reusable-behavior launches and callable-flow launches are **not**
supported; discovery explicitly reports both false. Completion handlers may use
otherwise-supported flow logic.

The query captures a path endpoint and target identity at launch. It does not
home or continuously retarget. Impact rechecks that captured target's identity,
position and eligibility; another target is not silently substituted. No-travel
Blocked completes without a flight. Travel completion uses presentation receipts
and queued delivery, exactly once. Menus and shell freeze/resume flight; Scene
replacement invalidates it. The UI must not apply damage when it starts drawing
or when its own wall clock reaches the endpoint.

## Editing and presentation practices

Use `service.hello.scene_machines.animated_move` and `.projectile`, their schema
and command-schema paths, and effective Scene capabilities. Definitions can be
unfinished and saved, removed with references retained as diagnostics, restored
with undo/redo and reopened. Strict Run and export still require complete,
admitted executable content. Keep authoring validity distinct from export readiness.

Expose a readable **event -> decision -> branch actions -> State destination**
flow. Show move/projectile settings next to the selected action, and completion
receivers through selection-based tracing. Don't render compiler tables, numeric
IDs or generated relay wiring as something authors must construct. Distinguish
launch from arrival/impact and show real owner/actor/visual references.

Allow graphical sprite selection and preview; no text-list menu or hardcoded
weapon interface is implied. These are general presentation actions, not a new
Scene type or a separate engine. Existing dungeon and source semantics are preserved.

## Browser integration and evidence

The bundled `README.md` is the worker integration contract: initialize the module
worker, send public operations as `kind: rpc`, and use `kind: transport` only for
project ZIP/resource IO. Continue revision serialization, focus generations,
held-input snapshots and actual audio-stop acknowledgements. Submit elapsed time
and input to the backend; draw its committed framebuffer and consume its audio.
Do not compile eggs on preview ticks, add a second JavaScript movement executor,
or acknowledge audio stop before the consumer has stopped.

Local desktop worker qualification checks actual API151 identity and archive
hashes, with outside network requests blocked. The general suite covers empty
project creation, State/input editing, undo/redo, unfinished save/reopen and preview,
plus the existing pet/dungeon/combat regressions. Feature suites additionally cover:

- Public descriptor removal, incomplete diagnostics, Save/ZIP/reopen, recreation
  through public commands and undo/redo in the actual worker.
- Animated slide, discarded busy input, exactly-once arrival, independent reusable
  enemy movement/arrival and preserved timing across menu plus nested shell.
- Projectile travel, no early damage, ignored busy attack, delayed typed impact,
  exactly-once completion and menu plus nested shell interruption.
- Browser egg bytes equal native public-build bytes for both fixture sources.
- Saved/reopened authored documents equal the original completed fixture.

Fixtures are constructed from public desktop authoring operations, then edited
and executed in the packaged browser worker. This is not proof of Studio's full
bottom-up UX. Browser checks consume protocol audio-stop requests; they do not
prove audible output on a physical browser audio device. No fresh Android
qualification is claimed. Test Android responsiveness, touch input and audio in
Studio separately. The committed release workflow repeats all three suites on
Chromium and embeds their evidence in its downloadable acceptance JSON.

Device export remains development-restricted and resource-admitted. Host/browser
preview success does not waive firmware format, receipt or memory requirements.
No new device test or firmware rebuild is required by this discovery/packaging
change. Continuous input-active games, pathfinding, offscreen-work optimization
and Scene-memory optimization remain later work.

## Studio acceptance before exposing the controls widely

Build a small map from empty public authoring operations. Place a player, author
one checked Animated Move and its arrival handler; duplicate a reusable moving
enemy and verify independent state. Add a separate projectile visual and author
launch plus impact/completion bindings. Save and reopen unfinished steps, undo/
redo them, preview interruption/resume, and explicitly Build egg when complete.
Exercise the controls on Android as well as desktop. Report actual diagnostics;
do not silently substitute unsupported reusable/callable projectile launches.

## Local qualification record (2026-11-18)

Candidate base commit: `3f96f5371511c1af15181dadd9f04d5a2d7e4e1c`, with pending
discovery/packaging changes; not a remotely fetchable release revision.
Candidate ZIP SHA-256:
`e45bf24ec8cf010d3214f28d7cf958f4d259a849ee2cea1a8645542f1d17cc20`.
Desktop Edge 157.0.4341.60, actual bundled worker API151, protocol 1.
General, Animated Move and projectile suites all passed with no external requests.
46 targeted backend tests and 24 browser-packaging tests passed; contract closure
validated for 452 files. This evidence is superseded for distribution by the
committed workflow's own reports and archive hash. Android was not retested.
