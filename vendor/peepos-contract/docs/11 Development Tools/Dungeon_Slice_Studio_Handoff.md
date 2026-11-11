# Dungeon slice: Studio handoff

Status: historical fixture handoff. For current public editing, negotiated preview
and the hardware-tested authored Pause Menu, start with
[[Studio_Dungeon_Pause_Menu_Integration]]. General scoped-map export remains pending.
Updated: 2026-10-29.

## Historical handoff (2026-10-24)

API89 update: Studio should now open `examples/authoring/dungeon.peepproj`, not
the older generated source below. It preserves the full authored logic through
public load/edit/save. See [[Dungeon_Authoring_API89]] for spatial behavior and
map-binding schemas. Public preview/export remain unavailable. The build command
below still reproduces the hardware fixture, not a public source export.

The real-art dungeon fixture now runs on hardware with layered static terrain,
animated actors, grid collision, independent player/camera positions, facing-aware
interaction, shared behaviors with independent instance state, chest/key/door
logic, turn-based patrol, room transitions and same-Scene restart. The operator
also accepted audio, bound text, and concurrent loss feedback: player inversion,
patrol shake and the loss sound. Earlier checks covered shell Resume and STOP2.
These are fixture hardware results, not a claim that every combination is tested
or that the 250 ms input-response target has been demonstrated.

### Reproducible reference

Source map and artwork: `assets/turn-based-dungeon/assets/`.
Build the latest combined reference from the current working checkout:

```powershell
python tools/authoring/build_dungeon_benchmark.py --text-test --loss-test --output build/dungeon_loss_test
```

This produces `build/dungeon_loss_test/dungeon_benchmark.egg` and
`build/dungeon_loss_test/dungeon_benchmark.peepproj/`. The loss option enables audio
as well. JOY moves, A interacts, B restarts the Scene, L tests the loss sound, and
R updates the bound-text counter. Getting caught triggers the combined effects.
Install through the normal package workflow; no private GDB enable is required.

Commits `e9ea1cc` and `f341832` record the latest text/handoff correction and loss
fixture respectively. They are not complete build provenance: earlier integration
changes also remain in the working checkout. The two fixture Scenes share a map
layout; they do not establish testing of transitions between different layouts.

### What Studio can expose, and what still needs connecting

Use live service discovery and schemas as the capability authority. Public Tiled
import/property editing is authoring-only; public map/instance preview and runtime
export are not enabled merely because the private fixture runs on hardware.
See `Shared_Instance_Authoring_API88.md` and `World_Property_Authoring_API87.md`.

The fixture builder still assembles/remaps private metadata and package chunks.
Studio must not copy that binary assembly, strip unsupported metadata, or claim a
successful playable export from an authoring-only path. The next backend milestone
is a public source-to-egg path using the existing compiler and admission checks.

Keep the designer-facing concepts small:

- A room is a Scene. Machine States describe behavior within that Scene.
- Two static background layers sit behind actors. A painted collision layer
  becomes one blocked/passable bit per world cell; it is not rendered.
- Actors have world position, facing and explicit occupancy bindings. A property
  named `collidable` alone does not register an actor with collision handling.
- Movement checks terrain, bounds and actor occupancy. Blocked movement may turn
  the actor but consumes no turn. Camera following is independent and clamped.
- Interaction finds the eligible facing-adjacent actor and sends a named event.
  Designers write the `interact` response, not a bespoke query implementation.
- One behavior definition can serve many instances with independent state and
  typed properties. Preserve single-writer ownership; other machines send events.
- Ordinary Scene actions provide animation, audio, effects and bound text. Do not
  imply that all those actions are supported inside the current restricted local
  instance-behavior schema; expose only what its schema/discovery permits.

Layer roles must be explicit, not inferred from names or editor visibility. The
current source adapter accepts external TSX/PNG assets, whereas public import has
its own narrower advertised contract. Preserve selective tile packing, masks and
bounded viewport working sets; do not load whole maps into RAM. Animated terrain
tiles remain deferred: static terrain plus animated actors is the agreed scope.

