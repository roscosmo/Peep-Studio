# Bounded Presentation Bindings

Status: variable sprite comparisons implemented in service API83 / machine
profile20, 2026-10-13; threshold/reset and STOP2 bench acceptance recorded
2026-10-14, broader target qualification pending. See
[[Variable_Presentation_Selectors_API83]] for exact fields and encoding.
Current addition: service API84 / machine profile21 exposes bounded variable text
for development export. Initial bound-text and guided lifecycle fixtures have
passed user hardware checks, including visible behavior and return to STOP2;
broader qualification remains pending. See [[Bound_Text_Target_Acceptance]] for
the exact scope and artifact identities. Discover
`package_export.machine_profile.bound_text`. Clock tokens remain design only.
The implementation chronology below records intermediate states; the API84
admission section supersedes earlier private/blocked-export notes.

### Private formatter foundation (2026-10-14, integration unfinished)

`ps_presentation_text` provides pure Engine analysis/resolution of literal spans
and already-resolved variable indices. This is not a package format or authoring
field contract. It has no live package producer, publication, clock access, heap
or global text storage. Service API83 remains unchanged.

The initial private bound is 16 tokens per binding and 256 resolved bytes. Analysis
derives worst-case character count and per-line width from variable ranges and
checks existing font scale/local box rules, including negative int32 extrema.
Boolean output is `0`/`1`. A dependency mask identifies referenced variables.
Resolution requires caller-owned, disjoint storage reserved for that worst case
and immutable settled inputs. It emits a non-NUL, length-delimited span; invalid
input or insufficient capacity leaves output and length untouched. Braces in
literal spans stay literal. No new aggregate Scene storage limit is allocated yet.

Native assertions cover numeric boundaries, width/sign changes, Boolean ranges,
all byte values, line/scale limits, missing references, 16-token/256-byte bounds,
dependency bit 31, destination guards and failure atomicity. ARM Debug compilation
reports zero data/BSS and stack frames of 56 bytes for Resolve and 72 for Analyze;
their deepest known helper chain sums to 192 bytes, excluding caller/interrupt
frames. These are compiler figures, not measured runtime stack high-water marks.

Private renderer integration now provides caller-owned resolved spans and a
separate retained byte copy. `PS_ResolvedTextBuild` preflights all bindings before
writing; `DisplayRenderer_CopyResolvedFrameViews` consumes an immutable synchronous
borrow. Render model API8 reserves the high asset-ID bit for these private text
references; this is not a package encoding. No per-element text array is added.
The cache compares exact resolved bytes as well as existing element style and
geometry. A cache epoch prevents pairing stale text with an unrelated raster.
Changed text damages its ordinary object bounds; unchanged bytes reuse pixels.

Native pixel comparisons against ordinary literal-text rendering cover digit
growth/shrink, int32 extrema, Boolean output, clipping, inversion, overlapping
objects and hidden text. They also exercise insufficient storage, malformed views,
failure atomicity and stale/saturated cache epochs. All 41 focused formatter,
renderer/admission, literal-text, shape, prepared-publication and variable-selector
tests passed on 2026-10-14. FW0 Debug built: RAM 781,984 bytes (4,448 free), SRAM4
15,480 bytes, ROM 835,056 bytes. Main RAM is eight bytes above the prior baseline.
Unused new entry points are garbage-collected; these figures do not include the
future live text-storage reservation or establish target behavior.

`PS_ResolvedTextPlan` now calculates two disjoint text-bank layouts from declared
worst-case binding sizes, including entry alignment and a caller-owned prefix.
It reports the remaining graphics suffix without allocating or binding memory.
Zero bindings preserve the entire prior graphics capacity; overflow or insufficient
capacity leaves the output plan untouched. Native tests cover 0..64 bindings,
prefix alignment, exact-fit/one-byte-short capacity, uint32 boundary arithmetic,
invalid references and range-based numeric sizing. The 19 formatter/layout and
renderer/admission tests pass; FW0 Debug still has the memory figures above.
This planner does not yet prove that two banks cover all asynchronous/effect
lifetimes, reserve live frame memory or authorize reuse before retirement.

