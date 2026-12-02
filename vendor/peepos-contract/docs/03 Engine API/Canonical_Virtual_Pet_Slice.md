# Canonical Virtual Pet Slice

Agreed design, 2026-10-01. This document describes the next shared example,
not a claim that every behavior is implemented or hardware validated.

## Current Source Status (API161, 2026-11-26)

`examples/authoring/canonical_pet.peepproj` is now the current authoring
reference. It is created directly from an empty project by
`tools/authoring/author_canonical_pet.py` using public authoring operations;
it is not converted from a completed legacy project.

The current source uses `terminal_order_v1` response graphs, ordinary machine
ownership, State and local-time decisions, relative timers, object visual
selection, effects, clips, audio and bounded presentation bindings. Public
authoring, strict preview, save/reopen and package build are qualified. The
non-map installed package carries MGS1 v2 plus RSB1/RSP1 revision 14. Native
installed-runtime tests and the packaged API161 browser worker are required
release evidence. Physical HW6 qualification is still pending and must not be
inferred from those tests.

The current presentation keeps poop markers static while the pet, eating and
play visuals animate. This is an authored presentation choice made to remain
inside the exact display-packer budget; it is not a restriction on timer or
poop-count semantics.

`examples/authoring/virtual_pet.peepproj` remains unchanged as a legacy
regression and historical hardware reference. Historical evidence and artifact
identities below refer to that legacy source unless explicitly labelled
API161/current.

## Historical legacy source status (2026-10-12)

Authoring review, 2026-10-31: [[Pet_Authoring_Review]] adds a public from-empty
recipe that reproduces this source and its exact exported egg. The existing
canonical project remains the hardware reference. An explicit generated response
variant is host-preview-only; it does not replace this source or inherit its
device qualification. Remaining common authoring work is tracked in
[[Backend_Authoring_Completion_Status]].

### Status content increment (public export and on-device acceptance passed)

The working source now includes the bottom-left Status action (Down then A;
B returns, Up selects the top row), two four-heart meters and bound decimal
care-mistake text. The agreed deterioration mapping is 0..24 -> four hearts,
25..49 -> three, 50..74 -> two, 75..99 -> one, 100 -> empty. Food and poop
are moved above the bottom row. Status remains a State in the same Scene.
Its visibility changes do not restart/cancel care clips or pause timers.
Food visibility has one dedicated authored flowchart owner; poop visibility
remains owned by its existing flowchart, now aware of the Status view.

Six focused host-preview tests pass, covering threshold boundaries, int32 maximum
care text, view navigation, meal continuation/restoration, needs/calendar work,
preview suspension and layout bounds. Native candidate verification and the
reader-backed canonical care regression also pass. The latter pumps bounded
asset-loading work turns separately from the logic-chain limit.

On-device acceptance (2026-10-14): the user confirmed the Status view looked
correct. After unattended normal running, the pet had three poops, six care
mistakes, three of four hunger hearts and three of four happiness hearts.
Feeding increased the hunger reading as expected, and the device returned to
STOP2. This exercises natural progression, variable-backed readings and the
feeding response without debugger injection. The elapsed interval was not
measured; this is not a precise timer-cadence or current measurement.

Public export now passes with API85 / machine profile22 resource-based analysis;
the former 700-appearance/256 enumeration gate is removed. See
[[Animation_Resource_Admission_API85]]. The separate working-set report passes
at 11,330 graphics bytes against 43,986 available after descriptors/text storage.
The four animation profiles include two proved live-only; autonomous chunk
bounds are 12 and 10 against the unchanged 18-chunk limit.

The new public `build/virtual_pet/virtual_pet.egg` is 94,664 bytes, SHA-256
`b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7`.
Reinstall it even though the filename is unchanged. Firmware reflash is not
needed on the accepted bounded-text build. The existing poop helper now guards
this size and digest and uses the shifted authored event ID; no new debugger
operations are introduced. Earlier 92,664-byte hardware evidence below belongs
to the previous artifact, not this Status increment.

### Agreed content direction

Reserve a second icon row, relocate poop and food into the central pet area, and
add Status as the first bottom-row action. Status remains a view State in this
Scene so needs/timers continue. First readings: four-heart hunger/happiness and
numeric care mistakes. Age and discipline wait for their mechanics; age will
display without a unit, but its increment policy remains undecided. Animated
icons and nighttime refusal polish remain deferred.

[[Bounded_Presentation_Bindings_Contract]] defines the required generic backend
work. The accepted Status artifact is identified above; older artifact evidence
below remains historical. Older first-slice statements that
bottom status icons are unnecessary are superseded by this next increment.

### Implemented source and evidence