### Next end-to-end integration

1. Studio inspects and edits supported imported map/object properties and existing
   machine/world/instance definitions. A full map editor is not a prerequisite.
2. PeepOS tooling persists any missing explicit layer-role, occupancy and camera
   source bindings, then connects public lowering/export and resource admission.
   Extend existing representations rather than adding a parallel game runtime.
3. Enable capabilities only when the public path is implemented and tested. Export
   the dungeon without fixture chunk patching; install and launch it normally.

Acceptance includes save/reopen, undo/redo and rejected-edit rollback; exported
collision/interaction/turn behavior; animation/audio/text/effects; restart and room
changes; shell Resume and measured low-current STOP2. Preview must match supported
semantics or explicitly refuse them. Keep timing claims separate from visual
acceptance. Stuck-input handling and further transition optimization remain
separate deferred work.

The sections below preserve earlier milestones. Their placeholder fixture paths
and then-current limitations are historical, not the latest build instructions.

## What is ready

The two-room dungeon demonstrates ordinary authored game rules using existing
Scene machines, shared instance behaviors, world properties, collision queries
and Scene exits. It is not a firmware-specific chest/door/combat system.
The user verified movement, interactions, transitions/restart, shell Resume and
return to STOP2. Installation selects the correct package route without debugger
enable commands. Map eggs and pet eggs use the same package workflow.

The generated reference is `build/map_journey/map_journey.egg`; its source project
is `build/map_journey/map_development.peepproj`. Reproduce it with
`python tools/authoring/build_map_journey_fixture.py` from the OS repository root.
The generator is a private integration fixture, NOT the public Studio exporter.
Do not copy its binary patching into Studio or infer capabilities from this egg.

## Authoring model

| Designer intent | Existing model / fixture behavior |
| --- | --- |
| Room | A Scene, not a machine state. The fixture's two Scenes share the same immutable map layout but have independent activations and local state. |
| Player | A world-positioned object with behavior-owned position and facing. Facing changes even when an attempted move is blocked. |
| Movement condition | A grid collision predicate checks terrain/map bounds and configured blocking actors. Only a clear move changes position and consumes a turn. This is not pixel-perfect collision. |
| Camera | Separate world properties, updated after settled player movement. The fixture authors clamped follow rules; the player can reach map edges/corners. Camera follow is not hardwired to the player. |
| Interaction | A facing-adjacent query selects an instance and delivers its named interaction event. Designers work with the interaction event and behavior, not raw query transport. |
| Shared behavior | One definition, independent per-object state and configured properties. A single writer owns each mutable property; other machines request changes through named events. |
| Chest | Always blocking; interaction changes its state and grants the key in this fixture. |
| Door | Blocking before the key, passable after the key; interaction then requests the next Scene. Passability and Scene exit are separate authored rules. |
| Enemy turn | A successful player move triggers one patrol turn. A blocked move does not advance it. The enemy is a blocking actor. |
| Loss | Authored checks for orthogonal adjacency to the settled patrol after a successful move enter the lost state. This finite-corridor fixture is not a generic combat API. |
| Restart | B requests an exit to the current Scene, including from lost state. It creates a fresh Scene activation, not a package reset. |
| Room exit | An authored Scene exit selects the other Scene. Departure/retention follows the existing Scene lifetime rules. |

Interaction ordering matters: the query queues the selected receiver. The fixture
uses an authored continuation so the exit check runs after that receiver updates
the door. Studio must preserve the declared event ordering, not add synchronous
callbacks or assume the interaction has completed when it is merely queued.

Shell Resume retains the current Scene. Restart is deliberately different:
Scene-local state is recreated; package values and explicitly retained selections
follow the existing retention contract. Exited Scene timers/triggers do not remain
active. Do not describe restart as clearing every variable in the package.

Static map backgrounds plus animated objects remain the chosen first authoring
model. Animated tiles are not part of this handoff. Do not build a map editor or
invent additional game rules as a prerequisite to exposing these mechanisms.