The machine-frame adapter now accepts a private optional immutable text view
through `PS_HW6_MachineFrames_BindText` after configuration and before preparation.
It travels in the private frame views, not a queue payload. Rebinding is refused
while held; successful preparation keeps the borrow through RETAINED, cancellation
waits for output retirement, and quarantine retains the borrow. DONE clears it.
An unstarted IDLE borrow can be explicitly released. Callers still must provide
disjoint stationary bytes; this API does not allocate or partition the arena.
The ordinary renderer rejects attached text unless the explicit resolved-text
entry point supplies the matching view, rather than silently ignoring it.

All 18 native machine-frame scenarios pass with the text borrow, including late
retirement, cancellation, stale tokens and quarantined cleanup. The retained
graphics and effect-loader suites also pass. These use simulated Display/Storage
owners and do not prove target behavior or effect-text integration. The broader
scene-view loader suite stops at mode 14: its expectation that x=-1 rejects a
sprite conflicts with signed viewport clipping. That test was left unchanged;
the complete suite is not reported passing. FW0 Debug builds with RAM 781,992
bytes (4,440 free), ROM 835,120 bytes and SRAM4 15,480 bytes. Live text banks are
still not reserved, and no package producer binds text yet.

The private `BPT1` token record now has Python encoding and native decoding.
Its eight-byte header is magic `BPT1`, version byte 1, token-count byte (1..16),
and two zero reserved bytes. Each token has kind byte (1 literal, 2 variable),
zero reserved byte and little-endian uint16 argument. A literal argument counts
the immediately following ASCII/LF bytes; a variable argument is its resolved
index. No padding or trailing bytes is allowed. Parent admission must supply
the object's style/local bounds and the correctly scoped variable declarations.
This record is **not yet an admitted egg section or public source field**.

`PS_PresentationTextDecode` uses one bounded caller workspace, borrows literal
bytes from immutable metadata and reuses the formatter's width/range analysis.
It leaves the workspace unchanged on failure; successful workspaces contain
self-pointers and must remain stationary through consumption. No per-object
decoded token array is reserved. The private host encoder checks structure;
it does not replace complete Scene/range/working-set admission.

Python/native parity tests cover versions, reserved bytes, every truncated prefix,
unknown kinds, bad variable references, local-box overflow, signed int32 extrema,
Boolean output and literal braces. A Python-generated `N=`/variable record also
passes the real native resolved-storage and retained-raster comparison, including
9-to-10-to-9, clipping and inversion. The 22 formatter/record/renderer tests and
the additional encoded-counter raster test pass; FW0 builds with the same linked
memory figures above. This is an encoded-record-to-pixels test, not a complete
egg export, event-chain/commit test, effect restoration or device acceptance.

The private machine definition now accepts an immutable text-binding span. Each
record contains an object index and BPT1 byte length (both little-endian uint16),
followed by that record. Object indices must be unique and increasing, and must
identify text objects. Validation checks each binding against the object's bounds
and the Scene's variable declarations. No package decoder supplies this span yet.

The dispatcher now compares resolved text after the event chain has settled,
alongside existing object presentation comparisons. Exact equal bytes preserve
display reuse even if referenced values changed; intermediate values do not force
a publication. Comparison requires matching definition and activation identities.
Native tests cover 9-to-10-to-9, unchanged output, rejected admission preserving
committed values, a chained change returning to the original value, and adjacent
variables changing from 1/23 to 12/3 while both produce `123`. These are real
dispatcher tests with simulated admission, not complete egg playback.

The dispatcher suite and 31 focused selector, renderer, record and formatter tests
pass. The broader Scene suite still fails its existing canonical hunger fixture
expectation; it is not reported passing. FW0 Debug builds with RAM 782,008 bytes
(4,424 free), ROM 838,144 bytes and SRAM4 15,480 bytes. Debug compiler stack frames
include 848 bytes for binding comparison and 360 bytes for nested record decoding;
these are not full call-chain or measured runtime high-water figures. No live
text-bank reservation is included in these memory figures.

`PS_MachinePresentation_BuildText` now resolves the same compact binding span
directly from a settled bank into caller-owned resolved storage. Entry references
are object indices, not STR1 IDs. One decoding workspace is reused across the
bindings; there is no decoded-token array per object. A complete first pass checks
record structure, values and declared worst-case capacity before the second pass
writes entries and bytes. Inputs must remain immutable and disjoint from output.
The helper neither reserves live storage nor publishes a frame.