This status supersedes the older incremental progress and artifact references
below. The canonical source includes menu selection, day/night reconciliation,
Light, Hunger, Happiness, Eating, Playing, poop accumulation and Clean. The
92,492-byte Happiness/Play egg has now launched on HW6 through the verified
flash-reader path with no resident package copy; the user reported that it
looked good. The former 64-KiB export/startup blocker is resolved. See
[[Flash_Backed_Package_Working_Set_Design]] for the bounded evidence and remaining
RAM constraints. This is not exhaustive audio, action or low-current validation.

The care-mistake source increment adds `care_mistakes`, a package int32 initially zero,
owned only by Hygiene and saturating at INT32_MAX. Reaching three poops starts
`care_due`, an action-started, 1,800,000-ms periodic scene timer. There is no
immediate increment. Each delivered expiry adds one while three remain. Repeated
poop checks at capacity use Start, not Restart, so they preserve the deadline.
Clean cancels the timer but preserves accumulated mistakes; returning to three
starts a fresh interval. Sleep and local-clock edits do not restart or cancel it.
Shell pause freezes relative time; fresh sessions reset the count and timer.
The existing late-delivery contract coalesces missed periods, with no catch-up
burst. No illness, happiness penalty or death consequence is introduced.

This remains authored data on existing engine capabilities: seven machines and
five schedule bindings (two calendar, three relative). No firmware behavior,
schema, power policy, runtime polling or scene type is added. Nighttime refusal
presentation, animated menu icons and later minigame scenes remain outstanding;
do not conflate the old hardware benches with this canonical source.

The earlier care-mistake public builder produced `build/virtual_pet/virtual_pet.egg`,
92,664 bytes, SHA-256
`899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d`.
The embedded bring-up payload is not regenerated; install the public egg through
USB. No firmware reflash is needed on the reader-only startup build.

### Canonical Hardware Helpers

`__fw0_pet_poop_enable.gdb` now checks the retained verified index digest and
matching pinned reader identity, not the deliberately absent host RAM blob.
It requires the exact 94,664-byte Status artifact, running pet scene outside shell,
parked successful verification and an idle debug mailbox. It queues only the
existing authored `check_poop` event to Hygiene, tagged with current activation.
No function call, peripheral access, target resume, variable write or timer edit
is added. Timer-owned events remain refused by the existing Runtime inbox.
The companion prints helper reports poop count, care mistakes and care-timer
armed state. Its slot interpretation is guarded by matching package size and
running scene; use the digest-guarded enable helper before interpreting this
artifact-specific test.

On the awake pet, halt and source the enable helper, Resume using the IDE, and
move the joystick once if Runtime remains asleep. Observe the added poop before
repeating. After three accepted checks, halt and use the prints helper: expect
poop=3, mistakes=0, care timer armed=1 before thirty minutes elapse. Resume and
use Clean; halt/print again and expect poop=0, timer armed=0, with mistakes
unchanged. This checks the authored arm/cancel path, not natural random-timer
delivery, elapsed RTC timing, optical completion or measured STOP2 residency.
Natural first care expiry remains thirty minutes after reaching capacity.

Automated preview/export checks pass (32 tests), including exact first expiry,
periodic recurrence, cancellation just before expiry, fresh rearming, overnight
and clock-edit continuity, shell pause, reset, single-writer ownership and helper
identity matching. Target arm/cancel evidence is recorded below; natural expiry
and overnight timing on hardware remain untested.
Two additional native checks pass: the public egg through reader-only host
playback (first/recurring care expiry, no immediate credit, capacity checks that
preserve cadence, nighttime continuation, Clean, rearm and refusal of injected
timer events), and the real staged-candidate validation path. Owner I/O remains
simulated in these native tests; they are not physical RTC/audio/display evidence.

Hardware follow-up (2026-10-12): the old 92,492-byte egg was initially still
running, and the helper correctly refused without queuing a request. The prints
helper now exposes every first-guard value to distinguish package mismatch from
host/UI state. After the user installed the 92,664-byte egg, all guard values
matched (`92664/3/1/0/6`). Three authored checks completed at scene activation 2
with request/complete `3/3`, machine/event `5/24`, status 0, poop count 3,
care mistakes 0 and timer armed 1. After Clean, poop count was 0, mistakes 0 and
timer armed 0. Event fault was 0 in both captures; accepted/delivered counts
were `13/13` and `16/16`. The changed variables and armed bit establish actual
arm/cancel work, not merely queue acceptance. This does not establish natural
30-minute expiry, overnight recurrence, physical audio or low-current STOP2.

## Ownership and Purpose

OS maintains one canonical source project, game rules and expected behavior.
Studio integrates that same project as its example and develops workspace layout
and editing interactions around it. Do not independently author parallel pet
examples or extend the shared schema in Studio. Coordinate proposed changes.
Small automated test fixtures remain appropriate.