## Public integration still needed

### Next milestone: authored layered map (agreed 2026-10-23)

Before widening the public export surface, replace the placeholder with a real
source-driven map and animated actors. The reusable compiler, not a fixture's
Python constants or binary patching, must define its terrain and occupancy.
This extends the existing map/cache/render path; it is not a new engine.

The first Studio editor profile is:

| Element | Meaning |
| --- | --- |
| Background 1 | Base static tile layer, drawn behind all objects. |
| Background 2 | Static overlay tile layer, also behind all objects; supports transparent coverage. |
| Object layer | World-positioned actors, interactables and decorations; existing object draw order controls overlap. A decorative object need not animate or own a machine. |
| Collision overlay | Separately painted world-grid occupancy, one Boolean per cell. It is data, not a rendered layer. |

Both visual layers are backgrounds. There is no foreground tile-layer role or
special `on top` flag in this first profile. White and black remain drawable
colors; transparent pixels preserve lower layers. Tile storage already supports
1-bit pixels and optional 1-bit masks. Empty cells draw nothing. Base empty cells
retain the existing background-clear behavior; they do not imply collision.
Objects in front of the player use ordinary object ordering, not a map-loader
exception. Animated tile support is deferred; animated actors use existing
object animation and LPBAM preparation.

Collision is independent of tile artwork, visual-layer membership, visibility,
and tile ID. Map boundaries remain blocking. The intended editor exposes a
`solid` Boolean on actors, readable by collision checks and writable through
the object's declared single writer. It must compile to the existing conditional
occupancy mechanism, not reserve another global control channel. Changes made
by another machine require a named event to the owner. Merely importing a custom
property named `solid` must not silently register an actor: the compiler must
explicitly resolve actor membership, coordinates and the property binding.

World-grid dimensions are explicit and independent of visual tile dimensions.
For this aligned grid-based slice, both grids cover the same world extent;
reject incompatible extents rather than guessing, rounding or merging cells.
The packed terrain uses one bit per world cell plus existing block padding and
headers, not necessarily exactly width*height/8 bytes. Dynamic actor occupancy
stays separate from immutable terrain bits.

The backend source adapter must select layer roles by stable identity, not layer
names or display visibility. Tiled is an interchange representation; Studio can
hide its details. A conventional Tiled map uses one tile spacing for its tile
layers, so a larger collision world cell cannot be represented by simply assigning
a different tile size to a third tile layer. Keep explicit grid data in the
authoring model and define a validated interchange adapter; do not silently OR
groups of visual cells. Exact serialized source fields remain to be implemented
and tested before being advertised as service API.

Existing implementation evidence:

- `ps_tilemap_compose.c` traverses ordered layers and skips masked-out pixels.
- `ps_tileset_wire.h` exposes pixels/mask/opaque tile descriptors.
- `terrain_actors.py` already encodes Boolean `solid_when` bindings.
- `terrain_wire.py:compile_terrain` converts an explicitly selected Tiled layer
  using the visual map grid. It now delegates packing to `compile_collision_grid`,
  which takes explicit dimensions, cell spacing and row-major Boolean cells.
  The reusable primitive rejects tile IDs masquerading as booleans and validates
  existing wire bounds before packing. It does not yet define service source
  fields, choose layer roles or register a public export capability.

The explicit-grid compiler checkpoint passes nine targeted Python/native tests,
including byte equality with the previous Tiled adapter, independent 32-pixel
world cells, block-edge/padding reads and malformed-input rejection. The existing
large-payload test still verifies terrain beyond 64 KiB with fixed block reads.
No firmware changes or hardware retest are required for this compiler primitive.

Delivery order:

1. Define and test reusable explicit collision-grid compilation and role selection,
   excluding collision data from visual rendering. Preserve current wire formats
   where they already express the agreed data.
2. Build the representative two-background map from that source with masked
   overlay tiles, independent actor solidity, and animated actors. Reuse the
   dungeon's working game loop. No HW4 map reuse or new map-editor UI required.