Native machine tests cover 9-to-10-to-9 resolution, capacity based on the declared
range rather than current length, missing entry capacity, out-of-range values,
and a malformed later record leaving all previous output untouched. Empty binding
spans clear the output counters without touching backing bytes. FW0 Debug builds
with unchanged RAM/SRAM4 and ROM 838,456 bytes. Live package use remains pending.

Playback now supplies a begin-only settled presentation source: the active bank
for startup/republish, or the final private chain for event preparation. The
pointer is cleared immediately after begin and is never given to Display.
The frame binding can attach caller-owned text storage before its first operation.
After acquiring its existing scratch lease, it resolves that source and attaches
an immutable view to the loader. Missing storage, failed resolution or failed
binding rejects preparation before loader/output submission and releases scratch.
Unchanged-display reuse performs no formatting or text writes.

Text backing storage shares the existing scratch retirement boundary, including
late cancellation and quarantine. The loader permits a new text borrow at fully
retired DONE, so a second preparation need not reconfigure it. Tests cover correct
startup/candidate selection, clearing the source pointer before asynchronous take,
11 frame-binding scenarios with mocked resolution/loader, and the actual loader's
18 machine, 17 retained-graphics and 32 effect scenarios. All pass. The latter
effect tests do not establish effect-text integration. FW0 Debug builds with RAM
782,016 bytes (4,416 free), ROM 839,304 bytes and SRAM4 15,480 bytes.
The eight added RAM bytes are connection fields, not text backing storage.
The installed host does not yet reserve/attach that storage; shared-arena layout,
retained raster storage and effect restoration still require integration.

The effect loader now has the equivalent optional immutable text borrow through
`PS_HW6_EffectFrames_BindText`. Both single-model effects and waiting-program
restoration carry it into READY views. READY cancellation cannot release Display
data; explicit Release clears the borrow only after the caller confirms retirement.
Failed asynchronous loading clears it at DONE, while quarantine retains it.
An unaccepted Begin leaves its unstarted borrow attached for explicit release.
All 32 native effect-loader scenarios pass with text attached, including the
second preparation and retained-graphics cases. Playback/frame-binding regression
tests also pass. These tests establish transport lifetime, not live effect text
resolution or rendering. Scene replacement additionally supplies its destination
bank as the begin-only presentation source. FW0 Debug builds with RAM 782,024
bytes (4,408 free), ROM 839,376 bytes and SRAM4 15,480 bytes.
The five existing Scene-replacement regression tests pass after linking their
missing native trace stub; they do not exercise a text-bearing installed Scene.

Shared-arena integration must account for `AcquireFrameScratch` restoring the
default layout on every acquisition, including effect-player acquisitions and
startup preflight. A host-local one-time partition would be overwritten. Reserve
text through a consistent layout used by all three paths, preserve graphics-cache
identity across ordinary value updates, and change layout only after borrowers
retire. No arena partition has been enabled by the text-borrow APIs above.

`PS_MachinePresentation_PlanText` now sizes compact bindings directly, reusing
one decoder workspace rather than expanding every object's token list. It uses
declared ranges, includes hidden bindings and shares `PS_ResolvedTextLayout`
with the decoded-binding planner. Current variable values do not affect offsets.
`PS_ResolvedTextBindArena` checks the complete layout and base alignment before
producing two disjoint storage descriptors. It changes no arena bytes and grants
no lease or permission to reuse active storage; failure preserves descriptors.
Zero bindings produce empty text banks and preserve the graphics suffix.

Native tests map, resolve and copy text in a guarded arena for every count 0..64
and prefix 0..15, verify bank separation and prefix/graphics guard bytes, and
reject insufficient capacity, misalignment and corruption of each plan field.
Compact-record tests check stable sizing across value changes and unchanged
output plans on malformed records/capacity failure. Machine tests and 20 focused
formatter/layout/renderer tests pass. FW0 Debug builds with unchanged RAM/SRAM4
and ROM 839,440 bytes. These helpers are not yet installed in the live scratch
acquisition path; no graphics capacity has been removed from running packages.

The shared candidate allocator now supports selecting that partition through
`PS_HW6_ObjectCandidate_SetFrameTextLayout`. It validates against the actual
remaining arena capacity, requires some graphics capacity, refuses active scratch,
candidate or effect borrowers, and changes no arena bytes. Every subsequent
`FrameScratchLayout`/acquisition uses the selected graphics suffix, including
normal, preflight and effect callers. Identical requirements preserve graphics
residency; changed requirements invalidate the cache. Zero requirements restore
the original literal-only layout. Returned text descriptors do not grant a lease.