The example is a playable, naturally paced virtual pet, not a timed hardware
test sequence. Rules remain authored data on general-purpose backend features;
firmware must not hardcode Hunger, Feeding or other pet concepts.
The older Scene_Machines_Pet_Bench.md remains historical bench evidence.

## Screen and Controls

- Pet source frames are 16x16, presented at 96x96 (effective 6x), matching
  HW4's main pet screen. The HW4 reference centres this footprint at x=36,
  y=24 on the 168x144 logical canvas. Placement of food and poop must be checked
  against the large pet and menu, not assumed to fit beside it.
- Four evenly distributed top-row menu icons: Feed, Play, Clean, Light.
- Joystick selects a menu item; A confirms it.
- No bottom-row icons in the first slice. Later all eight top/bottom positions
  may become menu actions; do not reserve the bottom row as permanent status UI.
- Needs are expressed through authored game-screen behavior, not mandatory
  diagnostic labels or a status icon for every condition.
- Care activities remain on the home scene for the first slice. No additional
  scene is required merely to demonstrate multi-scene support.

## Logic and Presentation Are Separate

A logical state does not require a dedicated sprite or animation. Most states
use the normal idle animation. Only explicitly selected special conditions or
activities override presentation. Several states may intentionally look alike.

Keep independent condition machines and one explicit presentation selection
policy; do not let several machines compete to write the pet sprite. Selection
reads conditions without forcibly changing those conditions. Exact visual
priority and the set of special appearances remain to be authored with assets.
Do not inherit Dirty > Hungry > Sad from an older test fixture: dirt is now a
separate scene object, not a dirty-pet appearance.

Input sends addressed requests. Receiving logic decides whether care is
accepted and requests appropriate feedback. It must not forcibly set another
machine's state. Activity handles temporary care/refusal presentation without
duplicating the underlying needs. Avoid duplicate authoritative state such as
separate life-stage Dead and independently writable Alive/Dead machines.

## First Playable Scope

One life stage initially, with Hunger, Happiness, poop accumulation, Sleep,
Activity and menu input. Illness/medicine and evolution are later additions;
discipline, weight and death rules are deferred. This is not a requirement to
create a machine for every item in the long-term feature list.

### Hunger and Happiness

Numeric need values accumulate deterioration; authored thresholds classify
Full/Hungry/Very Hungry and Happy/Unhappy/Miserable. Feeding and playing improve
the appropriate value. Threshold classification replaces the old probabilistic
condition transitions. Values, bounds, care amounts and daytime rates remain
to be chosen; night deterioration is half the daytime rate.

Changes and checks execute on explicit scheduled events or care actions, not
continuous polling. Fractional-rate accounting must not silently round the
night rate to zero. The exact check cadence and arithmetic are not yet selected.

### Sleep and Light

Awake from 08:00 to 20:00 local time; asleep from 20:00 to 08:00.
Calendar events drive the daily boundaries. Fresh entry/time-unset handling
and clock-edit reconciliation still need an explicit design; a pet launched
at night must not accidentally wait until tomorrow's bedtime to sleep.

Nighttime Feed/Play requests may be refused with temporary Annoyed feedback,
then return to sleeping. Exact refusal rules remain to be authored. Annoyed
feedback does not imply a permanent happiness penalty unless explicitly added.

Light toggles whole-game-screen inversion independently of Sleep. Proposed
general presentation contract: inversion follows composition of sprites, text
and effects; shell UI is unaffected. One machine owns writes. Local state
changes and shell pause/resume preserve it; fresh scene entry uses the authored
default. Set normal/inverted and toggle actions are intended. This persistent
property must not be emulated by an endlessly active transient invert effect.
Implementation and autonomous-display cost remain to be verified.

### Poop and Care Mistakes

Poop is a separate animated object, with up to three visible instances.
Each Clean action removes all instances in one action. Existing poop remains overnight. A count is
authoritative; Clean/Dirty may be derived rather than separately maintained.

Intended awake scheduling: at the daytime start, choose a bounded random delay
of 5-90 minutes once and arm a one-shot deadline. On delivery, create poop up
to capacity and choose the next deadline while awake. Bedtime cancels further
poop scheduling. Do not reroll deadlines on polls or use fixed periodic checks
with transition probabilities as a substitute. API 72 supplies general bounded
random-delay scheduling, uniform over inclusive millisecond bounds with one
sample per arm. Fresh-entry arming and behavior at capacity still need definition
before the example is finalized.

Reaching three poops starts a 30-minute periodic care-mistake timer. Its first
expiry adds one mistake, then every further expiry adds one while three remain.
There is no immediate mistake on reaching three. Cleaning below three cancels
the timer; reaching three again starts a fresh interval. This timer continues
during pet sleep, including overnight. Consequences of accumulated mistakes
are deferred, not an implicit death mechanic.