3. Validate/export via reusable backend functions, then build/install and test
   visible layering, collision changes, camera motion, shell Resume and STOP2.
4. Measure warm movement, viewport/cache misses and movement while actors animate.
   Record preparation time, cache/read work and LPBAM resource usage. The 250 ms
   preparation target is a benchmark, not an already-proven guarantee or a new
   package rejection threshold. Separate visible response, preparation completion,
   joystick-release tail and Scene-loading latency.

Load only required viewport blocks and tile working sets. Two background layers
are the chosen initial editor profile, not a new hardcoded firmware/map-size cap.
Report actual cache, RAM and LPBAM admission limits. Do not assume two layers or
several animated actors automatically fit. Optimization of the already-correct
Scene transition remains deferred; this benchmark establishes the real workload.

The link contract currently exposes Tiled imports, world-property source and
shared instance behavior source as authoring-only features (API86–88).
Public map preview/installed export remain unavailable. Same-Scene restart is
still rejected by public export with `MACHINE_RESTART_UNAVAILABLE`.

The next OS/Studio integration milestone should make this exact slice round-trip
through the supported source/validation/export service, not expand gameplay:

1. Identify the fixture's private lowering (collision/actor operands, instance
   metadata, camera rules and mixed Scene exits) and expose it through shared
   backend compilation with attributed diagnostics. Do not duplicate this logic
   or construct wire bytes in the GUI.
2. Publish capabilities only when each supported preview/export path is connected
   and tested. Keep unavailable operations visibly unavailable; hardware fixture
   success alone is not a public capability grant.
3. Use the reference project to test save/reload, shared independent instances,
   ownership errors, collisions, ordered turns, restart and both room directions.
   Export through the public path and repeat normal hardware installation, shell
   Resume and STOP2 checks before declaring Studio-authored dungeon support ready.

GUI labels should express the concepts above while retaining explicit ownership
and ordering. Existing property editors, condition checks, events and machine
graphs should be extended rather than replaced. Discover backend resource limits
and diagnostics; do not estimate admissibility from egg size or visual combinations.

## Performance checkpoint — optimization paused

The approximately ten-second Scene transition was fixed by restoring Runtime
completion wakeups. A subsequent cleanup-readiness fix reduced the measured
transition to 125 ticks (1.25 s at 100 Hz). Latest breakdown: retirement 50 ms,
loading/preparation 560 ms, preflight/publication 370 ms, playback preparation
270 ms. Within the 560 ms, synchronous Scene preparation accounts for 390 ms;
image loading is 90 ms, map metadata 70 ms, old storage release 10 ms.
These are elapsed measurements, not CPU-exclusive or optical timings.

Further optimization is explicitly deferred. Keep the existing read-only timing
helper for later investigation; it is not part of the designer workflow. Do not
make handoff contingent on another performance project.

## Layered source compiler checkpoint

The supplied map at `assets/turn-based-dungeon/assets/map.tmj` uses a 16x12
world grid of 32x32 pixels. The user chose a painted Collision tile layer rather
than a sidecar CSV. This map deliberately shares visual/world cell spacing;
independent-grid compilation remains available but is not required here.

`peepshow_authoring.layered_map` now provides `read_atlas_snapshot` and
`compile_layered_map`. The first resolves a bounded plain external TSX PNG atlas
to the existing embedded snapshot model; unsupported tileset features and unsafe
paths are refused rather than silently discarded. It does not change the public
`map.import` service or reimport identity contract. The second validates four
distinct role IDs, requires every layer to have a role, and compiles terrain from
the selected collision layer before excluding it from the visual snapshot.
Map and tile-bank compilation share the same visual snapshot and dense tile IDs.
Background order is explicit, not inferred from names or numeric IDs; collision
visibility does not affect blocking. Objects and their identities are preserved.
No object behavior, solidity or animation is inferred from names.