The production-function native harness checks blocked changes, unchanged outputs
on failure, disjoint banks, repeated acquisitions retaining the selected layout,
warm-cache preservation and restoring full capacity. The candidate/loader
regression run passes 17 tests with one existing skip. FW0 Debug builds with RAM
782,032 bytes (4,400 free), ROM 839,456 bytes and SRAM4 15,480 bytes. Scene lifecycle
code does not yet select a nonzero partition, so linked memory figures exclude
unused selector code and no live package has reduced graphics capacity yet.
All ten Scene-admission/replacement tests also pass after linking the arena
helper and the admission harness's missing existing native trace stub.

Scene lifecycle selection now connects that partition to startup preflight,
ordinary candidate preparation and effect media preparation. The host sizes it
from the destination/settled presentation definition before acquiring the existing
frame-scratch lease. Candidate text is resolved into bank zero before asynchronous
loading; effects resolve their committed presentation into the same exclusively
leased bank. Bank one remains reserved for retained raster text, whose production
Display integration is still pending. No text bytes are allocated outside the
existing arena and literal-only definitions select the original full capacity.

Frame bindings can attach empty storage descriptors before the acquire callback
selects the Scene layout; partially populated descriptors are rejected. The native
adapter harness now exercises that ordering as well as cancellation, delayed
retirement and failed acquisition/resolution. Effect cleanup explicitly releases
an unstarted text borrow before releasing scratch. These adapters do not permit
reuse while an output owner still holds the buffer.

The focused candidate/presentation suites pass, as do detached startup, live
Scene replacement and reader-backed shell-resume regressions. The lifecycle
fixtures still contain literal text: they do not establish end-to-end bound-text
package or effect rendering. FW0 Debug builds with RAM 782,120 bytes (4,312 free),
ROM 842,416 bytes and SRAM4 15,480 bytes. This step adds 88 bytes of static
descriptors; text capacity is charged to the existing arena. The ARM effect-player
workspace is 5,920 bytes, not an additional allocation. No target test was run.

Production waiting-program admission now maps bound object indices to private
text references after projection and consumes the immutable resolved view. Mapping
validates every index/type before editing the model; object string IDs and layer
order are not treated as indices. Effect media preparation uses the same mapping,
and the effect raster route accepts the explicit immutable text view.

Display's workspace now retains text in arena bank one alongside its raster
identity. Changing the arena partition clears both identities; selecting the same
partition preserves them. Bound-text admission does not reconstruct an old packed
frame as a cache seed because that published program lacks its historical resolved
bytes. It instead uses the exact retained raster/text pair, or starts cold when
that identity is unavailable. Literal-only phase-reference behavior is unchanged.

Native production admission checks cover `9 -> 10 -> 9 -> 9`, correct object-index
mapping despite unrelated element IDs/layers, pixel equality, no element redraw on
the final unchanged value, and atomic rejection of bad references/types. Effect
composition with the same text view matches the ordinary raster. The 18 renderer
tests pass, as do candidate/presentation regressions. These do not yet prove a
bound-text installed package or complete effect/restoration lifecycle on target.
FW0 Debug builds with RAM 782,152 bytes (4,280 free), ROM 844,608 bytes and SRAM4
15,480 bytes. The retained descriptor adds 32 static bytes; text bytes remain in
the existing arena. No package or public API version changes in this step.
The queue, Scene-admission/replacement and prepared-publication regression run
also completes: 31 tests, with one existing skip. A focused allocator assertion
checks retained identity preservation on identical layout selection and reset
when returning to the literal-only layout.

Private text metadata now has an explicit `MPR1` version 13 encoding. It uses the
version-12 five-writer body and twelve-byte footer, with a 28-byte header instead
of 24: uint32 little-endian text-section length at offset 24, followed immediately
by the nonempty text section and then the existing body. Each text record is
uint16 object index, uint16 BPT1 length, BPT1 bytes. Records are increasing and
unique, target text objects only, and use the Scene's compiled variable indices.
The declared section length must consume exactly the bounded records. The older
firmware's version ceiling rejects version 13 rather than displaying fallback
literal values. Literal-only compiler output retains its existing version/layout.