## Time and Lifecycle

Pet sleep is a game state, not shell suspension. Shell pause freezes relative
timers and transient effects under the existing contract; calendar time keeps
advancing. Resume preserves conditions, with deferred calendar delivery under
the current backend rules. Reset starts a new pet session; no saved-game
persistence is promised.

Schedules remain scene-owned. Leaving a scene cancels its schedules; inactive
scene logic does not simulate in the background. Do not imply that retained
machines retain elapsed timers across scene replacement. Current machine-scene
capacity is sixteen combined relative/calendar bindings (API 78); budget the complete
graph before implementation and address genuine limitations in the backend,
not through obscure author workarounds.

Scene timers accept Start/Restart/Cancel. State-entry timers are controlled by
state lifetime even when periodic; they are not explicit control-action targets.
Calendar bindings are not relative timer-action targets. Periodic recurrence
does not need an authored Restart action.

## Assets

Assets are supplied under `assets/virtual pet/` (space in the directory name).
Do not require unique artwork for every logical
state. Start with idle plus the selected special/activity animations actually
provided, on consistent canvases and anchor positions.

- Four menu icons: Feed, Play, Clean, Light; a shared selection treatment can
  avoid duplicate selected icon variants.
- Pet idle and selected activity/condition overrides, including eating.
- Separate food animation of three or four frames being eaten, played once at
  an authored suitable speed alongside the pet eating animation.
- Reusable animated poop object, instantiated up to three times.
- Optional cleaning/play props and suitable existing or new short SFX.

Supplied pet sheet: `pet/pet_cat_sheet.png`, 64x128, four columns by eight
rows of 16x16 frames. `pet/pet_cat_sheet_layout.txt` defines row-major meaning:
front/back idle, right/left idle, front/back walk, right/left walk, bored/sleep,
then four-frame eating, playing and happy clips. Preserve the source's authored
five-level grayscale; do not threshold it at source resolution. Match the HW4
size while validating the actual dithering treatment on the supplied palette.
HW4 used Bayer2x2 presentation with scale 3, yielding effective scale 6; matching
size alone does not prove pixel-identical dithering. Use a stable spatial pattern
so animation does not acquire unintended dither flicker.

Other supplied sheets: `food/food1234.png` is 32x8 (four 8x8 frames),
`poop/poop12.png` is 20x8 (two 10x8 frames), and `icons/icons1234.png` is
76x19 (four 19x19 cells). Their final presentation scales remain to be chosen;
do not automatically apply the pet's 6x scale to all objects.
Audio source WAVs are attention_call, cleaning, eating, happy, meow, refusal and
sad meow. Eating is approximately 5.9 seconds; the others are under a second.
Keep original sources and use the shared asset pipeline for device conversion.

Food and pet animations are separate objects. Their joint start, duration and
completion behavior must be authored explicitly and checked against backend
capabilities; API 75 now supplies public one-shot clip actions. No baked
inverted variants, bottom status icons, evolution or death assets are required
for this first scope. Asset arrival will determine the concrete presentation
mapping and timing, not the number of backend states.

## Delivery and Testing

### Happiness/Play Source Increment - Export Blocked

The current source adds Happiness as sole writer of `unhappiness` (0..100,
initially 0). The existing ten-minute need event sends an addressed happiness
check, with +2 daytime/+1 nighttime deterioration and Happy below 40, Unhappy
at 40..79, Miserable at 80..100. No new polling or wake timer is added.
Accepted Play runs the supplied four-frame playing animation three times at
250 ms per frame (three seconds), with one happy cue. Completion alone subtracts
25 and reclassifies. Eating and Playing exclude each other; repeated requests
do not restart clips or grant credit. Pause retains progress; an accepted
activity finishes before restoring the current day/night appearance.

Feed now authors the supplied eating cue on accepted meal start. The prior
canonical source contained only the cleaning audio asset/cue and no meal SFX
action, so its silence was a content omission, not a demonstrated driver fault.
Corrected transparent food/poop originals have been copied into the portable
project and baked without losing alpha. Night refusal feedback and care
mistakes remain subsequent increments.

Twenty-six host preview/art tests pass, including need thresholds, rates,
completion credit, duplicate input, activity exclusion, pause, nighttime return,
audio event emission and transparency. These do not prove audible hardware
playback. Public export is currently blocked: 92492 total bytes exceeds the
machine host's fully resident 65536-byte limit. Encoded audio alone uses
49427 bytes for eating, 7943 for cleaning and 4589 for happy. No assets have
been shortened and no target limits raised. The public egg, embedded payload
and digest-guarded helper remain the previous verified dither build; do not
claim they contain this source increment. Resolve the resident-resource design
or agree an explicit audio edit before regenerating/installing this increment.