The supplied map uses background IDs 1/2, object ID 4, collision ID 3. An in-memory
compilation produced 2416 map bytes, 13296 tile-bank bytes (12416 pixel/mask bytes),
96 terrain bytes, 53 selected visual tiles, 44 masked tiles and six objects.
Collision marker GID 13 is absent from the visual bank. These are component sizes,
not an installed egg, live RAM admission or proof of meeting 250 ms. Source assets
were not rewritten by the adapter. Tests cover masked/opaque packing, stable draw
order, collision exclusion, nonmutation, rejected role ambiguity, unsupported TSX
semantics, unsafe paths and nested atlas image-path normalization.

Next: bind named actors and animations explicitly through reusable source data,
then integrate the composed map components into the playable package. No firmware
or hardware testing is requested for this compiler-only checkpoint.

### Supplied actor presentation source

`python tools/authoring/build_dungeon_benchmark_source.py` now generates map
components, a standard actor asset catalog and explicit object/world-position
records under `build/dungeon_benchmark_source`. It does not write an egg and its
report explicitly states `installable=false`. The presentation file is an
integration input, not a new Studio project schema or a completed game binding.

User-approved presentation: player/patrol loop continuously at 250 ms per frame;
direction selects the corresponding row. Potion/shield loop as decorations.
The chest stays on its first frame until opening, then plays its four frames once
and holds the last. The source uses `object.play_clip` with `end_policy=hold_last`,
not a looping presentation selector; its actual one-time event trigger remains
to be connected in the game graph. The old dungeon door artwork is reused via
the shared `paint_door` helper, with a pixel-equality regression test.

Player sheets map rows down/up/right/left; patrol rows right/left. Object IDs
2/3/4/5/6/7 explicitly bind player/door/chest/patrol/potion/shield. Names are
checked to detect changed source assignments, not used as firmware conventions.
The 24px potion/shield have 4px visual offsets within their 32px cells. Source
artwork and map placements are not rewritten. Conversion yields 38 actor frames
and 8832 pixel/mask bytes; this is not simultaneous resident graphics usage.
Seven targeted tests cover sheet slicing, offsets, loop/static selection,
one-shot hold-last behavior, previous door pixels and the native clip timeline.

Remaining integration: game ownership and property bindings (including patrol
direction), one-time chest-open trigger, camera rules for this map and assembly
of the playable package. No claim of animated map LPBAM timing or hardware
admission is made by source-component validation.

### Animation-safe package assembly

The private package encoder now accepts a Scene-addressed selector encoder and
assembles its bytes before the presentation trailers. The journey fixture uses
this path instead of locating selectors by assuming a three-byte version-5
trailer. This permits world selectors to coexist with finite clips and retained
machine state without duplicating presentation-format layout rules in builders.
It does not change public export capabilities or the firmware format.

The existing two-room journey passes its native integration test. A regression
test compares the complete encoded sections for ordinary versus private selector
assembly with a looping actor, a separate one-shot actor and retained state;
the sections are byte-identical. Twenty targeted clip/source/layer tests pass.
The supplied-map gameplay bindings and playable egg remain unfinished; this
checkpoint is not a hardware or LPBAM admission result.

## Unified State Scene presentation: integration plan

Maps are optional State Scene content, not a second gameplay or presentation
API. Map-specific responsibilities are streamed map/collision data, camera and
world projection, and background composition. Actors must use the same authored
animations, finite clips, effects, text, audio and lifecycle semantics as other
State Scene objects. No chest-specific firmware behavior is intended.

### Current implementation evidence

The supplied animated dungeon now reaches native verification, Scene preparation
and initial publication, but its native launch test fails at
`PS_HW6_MachineHost_StartMap`. That function explicitly refuses transient effects,
finite clips and bound text. The generated benchmark egg is not hardware-ready.
The source-component tests do not establish playback capability.

Removing that refusal alone is insufficient:

- Ordinary host startup calls `BindEffects`; map startup does not. The helper
  also uses the ordinary package-work Scene identity, which must not be assumed
  valid for map startup.