The private compiler argument accepts pre-resolved token bindings and checks
declared ranges and object bounds. It is not a service/source field. Native Scene
loading borrows the validated records from immutable Scene metadata into the
presentation definition, connecting them to the existing resolved-text producer.
The host graph reader returns validated binding tokens and capacity analysis.
Shared host helpers strictly decode, analyze and resolve tokens for future export
and preview use; they match int32/Boolean formatting, ASCII/LF, declared-range box
fit and the native 16-token/256-byte bounds. Braces remain literal.

Host/native tests load the metadata and resolve `N=9` then `N=-100`, reject wrong
versions, lengths, object/token references and every truncated header/text prefix.
Fourteen focused token/formatter, metadata, existing-version and literal-export
tests pass. FW0 Debug builds with unchanged RAM 782,152 bytes and SRAM4 15,480
bytes; ROM is 844,808 bytes. This is not installed-package or hardware acceptance.
Service API83/profile20 still advertise no dynamic text support.

Experimental source editing now accepts either the existing literal string or a
typed token array in a text object's existing `text` property. Token records are
`{"kind":"literal","text":"N="}` or
`{"kind":"variable","variable_scope":"package","variable_ref":"count"}`.
Scope is mandatory (`scene` or `package`); no clock token or implicit expression
syntax is accepted. The existing `object.set_text` command changes either form.
The fragment schema checks record shape; shared full-Scene validation checks
reference existence, declared ranges, font/local bounds and Scene-machine context.
The same helper resolves scoped initial values for the ordinary OBJ2 string and
compiles the binding into MPR13. That initial string is not a fallback execution
path: firmware that does not support MPR13 rejects the metadata version.

Machine preview resolves settled scope-qualified values through the shared token
formatter. Literal rendering remains unchanged. No gameplay writer is added;
read-only text references prevent deletion of their declared variables through
normal atomic edit validation. Tests cover same-name Scene/package references,
Boolean output, action-driven preview changes, malformed/missing references,
range/box fit, literal switching, undo, save/reload and nonmachine rejection.
Authored token compilation matches the private native-tested metadata byte for
byte. The focused source/token/literal/object/native-metadata run passes 38 tests.
There were no firmware changes or new target tests in this source-integration step.

Public export deliberately reports `MACHINE_BOUND_TEXT_PENDING` for token text
until its working-set admission is implemented. Service API83/profile20 still do
not advertise a device dynamic-text capability. Editing/preview support here is
experimental, not authorization for Studio to ship a token-text egg yet.

### API84 shared-arena admission (2026-10-14)

Machine profile21 exposes `bound_text` with typed token forms, explicit scopes,
16-token/256-byte bounds, MPR13 encoding and pending hardware validation. The
temporary `MACHINE_BOUND_TEXT_PENDING` export block is removed. Literal-only
packages keep their existing encoding and admission path; the V2 literal-text
profile is not broadened to nonmachine token text.

For token-text Scenes, `scene_animation_budgets[scene_id].working_set` reports:
arena bytes, fixed frame-descriptor bytes, both text banks including alignment,
remaining graphics capacity, per-object graphics/frame upper bounds, contributors,
and pass/blocked status. The arena is the existing target-profile reservation,
not a new allocation or package-size limit. On FW0, 768 frame descriptors of
28 bytes leave 44,032 bytes before text reservation. Each text descriptor is
12 bytes, aligned to four bytes; both banks use declared worst-case text length.
ARM compile-time assertions in tests verify these ABI sizes.

The graphics bound sums each sprite object's largest permitted visual working
set, including pixel and mask planes, hidden/offscreen objects, State frame
overrides, set-frame operations, selectors, flowchart visuals and one-shot clips.
Repeated frames within a clip are counted once. Sharing between objects is not
deduplicated, and mutually exclusive choices across different objects are not
discharged: this is explicitly a conservative upper bound, not exact usage.
An over-budget token Scene reports `MACHINE_TEXT_WORKING_SET`. Text bank capacity
is not discharged for live-only animation choices. Existing LPBAM analysis and
exact firmware admission still apply separately.

Public build/parse, discovery and exact-fit/one-byte-over tests pass, alongside
scoped editing, selector/inversion/Scene-exit and literal-text regressions: 54
tests passed. This tooling step changes no firmware memory allocation. No target
text acceptance has been performed; a dedicated installed test egg is next.