### Current and Next Milestone Boundaries

The current slice uses STATE_SCENE only. Clean clears all poop with existing
feedback; it does not need a wipe-specific engine or timed state choreography.
The desired later cleaning presentation is one left-to-right bar sweep.

The next milestone should exercise SEQUENCE_SCENE and PROGRAM_SCENE through
Play/Train minigames while Studio develops the current canonical example's UI.
Temporary presentation handoff must be distinguished from scene replacement:
an animation may preserve the underlying scene instance in RAM and return display
control without rerunning entry. Whether underlying logic/timers pause or continue,
and resource ownership, interruption and return rules, remain design questions.
Separate minigame scenes also need explicit return/retention semantics. None of
these future capabilities is implemented or advertised by this slice change.

### Poop Assembly In Progress

The current source work adds Hygiene as sole writer of `poop_count` (0..3),
three 20x16 animated instances below the pet, and the supplied cleaning SFX.
Clean clears all instances together, plays one cue only if there was poop,
and does not replace the pet animation. Capacity cancels the random timer;
cleaning rearms it during daytime. Start preserves an already armed deadline
during time reconciliation. Night cancels new accumulation but keeps old poop;
unset time uses the same Awake fallback as the rest of the example.
Care-mistake accumulation is not yet implemented.

For this exact 27696-byte egg, `__fw0_pet_poop_enable.gdb` queues one authored
`check_poop` event to Hygiene through a Runtime-owned debug inbox. It runs the
same `poop_check` flowchart as the real timer without impersonating its expiry. The helper
checks the installed package digest and running page. Run it while halted,
Resume using the debugger UI, and move the joystick if Runtime is asleep.
Pause and use `__fw0_pet_poop_prints.gdb` before repeating. Three accepted checks
while Awake reach three visible poops; nighttime and capacity guards still apply.
No variable or timer is directly edited. Queue completion is not output
completion. This accelerates logic/display checks, not natural timer-wake proof.
The generic mailbox is passive, bounded, activation-checked and consumed only on
existing Runtime turns; it adds no polling timer and does not share calendar tokens.
Timer-owned events are refused before inbox acceptance. The earlier helper used
`poop_due` incorrectly: the inbox accepted it, but normal root delivery rejected
it with `PS_SM_ARGUMENT`. Native regression now exercises the canonical public
egg through the actual host mailbox, including timer-event refusal, three-poop
capacity, Clean and nighttime refusal. Flash the rebuilt firmware AND reinstall
the rebuilt embedded egg before using this helper; old package digests are refused.

The initial 1200-ms poop and 250-ms eating combination exposed admission that
applies autonomous LPBAM limits to live playback too. Eating runs with a live
food one-shot and must not require a 12-step autonomous sequence. Runtime now
distinguishes live-frame admission from autonomous sequence admission. Export
now makes that distinction through bounded conservative wire analysis;
aligned fixture timings alone do not resolve it.
Validate the return to autonomous playback separately, including clip offsets.

Public export/reload now passes with machine target profile revision 15.
The former rejection included live-only eating combinations in the autonomous
payload bound. Missing completion cleanup, cancellation without restoring the
appearance, or an incomplete proof still retains conservative rejection.
The current normal public build produces `build/virtual_pet/virtual_pet.egg`,
27696 bytes, SHA-256
`76c6ac04059da6ff35a5659cee8dd0c9e5c5bdcd7f7ff72f40614ee92f556547`.
This artifact has not yet been validated on hardware with the poop integration.
The embedded installer payload is regenerated from the identical public bytes.
Verification after the helper/diagnostics correction: 107 targeted host/native
tests pass (export, canonical preview, waiting analysis, native package, machine
scene and field diagnostics). The Debug firmware build passes: RAM 776168 bytes,
SRAM4 15480 bytes, ROM 727968 bytes. UI's extra 1024 stack bytes comes from the
existing application pool; it does not increase the reserved SRAM total. Target
error-reporting stack margin and the corrected helper still need hardware checks.
Native owner stubs and host previews do not prove physical DMA, pixels or STOP2.

The pixel/mask-per-band conservative bound replaces the earlier 48-chunk
estimate for fixed-position clips. It does not bypass admission or assume hidden
sprites stay hidden. Firmware now has single-frame live admission and a bounded
phase-alignment fallback. Export excludes proven live-only combinations from
autonomous budgets, but keeps uncertain combinations and all format checks.

Completion ordering is now corrected: the final live sample is acknowledged,
completion handlers settle while output remains live-owned, and only the settled
result is restored to autonomous playback. Chained clips do not publish an
intermediate LPBAM program. Shell pause uses a held frame and preserves one-shot
elapsed time. Native tests cover these paths, simultaneous completions, and
repeated settled checks without extra publication. Hardware confirmation remains
pending; the public exporter blocker is resolved.