- `PS_HW6_EffectPlayer` acquires/releases ObjectCandidate frame scratch in
  `BeginMedia`/`ReleaseMedia`. Map preparation already has explicitly owned
  frame/background resources. These paths need a common ownership contract,
  not overlapping allocations or a second map effect engine.
- Effect restoration builds a waiting candidate and calls
  `PS_HW6_ObjectCandidate_BeginInstalledViews` without a map background context.
  Both effect output and restoration need the same world/camera projection and
  background as ordinary map publication.
- Map retirement drains map/frame borrowers before releasing Scene storage.
  Integration must additionally prove effects, text views and their source leases
  are drained before that storage or background can be reclaimed.
- Map startup opens the package SFX gate and uses common audio admission; this
  is existing wiring, not a hardware qualification of map audio. Ordinary startup
  also initializes time reconciliation differently, requiring a parity check.
- Map replacement currently requires a map destination. Mixed map/non-map Scene
  transitions remain a separate integration gap, not an implied supported feature.

### Implementation order

1. Establish a shared presentation context with the active Scene/source identity,
   optional background/world projection and explicitly leased graphics scratch.
   Keep existing peripheral owners and bounded asynchronous preparation.
2. Use that context for the existing effect player, frame preparation and waiting
   restoration. Bind it through common startup/stop/retirement operations; retain
   map-specific loading underneath. Enable capabilities only as their complete
   lifecycle is covered, rather than deleting the map refusal wholesale.
3. Complete the supplied-map slice: continuously animated actors and one finite
   chest-opening clip that holds its last frame, followed by autonomous waiting
   animation. This is the first end-to-end hardware checkpoint.
4. Close and document remaining text, transient-effect, audio/time and mixed
   Scene-transition parity with focused tests using the same shared path.

Required regression coverage includes the ordinary pet and existing static map,
world-positioned clip output over the map background, independent looping actors,
camera changes, shell pause/resume, restart and room exit during a clip, and no
reader/output surviving Scene retirement. Verify scratch ownership and bounded
resource refusal in native tests; verify visible output, cadence and STOP2 on
hardware. Measure the 250 ms work target only after integrated playback works;
successful encoding or preparation is not evidence of meeting that target.

### Shared presentation building blocks (2026-10-23)

The existing effect player now accepts an optional Runtime-local scratch owner.
The default candidate arena remains unchanged. The owner supplies loader/text
storage under an exact token; frame reads, Display receipts and waiting
restoration retain that reservation until drained. Acquisition refusal does not
fall back to another arena. Release failure quarantines without retry. Clean
shell Stop/Bind preserves the adapter only for the same bank, Scene activation
and installed source. This API does not itself attach the map's storage owner.

The existing effect compositor also supports a caller-pinned native background
through `DisplayRenderer_CopyEffectFrameViewsBackground`. It reuses ordinary
effect validation, masked drawing, clipping and final Scene polarity. It does
not submit output, allocate a second framebuffer or grant background ownership.

The native presentation suite passes both default and explicit-owner paths,
including delayed reads, restoration, cancellation, shell rebind, acquisition
refusal and retained ownership after failed release. Native pixel tests compare
effects over patterned backgrounds against a pixel oracle across visibility,
masks, offsets, clipping and object/Scene inversion; source and live buffers
remain unchanged and overlapping/incorrect-sized backgrounds are refused.
The resident raster harness now explicitly refuses accidentally entering map
verification without the real verifier, as it already does for detached startup.

Still required before map clips are enabled: connect background delivery and
waiting restoration, active world/camera projection, map scratch-owner adapter,
host binding and complete retirement. The map launch restriction remains in
place. These tests are not animated-map hardware evidence or a 250 ms benchmark.
FW0 Debug builds successfully: RAM 752416 bytes, ROM 1009152 bytes and SRAM4
15480 bytes. No hardware test is requested for this preparatory checkpoint.

### Background delivery and restoration (2026-10-23)