Still required: end-to-end effect/restoration
coverage and target acceptance. The new storage and raster APIs are exercised by
native tests, not yet by a running package. A 256-byte array must not be added to
every copied render element.

## Purpose and authority

Expose existing game data through reusable read-only presentation: variable-based
sprite selection and bounded text assembled from typed tokens. No pet-specific
firmware, duplicated display variables, polling machine or general expression
language. Canonical Status is the first consumer, not a special runtime type.

Engine owns references, evaluation and transaction semantics. Runtime prepares
immutable presentation; Display owns raster/dirty tracking and peripheral access;
Power owns local time and wake programming. Use existing typed owner interfaces.
No heap, new thread, direct RTC access, FAT streaming or awake-animation fallback.
This design does not change system inactivity or FLASHING isolation.

Related: [[Scene_Presentation_Selectors]], [[Local_Time_Flowchart_Conditions]],
[[Variable_Scope_and_Scene_Entry_Design]], [[Display_and_Rendering_Contract]],
[[Authoring_Admission_and_Diagnostics_Contract]], [[Canonical_Virtual_Pet_Slice]].

## References and writer ownership

References identify a declared variable by explicit `scene` or `package` scope
and stable source ID. Export resolves it to a validated index/type in the current
Scene's variable map. No cross-reference to another inactive Scene's local data,
raw address, arbitrary object field or an implicitly created variable.

Presentation reads add no gameplay writer. Existing exclusive writer declarations
remain in force. References must be updated/validated by shared semantic edits;
deletion of a referenced variable is rejected unless references are repaired in
the same valid edit. There is no missing-reference-as-zero behavior.

## Variable-based visual selection

Extend existing selector predicates with scoped variable comparisons using the
same typed comparison rules as existing guards/flowcharts. Keep machine/State
predicates and bounded `all`/`any`/`not`, first-match ordering and final fallback.
No arithmetic, function calls, assignments, sends or clock predicates here.

Selectors continue to own a sprite's visual reference exclusively. Output is a
static frame or admitted looping clip of matching dimensions. Unchanged visual
identity preserves phase; changed identity follows existing selector behavior.
Text bindings are separate from sprite selectors; a selector does not resize a
rectangle or create a new generic property-writing mechanism.

Hearts can use one sprite with five static appearances (0..4 filled hearts),
selected directly from the need variable. A future discrete discipline bar can
use the same mechanism. Continuous geometry-bound meters are not included.
Author thresholds, not firmware, define value-to-appearance mapping.

Existing selector/rule/predicate bounds remain the starting constraints; do not
increase them incidentally. Export must analyse new variable branches
conservatively. If range reasoning cannot prove exclusivity, retain all possible
visual choices; analysis exhaustion cannot discharge an animation limit.

## Compiled text tokens

The semantic representation is an ordered token list, not an executable string.
Proposed token kinds and first-increment formats:

| Kind | Content | Formatting |
|---|---|---|
| Literal | Printable ASCII and explicit LF | Existing system-font rules |
| Variable | Current Scene/package variable reference | `int32`: decimal with minus only when negative, no padding/separators; `bool`: `0` or `1` |
| Local time | Owner-supplied local civil time | 24-hour `HH:mm`, zero-padded; unavailable value `--:--` |

Exact public field names, discovery paths and binary layout are implementation
deliverables, not allocated here. No seconds, dates, arbitrary format strings,
locale rules, variable interpolation into variable names, recursive expansion,
scripts, dynamic font changes or general-purpose expression evaluation.

Studio may show token chips and reference/format pickers. Brace syntax such as
`{package.care_mistakes}` is optional authoring sugar, not a firmware parser or a
second source of truth. A future textual adapter must lower to the same tokens,
define escaping and report malformed syntax before export. It is not required
for the first increment. Existing literal `text` containing braces stays literal;
do not silently reinterpret old projects as templates.

## Evaluation and atomicity

Evaluate presentation from the final private candidate values/States after the
complete external-event chain settles, before output admission and public commit.
Fresh entry evaluates after retained/package values and entry work are applied.
All text and selectors in one candidate see the same variable/time snapshot.
They cannot observe intermediate receiver writes or initiate gameplay actions.

Preparation/admission rejection leaves committed gameplay values, appearance and
animation phase intact under existing transaction rules. Presentation-only clock
refreshes do not dispatch authored events, increment random state or count as
user activity. Existing post-commit hardware fault handling remains unchanged.