### Scene Animation Timing Unit

Agreed authoring direction: each scene has an animation timing unit, defaulting
to 250 ms, and sprite frame durations use positive integer multiples of it.
This is not a CPU polling cadence and does not constrain gameplay timers,
calendars, audio or transient invert/shake effects. The public scene-setting
schema and Studio control are not implemented yet; the fixture currently stores
explicit millisecond durations through the existing animation contract.

This pet uses 1000 ms per idle, sleep and poop frame (four units), 250 ms per
eating frame (one unit), and 1500 ms per food frame (six units). Food remains a
six-second one-shot. A shared duration unit must not delay input feedback or
change restart-at-frame-one behavior. It reduces schedule expansion but does
not guarantee that different loop lengths or independently started clips fit
LPBAM; exact autonomous admission remains necessary. Shared assets must not be
silently retimed when used by scenes with different timing units.

### Later Spatial Presentation

The user intends a future virtual space in which the pet can walk away from
the screen and appear smaller, for example changing effective scale from 6x
to 5x. Directional walking artwork is supplied for that purpose. This is a
future presentation requirement, not permission to add movement simulation,
depth sorting or a new scene type to the first slice. Preserve original frames;
do not make the 96x96 baked output the sole editable asset. Runtime scale changes
and their dither/animation continuity require a separate capability review.

### Implementation Order

1. Scene-wide inversion: transactional presentation state and final-composition
   polarity, including cached frames, transient effects and autonomous playback.
2. Bounded random-delay scheduling with one sampled deadline per arm.
3. Assemble the single source project, resolve activity/food completion and
   entry-time rules, then verify preview/export/hardware using the same project.

For inversion, the existing `ps_mp_bank_t` staging/commit path must retain the
property transactionally; rejected work must not change committed polarity.
The native render model now carries scene polarity; the
sprite-effect `sample.invert` is not a whole-scene substitute. Polarity must
participate in unchanged-display/cache decisions. Apply it once after object
effects and composition, before output comparison/packing, without modifying
immutable source assets or an actively running DMA buffer. A real toggle takes
the ordinary changed-presentation handoff; unchanged inverted playback must
remain eligible for retained autonomous operation. Test shell isolation,
pause/resume, fresh-entry default, combined object inversion and rollback.
The native foundation now implements normal/inverted/toggle with single-machine
write ownership, staged rollback, a fresh-entry default, final-composition XOR
and normal-polarity raster caches. Native tests cover these paths, including
all waiting-program frames. API 71 connects public authoring/preview/export
using `scene.set_inversion` and exclusive machine `scene_writes` ownership.
Hardware validation of the exported feature is pending. The canonical Light
action should use this shared action, not a sprite effect or frontend inversion.

Bounded random-delay timers now have native execution and API 72 source,
preview and public export support; see `Bounded_Random_Delay_Timers.md`.
Hardware validation remains pending.

Next: assemble the canonical source with supplied assets and validate scene
inversion and bounded random-delay scheduling on hardware. Resolve
the open timing/entry/presentation details before declaring the example final.
Use capability discovery, whole-project readiness and normal public export.
Studio must not supply a separate executor, scheduler or encoder workaround.

### Assembly Readiness Review (2026-10-02)

Review against API 72 found two missing general capabilities. Do not mark the
complete example ready or substitute a private preview implementation.

1. **Local-time conditions.** `flowcharts.predicate_leaves` admits machine/state
   and variable comparisons, not local-time predicates. Daily calendar events
   provide future occurrences, not the current day/night classification on
   launch. The slice therefore cannot yet correctly initialize Sleep at 21:00
   or reconcile a manual clock change using only the public graph.
2. **One-shot sprite clips.** Catalog syntax recognizes `once` and `hold_last`,
   but `scene_objects.validate_object_model` rejects non-looping
   clips, and `flowcharts.validate_visuals` restricts selected clips to loops.
   Catalog acceptance alone is not runtime support. Food must not repeatedly
   refill during an Eating activity, nor use four artificial gameplay states
   and timers to compensate for missing playback semantics.

Recommended implementation order:

- Add explicit, read-only local-time conditions to the general flowchart
  contract. A transaction uses one coherent time sample; no per-frame polling
  and no direct RTC access. Cover valid/unset time and midnight-wrapping ranges.
  Define how scene activation, shell resume and a changed clock mapping request
  the authored reconciliation without replaying missed calendar actions.
- Add explicit one-shot object animation playback and addressed completion,
  building on existing output ownership and animation-phase rules. Specify
  replacement, interruption, shell pause and scene-exit cancellation before
  advertising it. Start food and pet activity together; only the designated
  completion ends the activity. SFX duration is not the gameplay clock.