The shared installed-frame effect player can now attach an immutable native
background before production. Live frames pass it through the existing effect
delivery slot to Display, which composes and transfers under the existing clock,
LPBAM-stop and DMA-completion checks. No second queue, framebuffer or effect
controller is introduced. Invalid size and overlap with output scratch are
refused. Timeout/cancellation retains the borrowed pointer until delivery drains.

Waiting restoration calls the existing installed-background candidate path,
retaining the background through preparation, publication and candidate
retirement. Same-Scene shell rebind preserves the attachment; it cannot cross
Scene activation. The owner must keep the background immutable through Stop;
this API does not authorize a camera update to overwrite an in-flight image.

Native tests cover the ordinary and background paths through frame delivery,
restoration, shell rebind, delayed read cancellation and publication retirement.
Owner tests cover clock/transfer failure, late receipt, cancellation, stale
activation and LPBAM refusal. Pixel tests pass; preparation changes pending pixels
without falsely committing them as physically presented. The test harness also
models the existing map-transition sleep veto rather than omitting that field.

FW0 Debug builds: RAM 752432 bytes, ROM 1009896 bytes, SRAM4 15480 bytes.
The build reports two unused-function warnings in unchanged owner-state-machine
code. Map host binding, camera/world projection, its scratch adapter and complete
retirement remain to be connected. Map launch still refuses clips; do not install
the unfinished benchmark egg or treat these tests as hardware/250 ms evidence.

### Shared world projection (2026-10-23)

World-position projection now exposes the ordinary presentation snapshot and
waiting-bank paths. Live snapshots retain the shared one-shot/loop sample and
change only bound screen coordinates; waiting restoration uses the same
entity-minus-camera conversion. The existing map waiting-program builder uses
that helper too. No separate animation clock or player is introduced.

Native viewport tests cover camera offsets, offscreen saturation, one-shot
frame preservation, unchanged elapsed time/source state, and rejection of stale
activation or a reserved world on the live path. Existing prospective-world
transaction tests continue to exercise the waiting builder.

This is projection plumbing, not enabled map clip playback. The map coordinator
still rejects live-output dispatch and transient preparation. Host binding,
scratch ownership, background-update coordination and retirement must be joined
before lifting those restrictions. No new hardware test is requested yet.

### Shared player host adapters and retirement (2026-10-23)

The common effect player now accepts a Runtime-local projection adapter used for
both live snapshots and waiting restoration. Omission retains ordinary Scene
behavior. A clean shell Stop/Bind retains it only for the same bank, Scene,
activation and installed source. Projection failure faults before frame loading.

Map host adapters use the current committed world/position bindings and the
Scene's admitted graphics region. They register the effect loader's exact views
with existing exclusive candidate scratch, invalidate old residency, and release
by token. Text storage remains unsupported by this map adapter. BindEffects uses
the playback Scene identity and configures projection, scratch and background for
a map host when invoked. Map retirement stops the producer before returning its
background/graphics loans, then clears its bindings before the next Scene.

Native tests exercise projected live pixels, restoration, shell rebind, stale
activation refusal and failure before IO. A host-adapter test runs production
projection/acquire/release functions after real map launch and two-Scene restart,
checking current loan addresses and refusal of unpublished owners. The ordinary
journey lifecycle and presentation suites pass; Debug firmware builds.

These connections are not yet enabled by StartMap. Deferred-world dispatch and
background admission still reject live effects; their transaction coordination
must be completed before removing the startup restriction. No animated benchmark
hardware test or 250 ms performance claim is made by this checkpoint.

### Live-effect map transaction admission (2026-10-23)

Deferred world staging now retains active effects and builds a single projected
validation frame instead of an autonomous schedule. It preserves the ordinary
one-shot sample and does not align/reset animation phases. Map staging accepts
a settled shared producer only: IDLE/ACTIVE, matching background, and no retained
media token/load/scratch borrow. The same check precedes background composition.
Runtime must not service the player while the map transaction owns preparation.