Compile dependency information sufficient to identify affected bindings. A
bounded scan is acceptable initially; do not build an unbounded subscription
system. Regenerate on relevant changes, entry, visibility restoration and resume.
No-change resolved bytes/visual identity must not cause a display publication.

Display receives resolved immutable content, never pointers into mutable logic
or private formatting scratch. Candidate/committed storage lifetimes must cover
queued Display work, prepared LPBAM programs, transient effects and rollback.
Keep cross-owner payloads pointer-free under the existing publication contracts.

## Clock refresh and lifecycle

Use the existing Power-owned local-time sample and generation discipline. One
copied sample serves a whole presentation transaction, including flowcharts
already reading local time. Do not substitute runtime elapsed time or shell's
last debug snapshot. Transport failure is not a successful unavailable sample.

While a clock object is visible and its bounds intersect the viewport, request
the next local-minute boundary through existing owner-routed deadline arbitration.
Multiple clock objects share the earliest required deadline; do not allocate
one timer or wake per object. Unrelated gameplay/owner deadlines remain earlier
when necessary. Hidden or fully off-screen clocks contribute no refresh deadline.
Do not infer invisibility from arbitrary overlapping objects in this increment.

No tick polling, fixed 60-second delay from render completion, missed-minute
catch-up loop or package-authored RTC access. Late delivery renders current time
once. Clock edits invalidate the prior mapping/deadline. Showing a hidden clock
or resuming the package samples current time before publishing it. Completed
unavailable time renders `--:--` without a periodic retry wake; owner clock-status/
generation changes must make newly valid time discoverable.

Shell suspension suppresses package clock refreshes; Scene exit retires their
deadlines and pending samples. Stale activation/generation replies cannot publish
into the next Scene. Relative gameplay timer semantics remain unchanged.

Implementation must verify that the owner sample/deadline bridge has sufficient
boundary precision and generation notifications. Extend that typed bridge if
needed; do not claim minute-aligned target behavior from a host mock. Rejection
must not create an immediate expired-deadline retry loop.

## Bounds, render identity and memory

The compiler derives maximum output length and each line's maximum width from
literal spans, declared variable ranges and fixed clock/placeholder widths.
Signed decimal sizing must cover negative ranges and INT32_MIN without signed
overflow. Check maximum line count and font scale against the authored box,
including hidden objects. Reject overflow, unsupported glyphs, invalid formats
and unresolved references before export. Never silently truncate, wrap, shrink
or clamp a displayed number to fit. Viewport clipping remains independent of
whether the text fits its authored local box.

Retain the current 256-character per-text ceiling unless separately justified.
Token counts and aggregate resolved-text storage need explicit finite limits,
measured static RAM/stack cost and discovery/diagnostics before advertisement.
Use one bounded scene-level storage plan, not a maximum-sized text array in every
render element or multiple unchecked full-model copies. Do not enlarge the
framebuffer or reclaim TraceX memory as an incidental implementation step.

Resolved bytes and style must participate in retained render identity. A template
ID alone is insufficient. Changes such as `9` to `10` or `10` to `9` damage old
and new text coverage and erase stale glyphs. Preserve clipped rendering,
transparency, layer/Z order and object/scene inversion. Unchanged resolved output
reuses the retained frame/program. Display never samples variables or time itself.

Host/device validators must enforce identical limits, malformed-token rejection,
reference types and string bounds. New records require explicit versioning and
strict old-firmware rejection, not repurposing an existing string index silently.
Unmodified literal-only packages should retain their encoding where feasible.

## Integration map (2026-10-14, implementation pending)

The private formatter/raster tests do not establish an end-to-end candidate
lifetime. The following production seams must be connected together before a
new package profile or Studio capability is advertised:

1. `ps_machine_dispatch.c` settles the root event chain and calls
   `PS_MachinePresentation_Finalize` before `SamePresentation` and waiting-program
   construction. Resolve bindings from this settled candidate, never from an
   intermediate receiver. `SamePresentation` now includes exact resolved text
   alongside object properties and animation clocks for private binding spans.
   `PS_MachinePresentation_BuildText` provides failure-atomic resolution into
   caller storage; the frame binding now calls it when text storage is attached.
   The installed host still needs to reserve and attach the backing storage.
   Merely disabling reuse for every variable write is insufficient.