- Assemble and test the canonical project through normal public APIs, then
  share that exact source with Studio.

Proposed initial budget: seven machines (Input, Hunger, Happiness, Hygiene,
Sleep, Activity, Light). Five timer bindings suffice for two daily boundaries,
one shared need-decay cadence, one random poop deadline and one periodic
care-mistake timer. Addressed clip completion should not require an authored
frame timer. This leaves room within the existing eight-binding limit; actual
state/route and visual-program budgets must be checked on the built project.

The new capability contracts and numerical care tuning are not settled by this
review. In particular, unset time must have an explicit authored fallback, not
silently become midnight or force setup contrary to the agreed shell policy.
No firmware, source project, egg or hardware-test claim is produced by this
readiness review.

Follow-up: API 73 closes the local-time authoring/export gap; see
`Local_Time_Flowchart_Conditions.md`. Owner-routed sampling, lifecycle delivery,
source/preview and versioned public export are connected. The agreed pet
fallback is Awake while local time is unavailable, without forced setup.
Hardware validation remains pending. API 75 subsequently closes the one-shot
source/preview/export gap; see the eating increment below.

The one-shot native timeline foundation is now implemented and tested; see
`Transient_Object_Effects_Contract.md`. Variable-duration frames, explicit
restore/hold-last endings, pause, cancellation and completion identity are defined.
Native presentation/event integration covers staged playback, held final
frames and return to normal waiting. API 75 connects public source/preview/export;
food and eating playback use that public path, not a private encoder.

### Canonical Source: Day/Night Increment

`examples/authoring/virtual_pet.peepproj` is the canonical expanded-pet source,
not another bench to develop independently. This first increment contains
Input and Sleep machines, two daily calendar bindings (08:00 and 20:00), and
explicit day/night and appearance flowcharts. Scene activation, clock mapping
changes and shell resume request the same time classification. Calendar events
also classify the current time, so deferred delivery does not blindly replay
an obsolete sleep/wake instruction. There is no periodic time poll.

The supplied cat idle-front and sleeping pairs are selected at (36,24), 96x96.
The original sheet is kept in the project. `build_virtual_pet.py --bake-art`
regenerates `cat_6x.png`: first scale each grayscale frame from 16x16 to 96x96
using nearest-neighbor, then quantize to five black-coverage levels on a fixed
2x2 Bayer cell at final display resolution. Each dither dot is one screen pixel,
not the 3x3 blocks produced by the former dither-then-scale bake. Transparency
and the spatial pattern across all animation frames are preserved.
This is a deterministic asset bake, not a new firmware pixel format. Both clips
currently use 1000 ms per frame, an initial presentation choice rather than
final gameplay tuning. No in-game labels or placeholder menu commands are added.

Run `python tools/authoring/build_virtual_pet.py` for ordinary public compilation
to `build/virtual_pet/virtual_pet.egg` and awake/asleep preview PNGs. The builder
does not regenerate or overwrite authored project JSON. Studio should consume
the same portable project; it must not create an independent pet implementation.

Automated tests in `test_virtual_pet.py` cover unset time, clock edits, daily
boundaries and recurrence, deferred shell delivery, preserved animation phase,
no repeated time classification during ordinary advances, public export/reload,
and reproducible asset baking. These are host tests, not hardware evidence.
Needs/care logic, poop, sound and Light remain
to be assembled; this source is not yet the complete playable vertical slice.

Natural pacing is the default. Automated preview/native tests should exercise
long intervals and conditions deterministically. An explicit author-created
test menu may help hardware checks; it is not an OS save-state system and must
not become the ordinary play experience. Hardware requests should explain the
behavior being checked and avoid timed button choreography.

### Canonical Source: Eating Increment (API 75)

The same project now adds Activity (Idle/Eating), a separate food sprite and
the supplied four-frame pet eating sequence. A requests Feed when the Feed
menu item is selected. No hunger value is changed yet and no audio is started.

An awake pet accepts Feed only while Idle. The appearance flowchart exclusively
owns both objects' visual properties and food visibility. It starts pet looping
playback and the food one-shot in one transaction. Pet frames advance every
250 ms: six full four-frame chewing cycles during the meal. Food retains four
steps of 1500 ms each, six seconds total. Pet frames
remain 96x96 at (36,24); food is nearest-neighbor 3x, 24x24 at (72,112), in front
of the pet. Original food and pet sheets remain in the portable project.
Catalog clips use the existing loop declaration; `object.play_clip` explicitly
consumes their frame list once, independent of catalog looping.

Only the food clip sends Meal Finished to Activity. Food holds its last frame
until that transaction hides it and releases its clip. The ordinary idle or
sleep animation then supplies presentation. Repeated A presses during Eating
do not restart either clip or queue another meal.