Background admission now uses the ordinary effect-pending completion path: a
successful validation candidate is released and the shared player invalidated
after commit, rather than publishing that candidate over the live display lease.
Preparation failure does not invalidate or publish. A failed map rewrite stops
playback; the single candidate background is not a rollback copy of the old map.

Native tests cover active clips with projected frames, deferred world rejection,
borrow refusal before event consumption, live/non-live lease admission, failed
display preparation and no accidental candidate publication. Existing viewport,
presentation and candidate suites pass. StartMap still refuses clips while the
remaining integrated player/lifecycle tests are connected.

Live display ownership now passes through terrain and instance dispatch into
world projection before schedule construction. It selects single-frame validation
even after the last effect has completed; ordinary dispatch retains autonomous
schedule validation. A native capacity regression exercises a bank with no active
effects whose full schedule cannot fit: live validation succeeds without schedule
alignment, while the ordinary path still rejects the full schedule. Rejection of
the live transaction releases its reservation. This does not yet enable StartMap
clips or establish animated-map hardware timing.

### Shared player startup and supplied-map native fixture (2026-10-24)

StartMap now binds the existing effect player after event initialization, using
the installed Scene identity and initialized timeout. Map text remains refused.
No parallel animation runtime is introduced. The supplied-map benchmark builder
combines the two static layers, painted collision grid and actor artwork with
the dungeon journey logic; generated source does not replace the original assets.

Native coverage runs real map startup, effect binding, projection and installed
frame loading. A directly seeded authored clip reaches simulated display delivery,
releases scratch and stops cleanly. This test isolates producer integration: it
does not yet prove authored chest interaction, complete clip restoration, shell
resume during the clip, physical LPBAM output or the 250 ms hardware budget.
Admission/display receipts remain simulated in this native map harness.

The integration exposed a mistaken ownership check: effect media_token is a
retained sequence, not an active borrow. Map OutputSettled now checks actual
held/loading/quarantine state. A nonzero historical token permits staging;
held, loading and quarantined cases still refuse before consuming the root.
Existing static two-Scene restart coverage and Debug firmware build pass.
### Authored chest delivery and retirement ordering (2026-10-24)

The supplied-map native test now uses a temporary spawn beside the chest and
normal Down/A inputs, not a directly seeded timeline. The facing query and
instance interaction trigger the authored opening action; the shared player
loads clip frames, delivers them through simulated display receipts and restores
the autonomous map program. Source assets remain unchanged.

This exposed a commit/retirement ordering gap: published_effect could service the
player while map retirement was still RESOLVED. Playback now records incomplete
retirement separately from pending effect delivery. Events finish retirement
before servicing the producer, preserving the map's DONE-only borrow checks.
The wait classifier uses the retirement runnable callback or an owner wait with
the existing timeout, rather than spinning on published_effect. Native coverage
checks owner-wait and timeout selection while both are pending.

The supplied-map native test also enters the shell midway through the opening
clip using the Runtime UI handoff. Five simulated seconds later, Resume retains
the same Scene activation, clip generation, frame and elapsed position. Scratch
is released while paused; the clip then completes and restores map playback.
The source map and its original player spawn remain unchanged.

Admission/display endpoints remain simulated. Physical LPBAM output, optical
continuity, low-current STOP2 and the 250 ms hardware budget require hardware
testing; the native shell test does not establish those results.

## Sources of truth

- [[State_Scene_World_Entity_and_Turn_Contract]] — runtime semantics and evidence.
- [[Peep_Studio_PeepOS_Link_Contract]] — public capability boundaries.
- [[Tiled_Map_Property_First_Slice_Design]] — map/import architecture.
- [[World_Property_Authoring_API87]] and [[Shared_Instance_Authoring_API88]] —
  supported authoring source and transactions.
- `tools/authoring/build_map_journey_fixture.py`,
  `build_map_dungeon_fixture.py`, `build_map_collision_fixture.py` — reference
  composition and explicitly private lowering, not public service API examples.