2. `ps_md_pending_t` retains the private chain/workspace until resolution, but
   frame-view borrowers can outlive preparation and cancellation. Text bytes
   must follow the `ps_hw6_machine_frames_port_t.retired` lifetime, not just
   dispatch resolution or `take` completion. Keep queue messages pointer-free.
3. The installed frame path already partitions `ps_candidate_storage` into frame
   descriptors and a resident byte region
   (`PS_HW6_ObjectCandidate_FrameScratchLayout`).
   Evaluate reserving text entries/bytes inside this existing reservation rather
   than adding large static arrays or reclaiming TraceX. This is a proposed
   placement, not a proven available loan: retained sprite residency, previous
   raster text, candidate text and effect borrowers can overlap in lifetime.
   Account for each live copy and alignment explicitly. A layout change must
   invalidate affected residency only after borrowers retire; ordinary value
   changes must not change the layout or force asset reloads.
4. Plan capacity from declared worst-case text ranges for the Scene, not the
   currently displayed number. Include hidden text and expose combined text,
   descriptor and graphics requirements through shared admission diagnostics.
   Preserve literal-only capacity/encoding when no binding storage is needed.
   Do not treat the small remaining unallocated main RAM as the new text budget.
5. Existing kind-9 object records reference literal STR1 strings. Add explicitly
   versioned binding records and matching host/device rejection, rather than
   interpreting an existing string as tokens. Source references retain explicit
   Scene/package scope; public field names and encoding remain unallocated.

Implement and test the storage plan/retirement path before exposing the encoding.
Then connect compiler, decoder, dispatch, normal/effect rendering and preview as
one advertised capability. Required lifetime tests include rejection after a
successful prior frame, delayed Display retirement after cancellation, subsequent
input, Scene replacement, shell resume, effect restoration and unchanged-output
reuse. Confirm no loss of warm sprite residency for repeated numeric updates.
No target behavior or new resource limit is established by this integration map.

## Canonical Status scope

Status is a view State within the existing pet Scene. Needs, care timers and
existing machine work continue; opening it is not Scene departure or shell pause.
Input/display ownership must be authored without competing visibility writers.
Active care clips and restoration while Status is open need explicit tests.

First content: hunger and happiness as four-heart meters, care mistakes as a
decimal number. The current variables measure deterioration. Proposed authored
mapping: 0..24 -> 4 hearts; 25..49 -> 3; 50..74 -> 2; 75..99 -> 1; 100 -> 0.
The user confirmed this mapping for the content increment; it is not a firmware constant.
Age/discipline are deferred until their mechanics exist. Age will have no unit;
its advancement policy is not yet chosen. A clock token is generic capability
coverage, not a requirement to put a clock on the pet Status view.

Move poop and food into the central pet area, reserve the bottom row and add
Status as its first menu action. Precise placement/navigation/art are content
work after backend validation. Recheck animation budgets after relocation.

## Delivery, coordination and acceptance

1. This contract and a Studio heads-up; no API82 field changes yet.
2. Variable selector predicates: source/compiler/preview/native parity, strict
   encoding, ownership and conservative admission checks.
3. Compiled literal/variable text: storage sizing, validation, retained rendering,
   candidate lifetimes and parity; then local-minute owner/deadline integration.
4. Advertise only completed capabilities and versioned schemas; update GUI
   handoff and tests. Do not blanket-enable `dynamic_content` prematurely.
5. Update canonical content, preview/export determinism and target acceptance.

Required tests: both scopes, type errors, dangling references, INT32 extrema,
width/sign changes, multiple bindings, first-match/fallback, intermediate writes
not displayed, atomic rejection, hidden-to-visible refresh, same-output no-op,
clipping/inversion/overlap, Scene replacement and shell resume, minute/midnight
boundaries, late wake, clock edit/unset/loss/restoration, stale replies, multiple
clocks, no hidden/off-screen refresh wakes, and no changed animation phase for
unchanged selections. Exercise dynamic text in candidate/cache/effect/LPBAM paths.

Hardware checks must separately establish visible updates and return to low-current
STOP2; debugger observations alone do not prove either. Preview is not evidence
of physical minute alignment or wake cost. Native tests and a clean FW0 build
precede target testing. Budget/resource failures remain structured for Studio.