Sleep changes continue during an accepted meal, but appearance refresh requests
are handled only while Activity is Idle. Therefore clock edits and shell resume
cannot restart Eating. A meal already accepted at bedtime finishes, then selects
Sleep's current appearance. New Feed requests while asleep are ignored for now;
Annoyed/refusal feedback remains unimplemented. Unset time retains the existing
Awake fallback. Shell pause freezes both clips; reset discards the meal.

`build_virtual_pet.py --bake-art` regenerates both baked sheets and uses normal
public export. In addition to awake/asleep images it writes eating1..4 and
meal_finished previews. `test_virtual_pet.py` checks independent frame cadences,
distinct framebuffers, one completion, released playback slots, repeat-input
suppression, clock reconciliation, bedtime, pause/resume and fresh-session reset.
These automated results and previews are not hardware validation.

Hardware check: with local time daytime (or unset), press A once. Food should
shrink through four stages while the pet eats, then disappear after six seconds.
Pressing A again during the meal should not restart it. Hold START during a meal
to enter shell, then Resume: the remaining meal should continue, not restart.
After completion normal animation and the ordinary sleep path should return.
No timed sequence of different buttons or debugger halt during playback is needed.

### Canonical Source: Top Menu

The supplied Feed, Play, Clean and Light icons occupy four equally spaced
19x19 cells at x=12/54/96/138, y=1. A 19x2 underline at y=21 marks selection.
The original icon sheet is preserved; a native-size black/white copy uses a
128 grayscale threshold with unchanged alpha. No pet-size or placement change
is required. Bottom-row icons are still omitted.

Left/right joystick presses move one item, wrapping at either end. Input owns
only the underline's x coordinate through four state overrides; navigation does
not select or restart pet/food playback. A confirms Feed only when it is selected.
Play and Clean are visible/selectable but have no confirm route yet.
Light is connected in the following increment.
Up/down and button L/R have no menu binding. Selection survives shell pause and
meal completion; reset selects Feed. Day/night handling remains wired in every
menu state. All behavior is authored in the existing public machine model.

Host tests cover wraparound in both directions, inactive confirmations, preserved
animation phase while navigating/eating, shell selection retention, reset and
calendar transitions away from Feed. Hardware check: joystick left/right should
move the underline; A on Feed should run the same meal without moving selection.
The public egg and embedded installer payload are regenerated from this source.

### Canonical Source: Light

A on the Light icon sends Toggle Light to a dedicated Light machine, which
exclusively owns `scene_writes: ["inversion"]` and executes
`scene.set_inversion` with mode `toggle`. The existing scene presentation
property is authoritative; no duplicate boolean or on/off state is maintained.
Light has no timer and does not alter Sleep or Activity.

Inversion applies to the complete game composition, including background,
menu icons, underline, pet and food. It is not a repeating transient effect.
Menu movement, calendar transitions and meal completion preserve polarity;
shell pause/resume preserves it and a fresh session starts normal. Both playback
timelines retain their phase when toggled. The shell itself must remain normal.

Host tests check exact framebuffer complement, double-toggle restoration,
unchanged playback, bedtime during a paused meal and reset. The builder also
writes `light_inverted.png`. Firmware behavior is unchanged; the new source
uses the public API 71 inversion action through the current public exporter.
Hardware verification remains pending: select Light and press A, observe
continuing animation, enter shell (normal polarity), Resume (still inverted),
then toggle back. Check ordinary low-power behavior after activity ends.

### Canonical Source: Hunger (API 76)

The user confirmed Eating, menu and Light behavior on hardware before this
increment. Hunger below has automated coverage; hardware verification is pending.

Hunger exclusively owns the package integer `hunger`, initially 0, clamped to
0..100. A phase-anchored ten-minute scene timer calls Hunger's rate flowchart:
Awake adds 2, Asleep adds 1. After each change, its classification flowchart sends
an addressed event selecting Full below 40, Hungry at 40..79, or Very Hungry at
80..100. These are backend conditions, not new sprite appearances. The rates
and thresholds are authored example data, not engine constants.

Activity sends Meal Credit only after the food clip completes. Hunger subtracts
25 and reclassifies in the same event transaction. Repeated Feed during Eating
does not duplicate credit; starting a meal alone gives no credit. Existing
asleep refusal remains unchanged. No sound or extra visual feedback is added.

The rate and classification flowcharts only send events; Hunger remains the
sole variable writer. API 76 admits these finite same-machine event chains
without helper machines or an independent preview executor. Shell pause freezes
the relative check's remaining time; resume preserves score and classification.
Reset starts a fresh session at Full/0. No saved-game persistence is implied.

Host tests advance virtual time to exercise rates, classification, clamping,
completion credit, repeated input, pause and reset without hours of manual
waiting. Public export/reload and native chain validation are checked separately.
