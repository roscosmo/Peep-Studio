# Flash-Backed Package Working Set

Status: agreed architectural direction; implementation design, not an advertised
device capability. Recorded 2026-10-03 against source
`bf7316bb55c2bdf22d287a5f5ed05d29558ced5b` and the uncommitted canonical pet
Happiness/Play increment. Existing resident firmware remains authoritative for
what currently runs.

Related: [[Package_Contract]], [[Storage_and_Installer_Contract]],
[[Asset_Pipeline_and_Package_Tooling_Contract]], [[Audio_Contract]],
[[Display_and_Rendering_Contract]], [[Canonical_Virtual_Pet_Slice]].

## Decision

Flash holds the package. RAM holds the active working set, mutable session state
and peripheral-ready buffers. Total package size is not a RAM allocation size.
This applies to scene definitions, sprites, animation data, text and audio, not
only to an audio tail appended after a resident package prefix.

The existing target's 5 MiB package ceiling is the initial installed-content
budget, not evidence that all content types already work at that size. The
existing 4 MiB audio-bank limit remains a separate format/profile constraint.
The 64 KiB resident-prefix requirement must not become the new universal limit
on a game's non-audio content or on each scene's complete sprite library.

No authored paging commands, manual asset splitting or special pet-only path.
The compiler and OS determine dependencies and move data. Finite active-scene,
simultaneous playback and autonomous-display budgets still exist and must be
reported separately with actionable author-facing errors.

## Current Coupling

The following are verified source assumptions, not hypothetical RAM savings:

| Boundary | Current assumption | Required replacement |
|---|---|---|
| `machine_export.py`, `package_admission` | Entire machine egg fits `LIMITS['package_bytes']`, currently 65536 | Separate total bytes, scene metadata, resident state and presentation budgets |
| `PS_HW6_MachineHost_CheckPackage` | Rejects package size above resident capacity | Bounded validation of a package source, separate from its resident slices |
| `PS_HW6_RTOS_MachineLaunchInstalled` | Machine launch requires complete residency | Installed source identity plus prepared active scene |
| `PS_PackageSource_Acquire` | Lease requires staged size equal to full package size | Lease protects package generation and dependent reads, not a whole-package pointer |
| `PS_EggContext_LoadCandidate` machine visitor | Requires `resident_size == package_size`; walks all scenes | Bounded install validation, then selected-scene loading |
| `PS_MachineScene_Load` | Definitions borrow logic, visual, object and catalog spans; decoded scene has self-pointers | Stable scene-owned backing storage for borrowed spans |
| `ps_egg_sprite_catalog_t`, sprite resolver | Pixel and mask offsets become pointers into the resident sprite bank | Package-relative frame records plus explicitly leased resident frame views |
| `PS_HW6_RTOS_CandidateProgram` | Copies the entire blob into `ps_candidate_owned_bytes`, then rebases catalog pointers | Candidate pins only its definition and required presentation data |
| `ps_package_reader.c` | One shared request slot and untagged completion, sized for audio windows | Explicit client/token/generation arbitration before adding scene and sprite clients |

The machine host already has two definition/runtime banks for transactional
replacement, and small separate retention records. Preserve that model rather
than inventing a second gameplay engine. Existing package-backed ADPCM decoding
is reusable transport/decoder evidence; it is not proof of sprite streaming or
multi-client storage scheduling.

## Lifetimes

| Data | Persistent home | RAM lifetime |
|---|---|---|
| Container directory, scene and asset indexes | Installed flash | Bounded index/read windows; not necessarily all records resident |
| Package variable declarations and session values | Declarations in flash | Session values and required validated declarations until package stop/reset |
| Retained machine-state records | Volatile session state | Across scene changes, independent of loaded scene bytes; no new save-game persistence |
| Logic, flowcharts, object definitions and clip metadata | Installed flash | Active scene plus bounded unpublished destination during replacement |
| Sprite pixels, masks and immutable text | Installed flash | Required presentation views or bounded decode/read scratch |
| Prepared display program and panel payload | Generated in RAM | Pinned until Display/DMA retirement acknowledgement |
| Audio encoded blocks | Installed flash | Existing bounded voice windows while playing |
| Mutable timelines, queues, variables and animation phase | Runtime RAM | Existing scene/session semantics, including shell pause/resume |

An inactive scene does not keep its whole definition or sprite bank resident.
Conversely, an active scene's entire library of possible sprite appearances need
not be pinned merely because a future transition could select them.

## Package And Read Identity

Use package-relative offsets and lengths for persistent references. CPU pointers
are permitted only for a validated resident view with an explicit lifetime.
Every read carries a source generation and request token. Every resident view
identifies its backing slot and slot generation. Reject stale identities before
publication; never reinterpret a flash offset as a CPU address.

Storage owns installed flash and all physical reads. Runtime, Display and Audio
request bounded work through owner messages; no direct external-flash mapping,
FileX runtime reads, unbounded waits or hidden heap allocation.

Read destinations stay reserved until completion or acknowledged cancellation.
A requester timing out does not free memory still reachable by Storage/DMA.
Package retirement prevents new reads and waits for outstanding users before
unmount, install or buffer reuse. Shell pause is not package retirement.

The existing single-slot reader must not simply gain additional callers.
Introduce fixed client/request slots with one Storage executor and tagged
completion. Audio refill deadlines receive bounded priority; cap non-audio read
quanta and bound queued work so a large scene or frame cannot monopolize flash.
Scheduling constants and buffer capacities require measured sizing and target
profile/knob definitions, not arbitrary values in this design.

## Scene Preparation And Commit

1. Resolve and validate the selected scene's indexed ranges using the leased
   package generation. Read only its required metadata into a fixed candidate
   arena. Runtime decoding keeps definitions and their borrowed spans stationary.
2. Initialize unpublished runtime state using existing package-value and retained
   machine-state semantics. Evaluate entry logic once with the existing time
   sampling contract; stage its outputs rather than publishing early.
3. Prepare the resulting presentation and audio requests. Pin all data needed to
   make that publication safe. Loading must not partially change visible state,
   consume a completion twice or start a cue before transaction admission.
4. Commit the scene/output transaction through the existing owners. Retire old
   definitions and asset views only when their consumers acknowledge completion.

On failure before commit, discard the candidate and preserve the existing scene
where the existing transaction contract permits. If owners cannot safely resume,
use explicit package recovery. Never leave half-installed catalogs or spin on a
missing asset. Initial launch failures return to the existing package-error path.

A same-scene appearance change uses a presentation transaction, not scene entry.
It must not reset machines, timers, clips or variables as a side effect of loading.

## Presentation Working Sets

For a held image, read the required frames/masks/text, compose, and retain the
display output. Source views may be released after composition if no live
consumer retains their pointers.

For autonomous animation, prepare the settled waiting program as today, but fetch
its source frames through bounded views. Frames can be composed sequentially into
the existing prepared payload; all source animation frames need not coexist in
RAM. Keep the old active payload intact until the replacement is admitted. Once
armed, LPBAM requires no periodic flash reads or CPU asset-loading wakes.

For live clips/effects, use bounded look-ahead reads and resident frame leases.
Preflight the starting data and service budget before starting the timeline.
Shared source frames should be reused rather than duplicated for every instance.
An effect that repeatedly transforms one sprite should keep that source frame
pinned for its useful lifetime instead of rereading it every tick.

Do not quietly skip authored frames, drift completion times, or add repeated
LPBAM admission attempts to conceal insufficient throughput. A frame service
failure has an explicit bounded recovery result. The compiler's simultaneous-work
checks and hardware stress tests must establish sustainable cadence.

Input handling must not synchronously walk flash tables or load whole banks.
Use compact active-scene indexes and bounded presentation preparation. Asset
miss latency and concurrent audio impact must be measured; this design does not
claim that flash reads are free or promise zero additional latency.

## Integrity And Format

Install validation must consume the entire artifact through bounded reads,
including digest/chunk checks and scene/reference validation, before committing
the installed index. Runtime may then load selected ranges from that committed
generation. Do not trust unchecked serialized indexes or weaken validation just
because a byte range is nonresident.

Existing chunk offsets are a starting point, not a promise that the existing
layout is sufficient. Determine whether current sprite/animation/string tables
support efficient indexed reads. Add a versioned compiled directory only where
needed; keep editor metadata out of the egg. Any format extension must preserve
explicit old-package compatibility and reject unsupported versions cleanly.

Scene dependency analysis includes entry flowcharts, selectors, all possible
transition visuals, live clips and completion handlers. Dependencies describe
what may be requested; they are not an instruction to preload every pixel.

## RAM Plan

Do not enlarge the full-package arrays. Audit and repurpose their lifetimes into
fixed scene backing arenas and asset/candidate scratch. Keep the two-bank
transaction guarantee; overlapping work must not alias active definitions.

Before allocating, record linker sizes, ThreadX pool reservations, stack margins,
DMA placement and simultaneous peaks for:

- Active scene plus destination preparation, with an outgoing SFX still playing.
- Old autonomous payload plus candidate payload and sprite read scratch.
- Live pet/food clips plus multiple audio voices.
- Shell pause with a resumable package and then installer retirement.
- Validation/install staging without an active game.

No claimed savings until old arrays are actually removed or reused and the linker
map confirms it. Exact arena sizes remain an implementation measurement, not a
replacement 64 KiB restriction chosen in advance.

## Implementation Order

1. Add and test generation-safe package references, fixed read requests, tagged
   completions and cancellation lifetimes. Keep existing resident exports working.
2. Decouple selected-scene decoding and retained session state from whole-package
   pointers. Establish bounded full-install validation and scene dependency/index
   access. Test active/destination lifetimes and failed replacement.
3. Replace whole-blob display candidate copies with frame/text views and bounded
   preparation. Connect both live playback and autonomous payload compilation.
4. Connect package-backed audio to the same package lifetime and arbitrate real
   concurrent reads. Existing audio-only support is reused, not rewritten.
5. Update shared export admission/capabilities only after the complete installed
   path works. Build the canonical pet normally, then verify hardware behavior,
   input latency, audio and return to STOP2 before the GUI handoff.

These are implementation increments toward one residency model, not separate
audio-only and sprite-only authoring modes. Larger machine exports remain blocked
until their entire advertised path is implemented.

## Required Evidence

- A package with non-audio content above 64 KiB, including assets in inactive
  scenes, installs and plays without RAM growing with total package bytes.
- A scene whose alternative sprite library exceeds its resident frame cache works
  through authored appearance changes; no manual page/load actions.
- Old and new scene identities cannot read each other's recycled arena contents.
- Delayed reads, stale completions, bounds/CRC errors, queue saturation and timeout
  cancellation cannot publish partial data or free in-flight destinations.
- Repeated scene changes preserve package variables and retained machine state;
  scene locals and reset behavior remain unchanged.
- Pet feeding/playing/cleaning, overlapping SFX and sprite changes preserve
  cadence, audio continuity and exactly-once completion. Include shell interruption.
- Unchanged timer checks cause no asset reads or display recompile. Autonomous
  animation remains continuous and returns to the existing STOP2 behavior.
- Compatibility tests retain the current small eggs; normal public export has no
  fixture-specific encoder bypass. Profile reports total and peak working-set
  budgets separately and does not claim unimplemented music or realtime scenes.

Native tests can prove bounds, identity and transaction handling. Only hardware
observations can establish real flash throughput, audible playback, visible
cadence, input latency and sleep/current behavior.

## Request Foundation Implemented (2026-10-03)

`ps_package_reads.h/.c` now provides a peripheral-independent request broker:

- Three structural clients: Audio, Scene and Presentation; one request slot per
  client and one executing Storage job. No payload buffers or heap allocation.
- Mount epoch plus installed generation and size identify a source. Epoch and
  request tokens fail closed at exhaustion; remounting the same installed
  generation does not make an old reference valid again.
- Storage receives a copied job with source identity, offset, length, destination
  and completion key. Bounds use subtraction to reject overflow. Outstanding
  destination ranges cannot overlap, including unconsumed completed requests.
- Queued cancellation releases immediately. In-flight cancellation records intent
  and returns BUSY; the destination remains reserved until Storage completes and
  the requester consumes or cancels the completed result. Read status and cancelled
  indication are separate, so an I/O error is not erased by cancellation.
- Mount/unmount refuse all outstanding jobs, including unconsumed completions.
  They do not establish package-wide scene/audio leases by themselves: the owner
  adapter must also retire consumers that retain data after read completion.
- C11 atomic-flag guards make a single attempt with acquire/release ordering.
  Contention returns BUSY without spinning. Owner adapters must retain pending
  completion records on BUSY and service them through bounded owner scheduling.
- Ready audio reads take priority; Scene and Presentation alternate otherwise.
  Audio throughput, starvation prevention under sustained demand, deadlines and
  owner notifications remain integration work, not proven scheduling guarantees.

Initialize broker storage once using `PS_PACKAGE_READS_INITIALIZER`. Do not copy
or reset a live broker. Output arguments are valid only on OK and remain unchanged
on refusal. Internal fields are implementation state, not a public mutation API.
The mounted transfer limit must come from the eventual target transfer budget.

Native production-code tests cover stale identities/completions, remounts,
queued/in-flight/completed cancellation, busy mount/unmount, overlapping buffers,
source bounds, client arbitration, lock contention, exhaustion and 1000 reuse
cycles. The ARM Debug build and `git diff --check` pass.

At the foundation checkpoint this module was compiled but not connected to runtime owners; the existing
audio reader is unchanged. Unreferenced code is removed by the linker. Reported
build usage remains RAM 776168 bytes, SRAM4 15480 bytes and ROM 727968 bytes.
These numbers are not the future integrated broker/asset-cache budget. No new egg,
larger export capability, real flash-read evidence or hardware test is claimed.

### Storage/Audio Adapter Increment

The current increment connects the existing single audio/verification adapter to
the broker. Storage carries an explicit completion key; clear and remount refuse
outstanding requests. ThreadX interrupt-posture guards serialize short adapter
metadata operations without masking interrupts across physical I/O.

Timed-out audio reads quarantine their decoder/window rather than freeing voice
state. Initial, prefetch and synchronous-miss paths share that lifetime rule.
Package stop also handles failed pre-playback reads without a voice. Completed
results can be consumed without an event notification. The owner receive cadence
distinguishes actual streaming from quarantined outstanding reads.

The broker and adapter native tests, extracted production audio timeout/retirement
tests, existing audio-package tests and source-lease tests pass. Hardware checks
remain pending. Existing resident package behavior and export admission are not
expanded by this increment. Scene/presentation transport, package-wide asset
leases and selected-scene decoding remain next; do not add callers to the legacy
single-client adapter until their explicit ownership/notification paths exist.

### Source Lease Foundation

The broker now supports one explicit source lease for each structural client.
Acquire checks the complete mounted source identity; a lease keeps that mount
pinned even when the client has no queued or executing read. Release refuses
queued, executing and unconsumed completed requests. Cancelling a request releases
only its destination, not the source lease. Independent clients retire separately.

Leased clients use `PS_PackageReads_SubmitLeased`; legacy Submit cannot bypass an
active client lease. Lease tokens share the broker's non-wrapping sequence, but
have a distinct C type from read completion keys. Reacquiring within the same
mount invalidates the old lease token. Failed operations leave outputs unchanged.
The lease belongs to the owning subsystem, not each sprite or scene bank: that
subsystem must retain it while any of its dependent consumers remain alive.

This is a tested primitive, not yet scene/presentation owner integration. Existing
audio uses its previous request adapter and existing package lifecycle barriers.
Do not claim scene residency, multi-client transport or larger export support from
this checkpoint. No new physical reads, polling, payload buffers or sleep changes
are introduced. The selected-scene loader and presentation working set remain to
be implemented.

Native tests cover idle gaps, independent leases, stale release/submission,
unconsumed completion, cancellation, remount identity, bounds, contention and
token exhaustion. Storage transaction and audio timeout/retirement regressions
also pass. ARM Debug builds with RAM 776384 bytes, ROM 730896 bytes and SRAM4
15480 bytes; no new hardware validation is claimed.

### Scene/Presentation Transport Increment

Reader API 4 and the RTOS owner bridge now expose the broker's Scene and
Presentation clients. Acquire atomically pins and returns the current source;
Submit/Finish/Cancel carry explicit keys rather than sharing the legacy Audio
request. The same Storage queue/executor handles all three clients. Completion
notifications use separate bits and only follow successful tagged completion.
Missing or spurious notifications cannot manufacture completion. Queue-send
failure after Storage claims a read retains the destination until retirement.

Native tests execute extracted production owner-bridge functions and the real
reader/broker against a fake flash endpoint. They cover mixed-client transfers
beyond 64 KiB, notification isolation, I/O errors, spurious/lost notifications,
queue rejection, in-flight cancellation and late completion. These prove software
routing and lifetime, not physical flash throughput or playable large packages.
Existing broker, Storage journal, audio lifetime, audio package and source-lease
regressions pass, as does the ARM Debug build: RAM 776384 bytes, ROM 730968 bytes,
SRAM4 15480 bytes. Unused loader-facing entry points remain linker-discarded until
callers exist, so these are not final integrated working-set costs.

Selected-scene decoding, bounded full-package validation, asset working-set
preparation and their package/USB quiesce integration remain next. Export remains
unchanged and no new egg or hardware test is claimed.

### Detached Selected-Scene Decoder

`PS_MachineScene_SplitGraph` is now the shared MGS1 envelope parser for resident
packages and detached scene images. It validates version, header and total sizes,
package-slot count, unique/in-range string IDs, and subtraction-bounded logic and
presentation lengths. The resident loader uses this parser without changing its
whole-container, catalog, every-scene or package-variable consistency checks.

`PS_MachineScene_LoadImage` accepts six independent immutable metadata spans:
graph, objects, controls, strings, asset records and animation records. It reuses
the existing scene decoder and verifies the declared package-slot count and entry
state. No sprite/mask pixels, audio bank or whole-package pointer are needed to
decode this image. Candidate and graph outputs are cleared on failure; active
state is untouched. Successful output borrows these spans and contains internal
self-pointers, so neither the image bytes nor decoded scene may move or be reused
before retirement.

The parent must still admit container integrity, shared catalogs/media and
cross-scene declarations before publishing an image. This API is not an install
validator and cannot make an unvalidated selection playable. The new graph parser
lives in its own small module so container validation does not acquire a runtime
scene-initialization dependency.

A native test extracts only metadata from an encoded machine package into six
separate buffers, decodes/initializes it, and checks malformed envelopes and entry
rejection. The original package contains sprite bytes that are not passed to this
decoder. Five package integrity/replacement tests, four scene semantics tests and
the presentation regression also pass. ARM Debug RAM remains 776384 bytes, ROM
is 731000 bytes and SRAM4 remains 15480 bytes. The new LoadImage entry point has
no live host caller yet and is linker-discarded; this is not a RAM-savings claim.

Next is a bounded package index/integrity reader and metadata image assembly over
the leased transport, followed by host and presentation-cache integration. No new
egg, larger export capability or hardware validation is claimed here.

### Bounded Structural Index

`ps_egg_index.h/.c` adds a V2 incremental structural parser. Begin binds one source
identity; Next requests a 64-byte header, a 40-byte table record, or a 40-byte
footer. Feed requires the exact source, offset and length. The caller must first
collect a successful, non-cancelled read and retain the package lease across the
entire operation. The parser owns no transfer buffer and performs no I/O or waits.
Callers must retire in-flight reads before discarding their buffer or restarting.

The index retains at most the existing 33 chunk records and uses under 1 KiB of
metadata in the native test. It checks header CRC, format fields, bounded chunk
ranges, duplicate IDs, overlap, reserved fields, manifest chunk type and footer
format. Table order need not match physical payload order. Failed/incomplete
indexes refuse chunk lookup and failures remain terminal until a new Begin.

Completion is deliberately named `PS_EGG_INDEX_UNVERIFIED`. The footer digest is
recorded, not verified. Chunk payload CRCs, whole-package SHA-256, zero padding,
catalogs and scene semantics remain mandatory later checks. The current HASH
wrapper still requires contiguous bytes; this increment neither changes that
driver nor bypasses existing install/launch validation. Structural lookup must
never grant publication or installation admission.

Six native tests cover an existing machine egg, the maximum table, malformed
headers/records/footer, stale source identity and explicit non-detection of
payload corruption at this stage. A synthetic 140 KiB container is indexed via
the actual leased reader/broker with a fake flash endpoint using only 344 bytes
of reads. The full 33-record table uses 1424 bytes of reads. These are structural
transport tests, not large-game playback or real flash throughput evidence.
Asset transport and detached scene-image regressions also pass. ARM Debug builds;
RAM/ROM/SRAM4 remain 776384/731000/15480 bytes because this parser has no live host
caller yet and is linker-discarded. No new egg or hardware test is claimed.

Next: bounded payload integrity and metadata image assembly, then active-host and
presentation-cache integration. Public export remains unchanged.

### Bounded Integrity Verifier

`ps_egg_integrity.h/.c` consumes a completed structural index and sequential
windows from byte zero up to, but excluding, the footer. Windows are caller-sized,
four-byte multiples capped at the existing 4096-byte reader capacity; the last
read uses the exact remaining length. No whole-package buffer, heap allocation,
physical I/O or background loop is introduced.

The verifier checks each payload CRC and all zero padding after the table,
including padding before the footer. A compact sorted list of chunk slots allows
unsorted table entries without changing IDs or retaining per-chunk CRC state.
A synchronous SHA-256 port receives the complete pre-footer byte stream and its
final digest must match the indexed footer. Input requires the exact expected
offset/length and source epoch, generation and size. Failure is terminal and
releases the hash session once. Cancellation also releases the hash session, but
does NOT retire a storage transfer or authorize reuse of its destination.

The parent retains the source lease and immutable index throughout verification.
Begin is for private idle verifier storage, never a replacement for cancelling
an existing session. The hash port acquires exclusive state on successful Begin,
retains no input pointer, and must provide bounded calls in the HASH owner. Its
Close must release/reset that reservation after success, error or cancellation.
An unsuccessful Begin owns nothing and receives no Close.

`PS_EGG_INTEGRITY_VERIFIED` means container integrity only. It does not validate
shared catalogs, scene logic or references, and grants no installation/rendering
permission. The structural index remains explicitly UNVERIFIED; callers must
retain the separate successful integrity result rather than treating lookup as
admission. Existing resident install and launch checks remain unchanged.

Seven native tests cover a container above 64 KiB, four window sizes, a full
33-entry table, unsorted offsets, payload CRC failure, every padding gap, digest
mismatch, hash failures, cancellation after partial progress and invalid/stale
feeds. Python hashlib computes the independent expected digest; the native hash
test port checks every supplied byte, its order and the final marker. This tests
the verifier protocol, not the STM32 HASH peripheral. Six structural-index tests
and the asset-transport regression also pass. ARM Debug builds with unchanged
776384/731000/15480-byte RAM/ROM/SRAM4 usage: the new API has no live caller and is
linker-discarded, so these numbers are not an integrated memory-budget result.

The local STM32 HAL exposes SHA-256 accumulation and finalization, but the
existing `PS_HW6_HASH_Sha256` wrapper is still one-shot. Next is its exclusive,
bounded streaming-session adapter, including coexistence with one-shot requests
and cleanup on failure/cancellation. Per the Storage and Installer contract,
Runtime owns HASH and Storage owns flash reads. That adapter and its scheduler
integration must precede any device claim for this verifier. Metadata assembly,
semantic admission and active-host/presentation-cache integration remain open.
No new egg, export-capability change or hardware test is claimed here.

### Hardware HASH Session Adapter

`PS_HW6_HASH_IntegrityPort` now supplies the verifier callbacks using the STM32
HAL SHA-256 accumulation/finalization APIs. Runtime owns all calls. A caller-owned,
zero-initialized session carries a non-reused token; successful Begin reserves
HASH across storage waits. Another stream or the legacy one-shot API is refused
without modifying the live accumulator. A final push retains the reservation
until Close, and further pushes are rejected. Stale tokens cannot push into or
close a later session. Token exhaustion refuses new sessions rather than wrapping.

Each streaming push is capped at the existing reader-window capacity. Nonfinal
lengths must be multiples of four; final lengths may have a short byte tail.
Aligned input is passed directly to HAL. Misaligned input uses a 64-byte local
alignment buffer; a 32-byte aligned digest buffer avoids HAL output-alignment
assumptions. Input buffers are not retained after callbacks return. The existing
hash timeout knob controls final digest waiting; no new polling loop or timeout
knob is introduced. One-shot calls share the reservation and aligned-output path.

Cancellation or failure discards the accumulator using the HASH peripheral reset
and reinitializes the existing polling handle. This does not change the clock
tree, MSP configuration or power policy. Reinitialization failure leaves the
adapter unavailable until reset rather than retrying or accepting more work.
Successful finalization needs no peripheral reset. HASH probe API 2 adds stream
token/count/bytes/status, refusal count and cleanup status; these are software
observations, not digest correctness or latency measurements.

The reservation is NOT a power lease or a cross-thread mutex. Integration must
prevent Runtime quiescence/HASH clock parking across the session, retire storage
destinations separately, and Close on all terminal paths. No new live streaming
caller exists yet; install/runtime continue through their existing one-shot path.
No extra full-package scans, gameplay asset reads or periodic work are enabled.

Host tests run the production index, verifier and HASH adapter together against
a HAL test double with Python hashlib digest/input oracles. They cover competing
requests, partial cancellation, stale tokens, final ownership, malformed pushes,
HAL busy/error/timeout, failed cleanup, one-shot recovery and aligned/misaligned
1/2/3-byte tails plus window boundaries. Seven verifier tests and two existing
resident container/scene validation regressions pass. These are control-flow and
byte-feed tests, not real HASH peripheral or timing evidence.

ARM Debug builds with RAM 776432 bytes, ROM 731856 bytes and SRAM4 15480 bytes:
48 bytes additional static RAM and 856 bytes ROM versus the preceding build.
Unused streaming entry points are still linker-discarded, so this is not the
final integrated working-set budget. Next is leased read/verifier orchestration
with owner-lifetime handling, followed by bounded metadata assembly and semantic
admission. Hardware digest and load-time measurements remain required before
enabling large-package playback. Public capability and egg output are unchanged.

### Leased Verification Job

`ps_package_verify.h/.c` connects the reader's source lease and tagged request
completion to the structural index and streaming integrity verifier. Begin takes
a caller-provided owner-lifetime guard and pins the current Scene read source.
Step advances bounded work: submit a requested window, collect one completion,
feed the appropriate parser, or transition between indexing and hashing. It has
no internal wait/poll loop, allocation or automatic retry of failed submission.
The submit callback must include Storage notification; the existing
`PS_HW6_RTOS_BeginAssetPackageRead` has the required signature and ownership rules.

The job uses one caller-supplied 64..4096-byte window, in multiples of four. The
same source lease spans indexing, the complete pre-footer integrity scan and
successful metadata continuation. VERIFIED means integrity only and retains both
the source lease and owner guard; it is not permission to publish gameplay.
Close invalidates that continuation and Step retires resources in order: hash
session, outstanding read, source lease, owner guard. CLOSED alone proves the
job/index/buffer can be reused. Begin refuses any still-live job unchanged.

A caller-clock deadline bounds the verification attempt, with unsigned tick-wrap
handling. Timeout closes the hash session but does not pretend a late flash read
has stopped writing. Cancellation retains the destination, source and owner guard
while Storage is executing. A failed guard release likewise remains DRAINING;
cleanup status is separate from the original verification result. Each subsequent
Step makes a bounded retirement attempt when the owner is scheduled by a relevant
event/deadline, not a busy retry loop. Hardware that never completes leaves the
buffer quarantined for explicit owner recovery, never unsafe reuse.

Host tests use the real job, index, verifier, reader and request broker with fake
flash and a hash oracle. Eleven cases cover a >64 KiB package, queued/in-flight
cancellation, deadline wrap, read/submit/hash failures, corrupted digest, cancelled
completion, guard acquisition/release failures and source pinning. A closed job
is also reused against a missing mount to check guard unwinding. The successful
case checks total bytes read: structural header/table/footer plus exactly one
pre-footer integrity scan. No per-chunk reread is needed for CRC verification.
Transport and hardware-adapter host regressions pass; ARM Debug builds with
unchanged RAM/ROM/SRAM4 of 776432/731856/15480 bytes because this new job is not yet
instantiated by the live host.

Runtime's existing validation-command wrapper releases its clock request when
that command returns. It must NOT launch this asynchronous job with that existing
request as an assumed persistent guard. Required hold/drop callbacks deliberately
have no default implementation: active-loader integration must retain Runtime's
clock/activity admission across returns, service cancellation before quiescence,
and avoid competing resident validation. Storage retains peripheral ownership.
No live scheduler, power policy, install admission or export limit changes here.
Next is bounded metadata image assembly over the verified pinned source, then
live Runtime scheduling/guard integration and hardware measurements.

### Selected Metadata Image Loading

`ps_machine_image_load.h/.c` assembles the six detached decoder spans into a
caller-owned arena: selected graph, objects and controls, plus shared strings,
asset records and animation records. Caller supplies the three selected table
slots from its scene catalog. The loader checks their types, unique shared
catalog chunks and the optional asset/animation pair, then preflights all sizes
against arena capacity before changing any arena byte. No sprite pixels, masks,
audio-bank bytes or unselected scene graphs enter this arena.

This is transport/assembly, not semantic admission. The parent still must validate
the manifest/target, scene-to-chunk membership, complete catalogs/media references,
audio cue count and cross-scene package declarations. The loader does not infer
scene membership from chunk order or invent a fallback selection. The existing
resident admission path remains authoritative until these bounded checks are
connected. READY means complete immutable spans, not a playable package.

The verification job now provides BeginRead/FinishRead for metadata continuation.
These require VERIFIED, keep one tagged outstanding read, and reject stale keys.
The image loader borrows that parent exclusively; callers may not run another
continuation consumer concurrently. Reads go directly into the private arena,
capped at the verified job's existing window capacity. Output View is unavailable
until all spans finish and is cleared on refusal. Keep the parent, arena and
decoded scene stationary through retirement; decoded self-pointers must not move.

Close, read failure or timeout invalidates output and closes the parent. Parent
retirement owns any executing metadata read, so neither arena nor source/owner
guard is released early. An external parent close is also detected. Drive Step
on owner events/deadlines until CLOSED before reuse; no polling/wait loop or
dynamic memory is added. An undersized arena or invalid initial slot plan refuses
Begin without writing the arena or consuming the parent's verified lease.

Eight host scenarios use a real two-scene encoded machine package and the actual
index/verifier/reader/broker/image-loader/decoder chain with fake flash and a hash
oracle. Either scene loads and decodes independently; read-range and byte-count
assertions exclude media payloads and unselected metadata during image loading.
Tests also cover undersized capacity, wrong chunk type, stale completion token,
late cancellation, failed reads, timeout and external parent closure. The earlier
verification-retirement and detached-decoder regressions pass. ARM Debug builds;
RAM/ROM/SRAM4 remain 776432/731856/15480 bytes because the new loader is not yet a
live host caller. Test arenas are host-only, not a firmware RAM allocation.

Next: bounded manifest/catalog/reference admission, followed by active Runtime
scheduling and power-guard integration. No new egg, increased public export limit,
hardware validation or loading-performance claim accompanies this increment.

### Detached Core Catalog Admission

`ps_egg_catalog.h/.c` identifies the unique manifest, string table and scene table
from a VERIFIED, held package source. Its parser accepts those three exact chunk
spans independently rather than a whole-package pointer. The caller reads them
through the retained parent; the parser allocates no buffers or peripheral work.
The existing resident loader remains unchanged.

Checks match the resident machine path for this scope: STR1 framing, the existing
256-string ceiling, bounded offsets, nonempty strictly sorted UTF-8 strings;
MAN1 framing and string references, target profile, package-ID FNV identity,
scene count and reserved flags; SCN2 framing, machine execution model, names,
typed graph/object/control references, unique per-scene references and a resolved
manifest entry scene. Sprite/animation and audio chunk groups must each be absent
or complete single groups. Unexpected legacy scene chunk types/counts are refused.
All span lengths must match their indexed chunks. Failed validation clears the
entire output catalog; successful output copies indices and source identity, not
borrowed metadata pointers.

`PS_MachineImageLoad_BeginCatalog` selects from this immutable catalog, using scene
ID zero for the manifest entry. It rejects stale epoch/generation/size and invalid
scene IDs before image loading. The lower-level explicit-slot entry remains for
callers that already validate their own selection. Neither entry permits treating
the core catalog as full package admission: sprite/mask/animation/audio records,
graph content and shared variable declarations still need their own checks.

Five differential host tests reseal deliberately malformed packages so container
CRC/SHA checks do not mask core semantic failures. The detached checks and the
resident machine visitor agree on tested framing, string encoding/order, identity,
target, scene references, duplicate/incomplete groups and reordered core table
records. The image-loader end-to-end regression now uses validated default/explicit
scene selections and tests stale-source rejection. ARM Debug builds and diff
checks pass. RAM/ROM/SRAM4 remain 776432/731856/15480 bytes; these APIs still have no
live host caller and are linker-discarded. No hardware admission or performance
result is implied.

Next: detached sprite/animation and audio catalog contents and payload-reference
validation, then complete all-scene semantic admission and active-loader/owner
integration. No new package export capability or egg is enabled in this step.

### Detached Media Metadata Validation

`ps_egg_media_metadata.h/.c` validates AST1/ANI1 and AUD1/ACU1 metadata
independently of the media banks. The caller supplies exact indexed metadata
spans and only the 16-byte SPB1/ADB1 headers, read through the verified parent.
The core catalog must remain immutable and match that parent's source epoch,
generation and size. Missing groups require empty spans. Validation performs no
I/O or allocation, returns copied counts/source only, and clears output on any
failure. It adds no static working buffers or live owner calls.

Sprite checks cover framing, string references and unique frame names, dimensions,
stride, flags, pixel/mask sizes and bank ranges. Animation checks cover unique
names, frame/duration references, loop modes, duration limits and clip extents.
Audio checks cover format/profile, counts, names, sample/duration/block metadata,
aligned nonoverlapping bank ranges and cue references/priority/volume. These
mirror the existing resident loader's metadata rules; the resident path is not
changed and no additional author-facing restrictions are introduced.

Success is explicitly **metadata-only**, not asset admission. Sprite row-padding
bits, individual audio-asset CRCs and ADPCM block contents still need bounded
payload validation. A valid whole-bank CRC/SHA does not establish those semantic
properties. Do not expose the resulting counts as permission to render/play.

Seven host tests compare the detached parser with the resident machine visitor,
using real encoded sprite/animation/audio catalogs and resealed malformed
containers. Cases include absent audio, isolated absent-group handling, malformed
headers/records, duplicate names, invalid ranges/overlaps, clip references and
extents, source mismatch, truncated/null spans and cleared failure output. Only
metadata and bank headers are copied into the detached parser's input buffers.
Explicit payload-boundary tests show that invalid sprite padding, audio CRC or
ADPCM step index can pass metadata checks but fail full resident validation.
Core-catalog and image-loader regressions also pass, as does the ARM Debug build.

RAM/ROM/SRAM4 remain 776432/731856/15480 bytes because the new APIs still have no
live caller and are linker-discarded. This is not an integrated memory or timing
measurement. Next: bounded media payload validation, then complete all-scene
semantic admission and active-loader/owner integration. Public export limits and
the installed fixture remain unchanged; no hardware validation is claimed.

### Bounded Media Payload Validation

`ps_egg_media_verify.h/.c` continues admission through the existing verified
package parent. Begin checks the detached media metadata before borrowing the
parent; refusal leaves its lease and guard alone. The job copies span descriptors
and counts, not catalogs or banks. Those metadata bytes must remain immutable and
disjoint from the parent's existing read window throughout the operation.

Step selects one range, submits one tagged read, or consumes one completed window.
It does not perform physical flash I/O, allocate memory, poll, or add a timer.
Runtime must drive it on owner turns/events and deadlines. Reads use the parent's
buffer/capacity and existing Storage transport. Partial-width sprite pixel/mask
planes are checked for zero row-padding bits; byte-aligned frames require no
additional reads after container integrity verification. Shared planes are legal
and can be read more than once; no deduplication cache is allocated.

Every audio asset is checked against its individual CRC and ADPCM block format.
A six-byte partial header plus scalar state handles headers and encoded samples
split across windows. Checks include step-index/reserved fields, block sample
limits, full nonfinal blocks, final nibble padding, exact consumed bytes, block
count and decoded sample count. One-sample final blocks are valid. No PCM decode
or full compressed-asset buffer is required.

READY retains the verified parent for later admission work and exposes copied
media counts/source identity. It is **not** graph/cross-scene validation or full
package/playback admission. Result refuses access before READY or after parent
closure/source mismatch. The parent and all continuation consumers remain
serialized. Close, payload/read failure, timeout or external parent closure
invalidates the result and drains through the parent. A running Storage read
retains its destination, source lease and owner guard until completion. Failed
guard release stays quarantined; timeout never forces reuse. CLOSED clears the
borrowed spans/counts. The caller must not recycle any destination before CLOSED.

Six new host tests cover multiple scenarios with the real index, integrity,
reader/broker, parent and media jobs, fake flash and a SHA input/digest oracle.
The existing resident visitor independently accepts/rejects the same resealed
packages. A package over 64 KiB passes with 64/68/132/256/4096-byte windows. Read
range/byte-count assertions prove payload work and omission of unnecessary
byte-aligned sprite reads; split-header assertions prove boundary handling.
Tests cover valid/tampered independent and shared masks, row padding, asset CRC,
ADPCM headers/tails/truncation/extra bytes/sample totals, one-sample and partial
final blocks, metadata refusal, stale keys/source, queued/executing cancellation,
I/O/submission failure, wrapped-tick timeout, external parent closure and failed
guard release. No assertion equates a scheduled thread with completed I/O.

All 15 focused tests across media payload, media metadata, parent verification
and selected-scene loading pass; ARM Debug and diff checks pass. RAM/ROM/SRAM4
remain 776432/731856/15480 bytes: these APIs are still linker-discarded without a
live caller, not evidence of the eventual integrated RAM budget or speed.
Next: all-scene semantic admission and active Runtime/owner integration. No
public export limit, installed egg, sleep policy or hardware behavior changes.

### All-Scene Semantic Validation

`ps_machine_package_verify.h/.c` consumes READY media validation plus the immutable
core catalog from the same verified source. It reuses one caller-owned metadata
arena, one decoded scene and one small cross-scene workspace. No scene bank is
activated, no effect is dispatched, and no active runtime/catalog is published.
Begin refuses an unverified media witness, stale catalog, outstanding parent read
or inadequate first-image capacity without consuming the parent's resources.

Scenes are loaded in table order through `ps_machine_image_load`, then decoded
with the existing scene/graph/object/presentation validators. MGS1 package count
and declared primary entry state must agree with the decoded scene. Shared
`PS_MachinePackage_CheckDecoded` now serves both resident and detached paths:
package slot count, string identity, type, initial value and bounds must agree
between scenes. Variable writer ownership remains scene-local, and scene-local
values may differ. All scene-exit targets must exist in the completed scene mask.
Invalid unselected scenes reject the package too.

After each check, decoded self-pointers are cleared before the image arena can be
reused. `PS_MachineImageLoad_ReleaseImage` discards a completed READY image while
retaining the parent lease/guard; it refuses loading or outstanding-read states.
Only copied package declarations and scene/exit masks survive between checks.
READY exposes counts/source identity, not decoded scene pointers, and clears the
scratch scene/workspace/used arena. A selected image must subsequently be loaded
and admitted for presentation before activation. This is semantic validation,
not installation or display readiness.

One caller-tick budget covers the entire pass, including all scene reads/checks;
it is not renewed per scene. Each Step does one image-loader turn or one bounded
scene decode/check. Failure, timeout, cancellation or external parent closure
invalidates output and drains through the parent before clearing/reusing any
Storage destination. A larger later scene that does not fit rejects without
overrunning the arena. Parent lease/guard remain held after success for the next
admission phase; Close/Step retires them. No polling or background timer is added.

This version rereads shared strings/asset/animation metadata for each scene using
the existing selected-image reader. It does not reread sprite/audio banks during
the all-scene pass or retain every scene's bytes. Actual load latency, metadata
read reuse and final arena placement still require Runtime integration and
measurement; this is not a claim of minimal I/O or a completed RAM budget.

Six new host tests exercise two/eight-scene packages through real container,
media, reader/broker and scene-validation jobs with fake flash and a SHA oracle.
Resealed semantic mutations are compared with resident package decoding. Cases
cover malformed unselected graphs/objects/controls, entry mismatch, package slot
identity/type/initial/bounds, missing exit targets, cue/input errors, legal writer
differences and local values, first/later arena capacity, stale identity/keys,
queued/executing cancellation (including scene two), read/submission failure,
wrapped-clock/whole-pass deadlines, and external parent closure. Read assertions
prove exact metadata work, scratch canaries remain intact, and the active loader
context remains unchanged. Sixteen focused tests including media/image and
resident replacement/audio regressions pass.

ARM Debug builds with two unused-static-function warnings in unchanged owner
code. RAM/SRAM4 remain 776432/15480 bytes; ROM is 731992 bytes (+136 for the shared
resident checker). The detached orchestrator still has no live caller or static
working arena, so these totals are not the integrated loader memory budget.
Next: active Runtime/owner integration and bounded working-memory placement.
Public export limits, the installed fixture and hardware validation are unchanged.

### Measured Working Set And Live Integration Boundary

Audit at `2fe9750` with the pending canonical pet source. Reproduce without
modifying the project, exporting an installable egg, or rebuilding firmware:

```powershell
python tools/authoring/measure_package_working_set.py --project examples/authoring/virtual_pet.peepproj
```

The tool uses the private shared encoder only for measurement, then the existing
independent package parser. Public export checks are unchanged. It compiles a
measurement-only object using the configured ARM build's definitions, include
paths and ABI flags; it never links that object into firmware. Current header
sizes and existing ELF allocations are reported separately, including an ELF
hash. Do not substitute desktop `sizeof` results for the ARM sizes.

| Current pet bytes | Count |
|---|---:|
| Complete package | 92,492 |
| Sprite bank, including header | 24,304 |
| Audio bank, including header/padding | 61,980 |
| Core manifest/string/scene-table input | 1,147 |
| Shared strings/assets/animation metadata in a selected image | 2,167 |
| Pet-private graph/object/control metadata | 3,215 |
| Complete selected metadata image | 5,382 |
| Media verifier's separate metadata and bank headers | 1,292 |
| Peak metadata bytes for current all-scene validation | 6,674 |

Measurement-only encoded content SHA-256:
`f126bdc9554c27fa0f2afd514f2c93d6eb1682ed271b802719f899dd4012e69a`.
No artifact was installed or advertised as export-ready. Metadata peak reuses
core input bytes after catalog validation, but keeps media metadata separate
from the scene image, as the current validators require. It excludes alignment,
control structs, decoded definitions and the read window. For multiple scenes,
validation uses the largest image, not their sum; image reads still include each
scene's shared metadata. Two simultaneously live scene images must both count
their shared spans until a separate shared-metadata lifetime is implemented.

| Current ARM type/storage | Bytes |
|---|---:|
| Parent verification job | 1,040 |
| Core catalog | 116 |
| Media verifier | 164 |
| All-scene verifier (includes image-loader job) | 176 |
| Combined validation control, including HASH session/alignment | 1,504 |
| Existing maximum read window | 4,096 |
| One decoded machine scene | 6,760 |
| One machine runtime | 2,928 |
| Cross-scene workspace | 588 |
| Retention record | 148 |

Allocating every validation component separately for this pet would require
19,622 bytes before arena alignment and any new acquisition/owner controller.
The current build has only 10,000 main-RAM bytes unallocated (776,432/786,432
allocated). This is not a reason to reduce TraceX or enlarge package arrays:
the stopped machine host already contains decoded scenes and cross-scene
workspaces. Reusing one saves a duplicate 7,348-byte allocation. The 1,504-byte
control and 4,096-byte window need not be separate new globals either; they can
occupy a properly aligned, exclusively reserved existing scratch region.
These are reuse opportunities, not savings already achieved.

The existing linked allocations are:

| Allocation | Bytes | Present lifetime / constraint |
|---|---:|---|
| `s_ps_package_source_staged` | 65,536 | Active package borrowers; cannot overwrite while leased |
| `ps_package_candidate_buffer` | 65,536 | Storage install candidate; remains borrowed during Runtime validation |
| `ps_candidate_owned_bytes` | 65,536 | Display-private candidate copy; can outlive Runtime's wait |
| Machine `s_host` | 43,936 | Already includes two stationary definition/runtime banks and session state |
| Audio source windows | 40,960 | Voice-owned; do not lend to admission while audio can run |
| Candidate display workspace | 27,928 | Display-owned preparation; separate from candidate source bytes |
| TraceX | 131,072 | Leave unchanged for integration diagnostics |
| Field-journal export | 32,768 | Leave unchanged; not an implicit spare arena |
| ThreadX byte pool | 32,768 | Existing deterministic stacks/queues; not generic loader scratch |

**Important scheduling boundary:** the current Storage install flow calls
`PS_HW6_RTOS_ValidatePackage`, which posts Runtime work and blocks Storage waiting
for its acknowledgement. That is valid for the current resident input. It
cannot wrap the new flash-reading verifier: Runtime would request reads from
the very Storage owner waiting for Runtime. A timeout would not make that safe.
This is an integration constraint, not evidence of an existing resident-path bug.

The next firmware increment must therefore establish a nonblocking admission
transaction before attaching the validators:

1. Storage reserves the source and scratch, submits validation, and returns to
   its owner loop so bounded tagged reads can execute. Candidate source identity
   must be explicit; do not mistake the currently installed reader mount for a
   pending replacement that has not been committed.
2. Runtime borrows stopped-host validation storage and a fixed scratch view,
   holds its activity/clock reservation across yields, and advances on owner
   messages/deadlines. The current resident validator's return/release behavior
   must not drop the reservation while a detached job is still live.
3. Completion returns a tagged result to Storage. Cancellation, read failure,
   timeout, mode change and installer abandonment all retire outstanding reads
   before scratch reuse or owner-quiescence acknowledgement. A timed-out caller
   does not own the right to recycle the destination.
4. Only after this lifecycle is established can existing package-byte regions
   serve stationary active/destination scene backing. Keep Display's private
   bytes intact until bounded frame-view admission replaces its whole-blob
   borrowing contract. Shell pause retains the package; it does not free these
   arenas. Old and new scene storage must not overlap during replacement.

The memory result supports this direction: the pet's immutable metadata is small;
its sprite/audio banks should stay in flash. It does not establish a universal
5,382-byte scene budget, a permanent 64 KiB metadata ceiling, a sprite cache size,
or sustainable flash-to-frame latency. Those require profile-wide sizing and
integrated measurement. No active-loader or owner behavior is changed by this
audit, and no new RAM is allocated in the firmware. Six focused audit tests pass,
including target-ABI measurement, multiple-scene peak accounting, separate audio
bank accounting and rejection of corrupted input.

### Tokenized Admission Handoff In The Resident Path

`ps_package_admission.h/.c` now supplies the short, serialized request lifecycle
used by the live resident validator. It borrows the existing immutable candidate
bytes, not a new package buffer. Storage-facing `BeginPackageValidation`,
`TakePackageValidation`, `AbandonPackageValidation` and
`PackageValidationRetired` do not wait. The legacy `ValidatePackage` entry point
uses those APIs and retains its single bounded wait for current resident callers.
It must not wrap future flash-reading validation.

Requests carry a monotonic nonzero token in the existing Runtime command
message. Runtime must claim that exact token before touching bytes or requesting
clocks. Queued cancellation retires immediately; the old queued message cannot
claim a replacement request. Running cancellation only abandons the result:
the input reservation remains until Runtime acknowledges retirement. A completed
result also retains the reservation until collected or abandoned. Queue-send
failure owns no bytes. Token exhaustion refuses rather than wrapping.

The existing owner-ack budget covers queue residence and execution, using
wrap-safe caller ticks. An expired queued request never lends bytes to Runtime.
A late successful decode is not reported as a timely success. An ACK is only a
wake hint: the legacy wrapper collects the tagged result even when its flag wait
reports timeout, then abandons if no result is ready. Late completion after an
abandoned running request retires automatically. `Retired(token)` answers for
that request even if a newer request is already active.

The Runtime worker completes only after its clock-release request succeeds.
Uncertain release leaves the reservation quarantined, with no forced free or
automatic retry on caller timeout. Existing workflow/STOP2/candidate exclusion
checks use the shared lifecycle's busy state; queued, running and uncollected
results all remain busy. No new thread, queue, polling loop, peripheral access,
clock policy or large allocation is introduced. The helper state machine itself
performs no I/O; the RTOS adapter serializes only its short operations.

Tests execute the pure lifecycle and production bridge/worker functions with
simulated owner outcomes: stale requests/completions, failed notification,
queued/running abandonment, late/lost-ACK collection, wrapped-tick expiry,
unconsumed results, token exhaustion, mode refusal, failed clock acquisition,
and release quarantine. Candidate tests still run real resident decoding and
private Display preparation. These are host tests, not proof of physical flash
reads, pixels, timing or current. Two broader battery harness tests still fail
to compile due to missing boot/calendar/audio stubs; both identical failures
were reproduced against pre-change HEAD source. They are not counted as passing.

ARM Debug builds: RAM 776,464 bytes (+32), ROM 733,416 bytes (+1,424), SRAM4
15,480 bytes (unchanged). No egg change or hardware validation is claimed.

Remaining boundary: Storage install/scan callers still use the resident bounded-
wait wrapper. This increment establishes the live tokenized handoff but does not
yet make those workflows asynchronous, map a candidate flash source, or lend
mutable scratch to detached validation. Next migrate Storage's workflow into
submit/owner-loop/collect phases, then attach the flash-backed jobs and their
explicit guard/read-retirement lifecycle. Public package export limits remain
unchanged.

### Staged Installer Owner-Loop Continuation

The staged-package install path now separates
`PS_HW6_OwnerStateMachines_PreparePackageInstallStub` (load the immutable
candidate) from `FinishPackageInstallStub` (commit only an accepted candidate,
then park Storage). The Storage RTOS adapter submits tagged Runtime validation
and returns to its queue loop. It retains its flash-clock reservation and the
existing candidate buffer until the result is collected or abandonment has
retired. The normal installer-complete/UI result is not sent at submission.

`PS_HW6_RTOS_ServiceStoragePackageInstall` runs from the existing owner loop;
there is no new timer, thread, allocation, or tight polling loop. Collection may
wait until the next existing Storage message or heartbeat. A completed, timely
validation can be collected even after the caller deadline; an unfinished
request at that deadline is abandoned. Running abandonment does not authorize
reuse. Mode/power-overlay changes or loss of the originating workflow cancel
the transaction rather than committing a stale result. The original workflow
sequence controls its terminal notification.

The continuation stays busy through persistence and clock release. A failed
release leaves `ps_storage_install.active=2` quarantined, rather than retrying
or announcing success. `active=1` means the transaction is in progress; token,
start tick, abandoned flag and workflow sequence remain debugger-visible.
These fields are implementation diagnostics, not a new public API.

While reserved, duplicate/conflicting Storage commands cannot replace the
candidate, remount storage, start another install, or release its clocks.
Debug request flags remain pending. Journal work follows its existing deferred
path. Installed-source window requests complete with BUSY and no I/O: that
reader must not be mistaken for the future candidate-source reader. Quiescence
requests abandon validation but receive no success ACK while ownership remains
uncertain; their existing bounded barrier may report failure. No fabricated
quiescence, forced buffer release, or late untagged success ACK is introduced.

Host tests execute the production preparation/commit split and Storage
continuation with the real admission lifecycle and simulated owner outcomes.
They cover successful installation, rejection without writes, duplicate start,
queued/running expiry, cancellation, lost-wake collection, stale workflow,
preparation/submission/persistence failure, and clock-release quarantine.
Installed-reader coverage verifies a tagged BUSY result without physical reads.
These tests do not establish flash timing, hardware installation, or power use.

This increment migrates staged installation only. Staging **scan validation**
and the **embedded GDB installer** still use the resident bounded-wait wrapper.
They must be migrated before either can run a validator that requests Storage
reads. Candidate-source identity, detached flash-reading jobs, and mutable
scratch lending remain future integration work. Public limits and egg bytes
are unchanged. Do not route candidate reads through the installed-source
window API as a shortcut.

Verification: 16 focused host tests pass, including candidate/replacement,
audio, read transport and battery clock-handoff regressions. ARM Debug builds
with RAM 776,488 bytes (+24), ROM 734,280 bytes (+864), and SRAM4 15,480 bytes
(unchanged). No hardware installation or current measurement was performed.

### Scan And Embedded Installer Continuations

Staging scan and embedded SWD installation now share the staged installer's
owner-loop continuation. One operation-kind field selects scan, staged install,
or embedded install; there is still one reservation and no new byte buffer.
Submit/collection/cancellation/retirement use the same tagged admission APIs.
No Storage owner path calls the legacy resident bounded-wait validation wrapper.
That wrapper remains available for compatibility, not for flash-reading jobs.

Scan preparation closes FileX/LevelX and returns the loaded candidate without
claiming semantic acceptance. `package_candidate_pending` remains zero and
`package_validate_status` is BUSY while validation is outstanding. Empty scans
park and complete without a Runtime request. Candidate acceptance is published
only after successful tagged validation and parking; failed clock release also
suppresses acceptance. Scan may run from shell without entering INSTALLER;
changing its Runtime class while pending cancels it. Installation still requires
INSTALLER, not merely whichever class happened to exist at submission.

Embedded installation retains its stopped-machine/owner retirement check before
displaying INSTALLING or borrowing bytes. Its active flags and NOT_RUN status
remain visible across the validation wait. Only after successful validation,
persistence, parking and clock cleanup may its completion path request installer
completion, report success, or schedule the waiting package replacement.
Submission alone does none of those. Embedded admission and the normal UI
workflow mutually exclude one another even during the initial stop-game handoff.

All three paths reject duplicates, retain running abandoned requests, and fail
closed on uncertain release. A retired result from a lost UI workflow does not
send terminal notifications into its replacement workflow. Existing owner-loop
cadence provides collection; no timer, thread or polling loop is added. Flash
writes and peripheral accesses remain Storage-owned. Runtime validation is still
resident and the installed-source reader still rejects reads during admission;
this is not yet flash-backed candidate verification.

Host coverage now executes the production scan scaffold, all prepare/finish
pairs, shared continuation, and embedded stop-game handoff. It covers empty,
malformed-envelope, failed-load, accepted/rejected scan candidates; delayed
collection, timeout and cancellation; stopped-owner refusal; failed submission,
write, park and release; duplicate requests and stale workflow results. These
simulated checks are not hardware installation, timing, pixels or current proof.

Verification: 16 focused host tests pass. ARM Debug builds with RAM 776,496 bytes
(+8), ROM 734,960 bytes (+680), and SRAM4 15,480 bytes (unchanged). No egg rebuild
or hardware flashing was performed; the current public package limit is unchanged.

### Explicit Verification Source Port

The detached verifier now requires source-bound acquire, submit, finish, cancel
and release callbacks. Previously only submission was injectable; acquisition
and retirement addressed the installed-package reader directly. Every callback
now receives the same stable port context. There is no implicit installed-source
fallback, and an incomplete port is rejected before acquiring the owner guard.

Broker epochs and tokens identify requests within a broker, not globally. The
port binding supplies that namespace; its context and source must remain stable
until CLOSED. Acquisition pins one identity atomically. Continuation reads and
timeout/cancellation cleanup use that same binding. A running cancelled read
still quarantines its destination, lease and guard until completion retires.

Host coverage verifies an independent candidate broker while the installed
reader is unavailable, including a second broker with identical numeric keys.
The second broker's outstanding request remains untouched by candidate
verification, continuation reads and cancellation. Existing installed-source
fixtures explicitly supply their adapter. These are simulated I/O tests, not
hardware candidate reads.

This is the source-interface prerequisite, not a live candidate transport.
Storage still loads resident candidates; staged FileX and embedded bounded-read
adapters, candidate identity/lifetime wiring and detached validator integration
remain to be connected. No package limit or public capability changes here.

Verification: 20 focused host tests pass. ARM Debug builds with RAM 776,496
bytes and SRAM4 15,480 bytes unchanged; ROM is 735,088 bytes. No hardware flash
or egg rebuild was performed.

### Candidate Window Service

`ps_package_candidate` now supplies the explicit verifier source callbacks
using a separate instance of the existing bounded read broker. Storage binds
either immutable embedded bytes or a staged-source read callback, then publishes
an immutable binding containing the candidate instance and exact source identity.
Stale bindings cannot acquire a replacement source. Binding and clearing refuse
outstanding leases, reads, unconsumed completions and pending completion
publication. This introduces no second request queue or whole-package buffer.

One Storage service call performs at most one window read. Embedded reads copy
only the requested window; staged reads call the supplied synchronous backend.
That backend must finish all destination writes before returning, and OK means
the complete requested window was read. The maximum window cannot exceed the
existing target-profile package window budget. Backend lifetime, power/clock
reservations and read-only staging exclusion belong to the caller.

Submission notifies Storage but does not itself prove any bytes were read.
Failed notification retires a queued/completed request when possible; if it
races an executing read, submission returns the live key for normal retirement.
Physical completion and publication are separate: broker contention preserves
the saved result for a later owner turn without repeating the physical read.
Service status describes publication; Finish returns the separate I/O result.
No retry loop, new timer, allocation or peripheral access by Runtime is added.

Host tests exercise the production service for embedded and simulated staged
reads, bounds and stale identities, notification failure races, read errors,
cancellation during I/O, delayed completion publication, and full container
verification through both candidate adapters with the installed reader absent.

This service is not yet called by live admission. In particular, the staged
callback is not a FileX implementation: a read-only FileX session and its
exclusive lifetime still need wiring before resident loading can be replaced.
FileX remains installation transport only, never gameplay/audio storage. The
existing live FileX-close-before-resident-validation contract is unchanged.

Verification: 21 focused host tests and ARM Debug build pass. RAM 776,496 bytes,
ROM 735,088 bytes and SRAM4 15,480 bytes are unchanged because the service has
no live instance/caller yet. These are host checks, not hardware installation
or current measurements. No egg, public capability or package limit changed.

### Read-Only Staged Candidate Session

The FileX transport now has candidate open/read/close APIs sharing the existing
resident loader's bounded selection and envelope checks. Open reads the existing
64-byte header probe, not a package-sized allocation, and retains the selected
read-only file. Reads use FileX seek/read so fragmentation is handled by FileX,
not a guessed contiguous raw-flash address. Each request is bounded by the
existing target-profile window and checks both API status and exact byte count.

The session handle contains a nonwrapping epoch and the selected size. Stale
handles cannot read or close a replacement. A candidate session, including a
quarantined failed close, excludes all competing shared-context entry points:
MSC open/close/read/write, format, smoke, scan, envelope validation and resident
load. No extra FileX/LevelX object or cache was introduced.

Storage must first retire the candidate broker, then close the backend. Cleanup
closes file, media and LevelX in that order, stopping on the first failure with
its handles and exclusion retained. Subsequent operations cannot retry or reset
those handles; reset is required. Open failures normally unwind the resources
actually acquired, but also quarantine if cleanup fails. The owner must retain
its flash/clock reservation if the session remains held.

Tests execute the production session functions against simulated FileX calls:
27 session scenarios and 17 resident-loader regressions. They cover selection,
size/envelope checks, acquisition failures, window bounds, short reads, stale
handles, each close failure, epoch exhaustion and existing MSC exclusion.
The production candidate broker also reads through the production FileX callback
at an offset beyond 64 KiB. Submission does no file I/O; Storage servicing reads
one window, then the test retires the broker before closing the file.

Live admission still uses resident loading; this checkpoint does not connect
the new session or remove the 64 KiB package limit. No hardware flash or egg
rebuild was performed. The next integration must bind this backend and retain
the session across detached validation and source consumption before closing it.

Verification: 23 focused host tests pass. ARM Debug builds with RAM 776,520 bytes
(+24), ROM 735,752 bytes (+664), and SRAM4 15,480 bytes unchanged. Simulated file
operations do not establish hardware media timing, installation or current draw.

### Bounded Machine Candidate Coordinator

The previous detached component tests supplied catalog/media metadata by copying
from their resident fixture. `ps_machine_candidate_verify` removes that missing
production step: it acquires one explicit source port, verifies the container,
plans and reads core metadata through bounded parent reads, validates the core
catalog, then reuses the metadata arena for media catalogs and bank headers.
Those spans remain immutable during media payload and all-scene verification.
Only fixed bank headers are retained, not sprite/audio payload banks.

The coordinator has no resident package pointer. Caller-owned storage consists
of the stationary coordinator, bounded read window, metadata arena, reusable
scene-metadata arena, decoded scene and cross-scene workspace. These must be
mutually disjoint and separate from active runtime/source bytes. No new global
instance, heap allocation or package-sized array is introduced. The metadata
planner refuses insufficient capacity before submitting an out-of-range read.

One unsigned-tick budget covers every validation phase. Children receive only
the remaining budget. Read submission, completion and metadata checking happen
on separate bounded turns; no physical I/O is performed by the coordinator.
A completed backend BUSY result is an error, not an automatic read retry.
Cancellation retains all borrowed storage until outstanding reads and guards
retire. A failed Begin may itself remain DRAINING if guard release is blocked;
its original failure is preserved until CLOSED, rather than replaced by the
temporary cleanup BUSY status.

READY exposes a source-bound semantic summary, not decoded pointers or display
readiness. It retains the parent source lease/guard for the integrating owner.
Result becomes unavailable if the parent closes. Close drains children before
clearing borrowed metadata; only CLOSED permits candidate/backend retirement.

Host tests now execute the whole coordinator through the production candidate
broker and simulated Storage reads. They cover one/two/eight-scene packages,
absent audio, corrupt core/media metadata, invalid unselected scenes and shared
variable declarations, arena bounds, clock wrap, and queued/executing
cancellation, I/O failure, notification failure and timeout in each read phase.
They verify unchanged active runtime context and guarded scratch boundaries.
The former direct metadata-copy test remains an independent component test.

The live Runtime/Storage admission handoff is still resident. It still needs a
reserved workspace, owner-turn driving of this coordinator, display admission,
and ordered broker/FileX cleanup. Do not remove resident reservations, advertise
larger packages or interpret semantic READY as complete installer acceptance.
No hardware flash or egg rebuild was performed.

Verification: 28 focused host tests pass. ARM Debug builds with RAM 776,520 bytes,
ROM 735,752 bytes and SRAM4 15,480 bytes unchanged: the coordinator has no live
instance/caller yet. These checks are not hardware installation or power proof.

### Shared Candidate Workspace Reservation

The former Storage candidate byte array is replaced by one fixed union of the
same capacity. Its resident view remains the live staged scan/install source.
Its verification view holds the stationary coordinator, decoded scene,
cross-scene workspace and target-profile read window. Remaining bytes are two
contiguous metadata arenas, not a heap: the caller reserves a catalog budget
rounded to four bytes and all remaining space belongs to scene metadata.
Compile-time checks prevent the union from growing beyond the replaced buffer.
No source, active runtime bank or late Display-owned copy is overlaid.

Storage acquires/releases tokenized reservations. Live staged loading acquires
before any FileX read and retains its bytes through validation and persistent
programming. Load failure releases the unused reservation. Finish refuses a
missing or mismatched resident loan; Runtime admission retirement still has to
precede Finish. Scan acceptance needs no resident bytes after Finish because
installation reloads the candidate. Tokens never wrap.

The detached view is zero-initialized only when acquired from FREE. A failed
acquire leaves payload untouched. READY, all active phases and DRAINING refuse
release, as do pending parent reads, leases or guards even if phase is CLOSED.
After release the view is invalid; stale tokens cannot release a replacement.
All reservation operations are Storage-serialized, not cross-thread allocators.

Host coordinator tests now use this production reservation for the full
verification pass. They exercise small and device-size windows, mutually
exclusive loans, alignment/capacity/overflow, token exhaustion, stale release,
READY retention, failed Begin cleanup, cancellation during an executing read,
and reuse as resident bytes only after CLOSED. Storage tests execute the actual
load and finish functions, including load failure, validation rejection,
program/park failure and refusal to load over verification scratch.

This checkpoint deliberately stops before live detached owner-loop wiring.
The embedded source is the first safe integration point because its bytes are
in internal flash rather than in this scratch. Staged detached validation must
use the retained FileX session instead of loading source bytes into the same
memory. Display admission and ordered transport/backend retirement remain
required before the resident validation bridge or public size limit can change.

Verification: 30 focused host tests pass. ARM Debug builds with RAM 776,544 bytes
(+24, leaving 9,888 bytes), ROM 736,384
bytes (+632), and SRAM4 15,480 bytes unchanged. No hardware flash or egg rebuild
was performed. These tests do not prove hardware timing or current consumption.

### Embedded Candidate Owner Continuation

Embedded machine installation now uses the production candidate broker and
detached coordinator in the live owner loops. Storage reserves the existing
candidate workspace and binds the immutable internal-flash source before
submitting tagged admission. Runtime claims that admission and retains the
already granted transaction clock across bounded coordinator turns. The
coordinator borrows that clock reservation; its source/guard closure precedes
final preflight, but the outer transaction retains the clock until all work ends.

Ready work advances on existing owner turns. Candidate submission notifies
Storage, which serves one bounded read; completion notifies Runtime. Due flags
survive queue-send failure. A failed submit notification still obeys broker
cancellation/retirement, including a race with an executing read. Pending reads
do not self-reschedule Runtime, and contended broker publication retries only
on a later owner turn, without repeating physical work or adding a polling timer.
No new thread or large byte buffer is allocated.

Runtime rejects competing commands while validation owns its clock/scratch.
Quiescence requests cancel without acknowledging that the owner is already
quiescent. Abandonment, the original admission deadline, power overlay or leaving
installer mode also cancel. A running read retains its destination through
completion. Runtime acknowledges admission completion only after coordinator
closure and successful final clock release. A failed release is quarantined,
without a hidden clock retry. Storage then retires the broker before releasing
scratch and continuing installation/cleanup. A queued request that never gets
claimed can retire its idle workspace without creating a Runtime reader.

The resident display-preflight bridge remains intentionally in place. Both a
detached semantic success and an explicit scratch-capacity fallback run the
original independent package/display preflight before acceptance. Other read,
integrity or semantic errors reject; they do not fall back. Equal metadata/scene
arena shares therefore do not create a new restriction on previously supported
resident packages. This duplication is temporary install-time work, not runtime
asset-read overhead. Display retains its private candidate copy on timeout.
Neither staged FileX integration nor the 64 KiB public limit changes here.

`__fw0_candidate_validation_prints.gdb` is read-only, with no breakpoints,
Python or automatic resume. Detached success is not proof of installation or
visible playback. Read-service counts here describe copies from internal flash,
not external flash transactions. Use the normal persistent-install result and
visible launch to verify the complete hardware path.

Verification: 32 focused host tests pass, including 23 owner-continuation
scenarios using the production coordinator, broker and admission lifetimes.
They cover normal and wraparound clocks, queued/executing cancellation, timeout,
notification failures, contended read service, HASH failure, capacity fallback,
failed final preflight, late abandonment and clock-release quarantine.
Fallback requires an explicit arena-planner refusal flag, not merely an error
code that a read backend could also return. Backend INVALID_ARGUMENT rejects.
ARM Debug builds with RAM 776,976 bytes (+432, leaving 9,456 bytes), ROM 761,864
bytes (+25,480 as detached validators become linked), and SRAM4 15,480 bytes
unchanged. No firmware flash or egg rebuild was performed; hardware timing,
installation and power validation remain pending.

Hardware follow-up for commit `789aaac`: the user installed the 27,696-byte
embedded pet with status 0 / COMPLETE (11), zero verification mismatches and
committed generation 30. Detached validation passed without capacity fallback;
the resident bridge ran, 48 internal-source read services completed, and no
notification failures were recorded. Prepared/active and all pending flags
returned to zero. The user then confirmed normal animations and STOP2. This
accepts the embedded continuation path, not staged FileX streaming or a measured
energy improvement.

### Staged Candidate Owner Lifetime

Storage now has paired Open/Retire operations coupling a retained FileX source,
the existing verification scratch reservation and a stationary caller-owned
broker. Open does not load the whole file: it reads the existing envelope,
retains the session and publishes its bounded read binding. The source limit is
still the target's resident limit. Open refuses an occupied workspace or already
mounted broker without disturbing its owner. There is no new package-sized
allocation, thread, timer or clock-policy change.

The consumer must retire its Runtime admission before Storage calls Retire.
`PS_CandidateWorkspace_CanRelease` supplies the same nonmutating retirement
check used by Release, allowing ordered backend cleanup while memory stays
reserved. Retire checks that state, clears the broker, closes file/media/LevelX,
and only then releases scratch. Queued, executing and unconsumed reads, source
leases and coordinator guards prevent premature cleanup. A stale token cannot
close a newer session. A failed file/media/LevelX close keeps the scratch and
clock obligations quarantined; repeat retirement does not retry physical close.
An Open failure reports token zero only when its cleanup has completed. Generic
scratch release refuses any outstanding staged reservation.

Host tests execute these production owner operations with the real FileX session
implementation, broker and workspace, replacing only filesystem/device calls.
Forty owner scenarios cover success, envelope/open/read failures, capacity and
epoch exhaustion, existing reservations, occupied brokers, READY and held-guard
retention, queued/executing cancellation, unconsumed completion, contended broker
retirement, stale tokens and every close-failure boundary. Existing FileX session
and legacy whole-file tests remain separate regression cases.

This is a lifecycle prerequisite, not live staged admission. Next, owner-loop
integration must sequence detached verification and the remaining resident
display/install bridge without overlapping scratch with whole-file bytes. The
public size limit cannot increase until that bridge is replaced and the
installer consumes bounded source windows. No firmware flash or egg regeneration
was performed for this checkpoint.

All 32 focused regression tests pass, including the forty owner scenarios;
`git diff --check` passes. ARM Debug builds with RAM 777,000 bytes (+24, leaving 9,432 bytes), ROM 761,792
bytes and SRAM4 15,480 bytes. Unused staged operations are not yet linked into a
live call path; this footprint is not their eventual integration cost.

### Live Staged Candidate Continuation

Staged scan/install now use the retained FileX source and bounded owner-read
coordinator for machine packages. Storage classifies the container/model with
bounded reads before publishing the source. Non-machine packages retain the
resident validator; classification and read errors reject rather than silently
selecting that compatibility path. Runtime never calls FileX directly.

The detached admission explicitly carries NULL resident bytes plus the pinned
source size/binding. Its successful result is internal only. Storage collects
Runtime retirement, clears the broker, closes file/media/LevelX, and releases
verification scratch before loading the temporary resident bridge into the same
workspace. A fresh admission token runs independent full resident semantic and
display validation. Only that second result permits VALID or persistent writes.
Both admissions share the original Storage deadline and staging exclusion;
Storage keeps its clock across the handoff. Failed source cleanup quarantines
ownership instead of loading over live scratch or parking uncertain handles.

Embedded admission is unchanged. Explicit metadata-capacity refusal can still
reach the full resident validator, but integrity/read/semantic errors cannot.
The resident preflight and installer remain migration work: the public 64 KiB
limit is unchanged and no large-package hardware support is claimed.

All 32 focused host tests pass, including 46 embedded/staged coordinator-owner
scenarios and 50 staged-source lifetime/classification scenarios. Two-phase
continuation tests cover fresh tokens, stale results, shared deadline expiry,
source retirement, bridge load/enqueue failures, abandonment, failed resident
preflight and scan-only acceptance. Existing FileX session and resident-load
tests remain separate. ARM Debug builds with RAM 777,008 bytes (+8, leaving
9,424 bytes), ROM 764,576 bytes (+2,784), and SRAM4 15,480 bytes unchanged.

No firmware flash or egg regeneration was performed. USB/FileX staged scan,
installation, visible launch and sleep still need hardware acceptance; prior
embedded-install acceptance does not establish this new source path. The shared
candidate helper distinguishes staged reads from embedded internal-flash copies.
Read-service counters prove source work, not visible output or current savings.

Hardware follow-up through `f43285c`: after increasing Storage's stack to 3,584
bytes and retiring the paused game before explicit package scanning, the staged
27,696-byte pet reached VALID. Detached validation passed without fallback,
with 48 completed source-read services and no notification failures. Scratch
and admission returned idle. Persistent installation completed with status 0,
zero verification mismatches and generation 32. The user confirmed normal
operation afterward, including animation and sleep. The ThreadX pool retained
2,792 free bytes; this is allocation evidence, not peak stack usage. This accepts
the small staged package path, not large-package support.

### Detached Sprite Frame Loading

`PS_EggSpriteLoad` prepares one renderer-ID frame from a verified package source
and validated asset metadata. It reads only that frame's pixels and optional
transparency mask into a caller-owned arena, in windows bounded by the existing
parent read capacity. It does not copy the sprite bank or package. Frame geometry,
pivots and opaque/masked semantics use the existing renderer frame view.

Begin checks source identity, frame ID, bank/plane bounds and arena capacity
before borrowing the parent or touching destination bytes. Owner-driven Step
performs at most one submission or completion action. READY exposes a view only
while the same parent source remains verified. Release invalidates the view while
keeping the parent pinned for another consumer. Close, timeout and read failure
drain through the parent's existing cancellation protocol; executing destinations
cannot be reused until retirement. Callers must discard borrowed views first.

This is a private preparation component, not a live Display adapter, cache, or
replacement for media validation. The existing resident display/install bridge
and public package limit remain unchanged. No new static buffer, thread, polling
timer, or owner access is introduced. Display admission still needs integration
with these frame views and independently owned timeout-safe preparation storage.

Native tests use the production read broker with a synthetic verified source
larger than 64 KiB. Eleven scenarios cover opaque/masked bytes, exact capacity,
invalid IDs and ranges, stale identity/completion, queued/executing cancellation,
timeout, external parent closure, I/O/submit failure, tick wrap and delayed guard
release. They assert that only the selected planes are read and that incomplete
views are unavailable. Storage I/O is simulated, not hardware evidence.

ARM Debug builds with RAM 777,008 bytes and SRAM4 15,480 bytes unchanged. The
unused loader is not yet linked into live execution, so this is not a claim about
its eventual runtime footprint or performance. No flash or egg update is needed
for this component-only checkpoint.

### Prepared Views In Display Admission

The private renderer and waiting-program admission now accept an explicit sorted
set of frame IDs and immutable resident pixel/mask views, plus a separately
resident validated string table. These frame records have the same geometry and
pivot representation produced by `PS_EggSpriteLoad_View`; no resident egg or
sprite-bank pointer is needed by this path. Repeated objects can share a frame
view. A view set is bounded by the existing program-step and element ceilings.

`DisplayRenderer_CopyFrameViews` validates the view descriptors and uses the
existing compositor, including masks, z-order, rotation and global inversion.
Runtime text uses only the supplied strings. Missing frames or strings never
fall back to the active package, even for hidden elements. Invalid input leaves
the destination untouched; the private scope restores the renderer's catalog
and frame-view state on return. No asset I/O or wait occurs within rasterization.

`PS_ObjectDisplay_CheckWaitingViews` uses that compositor through the existing
exact LPBAM payload admission, including the wrap frame. It starts cold, reuses
the existing dirty-region raster cache across frames within that immutable view
set, and invalidates the cache before returning, including failure returns.
Frame IDs never authorize reuse across separate view loans. Legacy focus models
retain cold composition. No additional framebuffer is allocated. This does not add a
second packer or relax any payload/sequence limit. The resident entry points
retain their existing cache behavior.

The caller must pin all referenced bytes through Display completion, including
late completion after timeout. This synchronous adapter does not create or
retire that owner transaction itself. Owner-loop assembly of bounded frame views,
transport between Runtime/Storage/Display and eventual sequential preparation
remain next work; the existing full-package candidate copy has not been removed.
No hardware behavior or public size capability changes at this checkpoint.

Native display tests compare every composed pixel and meaningful packed payload
byte against the resident path for structured, dual-animation, held and runtime
text scenes. They cover inversion, masks, payload rejection, invalid/missing and
duplicate views, missing strings, empty shape-only views and private-scope
reentrancy refusal. Existing active framebuffer, catalog and live LPBAM payload
isolation assertions also run around the new path.

ARM Debug builds with RAM 777,016 bytes (+8), ROM 765,184 bytes and SRAM4 15,480
bytes unchanged. No new static pixel arena is allocated. These are current linked
sizes, not the eventual owner-integrated working-set footprint. The resident
bridge and installation/launch dependencies still prevent a public limit raise.

### Waiting-Program View Preparation

`PS_SceneViewsLoad` supplies the missing bounded preparation step between the
individual sprite loader and Display's prepared-view interface. It projects one
waiting-program step per owner turn, collects sorted unique frame IDs (including
hidden elements), then advances one frame loader through the existing verified
parent read broker. Repeated IDs share one pixel/mask copy; unreferenced sprite
library frames are not read. Caller-supplied entry storage, pixel arena and
projection scratch are fixed reservations, not heap allocations.

`PS_EggSpriteLoad_TakeFrame` explicitly transfers a completed frame view into that
longer-lived reservation before resetting the individual loader. It leaves the
parent pinned and does not copy pixels again. The reservation owns those bytes
until every consumer retires. Scene view preparation exposes no partial result;
READY is required to obtain the complete view set. Validated strings remain
borrowed from stationary metadata under the same reservation contract.

One unsigned-tick budget covers collection and all frame reads. Cancellation,
timeout and failure drain outstanding parent reads before CLOSED permits scratch
reuse. Entry/pixel capacity refusal is distinguished from a backend returning an
argument error. READY keeps the source guard and lease alive; after publishing
views to Display, the integrating owner must wait for Display retirement before
closing the preparation job, even when its own deadline expires.

Sixteen new native scenarios use the production waiting projection, frame loader
and read broker. They check sorting, duplicate/hidden references, unused-frame
exclusion, exact pixel/mask bytes, entry and pixel exhaustion, queued/executing
cancellation, I/O/submit errors, global deadline exhaustion, tick wrap, stale
source identity, delayed guard release and shape-only output. The original
eleven individual-frame scenarios remain regressions. Storage is simulated.

This is still a component checkpoint: no live owner-loop call has been switched,
and the full-package candidate copy remains. Owner integration must reserve these
inputs alongside selected-scene metadata and retain them through the existing
Display acknowledgement protocol. ARM Debug links unchanged at RAM 777,016,
ROM 765,184 and SRAM4 15,480 bytes; the new component is not called by the hardware
path yet. No firmware flash, egg rebuild or public capability change is required.

### Live Display Preflight Handoff

Machine `CheckProgram` (mode 4) now prepares sorted unique frame views and copies
only the referenced pixels/masks plus strings into the existing 64 KiB candidate
reservation. Descriptors share that reservation through an aligned union; no
second pixel arena is allocated. Runtime projects the supplied waiting program,
including hidden references. Display consumes the private views using the exact
existing raster/LPBAM admission path, without source reads or active-catalog
fallback. The token/acknowledgement protocol is unchanged: timeout does not free
the reservation, and only matching completion permits reuse. Caller metadata and
bytes may be retired after preparation, even if Display finishes late.

This is a live display-owner integration checkpoint, not the completed
flash-backed candidate flow. The source is still resident during preparation;
the asynchronous `PS_SceneViewsLoad` component is not yet wired into the owner
continuation. Mode 5 playback reservations retain the whole-package copy and
publication identity checks. Capacity-only refusal uses the resident preflight
compatibility path; malformed frame/projection input does not. Same-buffer input
also keeps the resident path to avoid overwriting its own source. Installation,
launch and public package limits are unchanged.

Owner-queue tests exercise real rendering, source-buffer destruction before late
completion, stale tokens, queue errors, reservation exclusion and capacity/error
classification. ARM Debug links at RAM 777,032 bytes (+16), ROM 766,224 bytes and
SRAM4 15,480 bytes. Hardware staged validation/install needs repeating before
removing compatibility paths. No egg rebuild is needed for this change.

### Detached Entry Display Preparation in Owner Continuation

The live candidate continuation now retains its verified source after all-scene
semantic verification. It reloads the manifest entry image through the same
Runtime/Storage broker, projects its initial waiting program in the empty host's
existing private banks, and advances `PS_SceneViewsLoad` on owner turns. The
projection uses the same offline activation semantics as resident preflight;
it does not publish a game or execute audio/display side effects.

Frame descriptors, pixels/masks and a copy of the selected image's strings live
in the existing candidate reservation. Descriptor capacity is reserved first;
the remaining space is shared by strings and requested frame bytes. Storage
alone reads the embedded or staged source. Display receives only immutable
private views and the pointer-free waiting program. No full egg is required by
this detached display preparation path.

The outer admission deadline covers metadata loading and frame preparation.
Cancellation drains parent reads before releasing an unpublished display
reservation. After submission, Display's existing completion-token protocol
owns retirement even if its wait times out. Copied strings and frame bytes do
not borrow the source metadata, so source closure cannot invalidate late output.
Semantic success remains separately reported; a display failure cannot enter
the resident bridge as success. Only explicit arena-capacity refusal permits
the existing resident compatibility fallback.

The resident bridge still independently checks semantics/display and supplies
the current installer. This deliberately adds preparation/read work during
installation until hardware confirms the detached path; it does not add normal
gameplay reads or change sleep policy. Runtime package residency and public
size limits remain unchanged. This is not a claim of completed flash-backed
installation/launch.

Owner-continuation tests use production image loading, entry projection, frame
loading and read leases with simulated Storage and Display completion. Added
cases cover executing-read cancellation during entry/frame loading, frame-phase
timeout and I/O failure, display rejection/late completion and capacity fallback
for both embedded and staged transports. Actual raster/queue lifetime regressions
remain separate tests. The read-only validation helper now reports display
phase, unique frames and pixel/mask bytes; phase 3 is submission, not proof of
successful pixels or sleep. Hardware validation remains pending.

ARM Debug links at RAM 777,232 bytes (+200), ROM 771,752 bytes and SRAM4 15,480
bytes unchanged. No new large buffer, thread, runtime FAT path or clock change.

### Detached Scan Acceptance Without Resident Reload

Hardware testing confirmed the preceding bounded display path: staged
validation completed with nine unique sprite frames / 5,232 pixel-mask bytes,
installation and visible gameplay worked, and the device returned to STOP2.
These are sprite assets, not nine full-screen frames or LPBAM steps.

The next checkpoint removes the redundant resident pass from successful
machine Scan -> VALID only. The retired admission must report success, detached
semantics must have passed, display submission must have completed successfully,
and no capacity fallback or abandonment may apply. Storage retires the source
and scratch before finishing; a live file/token/workspace refuses acceptance.
Failed retirement remains quarantined. Parking and clock release must succeed.

Non-machine scans and explicit capacity fallback retain resident validation.
Installation still reopens the staging candidate, revalidates it, and uses the
resident bridge to supply the existing memory-based installer. VALID does not
authorize later writes from an unchecked or changed file. Removing that
installation bridge requires a separate identity-checked streaming installer.
Public size limits, gameplay residency and sleep policy are unchanged.

Native continuation coverage includes direct acceptance, failed admission,
capacity fallback, failed retirement and abandonment; owner finish tests reject
live source reservations and failed parking. ARM Debug links at RAM 777,232
bytes (unchanged), ROM 771,920 bytes and SRAM4 15,480 bytes (unchanged).
Hardware acceptance of scan-without-bridge remains pending. At VALID, expect
bridge phase and resident bridge both zero, detached passed=1, status=0,
prepared/active=0 and display phase=3. A subsequent installation may report
bridge=1; that is still expected at this checkpoint.

Hardware follow-up confirmed Scan reached VALID without the bridge. The later
Install failed after 1,025 kernel ticks, with bridge=1 and abandoned=1, without
a debugger pause. The continuation and admission both used the generic
1,000-tick owner timeout for the entire two-pass operation. Source retirement
and flash parking completed normally. This strongly indicates budget exhaustion;
the captured probe does not independently distinguish all abandonment causes.

Validation now has a dedicated `package_validation_timeout_ms` knob, default
30 seconds, shared across both passes without resetting at the bridge. It does
not change ordinary owner acknowledgements, introduce retries or delay success.
Tests cover a successful 13-second combined operation and cancellation at the
total deadline with no writes. Target install acceptance remains pending.
Debug RAM/SRAM4 remain 777,232/15,480 bytes; ROM is 771,936 bytes.

### Bounded Persistent Installation Source

Hardware subsequently passed the dedicated validation budget: installation,
launch and normal operation worked. The next checkpoint introduces
`PS_StoragePackageIndex_InstallValidatedSourceWithProgress`, using the existing
PENDING/retire/erase/program/readback/VALID transaction rather than a second
installer. Existing memory entry points now wrap the same implementation.

The descriptor captures context, callback, nonzero identity and source size.
The adapter must enforce that identity on every read, including a final
zero-length check before VALID publication. The caller owns the immutable
validated source reservation throughout the synchronous transaction. The
source cannot overlap the destination or journal, and source callbacks cannot
re-enter installation. This contract is a prerequisite, not proof that live
FileX identity/lifetime integration is finished. No source is reopened here.

Package programming and readback comparison use at most 256-byte source reads.
Only a 64-byte header, 40-byte footer and 256-byte page are added as static
scratch, independent of package size. Existing flash readback scratch is reused.
Source errors propagate without a new VALID record; PENDING still invalidates
the old launch authority before destructive package operations.

Native tests retain interruption/error coverage across the real transaction,
and inject read failures and identity loss at all eleven source callbacks of a
small package, including the final precommit check. The existing full-slot
test also runs through the memory reader wrapper. Four targeted tests and ARM
Debug build pass. RAM is 777,592 bytes (+360), ROM 772,416 bytes, SRAM4 15,480
bytes unchanged. Live staged installation still uses resident bytes; public
capacity, gameplay IO and sleep behavior are unchanged. Retained-session
integration and hardware acceptance are the next checkpoint.

### Retained Staging Session Installation

Successful staged machine installation now consumes the bounded source interface
directly. Storage collects the successful admission result (including Display
acknowledgement), checks retired scratch/reader state and clears the candidate
broker. It retains the same FileX session, workspace token, staging exclusion
and clock grant while the existing persistent transaction runs. The source
callback checks session identity on every read and the final identity-only
check; it neither reopens the file nor reloads the whole package.

After programming, source cleanup still closes file/media/LevelX before freeing
scratch. A failed close leaves quarantine and prevents success publication or
clock release. A programming failure takes the same cleanup path but does not
fall back to another install attempt. Explicit validation capacity fallback and
non-machine packages retain resident validation/install. Embedded installation
is unchanged. Public size limits and installed runtime residency remain unchanged.

Tests cover the owner/session connection with real FileX lifecycle, broker and
workspace code: ready-but-unretired readers, active leases, quarantine, stale
tokens, read failure, identity change and failed close. Continuation tests cover
successful direct programming, write failure, failed retirement and abandonment;
the persistent transaction interruption tests remain in place. This is host
coverage, not target evidence of streamed flash writes. Debug links at RAM
777,592 bytes and SRAM4 15,480 bytes (both unchanged), ROM 773,032 bytes.

Hardware check: scan the existing canonical egg, reach VALID, install, and read
both candidate and persistent-install helpers before launch. Expect both bridge
fields zero, detached passed=1, fallback=0, prepared/active=0, install status=0,
stage=11 and no verify mismatches. Then launch and check animations, controls
and STOP2. Candidate read-service counts exclude direct installation reads;
their values alone do not prove programming, visible output or sleep.

Hardware subsequently passed retained-session staged installation: bridge=0,
detached passed=1, prepared/active=0, persistent status=0/stage=11, zero verify
mismatches and generation 40 for the 27,696-byte canonical egg. The user also
confirmed launch, normal operation and return to STOP2.

### Owned Scene Runtime Boundary

The metadata image loader already fills a stationary caller-owned arena. Native
coverage now poisons the original container after loading and decoding, then
starts the real scene runtime, delivers menu and addressed variable actions,
and prepares another runtime with preserved package variables. Stale activation
input is rejected. Both scene selections exercise this path without further
source reads. Decoded borrowers are cleared before releasing the arena/parent.
This fixture has no authored activation event; the activation call correctly
returns IGNORED rather than dispatching an invented entry action.

This proves core execution from owned metadata, not detached hardware launch,
pixel output, audio playback or cross-scene media replacement. The source lease
remains held for the test, matching the existing image lifetime contract. No
extra firmware storage, public capacity or runtime behavior changes here.

The live host still acquires a resident package lease in
`PS_HW6_MachineHost_PrepareWithTime`; `FinishPreparation` activates through the
resident package loader. `Identity` checks that loader's active blob/object
view, while playback and effects bind the same blob and sprite catalog.
Replacing only the scene decode would therefore leave resident dependencies.
The next live integration must carry the installed source identity and owned
metadata through those bindings, then support replacement and media retirement.
Do not remove the resident-size launch check or raise the public staged limit
until these consumers no longer borrow the complete egg.

### Installed Host Source Pin

Live installed machine launch now uses `PS_HW6_MachineHost_PrepareInstalled`.
It first acquires the existing complete-resident lease, then the installed
reader's SCENE lease and checks the returned mount generation and size against
the supplied installed view. Missing mounts, mismatched identities and partial
resident views cannot publish a machine scene. Non-installed private preparation
retains the existing resident-only interface.

The host retains both pins through asynchronous entry-time preparation, normal
playback, shell pause and same-package scene replacement. Successful retirement
still requires stopped owners and drained admission before detaching the scene
and releasing the pins. Release failure retains a recoverable host; each
successfully released token is cleared immediately so subsequent cleanup cannot
release it twice. The flash pin performs no read, retains no clock grant and
does not itself request awake execution. Public capacity and complete-resident
playback requirements are unchanged.

Native host tests use the real source-lease broker to check missing/stale mounts,
size mismatches, denied mount/unmount during preparation and delayed Display
retirement, failed cleanup and successful release. This is identity/lifetime
integration, not the owned-metadata hardware activation path. The latter still
needs display, effects and audio consumers disconnected from the complete egg.
Debug builds at RAM 777,616 bytes (+24), ROM 773,552 bytes and SRAM4 15,480 bytes.
Hardware launch, shell resume, STOP2 and a subsequent reinstall remain to test.

The user subsequently confirmed all four checks passed for the installed-source
pin checkpoint, committed as `6f6b47c`.

### Shared Scene Workspace Reservation

The existing 64 KiB candidate memory now supports an explicit SCENES reservation
in addition to resident-install and verification modes. It exposes two fixed,
non-overlapping regions through individual loans, intended for active metadata
and an unpublished replacement. The caller supplies the first region's capacity
from metadata planning; it is rounded to four bytes and the second region takes
the remainder. No new arena, heap or hardcoded per-scene half-buffer limit is
introduced. This does not guarantee that every admitted scene pair fits.

Storage serializes reservation, borrow, return and release operations. Runtime
may use a published borrowed view, but must not manipulate reservation fields.
The later owner integration must return a loan only after Runtime and dependent
owners retire all pointers. A workspace token alone cannot release live loans.
Each reborrow gets a new non-wrapping token, so a delayed return cannot retire a
newer view. Sequence exhaustion refuses new work but permits existing cleanup.
Reservations and loans do not erase payload bytes.

Native tests cover exclusivity against both existing workspace modes, disjoint
aligned regions, invalid capacities, stale/cross-bank returns, repeated borrow,
partial retirement, sequence exhaustion and reuse by the old modes. This API
is not yet called by live launch. It establishes the memory reservation needed
for that integration without changing current package loading or playback.
ARM Debug links at RAM 777,624 bytes (+8 linked bytes), ROM 773,600 bytes and
SRAM4 15,480 bytes. Public capacity remains unchanged. Next is the Storage-owned
loan handoff and matching Runtime retirement acknowledgement; memory ownership
must be in place before decoded live scene pointers can move to these regions.

### Scene Loan Transfer Protocol

`ps_scene_workspace_transfer.h` defines the serialized ownership handshake over
one scene-bank loan: IDLE -> OFFERED -> ACCEPTED -> RETURNED -> IDLE. Storage
offers a region bound to source epoch/generation/size, activation and the exact
loan token. Runtime accepts only that identity. A late reply cannot accept a
newer offer even if it targets the same activation and bank.

Storage may reclaim an unaccepted offer, including after cancellation, but an
accepted loan always refuses reclamation until Runtime acknowledges retirement.
Runtime's return is not itself permission to reuse the workspace: Storage must
successfully return the bank loan before clearing the transfer. Failed cleanup
preserves the record. The caller must actually drain decoded borrowers and
dependent Display/Audio work before acknowledging; the protocol cannot infer
hardware completion. Source pins must outlive the transfer.

These functions perform no IO, synchronization, owner notification or polling.
The eventual owner adapter must serialize access and carry the matching reply
identities; direct concurrent calls are not supported. No live host reservation
is enabled by this checkpoint. The resident path and package limit remain in
place. Native tests cover cancellation on either side of acceptance, duplicate
and stale acknowledgements, failed cleanup and replacement isolation. The ARM
link remains RAM 777,624 / ROM 773,600 / SRAM4 15,480 bytes because the unconnected
protocol has no live storage and its unused entry points are discarded.

### Live Integration Boundary (Planning Checkpoint)

The live resident-to-owned metadata integration below supersedes this checkpoint.
External-source loading and removal of resident media remain outstanding.

Do not enable an otherwise unused workspace reservation at launch just to
exercise the protocol. The next implementation must carry actual decoded
metadata through the owner handoff and publication as one vertical change.

The remaining dependencies are concrete:

- `PS_EggStateLoader_IsActiveMachineScene` requires object, control and animation
  spans to point at exact offsets inside the active resident blob. It is used by
  initial binding, scene replacement, waiting-program construction, rendering
  and the host's event-entry identity check. Copying metadata into a valid loan
  does not satisfy these checks. Do not simply remove them or replace them with
  a scene-ID-only comparison.
- `PS_HW6_MachineAdmission` still reserves playback/replacement with a resident
  blob and sprite catalog. Metadata ownership and media ownership therefore
  need separate explicit lifetimes during migration. The resident media lease
  stays until display, effects and audio no longer depend on it.
- `PS_HW6_RTOS_MachineRetireStopped` currently finishes retirement synchronously.
  Its callers must distinguish pending Storage reclamation from failure before
  reclamation can become an asynchronous owner exchange. The host cannot be
  cleared while a late reply still refers to its accepted loan.

Required order for that implementation:

1. Plan the selected metadata and replacement capacity from admitted records,
   retaining the complete resident path during migration. Do not choose a
   permanent half-buffer limit merely because two banks exist.
2. Runtime requests a Storage offer with source identity, activation and planned
   capacities. Storage reserves the workspace and replies with the exact loan
   identity. Runtime accepts only the matching outstanding request.
3. Load/decode actual metadata into the accepted stationary region. Admit output
   privately, then publish an explicit binding tying the decoded scene, source,
   activation and loan together. Keep the existing resident identity path for
   resident scenes; an owned binding must prove its admission and lifetime.
4. Preserve the source binding through rejected replacement. Publish the
   destination only after admission, then retire source borrowers before
   returning its loan. Shell pause retains the active loan.
5. On package retirement, stop dependent owners, invalidate decoded pointers,
   return the loan and await Storage reclamation acknowledgement before clearing
   the host and releasing the installed source identity. Late replies and
   timeout recovery must not bypass this ordering.

Target acceptance must cover launch, controls, shell resume, STOP2, scene
replacement and a subsequent staged install. Native checks must include late
offers/returns, decode/admission failure, source mismatch, replacement rejection
and unavailable workspace capacity. The existing helper-level protocol tests
alone do not establish that any of these owner paths have been connected.

### Loading Reservation Versus Retained Image

The metadata loader's READY view previously required its verified parent to stay
alive, including the parent's loading reservation. That is appropriate during
validation, but not as the lifetime model for a sleeping live scene.

`PS_PackageVerify_RetainSource` now transfers a verified, idle source lease to a
separate pin without releasing/reacquiring it. It first drops the loading guard;
failure leaves ownership with the original job and publishes no pin. Success
closes the job, while the retained pin continues to prevent source replacement.
The pin preserves the exact source namespace callback/context, not merely its
numeric generation. Releasing it performs no flash read or new power hold.

`PS_MachineImageLoad_Retain` transfers the immutable metadata spans and that pin
to a retained image. Both loading jobs can then be reused, but the metadata arena
cannot: its separate workspace loan must remain accepted until all decoded and
peripheral consumers retire. A failed pin release preserves the retained image
for retry. Source callback context must also remain alive independently of the
reused jobs and arena reservation. Neither transfer grants semantic admission.

Native tests run decoded scene input, state transitions and package-variable
replacement after clearing both loading jobs, with the loading guard released
and original container bytes poisoned. They check queued, executing and completed
but unconsumed reads, failed guard release, cancellation after failed transfer,
failed pin release, duplicate operations and embedded/staged source namespaces.
This proves lifetime behavior in the harness, not hardware STOP2 residency.

At this checkpoint live launch still used resident metadata. Integrating the retained image must
transfer the existing scene source pin, not acquire a second SCENE-client lease;
it must also provide a persistent source context and release any outer loading
clock grant. The current candidate guard only borrows that outer grant. Calling
its drop callback alone is not proof that the device can sleep. The coordinated
launch/replacement/retirement work above and public capacity change remain open.

### Live Owned Metadata (Resident Media Migration)

Installed machine launch now carries actual immutable definitions into the
Storage-owned shared candidate arena. Runtime first validates/plans every scene
from the existing resident package, then requests two source-bound region loans.
The first region is the largest admitted scene metadata size rounded to four
bytes; the second is the remainder. If two such regions cannot fit, the original
resident path remains available. This is not a new permanent half-arena authoring
limit. A busy workspace is a launch refusal, not permission to overwrite it.

`PS_MachinePackage_DecodeWithStorage` and `ActivateWithStorage` copy the seven
admitted logic/presentation/object/control/string/asset/animation sections and
decode against their owned addresses. Sprite/audio media and catalogs still use
the resident package. The installed source pin and resident media lease remain
held through pause and replacement. The loader retained-image API is not yet the
live source of these bytes; this intermediate path uses the host's existing pin.

Scene publication records the accepted loan, package activation, installed
identity and exact decoded object spans. Initial publication compares the copied
object/control/animation bytes against the admitted resident definition. Ongoing
identity checks retain exact pointer/activation checks rather than accepting a
scene ID alone. Existing resident identity checks are unchanged.

Both region loans are package-scoped. Replacement decodes into the inactive
region, admits output, and publishes only on success. Rejection leaves the
source region and binding intact. The previous region is reused only by a later
replacement after its consumers have yielded; it is not returned to Storage at
each scene change. Shell pause retains both loans. Package retirement stops the
dependent owners, invalidates decoded borrowers, returns both loans and waits
for Storage reclamation before releasing either source pin. Failed reclamation
preserves the request and host for explicit retirement retry.

The RTOS port uses existing bounded owner-wait budgets, unique request tokens and
typed Storage commands. A late reply cannot reclaim a newer request. The shared
record is serialized in short RAM-only critical sections. Embedded installation
already waits on Runtime retirement from Storage: that specific wait services
one memory-reclaim notification on Storage, then waits for Runtime's ACK within
the original deadline. It does not pump arbitrary commands or restart timeouts.
Region reservations perform no flash IO and acquire no awake/clock grant.

This adds one all-scene planning decode at initial installed launch and a copied
decode during admission. It does not claim reduced launch time, increased public
capacity, or removal of resident media. The public package limit and installed
27,696-byte hardware fixture remain unchanged. ARM Debug uses RAM 778,064 bytes
(8,368 free), ROM 778,912 bytes and SRAM4 15,480 bytes (904 free).

Native checks exercise actual owned launch/replacement, rejection rollback,
retained return, scene-local reset, ordered audio, shell resume, and fresh restart.
Owner-port tests execute production code with delayed replies, failed sends,
stale acknowledgements, unavailable workspace, premature reclaim, sequence
exhaustion and the nested installer retirement exchange. These are software
checks, not evidence of hardware STOP2 residency. Target checks remain launch,
normal controls, shell resume, STOP2 and a subsequent install/launch cycle.

`__fw0_machine_metadata_prints.gdb` reads the live region identities and usage.
A nonzero request with owned spans proves selection of this memory path, not
correct pixels, audio or current draw. No helper resumes execution automatically.

Hardware checkpoint: the 27,696-byte pet launched and reinstalled successfully;
controls, output and sleep were reported working. The owned metadata helper
reported 4,274 used bytes in a 4,276-byte first region, installed generation 42,
host RUNNING/status zero and three STOP2 entries. These observations establish
the tested path, not maximum-capacity or multi-scene hardware coverage.

### Private Media At Panel Publication

Live candidate publication now composes the first visible frame with its leased
private catalog, not the active catalog. The already-admitted candidate supplies
both preflight and final composition. `RenderCandidateObjects` scopes those
borrows around the ordinary Display UI transfer path and clears them on every
return. Shell and other non-candidate UI rendering retain their existing path.

The renderer composes into existing candidate packing scratch before replacing
the pending framebuffer. Invalid private media leaves pending/committed pixels
unchanged; there is no active-catalog fallback. Successful preparation retires
old shell cursor/list bookkeeping and computes dirty rows against the committed
frame. Only the existing physical-transfer path commits presented pixels. LPBAM
abort, clock ownership, DMA/RTC checks and waiting-program publication remain in
the existing owner path. Candidate storage remains leased through completion.

This removes an active-media dependency, not the whole-package copy yet. The
publication source/size/activation checks and exact resident-byte comparison
remain. Live effects and subsequent autonomous preparation still have resident
dependencies. No new flash reads, public limits, egg bytes or arena allocations
are introduced. ARM Debug RAM is 778,080 bytes (8,352 free), ROM 779,200 bytes,
SRAM4 15,480 bytes. The user confirmed the prior private-catalog checkpoint
worked on hardware, including the requested normal behavior and STOP2 checks.

Native checks cover private pixel equivalence, missing private frames, an absent
active catalog at publication, unchanged committed pixels on preparation failure,
transfer failure, nested borrow refusal and clearing owner borrows on all returns.

### Live Publication From Copied Frame Views

Leased resident machine playback now uses the existing candidate frame-view
builder for live reservations as well as preflight. It deduplicates sprite frame
IDs across the complete admitted waiting program, copying their pixels and masks
into the existing candidate arena. It also copies the catalog string table to
preserve string IDs. This is a working set for the whole waiting cycle, not just
the currently visible sprite frame; repeated instances share copied frame data.

Display performs both admission and the first panel composition from these
private views, without consulting the active sprite catalog. The owner scopes
the view borrow through its ordinary panel transfer path, then clears it on all
returns. Candidate storage remains reserved until matching completion. A late
admission reply cannot create a publication reservation after timeout.

The host already holds the resident package's immutable source lease. A read-only
snapshot of that lease binds the candidate to its address, size, generation and
unique lease token. Publication checks those fields and the existing active
source/scene/lifecycle identity before rendering. The host must retain the parent
lease until its dependent owners drain; the snapshot is not a second ownership
claim. This replaces the whole-egg byte comparison only on the leased view path.
It detects stale source lifetimes, not arbitrary RAM corruption.

Unleased sources and frame-view capacity fallback retain the original full
private copy and exact byte comparison. Bad media is still rejected rather than
silently falling back. There are no new flash reads, polling, clock claims, awake
budgets, arenas or public capacity changes. Live effects and subsequent autonomous
preparation still have resident dependencies; the resident egg is not removed yet.

Candidate diagnostic API 4 adds the last request's unique frame count, occupied
view bytes (including descriptors and strings), and successful view-publication
token. `__fw0_machine_metadata_prints.gdb` prints these without resuming. A matching
nonzero request/publication token proves that software path completed, not visible
pixels or low current. Older candidate helpers refuse mismatched probe versions.

Native checks cover lease release/reacquisition, identity mismatches, write
exclusion, unavailable lease lock, pixel equivalence without an active catalog,
missing private frames, transfer failure, borrow cleanup and delayed completion.
ARM Debug uses RAM 778,112 bytes (8,320 free), ROM 780,016 bytes and SRAM4 15,480
bytes (904 free). The 27,696-byte installed egg is unchanged. Hardware validation
for this checkpoint was reported good. The helper showed installed generation 44,
host RUNNING/status zero, four STOP2 entries, and matching candidate/publication
token 12. Nine unique frames occupied 6,404 bytes including descriptors and
strings, versus the 27,696-byte full egg copy. This proves selected software work
alongside the user's behavior report, not measured energy savings or arena shrinkage.

### Frame-View Effect Delivery Boundary

Transient effect rendering and the retained Display delivery adapter now accept
private frame views as an alternative to a resident sprite catalog. Both inputs
share effect validation, raster semantics, activation checks, clock/transfer
handling and completion receipts. Missing private assets never consult the active
catalog. Invert/shake operate on the supplied frame pixels with unchanged clipping,
masking, layer order and global polarity. Failed preparation leaves live and
committed framebuffers unchanged; only the existing panel path commits output.

`PS_HW6_EffectOutput_SubmitViews` borrows the model, view table, pixel/mask/string
bytes and disjoint scratch until delivery drains. Effects are copied as before.
Timeout or cancellation cannot release in-flight storage; receipt or stopped-owner
retirement clears the borrowed pointers. The awake veto remains until successful
ordinary restoration or stopped retirement, not merely a submitted/completed frame.
No new queue, timeout, retry, polling or source IO is added to Display.

This is the consumer boundary, not live flash loading. The current effect player
still submits its existing resident catalog. Integrating owned frame loading must
retain all frame bytes through delayed completion without borrowing mutable
dispatch scratch or introducing another permanent media arena. Ordinary candidate
publication and subsequent autonomous preparation are unchanged in this checkpoint.
Public package capacity and egg contents remain unchanged.

Native checks run both delivery inputs through successful restoration, queue-full
notification, stale activation, clock/transfer failures, cancellation and timeout
before/during transfer. Pixel checks cover transparent/opaque sprites, hidden
elements, invert, shake, extreme clipping, overlays, global polarity, invalid
effects and missing views. ARM Debug uses RAM 778,120 bytes (8,312 free), ROM
780,552 bytes and SRAM4 15,480 bytes (904 free). This is host/build evidence only;
no hardware execution of the new view-based effect input is claimed.

### Live Owned Effect Frames

The existing effect producer's resident submission adapter now prepares a private
frame set for the submitted render model. The same builder used by waiting
programs deduplicates frame IDs, validates spans, and copies pixel/mask bytes and
the string table. For an effect submission it considers the current model only,
not an autonomous repeating sequence. Hidden sprite elements remain included
because render validation requires their assets too.

This reuses the existing candidate arena, not another allocation. Runtime enters
preparation only with an idle candidate slot and drained effect delivery, and
invalidates the old candidate cache before writing. All candidate entry points,
including the cached resident-copy path, refuse before touching the arena while
effect delivery is undrained. Runtime is the sole submitting owner; Display only
borrows the copied views. Matching completion AND consumed receipt are required
before releasing the view table. Timeout/cancel during transfer retains the data.
Stopped retirement also clears an owned view after the existing owner barrier.

Restoration can reuse the candidate arena after the final effect receipt drains;
the effect's awake veto still remains until restoration completes. The producer's
own full-screen composition scratch remains separate from copied asset data.
Invalid media is rejected. Capacity-only overflow uses the original resident
catalog borrow, so this does not introduce a new authored frame-set limit.

The normal live effect path now supplies Display with owned frame views. This is
still RAM-to-RAM preparation from the pinned resident egg, not installed-flash
streaming. It adds a bounded media copy at submission; no speed or energy gain is
claimed. There are no new polls, wakes, clock grants or timing policies. Public
capacity, egg bytes, audio and later autonomous preparation remain unchanged.

The existing metadata helper prints cumulative owned-effect submissions,
successful non-expired/non-cancelled completions and last copied bytes. Counts
identify executed software work, not visible cadence or measured current. Native
tests check copied pixel/mask equivalence, candidate write exclusion, capacity
fallback, invalid media, late completion, cancellation and restoration. ARM Debug
uses RAM 778,128 bytes (8,304 free), ROM 780,960 bytes and SRAM4 15,480 bytes
(904 free). No extra media arena was added; linked RAM grew eight bytes with
diagnostic counters/alignment. Hardware checks remain feeding/live animation,
normal menu actions, shell resume and return to STOP2 on the existing pet egg.

Hardware follow-up for live owned effect frames reported no behavioral issues.
The capture showed generation 44, host RUNNING/status zero, seven STOP2 entries,
matching candidate/publication token 17, nine frames occupying 6,404 bytes, and
two owned effect submissions/completions with 3,996 bytes in the last effect
view. These counters identify the selected software paths; they are not energy
or animation-cadence measurements.

### Single-Model Asynchronous Frame Loading

`PS_SceneViewsLoad_BeginModel` extends the existing detached frame-set loader to
accept an immutable render model, without constructing a waiting program or
requiring projection scratch. It collects that model once, including hidden
sprite elements, sorts/deduplicates frame IDs, and uses the same bounded sprite
reads, masks, source identity, overall deadline and cancellation path as waiting
programs. Collection never changes the supplied model. Loading assets is not
render-model/effect admission and does not prove a panel transfer.

The parent must still be verified, held, leased and exclusively borrowed.
Model/catalog/metadata, destinations and the parent remain stationary for the
continuation. Executing reads retain their destinations through completion;
closing the loader drains the parent before reuse. READY views remain borrowed
until their consumers retire. No new reader, polling loop, allocation, clock
policy or physical IO in Runtime/Display is introduced.

This is a prerequisite for asynchronous live effect loading, not a live-path
switch. Live candidate/effect preparation still copies the resident egg's media.
The installed parent/source binding and live scheduling integration remain to
be connected; public capacity and the hardware egg are unchanged. Host checks
exercise 16 scenarios for each input, including byte/entry capacity, hidden-only
assets, duplicate IDs, invalid input, source changes, IO failure, queued/in-flight
cancellation, timeout and tick wrap. Existing candidate-owner continuation checks
also pass. ARM Debug uses RAM 778,128 bytes, ROM 781,144 bytes and SRAM4 15,480
bytes. There is no new hardware-validation claim for this loader entry point.

### Installed Presentation Source Binding

`PS_HW6_InstalledMediaPort` supplies an explicit installed-reader port for the
existing verifier and frame loaders. Its immutable binding names the host's
installed epoch/generation/size and supplies real Runtime hold/drop callbacks.
There is no default awake guard. The port uses the Presentation client, leaving
the machine host's package-lifetime Scene lease independent and intact.

`PS_PackageReader_AcquireSource` checks that exact identity and acquires its
lease atomically through the existing broker. A mismatch acquires nothing and
does not change the caller's output lease. It does not acquire the latest mount
and then try to release it on mismatch. Clearing/remounting remains blocked by
either client's lease or any outstanding read.

Submission calls the existing RTOS asset-read adapter, including Storage
notification and the notification-failure cancellation race. If Storage already
started the read, submission returns its key and retains destination ownership
until completion. Finish/cancel are nonblocking broker calls. No FAT, physical
IO, polling, new queue or retry policy is added. The binding and guard context
must outlive a transferred verified pin as well as the verifier itself; the
pin retains source identity without retaining the awake guard.

Native integration exercises the production port and extracted RTOS submit
adapter with the real reader/broker, verifier and single-model frame loader.
Storage IO and hash hardware are deterministic test doubles. A container larger
than 64 KiB is verified, then the selected two frames (one masked, hidden-only;
one repeated opaque frame) load 24 pixel/mask bytes. Tests cover exact identity
refusal, duplicate acquisition, Scene-client rejection, failed hold/drop,
notification failure before/after Storage claims work, delayed completion,
transferred pins and remount with unchanged generation/size but a new epoch.
Existing reader and verifier tests also pass.

This binding is not enabled in live playback yet. Runtime still needs the
installed verification lifetime and event-driven preparation integration; it
must not reverify the entire egg for every effect frame. Live candidate/effect
media and public capacity remain unchanged. The new adapter has no static
arena and unused entry points are removed by the linker at this checkpoint.
ARM Debug remains RAM 778,128 bytes, ROM 781,144 bytes and SRAM4 15,480 bytes.
No new hardware, current or cadence result is claimed.

### Retained Verification Between Frame Loads

The verifier now supports an explicit PARKED phase, appended without changing
existing phase values. Park drops only the Runtime activity/clock reservation;
the verified index, immutable binding and exact source lease remain owned.
Resume reacquires only that reservation. Neither operation reads, rehashes,
reacquires the source, polls, or selects a hardware sleep state. Continuous
pinning prevents replacement/remount from invalidating the verification result.

Park requires VERIFIED with no outstanding read or live hash. Runtime must also
retire dependent continuation/Display consumers before calling it. A failed
drop leaves VERIFIED and its reservation intact; a failed resume leaves PARKED
and its source lease intact. PARKED cannot submit continuation reads or start a
new verifier job. Step is a no-op there, regardless of elapsed time. Each future
frame continuation has its own deadline; the original verification budget is
not a package-lifetime timeout. Close drains a parked source normally, without
trying to drop a reservation that it no longer holds.

`PS_SceneViewsLoad_Release` retires a successful READY frame-set continuation
without closing its verified parent. Runtime must first retire all consumers
of those views. Success clears the loader's pointers and permits workspace
reuse; parent/index/lease/guard stay owned. Invalid, incomplete or outstanding
reads cannot use this successful-release path. Failure/cancellation still uses
Close/Step and drains the parent before destination reuse.

The installed-port host test verifies once, loads two frames (24 pixel/mask
bytes), releases the frame set, parks/resumes, then loads a different frame set
(16 bytes) through the same installed lease and index. Hash-call and read counters
prove no repeated verification and no reads during the parked interval. Guard
failure, outstanding completion, deadline wrap and parked close are covered;
existing frame-loader and candidate-owner continuation regressions also pass.
These are host tests with simulated Storage IO, not device sleep measurements.

Live Runtime ownership/scheduling has not yet enabled this lifecycle. Candidate
and effect media remain resident-backed; public limits and egg content are
unchanged. No static arena or job fields were added. ARM Debug uses RAM 778,128
bytes, ROM 781,184 bytes and SRAM4 15,480 bytes. The next integration must supply
the real Runtime guard and keep the retained verifier stationary across frame
requests and package retirement; it must not leave that guard held during idle.

### Temporary Verification Window Lifetime

`PS_PackageVerify_ReleaseWindow` separates the initial index/hash scratch window
from the retained verification record. After VERIFIED or PARKED, with no live
hash or pending read, Runtime may release that window and reuse its bytes. The
call clears the buffer pointer, but retains the read-size capacity, verified
index, source pin and existing guard state. It performs no IO or power operation.
Later continuations supply their own destinations. Repeated release is harmless.

Release is refused during index/hash processing or cancellation drain. An IO
completion alone is insufficient: FinishRead must consume it before release.
Other continuation destinations remain borrowed until their own completion or
parent retirement; releasing the initial window does not release those buffers.
Job/index/binding must still remain stationary until CLOSED. A subsequent Begin
on the closed job requires a valid scratch window again.

Host tests overwrite the released window, load both frame sets across park/resume
without touching those bytes or repeating verification, and exercise parked
release, early-release refusals, delayed retirement and reuse after Close. The
verifier, installed-port and sprite-loader suites pass (four unittest tests).
ARM Debug builds with the existing two unused owner-helper warnings. RAM remains
778,128 bytes, ROM 781,184 bytes and SRAM4 15,480 bytes; no arena was added.

Live activation/retirement wiring remains pending. This change permits borrowing
existing candidate workspace for initial verification rather than permanently
reserving another 4 KiB window alongside the retained job. It does not yet make
that reservation or enable flash-backed gameplay media, and requires no new egg
or hardware test. The integration must arbitrate that workspace, service reads
on Runtime events, and drain the job before package retirement or power recovery.

### Live Installed Verification Lifetime

Installed machine launch now verifies the exact flash identity pinned by the
machine host before requesting the UI runtime handoff or starting playback.
`PS_HW6_MachineHost_InstalledSource` copies that pinned identity; it does not
guess an epoch from the installed descriptor or acquire another Scene lease.
The Presentation lease is acquired through the installed-media port.

Verification starts on a Runtime service turn after the outer activation
command releases its transaction clock. Its own real reactive-transaction
reservation spans HASH and asynchronous Storage reads. It borrows the existing
candidate arena (internal mode 6), invalidates its old cache, and uses only a
reader-sized window there. Ready work schedules another bounded owner turn;
outstanding IO waits for a Storage completion hint or the existing launch
deadline. The keyed broker completion, not the hint, determines retirement.
No new polling period, thread, queue, heap, FAT access or clock policy is added.

On success, the initial window is relinquished before returning candidate
storage, then verification is PARKED and the awake reservation released. Only
then is launch requested. The job/index/source pin remain stationary through
normal gameplay, same-package scene changes and shell pause/resume. Those paths
perform no verification reads or hashing. The installed package is verified once
per fresh host session, not once per frame or shell Resume. The launch still uses
the existing owner acknowledgement budget; this adds a bounded verification pass
and does not claim unchanged launch latency for larger packages.

Normal retirement closes the verifier before retiring the host. Recovery drains
it before releasing host data. Cancellation, battery fault and lifecycle changes
stop HASH but retain an executing read destination until Storage completes.
Runtime quiescence/other commands cannot release its clock or acknowledge stopped
ownership while it is busy. An uncertain clock request/release quarantines the
coordinator (active=2), blocks reuse/sleep and requires recovery investigation;
there is no automatic clock retry or assertion of successful rollback.

The read-only `__fw0_machine_metadata_prints.gdb` now reports session, phase,
status, completed verification count, service turns, guard/window/pending and
source identity. Expected running or shell-paused state: matching host session,
active=0, phase=6/PARKED, status=0, guard/window/pending=0. Resume does not increase
the verification count; a new package launch does. These are software ownership
records, not proof of rendered frames or measured sleep current.

Native tests exercise the extracted production coordinator with real
verifier/reader/broker code and simulated clocks, HASH and flash IO. They cover
candidate contention, tick wrap, one-time verification, scratch reuse, shell
pause, scene changes, retirement, queued and in-flight cancellation, timeout,
battery/lifecycle cancellation during HASH, and failed clock hold/drop.
Installed-port, transport, verifier, effects, battery and candidate-owner tests
pass. Machine-host regressions pass 28/29; the remaining canonical pet test is
blocked by the separate uncommitted 92,492-byte fixture exceeding the unchanged
65,536-byte export limit. Battery test doubles were refreshed for existing boot
markers/calendar/streaming dependencies; no battery policy was changed.

ARM Debug: RAM 779,248 bytes (7,184 free), ROM 784,560 bytes, SRAM4 15,480 bytes
(904 free). The persistent job adds 1,120 main-RAM bytes, not another 4 KiB arena.
Gameplay frame media and audio still use the existing resident path; public
limits and egg bytes are unchanged.

Hardware validation completed after the separate shell-shutdown fix: the user
reported no behavioral issues, confirmed STOP2, shell operation and successful
reinstallation. The captured verifier record showed PARKED/status=0, matching
host session, and guard/window/pending=0. These checks validate this installed
verification integration with the existing pet, not flash-backed gameplay media
or larger-package support. No new egg was required for the initial boot check.

### Pending Game-Action Preparation

The synchronous dispatch entry points are preserved. An additive Begin/Resolve
pair now permits Runtime to retain one settled event-chain result while output
preparation waits for Storage/DMA completion. Begin performs no IO and publishes
no effects; PENDING retains the existing dispatch workspace and its calculated
program, state, PRNG and ordered cues. No second scene bank or pixel arena is
allocated. The small caller-owned pending record is not yet instantiated by HW6.

Runtime must exclusively own the live bank, workspace and pending record until
resolution. Later input stays outside that bank; time advance, pause and scene
replacement cannot mutate it during the wait. Source-read destinations and
Display consumers must retire before Resolve releases their borrowed workspace.
The future platform adapter owns completion notification, deadlines, cancellation,
audio/display reservations and publishing after successful resolution. No polling
or blocking read loop is introduced by this core API.

Completion carries a monotonically increasing token. Wrong, old and duplicate
tokens do not touch the pending action; exhausted tokens refuse another Begin.
Success commits the already-calculated chain once. Failure/cancellation consumes
the original root without committing its state, PRNG or cues. Changed bank
identity, activation or revisions reject completion without overwriting or
consuming the newer live bank. Empty, ignored and scene-replacement results keep
their existing semantics and do not create a pending transaction.

Native tests cover delayed commit, rejection, re-entry, old/duplicate tokens,
stale bank, PRNG preservation and token exhaustion alongside existing synchronous
presentation/effect tests. Scene regressions pass 25/26; the remaining canonical
pet test passes an audio-cue count of one to the independently expanded fixture
and fails at scene loading, before dispatch. That fixture/test mismatch is outside
this change. ARM Debug builds with unchanged static RAM (779,384 bytes) and
SRAM4 (15,480 bytes); ROM is 783,384 bytes. The existing unused-helper warnings
remain. Gameplay still uses synchronous admission and resident sprite media;
event-loop integration, initial display, effects and flash frame reads remain next.

### Runtime Preparation Wait

Playback now supports an optional Runtime-owned asynchronous admission adapter
for settled game-action chains. It begins preparation once, retains the existing
dispatch workspace, and waits for the matching operation's result. Success
commits once before the ordinary output publication callback; rejection cancels
reservations without committing the calculated state or cues. The adapter must
retire every borrower of the workspace before returning a terminal result.

The event controller treats PREPARING as an owner wait, not runnable work or a
sleep opportunity. Later input remains in its separate timestamped inbox. The
live game bank, animation time and timers do not advance during preparation.
Pause records its cutoff and completes after earlier accepted work drains.
Preparation and output receipts share the existing bounded owner-wait budget;
it is not restarted between those stages. Timeout wins over late success.
Timeout and host retirement request cancellation once. Retirement refuses to
release scene/package memory while an asynchronous borrower remains active.
The adapter must notify Runtime on completion, including cancellation; repeated
service calls are not the scheduling mechanism.

The adapter record is caller-owned and retains its non-wrapping token history
across bindings. It may be attached/detached only at a drained READY boundary.
No adapter is bound on hardware yet: initial presentation, replacement and
gameplay media retain their existing synchronous paths. This is event-loop
integration, not activation of flash-backed sprite reads or a larger egg limit.
The remaining integration must supply Storage completion notification, clock
ownership, frame loading and output reservations before enabling this path.

Native presentation tests cover delayed preparation, no early publication,
bank/time/pause exclusion, queued input, successful pause after drain, rejection,
in-flight cancellation, timeout and late-success cancellation. Three targeted
host tests also pass: private launch, live scene replacement and periodic output
delay/pause. ARM Debug builds: RAM 779,392 bytes (+8 for two adapter pointers),
ROM 784,912 bytes, SRAM4 unchanged at 15,480 bytes. No new pixel or scene buffer
is allocated. These tests do not measure DMA latency or hardware power.

### Frame Preparation Adapter

`ps_hw6_machine_frames` connects the pending playback admission interface to the
real scene-frame loader and keyed package-read broker. It resumes an exclusively
borrowed PARKED verifier, collects the waiting program's unique frame IDs, reads
their pixel/mask windows into caller-supplied scratch, and offers the completed
private views to an asynchronous output-preparation port. No source bytes are
read directly by Runtime and no second pixel arena is allocated by the adapter.
The metadata/core catalog supplied by the caller must already be validated for
the continuously pinned installed source; this adapter is not a new verifier.

Output preparation must finish borrowing the dispatch program/effects before its
terminal receipt. Success leaves an independent frame reservation ready for the
existing playback commit/publication callback. The adapter detaches its loader
and parks the verifier, releasing its awake guard before reporting successful
preparation, but retains the views and their scratch bytes until all output
consumers retire. The game action is still private until playback resolves it.
This distinction matters because candidate publication renders the initial frame
from those views after preparation has completed. Preparation alone is not proof
that Display has finished reading the pixels.

The optional preparation retirement hook keeps playback waiting until publication
or cancellation has drained the frame reservation. Host retirement checks it even
after the dispatch workspace has been released. Stale tokens cannot release a
newer reservation, and cancellation is idempotent. No additional pixel arena or
flash-clock hold is needed while Display consumes the retained RAM frames.
Failed output preparation or cancellation drains both Display's borrow and any
executing Storage read before closing the parent and releasing the workspace.
A failed guard release or uncertain cleanup quarantines the adapter without
retry, success publication, or permission to reuse its buffers.

The optional preparation `runnable` query distinguishes bounded local work
(projection, beginning the next read, final cleanup) from an owner wait. It
does not itself service IO. Storage/Display completion notifications wake Runtime;
waiting requests are not polled. One configured caller-tick deadline covers the
frame load and output preparation, with unsigned tick-wrap handling. Configuration
is refused while active and preserves dispatch token history between bindings.

Native tests use the production frame loader, verifier and read broker with
simulated physical Storage and Display. Seventeen adapter cases cover byte-accurate
pixels/masks, deduplication, queued/in-flight cancellation, output borrow lifetime,
read/output failures, capacity refusal, deadlines, clock acquisition/release
failure, mismatched identity, repeated preparation without re-verification and
tick wrap, delayed publication, post-preparation cancellation and terminal output
failure. The existing 43 sprite/view cases and playback suite also pass, including
waiting for frame retirement after the ordinary output receipts have drained.
Three targeted host tests pass: private launch, live replacement and periodic
output delay/pause.
The firmware compiles the module; no live adapter instance is bound yet, and
link-time collection removes unused adapter functions. Main RAM remains 779,392
bytes and SRAM4 15,480 bytes; ROM is 785,152 bytes.

Hardware activation still requires the installed-source/catalog binding, scratch
ownership, output reservation/completion hooks and clock/lifecycle integration.
Silent unchanged-display actions must retain their existing no-read fast path.
Initial presentation, scene replacement and transient-frame production remain
separate integration steps. Gameplay still reads resident media on the board;
these tests do not establish physical DMA timing, power use or larger-egg support.

### Nonblocking Display Preparation

The candidate Display exchange now separates queue submission from waiting.
Existing synchronous callers retain their bounded wait and late-completion
cleanup. The new Runtime-only `BeginPlaybackViews` path (candidate mode 7) copies
the waiting program and frame-view descriptor, queues Display once, and returns.
It borrows the caller's entries, pixels, masks and strings without a second copy.
Its inputs must be validated, immutable and pinned through retirement; the live
resident source lease is still required at this intermediate integration stage.

Display publishes its exact completion token before notifying Runtime. `Take`
reports pending until that token arrives, then either retains a reservation for
the existing commit/publication path or retires failed preparation. Successful
preparation does not mean any pixels were presented. `RetirePlaybackViews` drains
publication or an idempotent cancellation before releasing borrowed memory.
Cancelling after publication was queued cannot revoke that work or release its
frames early. Generic candidate reaping deliberately leaves mode 7 to its explicit
retirement caller. Wrong tokens cannot change ownership; tokens do not wrap.

Native tests execute the production submit/take/retire and legacy wait functions
with simulated queue/Display receipts. They cover delayed/immediate completion,
stale tokens, busy/source/activation refusal, malformed view descriptors, queue
failure, preparation/publication failure, cancellation before and after commit,
lost publication wake hints, duplicate retirement and token exhaustion. The
existing candidate rendering, transient rendering, runtime text and playback
tests pass. ARM Debug builds: RAM 779,400 bytes, ROM 785,264 bytes and SRAM4
15,480 bytes (before hardware binding; unused new entry points are discarded).

No gameplay caller uses the new exchange yet. The frame-loader scratch binding,
audio admission and Runtime lifecycle connection remain before target activation.
No new GPDMA path, larger-egg support, clock-policy change or power evidence is
claimed by this checkpoint.

### Output Retirement Ordering

Integration review found a circular wait between playback and the new explicit
frame reservation: admission requires the candidate slot to be idle, but playback
previously waited for admission to finish before calling frame retirement. The
mode-7 reservation deliberately stays busy until that retirement call. Connected
as-is, successful publication could therefore remain waiting until timeout.

Playback now samples output receipts, services frame retirement even while output
is waiting, and rechecks admission after retirement completes. A latched output
failure requests cancellation; WAIT by itself does not. Frame retirement still
requires the exact Display completion before releasing pixels, and pending audio
still prevents the overall transaction from completing. The synchronous path
without a retirement hook retains its existing behavior.

A combined native regression runs production playback completion, admission
drain checks and candidate retirement together. It failed before the change and
passes afterward, covering Display-first and Audio-first completion, Audio failure
while Display is pending, Display failure while Audio is pending, and duplicate
completion checks. Existing cancellation cases, the playback suite and all 17
frame-adapter cases pass. ARM Debug builds with unchanged RAM (779,400 bytes) and
SRAM4 (15,480 bytes); ROM is 785,288 bytes. These simulated owner receipts do not
establish hardware behavior. The new gameplay frame path remains unbound.

### Loaded-Frame Audio Admission

Machine admission now exposes Begin/Take/Retire operations for already loaded
frame views. They share the synchronous path's existing handoff, cadence/deadline
checks and audio reservation, rather than duplicating those policies. Begin keeps
the existing bounded handoff but does not wait for Display preparation. No audio
or display publication occurs before successful Take and the ordinary dispatch
commit callback. Failed submission/preparation or drained cancellation cancels
uncommitted audio. Published audio still requires its independent delivery receipt
and the existing voice-stop barrier before package memory can be retired.

Display reuse accepts a zero candidate token and does not require frame views or
a Display submission. A silent unchanged action skips handoff; an audio-only action
still performs handoff and reserves its cue batch. The integration caller must
select that path before loading frames to preserve the no-read fast path. Transient
effects retain the existing behavior: release the validation reservation and let
the awake producer own output rather than publishing an autonomous waiting frame.

The caller serializes the admission context and maps its dispatch token to the
candidate token until retirement. This is not yet the frame-loader callback
binding, scratch allocation or Runtime lifecycle hookup. No scene replacement is
enabled through these new entry points; its existing path is unchanged.

Combined native tests exercise production admission and candidate operations with
simulated Audio/Display owners: no premature cues, busy/stale-token refusal,
handoff/audio/queue/preparation failures, cancellation before and after preparation,
publication with pending audio, silent/audio-only reuse and transient handoff.
Playback and retained-boundary regressions pass. ARM Debug builds with unchanged
RAM (779,400 bytes) and SRAM4 (15,480 bytes); ROM is 785,344 bytes. No extra frame
arena or live admission state is allocated. Hardware activation remains pending.

### Frame Callback Binding

`ps_hw6_machine_frame_binding` supplies the frame loader's output callbacks using
the production loaded-frame admission API. Its caller-owned record maps a dispatch
token to the candidate token through preparation, commit and retirement. Stale
take/cancel/retire calls do not affect the current operation. The record and its
loader/admission contexts stay stationary until all owners drain; configure refuses
rebinding a live record. It allocates no pixel memory.

The outer playback preparation callback selects display reuse before invoking the
loader. Silent unchanged output performs neither a loader Begin nor a Display
submission. Audio-only unchanged output also skips loading, but retains the normal
handoff, cue reservation and commit requirements. Transient work or an effect
producer that owns output cannot take this bypass. Changed visuals delegate to
the frame loader, then to asynchronous Display preparation. Output admission still
uses its existing bounded platform handoff; it does not wait for Display/Storage
receipts. Completion notifications remain the service trigger.

Combined tests run the production binding, admission, candidate and playback
completion code with a simulated loader boundary and Audio/Display receipts.
They cover changed output, silent/audio-only bypass, stale tokens, cancellation
while Display is queued, reuse cancellation and pending audio after frame
retirement. The independent 17-case production frame-loader suite also passes.
ARM Debug builds with unchanged RAM/ROM/SRAM4 (779,400/785,344/15,480 bytes): no
live binding instance is allocated, and unused functions are link-time discarded.

Live-host scratch/catalog assignment, source/clock lifecycle coordination and
Runtime attachment remain before hardware activation. This checkpoint does not
claim external-flash gameplay reads, measured DMA latency or STOP2 evidence.

### Frame Scratch Reservation

The frame callback binding now requires an explicit Runtime-owned scratch
reservation port. Changed output acquires it before beginning any frame read;
silent and audio-only display reuse do not acquire it. Acquisition failure grants
no ownership and starts neither loading nor output admission. This reservation
is separate from the verified source's flash/clock guard: parking flash after
preparation cannot release RAM still borrowed by Display.

Successful preparation retains scratch through publication. Terminal output
retirement releases it once. Failed preparation releases it only after the loader
reports all borrowers drained; pending cancellation cannot release it. A failed
release quarantines the binding, preserves its token/reservation and reports
RECOVERY_REQUIRED. There is no automatic release retry or permission to reuse
memory; the caller must route the quarantined operation through fault handling.

Combined native tests use production binding/admission/candidate code with a
simulated loader and owner receipts. They cover no-claim reuse, refused acquire,
failed submission, cancellation with outstanding Display work, publication and
pending audio, and failed release without retries. The independent production
frame-loader cases also pass. ARM Debug builds with unchanged RAM/ROM/SRAM4
(779,400/785,344/15,480 bytes); the live host does not yet instantiate this binding.

Before target activation, the platform must implement the reservation against
the shared candidate workspace, excluding legacy candidates and transient effect
copies while allowing the reservation's own Display submission. It must also bind
the validated catalog and scratch layout, attach preparation to the active host,
and distinguish gameplay frame work from launch verification in media service and
retirement. These connections remain pending; gameplay still uses resident media.

### Platform Frame Scratch Loan

Runtime can now exclusively borrow the existing candidate byte arena and its
projection snapshot/model through the platform candidate API. Frame descriptors
occupy the front of the arena, with the remaining bytes available for pixels and
masks. No second pixel arena or projection workspace is allocated. The caller
retains a stationary view descriptor as the submission identity and supplies a
nonzero serialized loan token; the frame binding must retire before token reuse.

While held, legacy candidate copies, detached candidate preflight and transient
effect acquisition/submission refuse work. Only the loan owner's view may enter
the asynchronous loaded-frame candidate path. Display-job idleness remains
distinct from scratch availability so the loan cannot block its own admission.
Both STOP2 checks, owner-stop reporting and runtime-command admission separately
include the loan. Candidate completion/reaping does not release scratch: its
owner explicitly releases after read and output retirement. Wrong-token release
or outstanding Display/effect work leaves the loan intact.

Native tests cover the real platform loan and candidate submission/retirement,
competing legacy copies without changed bytes, and effect refusal. Host tests use
simulated owner receipts, not physical flash or DMA. The live machine host has
not yet attached this loan to its frame binding: catalog setup, playback attachment
and shared verifier service/retirement coordination still precede hardware enable.
No external-flash gameplay or STOP2 hardware result is claimed here.

### Recovery Preparation Drain

Runtime recovery now advances pending frame cancellation before closing the
media session or requiring candidate idleness. A loaded-frame candidate needs
explicit retirement; ordinary reaping cannot make that candidate idle. Waiting
for idle before servicing cancellation could therefore prevent recovery from
ever reaching final host retirement.

The host exposes bounded preparation draining while RETIRING. It does not detach
the scene or release source/metadata ownership. Recovery retains its existing
deadline, waits for outstanding Storage/Display work, and treats terminal drain
errors as recovery failure. Failed recovery retains ownership rather than
reusing potentially borrowed memory. Stopped-host retirement also advances this
drain before its owner-idle check; final retirement retains its existing checks.

A native regression exercises production recovery/drain functions with simulated
Storage and Display completion in either order, timeout across tick wrap, invalid
host state, terminal cancellation failure and late receipts after failure. Removing
the drain call makes the regression fail. This is ordering evidence, not physical
DMA or flash validation. The broader machine package suite passes 28 of 29 tests;
the pending expanded canonical pet fails export at 92,492 bytes against the current
65,536-byte profile before its native test executes. That fixture is unchanged by
this correction.

ARM Debug builds at RAM/ROM/SRAM4 779,400/785,648/15,480 bytes. No new RAM is
allocated. Live external-flash frame loading remains unattached; this correction
prepares its recovery path without enabling it or claiming hardware validation.

### Asynchronous Initial Presentation

Playback can now attach preparation before its first STARTING service as well
as at a drained READY boundary. Initial presentation and shell republish use
that adapter when attached; the existing synchronous path remains unchanged
when no adapter is supplied. This removes a startup-only synchronous assumption
before connecting the live frame loader. Same-package scene replacement still
uses its separate synchronous host path and is not converted by this checkpoint.

Initial preparation retains the projected program and activation effects in the
existing dispatch workspace. It consumes a nonzero token from the same sequence
as later roots, refuses token exhaustion, and does not stage/replay logic entry.
Only successful preparation with matching bank identity/revision/serial may
publish output and apply projected phase alignment. Rejection, cancellation or
stale identity leaves the bank unchanged. The workspace stays borrowed until
terminal take; frame retirement can continue to hold playback after that. Shell
republish does not replay the consumed entry audio. Input, time advancement and
pause cannot bypass unfinished output.

Native presentation tests exercise delayed initial preparation, rejection,
idempotent cancellation, stale-bank refusal, token exhaustion, deferred/failed
frame retirement, repaint without duplicate audio and a subsequent ordinary
root. Controlled projected phase alignment verifies commit-only application.
Production event-loop tests cover owner waits, bounded local continuations and
deadline-first cancellation, including a success offered exactly at expiry.
These tests simulate owner receipts; they do not measure flash/DMA or visible
pixels. Candidate and recovery regression tests also pass.

ARM Debug builds at RAM/ROM/SRAM4 779,408/786,248/15,480 bytes: eight additional
RAM bytes for initial-preparation state across two host playback records, with
no new frame buffers. Live attachment, catalog binding and shared media-service
routing remain pending. Gameplay still uses the resident egg on hardware.

### Shared Media Service Handoff

The Runtime media coordinator now exposes a session-keyed frame borrow/return
boundary. Borrow transfers servicing responsibility for the parked verifier,
not its source lease. It requires the matching prepared/running host session,
completed verification, released initial window and no guard or pending read.
It performs no IO. Each monotonically numbered host session can borrow once;
duplicate or stale calls leave ownership and output untouched.

While borrowed, playback drives frame reads and their deadlines. The launch
service neither steps the verifier, consumes a read result, closes the session
nor applies its expired integrity-check budget to gameplay. Notifications still
wake Runtime; playback decides whether bounded local work or an owner wait is
needed. A parked session retains verification through shell pause without
additional reads. Active reads/guards and non-parked borrowed state block media
idleness; separate frame-scratch and Display barriers still govern sleep.

Cancellation, battery fault and an incompatible lifecycle during active work
request host fault recovery without closing the borrower's read destination.
Recovery must drain playback, return the borrowed session, then retire media.
Return refuses active guards, reads, initial windows, frame-scratch loans and
quarantined ownership. Only a drained PARKED or CLOSED parent can be returned.
Returning does not itself close the source or permit re-borrowing that session.

Native coordinator tests use the production verifier and installed read broker
with simulated hardware completion. Twelve scenarios cover existing launch
behavior plus frame continuation past the launch deadline, parked shell pause,
wrong/duplicate session calls, scratch and quarantine refusal, and cancellation,
battery or lifecycle interruption with late Storage completion. They verify the
launch service does not consume the frame receipt. Recovery and candidate tests
also pass; no physical DMA, latency or STOP2 evidence is claimed.

ARM Debug builds at RAM/ROM/SRAM4 779,416/786,416/15,480 bytes, adding eight bytes
of session bookkeeping and no buffer. Borrow/return callers remain unattached
on hardware. Live host/catalog/frame-binding integration must use this handoff
and return it after preparation drains, before media retirement.

### Replacement Frame Admission Prerequisite

Loaded-frame admission now accepts a private same-package destination as well as
the current scene. Replacement requires active machines, the exact current
source activation, its non-wrapping successor activation, and a bounded nonzero
destination scene ID. Active source, lifecycle, shell page, frame-scratch owner
and source-lease checks remain shared with ordinary playback admission.

Acceptance queues Display preparation only. It neither changes the active scene
nor publishes pixels. The host must commit the destination identity before
committing output. The existing exact-token take/retire protocol retains all
borrowed frame memory through delayed completion, cancellation and publication.
Audio admission remains coordinated by the existing machine admission context.

Native tests cover invalid replacement identities, delayed Display completion,
explicit output commit, cancellation while Display still owns frames, and final
publication retirement. These simulate owner receipts, not visible hardware
output. Candidate/presentation suites and 28 package regressions pass; the known
canonical-pet case exceeding the resident package limit is excluded. ARM Debug
builds with unchanged RAM/ROM/SRAM4 totals of 779,416/786,416/15,480 bytes; the new
live path remains unattached and unused code can be removed by the linker.

This checkpoint does not convert the host's synchronous replacement lifecycle.
Pending destination retention, deadline/cancellation draining and preserving the
frame-preparation attachment across a successful switch remain required before
live frame loading can be attached. No new hardware behavior is claimed.

### Asynchronous Host Scene Replacement

When a preparation adapter is attached, the host now retains the private
destination, its initial program and ordered exit/entry effects until terminal
preparation. The dispatch workspace remains borrowed and is not rebuilt while
reads are pending. The adapter uses the stationary active admission address;
the successful switch preserves its attachment and token history. The source
scene is not replaced until preparation and destination checks succeed.

The existing owner timeout bounds preparation. Runtime waits for an owner
notification or a bounded local continuation; a success arriving at the deadline
is cancelled rather than committed. Retirement cancels once, drains terminal
take, then drains retained frame output before allowing media or metadata reuse.
Rejected asynchronous work preserves the source bank but enters fault recovery:
a failed loader may have closed its read session, so ordinary source execution
cannot safely be assumed available. Pre-admission and legacy synchronous
rejection behavior remains unchanged.

Native host tests cover delayed success, retained attachment on another switch,
shell pause/resume, rejection, stale destination revision, timeout, success at
expiry, explicit retirement and delayed cancellation/output retirement. The
existing owned-metadata replacement regression also passes. These are simulated
owner completions, not hardware latency or sleep measurements. All 28 applicable
package tests plus candidate, presentation and recovery suites pass. The full
package suite's remaining canonical-pet error is the known 92,492-byte fixture
exceeding the still-active 65,536-byte profile limit.

ARM Debug builds at RAM/ROM/SRAM4 779,432/787,640/15,480 bytes: 16 extra bytes of
host bookkeeping, no new frame arena. Live adapter/catalog attachment remains
pending; existing hardware still uses resident media and synchronous replacement
when no adapter is supplied.

### Gameplay Wait Routing

The Runtime receive-wait and machine-wait entry points now distinguish busy
media from ownership of scheduling. Launch verification retains its original
wait path. Once playback borrows the media session, both entry points allow
playback's bounded local continuations, owner waits and deadlines to determine
the next turn. A busy frame reader no longer overrides those decisions with
the heartbeat fallback. Media busy still blocks STOP2 and competing owner
commands; this change does not grant sleep or release any buffer or clock.

A native regression exercises both early-return checks and the complete machine
wait function. It covers ready work, pending reads, short/expired deadlines,
recovery, unchanged launch waits and non-Runtime routing. Restoring either old
check independently makes the regression fail. Unrelated peripheral scheduling
branches are omitted from this focused harness. No hardware timing is claimed.

ARM Debug builds at RAM/ROM/SRAM4 779,432/787,680/15,480 bytes, unchanged RAM and
40 additional ROM bytes. Live frame/catalog attachment remains pending.

### Live Installed Frame Attachment

Installed machine startup now attaches the asynchronous frame preparation
adapter after host Start and before its first playback service. It borrows the
already verified, continuously pinned installed source. A small package catalog
is validated from the matching resident metadata; ordinary sprite pixel/mask
reads then use the Storage-owned external-flash reader, not the resident egg.
The existing candidate frame scratch is reserved per preparation and retained
until Display and playback retire their consumers. There is no new pixel arena.

The parent verifier parks between preparations without an awake guard. Its
source lease remains held through idle, STOP2 and shell pause. Retirement must
drain host preparation before returning the borrowed session and closing the
parent. An attachment failure enters existing recovery, not a silent resident
fallback. The scratch-layout accessor describes addresses only; it grants no
ownership or access before the token-based acquisition succeeds.

This is not fully nonresident gameplay. The resident package still supplies
metadata, audio and awake transient effects; the package-size limit is unchanged.
The existing machine metadata GDB helper reports the borrowed session, binding,
scratch ownership and latest loaded frame counts. These are software observations,
not measured flash latency, visible output or sleep-current evidence.

ARM Debug builds at RAM/ROM/SRAM4 780,072/794,872/15,480 bytes: 640 extra RAM bytes
for catalog and adapter bookkeeping. Native checks cover startup ordering,
identity/refused attachment, borrowed-session retirement and existing loader,
candidate and host behavior: 38 applicable tests pass. The known 92,492-byte
canonical-pet fixture still exceeds the 65,536-byte resident profile and is
excluded from that count. Hardware launch, controls, shell resume, replacement
installation and STOP2 remain to be checked on the unchanged installed fixture.

Hardware follow-up: the user reports all requested checks passed, with no
behavioral anomalies. The post-reinstall capture has host/media/borrowed session
2, source generation 48 and size 27,696, ten STOP2 entries, parked verifier with
guard/window/pending zero, and nine loaded frames using 5,232 pixel/mask bytes.
Effect submissions/completions are 29/29. The capture also has retained frame
scratch (phase RETAINED, scratch=1), so it does not prove complete scratch drain
at that instant. Retaining RAM frames is distinct from an active flash read;
the helper's settled scratch=0 expectation must not be treated as universal.

### Awake Effect Frame Loader

The next internal component prepares one immutable effect render model using
the existing single-model frame loader and continuously pinned verifier. It
resumes the verifier for bounded external-flash reads, then parks it before
offering the completed RAM frame views. Repeated sprite references share one
loaded frame. The caller supplies and exclusively reserves existing scratch;
this component adds no pixel arena, physical IO implementation or live instance.

READY retains the views for Display until explicit Release confirms that every
consumer has retired. Loading deadlines cannot invalidate these completed RAM
views. Cancellation during reads instead closes/drains the parent and retains
the destination through any late Storage completion. A failed guard release
quarantines the job without retry or permission to reuse its memory. Runnable
distinguishes local work from waiting for an owner receipt; it is not a polling
request. The verifier and model remain stationary and source-matched.

Native tests cover opaque/masked reads, duplicate references, empty models,
repeated preparation, source mismatch, refused guard, capacity/metadata errors,
queued/executing cancellation, timeout, tick wrap, IO failure, retained output
and failed guard release. Existing sprite/model/program/frame tests also pass.
These simulate physical completion, not display pixels or elapsed hardware time.
ARM Debug builds at unchanged RAM/ROM/SRAM4 780,072/794,872/15,480 bytes because
the new unattached component is removed by the linker.

Live effect-player submission, owner-wait routing, shell/stop draining and final
autonomous restoration still need connection. Effects and audio remain resident
on hardware; this checkpoint needs no firmware flash or egg reinstall.

### Live Awake Effect Frames

Installed gameplay now attaches the single-model loader to the awake effect
player. Each sampled model remains immutable through asynchronous Storage reads
and the Display completion receipt. Local loader work runs in bounded turns;
pending reads and display transfers use owner waits. The player preserves its
logical playback timeline rather than restarting an effect after each read.

The loader borrows the same verified installed source as ordinary frame
preparation and reserves the existing candidate scratch. Only the registered
frame-view owner can submit that scratch to Display. RAM views remain reserved
until Display drains; cancellation also waits for outstanding Storage writes to
finish before releasing scratch. Scratch is released before the final
all-owners-stopped check. Host retirement drains this work before closing the
shared media session. Failed cleanup quarantines resources without hidden retries.

Shell yield completes the sampled final frame and existing restoration, then
retains the loader attachment across clean resume. Final autonomous-animation
restoration still uses the resident package, as does audio. This checkpoint does
not remove the resident package or increase the package-size limit.

Native coverage exercises delayed reads, immutable sampled models, Display
receipts, shell yield/resume, timeouts, IO failures, cancellation during both
Storage and Display ownership, and retirement ordering. The metadata helper now
reports effect loader attachment, loading/scratch/quarantine flags and the last
model's frame count and pixel/mask bytes. Legacy owned-copy counters do not count
these flash-loaded frames. Ordinary retained RAM scratch is not an active read.

ARM Debug builds at RAM/ROM/SRAM4 780,368/797,552/15,480 bytes: 296 additional RAM
bytes, with no new pixel arena. Hardware feeding/effects, shell resume, replacement
installation and return to STOP2 require validation on the existing installed
fixture; no egg rebuild is required for that test. Native results do not measure
visible cadence or flash latency.

All 42 applicable native tests pass, including the recovery-drain and actual
Display-owner admission harnesses. The unrelated 92,492-byte canonical-pet test
remains excluded because it exceeds the unchanged resident-package limit.

The first hardware run reported no behavioral anomalies and seven STOP2 entries,
but effect attachment/token/frame counts were all zero while resident-copy
completions were 3/3. It did not exercise flash-loaded effects. Startup had bound
the effect player before the frame source existed, and later source attachment
did not revisit effect loading. Source attachment now explicitly attaches the
existing effect player after successful ordinary-frame configuration. Subsequent
effect binding also checks attachment without restarting an already-bound player.
The attachment-order regression exercises both source/player arrival orders,
idempotence, refusal, and scenes without effects; a source-order check verifies
the live host calls attachment after preparation configuration. Hardware checks
must be repeated and show attachment=1 plus nonzero effect loading history.

Follow-up hardware capture confirms attachment=1, effect token=1 and DONE/status=0,
with seven frames and 2,880 pixel/mask bytes, no held effect scratch or quarantine,
and zero resident effect copies. The verifier is parked without IO resources;
three STOP2 entries and blocker mask zero are recorded. This demonstrates the
flash effect path and cleanup, not measured cadence or transfer latency.

### Restoration Program Loading

The effect frame loader now also accepts a complete waiting-animation program,
using the existing program projection/unique-frame collection implementation.
It shares the same verifier, scratch loan, READY/Release lifetime and bounded
read/cancellation paths as single-model preparation. Projection requires the
existing snapshot/model scratch; no new RAM arena or live job is added.
The program is immutable until preparation ends, and prepared views stay valid
until every Display borrower retires. Referenced hidden sprites are included,
consistent with ordinary program loading.

Thirty native effect-loader scenarios cover both entry paths, including multiple
animation steps, duplicate frame references, masks, capacity and metadata errors,
late reads, timeout, cancellation, tick wrap, IO errors and guard-release failure.
All four loader test methods and the presentation regression pass. ARM Debug
builds at RAM/ROM/SRAM4 780,368/797,720/15,480 bytes, with unchanged RAM.

This is a preparation-only checkpoint. The live effect player still restores its
autonomous program through the resident path. The next connection must retain
loaded views through asynchronous Display preparation, publication and retirement
before releasing the effect lease. No hardware reflash or egg reinstall is needed
to validate this unattached program-loading entry point.

### Live Flash-Backed Effect Restoration

The installed effect player now loads the complete restoration program through
its existing flash adapter. It reserves the same candidate scratch, parks the
verifier after loading, and submits loaded views through nonblocking Display
preparation. Only a successful preparation is published. Frame storage remains
reserved until publication and exact candidate retirement complete, then the
effect lease is returned. Audio remains resident-backed; the whole-egg RAM
allocation and size limit are not removed by this checkpoint.

RESTORE now borrows the host dispatch workspace across owner receipts. Existing
event routing services this phase before another transaction; the player checks
workspace identity and unchanged presentation state. Aligned clip phases commit
only when publication is accepted. Cancellation drains outstanding reads or
Display borrows before releasing scratch; it cannot revoke an already queued
publication. All waits retain the existing bounded timeout policy.

Native cases cover delayed loading/preparation/publication, natural completion,
shell yield and resume, cancellation at each ownership boundary, preparation
failure and restoration timeout. The 42 applicable regression tests pass; the
known oversized canonical-pet case remains excluded. ARM Debug uses
780,376/798,624/15,480 RAM/ROM/SRAM4 bytes, eight additional RAM bytes and no new
pixel arena. The read-only helper reports completed flash restorations since
player bind, outstanding candidate and workspace ownership. Those observations
do not establish visible cadence or current.

Hardware validation is pending: flash firmware without reinstalling the egg,
exercise feeding/cleaning, shell entry and resume, return to STOP2, then replacement
installation. Capture after another completed action following resume: completed
restorations must be nonzero, with candidate/workspace and loader ownership clear.

The subsequent hardware run reported no behavioral anomalies and one completed
flash restoration with candidate/workspace released. The dump caught a later
ordinary preparation still loading; its live guard was not a settled-state leak.

### Installed Audio Window Binding

Installed machine startup now binds validated audio assets to package offsets
after the installed verifier and source pin are established. The existing Audio
window reader and Storage read broker supply ADPCM bytes from external flash.
The catalog switch is atomic on refusal, preserves cue metadata, and is
idempotent. Embedded activation remains resident-backed. Same-package scene
changes and shell resume retain the binding; fresh activation rebuilds it.

No decoder, buffer allocation, clock profile, package size limit or whole-egg
allocation changes in this checkpoint. This isolates source selection before
removing the resident copy. Native tests cover successful binding, repeat binding,
empty catalogs, wrong sources and invalid asset ranges without partial mutation.
Hardware validation remains pending: play a real cue, observe audio and STOP2,
exercise shell resume and replacement installation, then inspect the read-only
machine metadata helper. Read/decoded counts are not proof of audible quality.

Hardware subsequently passed with no reported behavioral anomalies: generation
54, package-backed audio, two completed source reads / 7,943 bytes / 15,167 decoded
samples, no failures or underruns, and no pending prefetch. Restoration completed
with temporary resources released; the verifier was parked with no guard/window/
pending read. Five STOP2 entries and a zero current blocker mask were captured.

### Remaining Resident Dependencies (3173726 Audit)

Flash-backed media playback does not yet permit reclaiming the resident egg.
The remaining live dependencies are:

| Consumer | Current dependency | Replacement required |
| --- | --- | --- |
| Runtime installed launch and `PS_HW6_MachineHost_PrepareInstalled` | Explicitly require resident size equal to package size. | Installed identity plus verified metadata admission, without a complete blob. |
| Host `PrepareSource` / `FinishPreparation` | Decode and activate through whole-package visitors; initial display admission also receives the blob. | Reuse detached semantic verification and scene-image loading before publishing a playable scene. |
| Host scene replacement | `PS_MachinePackage_DecodeWithStorage` revisits the resident package for the destination. | Load the destination into the inactive metadata bank, preserving the current scene until preparation succeeds. |
| Host `AttachFrames` | `ResidentChunk` supplies core catalog, asset and string tables to both ordinary and effect loaders. | Give these tables explicit owned lifetimes; pixel reads being detached does not detach their metadata. |
| Scene runtime owned binding | Checks copied objects against original resident spans and the active loader catalog, including during `MachineMatches`. | Validate source identity, scene identity, activation and workspace loan without consulting the original blob. Do not simply bypass these checks. |
| Audio activation | Asset/cue descriptors are copied, but currently populated by whole-egg activation before `BindPackageAudio`. | Populate the same bounded descriptor catalog from validated audio metadata and package offsets before accepting commands. |
| Playback/effect binding and source leases | APIs still carry blob identity and retain the complete resident-buffer lease. | Audit each downstream validation/fallback before replacing that identity with the pinned installed source. |

Reuse `PS_MachineImageLoad_BeginCatalog`: it already loads the selected graph,
objects and controls plus shared strings, assets and animations into caller-owned
RAM through bounded reads. It does not load pixels, audio payloads or other scene
graphs. Its READY state is only loaded metadata, not semantic or display approval.
All-scene validation and cross-scene package-variable checks must remain intact.

Implementation order:

1. Provide owned runtime catalog/scene admission independent of resident spans,
   with source/scene/loan mismatch and lifetime tests. Keep the existing route
   operational while that replacement is verified.
2. Connect the existing scene-image reader to initial launch and destination-scene
   preparation, including entry actions, shell resume, cancellation and rollback.
3. Populate audio descriptors and frame metadata from owned validated tables;
   detach remaining blob-based admission and fallback consumers.
4. Stop whole-egg loading for installed machine packages only after those paths
   pass together. Then reclaim/reassign RAM and change the supported package limit.
   Embedded and non-machine routes must remain explicitly supported or refused,
   not silently redirected through an incomplete blob.

RAM demand will still depend on scene metadata and bounded media working sets,
not only package byte size. Shared tables are currently loaded as complete tables;
their capacity must be reported honestly rather than promising unlimited scene
complexity. Acceptance must include a package larger than 64 KiB, multi-scene
replacement, real SFX, effects/restoration, shell resume, reinstall and STOP2.
No firmware behavior or allocation changed in this audit checkpoint.

### Detached Runtime Scene Binding

`PS_SceneRuntime_BindLoadedMachineScene` and its replacement counterpart now
provide an internal publication path without an original resident blob. The
caller must already have completed semantic/media/cross-scene and display
admission, decoded the exact READY image, and accepted the workspace loan.
These APIs check identities and containment; they do not replace that admission
or independently ask Storage whether a loan is accepted.

The binding checks catalog/source/scene slots, all six image spans against the
loan and indexed lengths, decoded object span identity, package and scene
activation, and the verifier's retained lease. Ongoing matching uses a stationary
verifier and saved lease identity rather than the old resident catalog. Parking
the verifier preserves matching; closing it, releasing/changing its lease or
changing its source invalidates matching. The loading job may be released after
publication, but its shared verifier and metadata must remain alive. Replacement
requires the same source/verifier and distinct, non-overlapping metadata banks;
refusal does not replace the active scene.

This path is not yet connected to live host startup or scene replacement. Existing
resident APIs remain unchanged. The probe source enumeration remains the existing
installed-source value; it must not be interpreted as proof of whole-egg residency
for this new API. No package limit, flash IO or sleep policy changes. ARM Debug
builds at 780,392 / 799,296 / 15,480 bytes (RAM / ROM / SRAM4); the binding retains
16 additional bytes for its verifier pointer and lease identity, not another arena.

Native publication tests use the production binding block without a resident
catalog: invalid identities, slots, spans, activation, capacity and bank are
refused; parked matching, stale-pin rejection and inactive-bank replacement are
exercised. No hardware validation is claimed for the unconnected entry points.

### Initial Preparation From Loaded Metadata

`PS_SceneRuntime_PrepareLoadedMachineScene` connects a completed selected-image
read to private decoding and initial runtime state. It shares the loaded-image
identity/containment checks with publication, rejects an active scene, and uses
the next scene activation plus the accepted loan's package activation. No whole
egg or resident catalog is passed to this preparation path.

This is not a new reader or executor. The existing image loader still owns reads,
deadlines and cancellation. The caller supplies the admitted catalog and audio
cue count after all-scene/media checks. The helper decodes the owned spans and
initializes private runtime storage; it performs no IO, entry actions, output
admission or publication. Invalid source/image identity leaves private outputs
unchanged; decoding/initialization failure clears them. Outputs and inputs must
be disjoint and stationary. Authored activation remains pending for the existing
activation step, including any required fresh local-time sample.

Native tests pass through actual metadata reads for both fixture scenes and
exercise source mismatch, active-scene refusal, malformed graph cleanup and an
authored entry event that must remain pending. The entry-event test poisons the
original package before preparation. Existing loader tests retain cancellation,
timeout, late completion and source/arena retirement coverage.

Live host startup is not switched in this checkpoint: it still publishes the
resident catalog before installed verification. Catalog initialization and that
ordering must be migrated before this preparation path can replace it. ARM Debug
remains at 780,392 / 799,296 / 15,480 bytes (RAM / ROM / SRAM4); unconnected entry
points are discarded by the linker. No reflash or hardware claim is needed here.

### Audio Catalog From Verified Metadata

`PS_EggStateLoader_ActivateVerifiedAudio` initializes the existing bounded audio
descriptor arrays from a completed media-verification result and its catalog,
without a resident egg. It copies cue settings, encoded lengths, sample counts
and package-relative flash offsets; no sound payload or metadata pointer is
retained. There is no new allocation or IO.

Runtime must serialize activation after Audio is stopped and drained. The media
result and catalog must remain immutable during activation, and the exact source
pin must survive until Audio retirement. READY supplies the completed payload
validation witness; this API is not a replacement for media verification.
Source/lease identity, indexed audio slots, descriptor lengths and bank bounds
are checked before changing the catalog. Refusal preserves the previous catalog;
a verified absent audio group clears its cues. A parked verifier is accepted.

Native tests exercise descriptor offsets beyond 64 KiB, metadata independence
after copying, empty audio, parked verification and failure without partial
publication. These use synthetic completed verification records; actual payload
verification remains covered by the separate media-verifier tests.

This entry point is not connected to live startup yet. Graphics/text catalog
initialization and startup ordering remain to be migrated. The whole-egg RAM
allocation and current package limit are unchanged. ARM Debug remains at
780,392 / 799,296 / 15,480 bytes (RAM / ROM / SRAM4). No reflash is required for
this unconnected checkpoint, and no new hardware validation is claimed.

### Graphics And Text Tables From Loaded Metadata

`PS_SceneRuntime_GetLoadedFrameTables` supplies the asset descriptors and text
table already held in the accepted scene workspace. Existing flash frame readers
accept these spans plus the admitted catalog; they do not require a resident
sprite bank. This helper shares the selected-image identity and containment
checks used by detached scene preparation/publication. Refusal leaves both output
spans unchanged. A scene without sprite metadata returns an empty asset span.

These are borrowed metadata views, not copies of pixels or a second catalog.
The caller must already have completed semantic/media admission and must retain
the catalog, metadata loan and exact source pin through all consumers, including
effect/restoration work. Releasing the loading job alone is allowed; returning
or overwriting the metadata loan is not. No IO, allocation, display publication,
scene activation or sleep-policy change occurs here.

Native tests cover both banks, parked-source acceptance, stale source/closed
parent rejection, malformed bounds/slots, unchanged outputs on refusal and
metadata survival after discarding the loading job. The actual image-reader
fixture also exercises both selected scenes and setup after poisoning original
egg bytes. These checks do not substitute for sprite payload validation.

Live host attachment still takes its tables from the resident egg. Startup must
be reordered before connecting these views and the verified audio catalog to
that path. The whole-egg allocation is still present. ARM Debug remains at
780,392 / 799,296 / 15,480 bytes (RAM / ROM / SRAM4); no reflash or hardware
validation is required for this unconnected helper.

### Installed Startup Verification Before Publication

Live installed launch now enters `PS_MHOST_VERIFYING` (8) before publishing the
scene. `PS_HW6_MachineHost_BeginInstalled` retains the resident source, matching
flash identity and metadata regions, but does not activate the loader catalog,
execute entry actions or expose a runtime. The existing bounded installed
verifier runs against external flash while this unpublished host remains pinned.
Runtime's launch wait uses verifier notifications/deadlines, not the absent
Power entry request. All existing state values remain unchanged.

After verification releases its read window and parks, Runtime calls
`PS_HW6_MachineHost_CompleteVerification`. It requires the exact epoch,
generation and size, a live matching lease and a successful non-pending PARKED
result. Refusal leaves the unpublished host intact for normal recovery. Success
performs existing semantic/display preflight and publication; authored local-time
entry checks may still wait for Power before preparation finishes. Start, frame
attachment and the first output receipt follow as before. Recovery closes the
verifier before final host retirement releases its sources and metadata.

Pending machine launch also owns the runtime-handoff display before a scene is
published. Shell rendering keeps the previous boot/workflow screen instead of
rendering the no-scene fallback during verification. Shutdown and error pages
remain renderable. Native tests execute the UI dispatch function across pending,
active, shutdown and handoff combinations.

For startup latency evidence, keep the installed egg unchanged and pause promptly
after its first visible screen. Capture `__fw0_boot_timing_prints.gdb`,
`__fw0_tracex_prints.gdb` and `__fw0_tracex_dump.gdb`. TraceX starts at ThreadX
initialization, not main; ring wrap may lose startup. The dump helper preserves a
timestamped sibling of the latest snapshot. Capture this before arming a wake
trace, which restarts recording.

For a separate wake capture, use `__fw0_machine_wake_trace_enable.gdb`, resume
with debugger controls, allow sleep, then wake once with the joystick. After
the device settles, pause and capture `__fw0_machine_wake_trace_prints.gdb`
and `__fw0_tracex_dump.gdb`. Require the helper's completed/frozen checks;
verify the wake classification rather than assuming the joystick was first.
DWT timestamps exclude STOP2 and must be interpreted with clock changes.
Trace overhead and debugger effects mean PPK2 remains the current and wall-time
reference. Thread scheduling alone does not prove rendering or flash IO.

This checkpoint changes live ordering, not the decoder or package size limit.
Resident semantic decoding and catalog activation remain until the loaded-image
and verified-media paths are integrated. The immediate `PrepareInstalled` API
remains for compatibility tests; live Runtime uses the deferred entry point.
No new RAM buffer, polling loop or clock policy is introduced. ARM Debug uses
780,392 / 799,792 / 15,480 bytes (RAM / ROM / SRAM4).

Native checks exercise unpublished startup, invalid verifier identity/state,
retirement before completion, real installed verification continuation/failure,
and the existing successful launch/local-time path. Hardware acceptance is
pending: boot and launch, SFX/effects, shell/resume, reinstall and PPK2 STOP2.

### Retained Preparation Across Entry-Time Requests

Startup semantic preparation now has separate prepare and commit boundaries.
The existing private loader context, decoded scene and metadata region remain
unpublished while Runtime awaits the bounded Power-owned local-time request.
On completion, admission runs against that same decoded candidate; neither the
container nor its scene graph is loaded again merely to resume this request.
The earlier installed metadata-sizing pass is unchanged, as are integrity and
display admission checks. This does not yet replace the resident package path.

A monotonically increasing preparation token protects the serialized loader
workspace. Other validation-context entry points refuse work while it is held.
Commit invokes admission with the old live catalog untouched and publishes only
on success. Cancellation, time failure, admission failure and host retirement
release the matching private context before source/metadata loans are returned.
Stale tokens cannot cancel a newer candidate; callback re-entry cannot commit
or cancel the in-progress transaction. No additional scene buffer is allocated.

Sparse launch SWO IDs 0x74..0x7b add DECODE_BEGIN/RETURN, TIME_REQUEST/RETURN,
ADMISSION_PACK_BEGIN/RETURN and FRAME_PACK_BEGIN/RETURN. The two packing pairs
distinguish initial scene admission from the later flash-loaded frame candidate.
Return markers describe completion of a call, not success; existing status
probes remain authoritative. They retain first-attempt-only, non-blocking
behavior, and include scheduling time within each measured interval.

Native tests assert one semantic preparation load across the entry-time wait,
no early publication, competing validation refusal, stale-token protection,
timeout, retirement, time-request failure and failed display admission cleanup.
New hardware timing and interaction validation are pending.

## Retained Graphics First Slice (2026-10-11)

Implemented in FW0; native validation and Debug build pass. The user confirmed
normal interaction and return to STOP2. This is asset residency only,
not the retained compositor or deferred autonomous admission proposed below.

- `ps_candidate_storage` remains 65,536 bytes: 21,504 bytes of descriptors and
  44,032 bytes of pixel/mask capacity on FW0. No buffer, linker, clock, debug-power
  or sleep-policy changes. TraceX remains enabled for comparative measurement.
- The authored-reference closure of `examples/authoring/virtual_pet.peepproj`
  contains 22 unique frames, using 28,872 pixel/mask bytes (including Play and
  transparent food/poop). The older embedded egg has 18 frames / 19,272 bytes.
  These are separate inventories, not evidence of which egg is installed. The
  expanded package's 92,492-byte export versus the 65,536-byte profile limit
  remains unresolved; fitting graphics does not grant package admission.
- `PS_SceneViewsLoad` optionally retains source frames in the existing workspace.
  Its key includes verified parent, source namespace, source epoch/generation/
  size, continuous lease token/client, scene ID, immutable asset metadata and
  scratch layout. Waiting programs and effect frames share this content cache.
  Frames become resident on demand, not through a new whole-scene preload pass.
- Runtime keeps the existing exclusive scratch token through Display retirement.
  Content validity survives normal release; the token and active Storage/clock
  guard do not. Cached bytes alone do not block STOP2. Existing source pinning
  and exact-cycle-admission-before-publication remain unchanged.
- Package verification, resident candidate copies, catalog/effect copies and
  installed-scene preflight invalidate retained graphics before using the union.
  Borrowed-view candidate mode 7 preserves them. No writer may bypass the current
  pending-read / candidate / effect retirement exclusions.
- Missing frames append. If the retained union exceeds descriptor or byte
  capacity, one bounded eviction rebuilds only the current request within its
  original deadline. Cold capacity refusal is unchanged. No I/O error is retried.
  Failure invalidates content without releasing an unretired read destination;
  existing drain/quarantine behavior remains authoritative.
- Wake trace stages 54/55 now report resident frame count and pixel/mask bytes.
  Stages 62/63 report newly loaded frames/bytes, including completed reads later
  discarded by capacity eviction. Zero at both 62/63 establishes warm graphics
  reuse for that successful preparation, not zero overall wake work or optical
  completion. Existing manual LEFT-press capture scripts remain the workflow.

The first build uses 780,816 bytes of main RAM (+160 bytes bookkeeping), leaving
5,616 bytes; SRAM4 remains 15,480 bytes. Frame packing, first-frame composition,
clipping and autonomous wake reconciliation have not been optimized by this slice.

The manual LEFT-press capture `__fw0_tracex_snapshot_20261011_152504.trx`
records nine resident frames / 5,232 pixel-mask bytes and zero newly read frames
or bytes (stages 62/63). Compared with `20261011_132954`, preparation elapsed time
fell from 156.92 ms to 8.53 ms. Packing remained 136.85 ms and publication's
composition remained 41.14 ms. Recorded wake-to-transfer completion was 349.63 ms
versus 501.52 ms, but transferred dirty rows also differed (38 versus 122): the
whole difference must not be attributed to residency. These are traced elapsed
intervals, not uninstrumented latency or an optical completion measurement.

## Prepared First-Frame Publication (2026-10-11)

Implemented in FW0; Debug build and 40 distinct focused checks pass. The user
reports no anomalous behaviour after the hardware test. The comparative manual
LEFT-press trace confirms successful prepared-image publication; it ends before
the next sleep, so it does not itself establish subsequent STOP2 residency.
This slice removes redundant publication composition only; it does not implement
damage-aware frame-view composition or defer autonomous admission.

- Successful exact-cycle admission leaves `packing.target` and `packing.previous`
  holding the already polarized step-zero panel image: the last composition wraps
  to step zero. Failed admission grants no reusable image.
- `PS_HW6_RTOS_CandidatePublish` requires the matching exclusive reservation,
  successful Display receipt, expected sequence/composition counts and existing
  source/lease/activation checks. It still projects step zero for model metadata,
  but passes the pinned target image to the Display owner instead of rasterizing
  the same image again. The workspace remains exclusive until retirement.
- `DisplayRenderer_PrepareComposedFrame` copies exactly 3,024 bytes into pending
  pixels without another polarity transform. It retains existing cursor/shell
  retirement and dirty-row comparison against the last committed frame. The
  existing owner DMA path commits only on successful presentation; no new
  peripheral access or display acknowledgement is introduced.
- Native checks exercise all supported cycle lengths and both polarities with
  the real packer, failed composition, alias/size rejection, unchanged and changed
  dirty rows, failed transfer, scoped owner borrowing, stale receipts and source,
  lease, lifecycle and publication failure gates. The wider display-admission
  suite remains blocked during setup by the pre-existing awake harness's missing
  `PS_MachineScene_LoadImage` / `PS_MachineScene_Start` links.
- Main RAM is 780,824 bytes (+8 including alignment); SRAM4 remains 15,480 bytes.
  No additional image buffer, package/schema, clock, sleep-policy, TraceX or
  LPBAM-admission policy changes. Existing manual LEFT-press capture scripts apply;
  publication now records the prepared-image copy as panel stage 5 rather than a
  second stage-4 composition. A missing publication composition interval is
  expected on this path, not evidence of a missing capture.

Hardware evidence: `__fw0_tracex_snapshot_20261011_161456.trx` (131,072 bytes,
SHA-256 `FA03DD9D9529DC06B27F38D1FB10178E6D7F03E1EBF01D3B6EF850526D490DA3`).
Capture mode 1, arm status 0, no wraps or marker errors; stage 0 and LEFT input
(source 6) are present. Manual pause with active=1/complete=0 is valid. Clock
markers and wake-stage HCLK remain 24 MHz throughout the measured interval.

Compared with the retained-assets baseline `20261011_152504`:

| Traced elapsed work | Baseline | Prepared publication |
| --- | ---: | ---: |
| STOP2 return to recovery complete | 115.64 ms | 130.37 ms |
| Frame preparation | 8.53 ms | 8.48 ms |
| Candidate compose/pack | 136.85 ms | 136.88 ms |
| Publication raster composition | 41.14 ms | Absent, as intended |
| Prepared-image copy (panel stage 5) | Not separately marked | 0.77 ms |
| Transfer (panel stage 8) | 6.55 ms / 38 rows | 22.03 ms / 122 rows |
| Recorded STOP2 return to transfer completion | 349.63 ms | 342.41 ms |

Both captures retain nine frames / 5,232 bytes and report zero newly read frame
or pixel-mask bytes. New transfer, commit and publication boundaries complete
successfully. The eliminated raster pass is established directly, but the net
7.21 ms wake-to-transfer difference includes slower recovery and more transferred
rows; neither difference has been attributed to a new cause. These are single-run
instrumented elapsed intervals ending at software transfer completion, not optical
latency or a guarantee of a 41 ms end-to-end improvement. The later pause inside
`DisplayRenderer_ApplyPackageSprite` occurs after the recorded first publication;
it does not imply this first publication still rerasterized its image. Remaining
candidate composition/packing is the next investigation, not optimized here.

## Retained RAM-View Raster (2026-10-11)

Implemented in FW0; Debug build and 61 focused tests pass. Hardware trace confirms
warm raster reuse. The user confirmed correct animation and return to STOP2 after
resuming the target. Subsequent STOP2 is user-observed, not inferred from the
manual first-update capture.
This connects the RAM-view path to the existing clipped compositor, not a new
renderer or deferred admission scheme. The measured baseline before this slice
is `__fw0_tracex_snapshot_20261011_161456.trx`: 136.88 ms for three full
compositions plus exact-cycle packing, with zero graphics reads.

- `DisplayRenderer_CopyFrameViewsCached` uses the same validated, pinned views
  and strings as full view rendering, but delegates to the existing raster cache.
  Changed old/new bounds are cleared and recomposed in layer order with clipping;
  intersecting unchanged objects restore covered pixels without expanding damage.
  Masking, canonical polarity, missing/hidden asset validation and the legacy-text
  full-render fallback remain unchanged. The private cache is not a claim about
  which autonomous phase is currently visible on the panel.
- A cold view admission composes its first frame fully and reuses damage regions
  for later projections. The existing 0 -> next steps -> 0 check/packing loop is
  unchanged. Successful admission still leaves step zero for prepared publication.
- Cross-request reuse requires the same persistent residency owner, nonzero
  nonsaturated content generation, and scene activation. The existing raster
  additionally checks scene ID. Non-view admission clears the view key; failed
  admission clears both key and raster validity. Generic/unproven views start
  cold on each request rather than deriving identity from frame IDs or pointers.
- The retained asset cache now includes strings identity and a monotonic content
  generation. Source/lease/namespace/metadata/layout mismatch, foreign scratch
  reuse, eviction and load failure advance it. Warm borrowing temporarily hides
  cache validity without changing generation; appending immutable frames or
  reordering descriptors does not change existing frame content. Successful
  release/Park preserves it. Saturation disables cross-request raster reuse
  permanently for that cache lifetime instead of wrapping to a stale key.
- Runtime serializes asset preparation and pins views through Display retirement;
  Display alone owns the raster/key. There are no additional pixel buffers or
  active leases held to preserve pixels. Clock, STOP2, DMA, publication, source
  I/O ownership, package admission and capacity policies are unchanged.
- Native tests compare cached RAM-view pixels with full rendering across motion,
  overlap, ordering, masks, polarity and clipped shapes; compare every packed
  payload/transition; and exercise cross-request movement, source/generation/
  activation changes, same-ID byte replacement, failed checks and catalog/view
  switching. Loader tests cover warm retention, appended frames, eviction,
  cancellation, failure, strings replacement and generation saturation. The old
  awake/display-admission test harness now links its actual machine dependencies
  and supplies the missing trace stub, allowing those existing tests to run.
- Debug main RAM is 780,848 bytes (+24 bytes bookkeeping; 5,584 bytes remaining).
  SRAM4 is unchanged at 15,480 bytes. TraceX remains enabled. Stage 58 still counts
  frame projections, not full redraws; existing raster trace 0x5171 stage 6 marks
  cold full composition, while stages 2/3/4 mark damage work. Use the unchanged
  manual LEFT-press capture workflow to measure the result before claiming speedup.

Hardware evidence: `__fw0_tracex_snapshot_20261011_165655.trx` (131,072 bytes,
SHA-256 `E39F20726E4D5B2AEE6DF53E0BA9F7377F102F75ADF98DFE34353DA7897C6E77`).
Mode 1, arm status 0, zero wraps/marker errors, stage 0 and LEFT input present;
HCLK/clock events remain at 24 MHz. Manual active=1/complete=0 capture is valid.
Frame preparation, packing, transfer and publication complete successfully.

| Traced elapsed work | Before (`161456`) | Retained raster (`165655`) |
| --- | ---: | ---: |
| STOP2 return to recovery complete | 130.37 ms | 120.47 ms |
| Frame preparation | 8.48 ms | 8.48 ms |
| Candidate composition/packing | 136.88 ms | 91.62 ms |
| Transfer | 22.03 ms / 122 rows | 6.55 ms / 38 rows |
| Recorded STOP2 return to transfer completion | 342.41 ms | 270.53 ms |

Within pack stages 56..57, three raster output copies are present with zero cold
stage-6 begins. The first projection redraws two damage regions (0.55/0.85 ms
inside clipped drawing); the following cycle projections each redraw one region
(34.30/34.82 ms). Thus cross-request reuse is active, but cycle-transition drawing
still dominates packing. Region geometry and object IDs are not in these markers;
the expensive regions must not be attributed to particular sprites from this
capture alone. Resident graphics remain nine frames / 5,232 bytes; new reads are
zero. The 45.26 ms packing reduction is directly measured; the net 71.88 ms
wake-to-transfer reduction also includes faster recovery and fewer transferred
rows. These are instrumented single-run intervals, not optical completion or
proof of next STOP2 residency. No further firmware changes follow from this trace.

The legacy-text exception refers specifically to `PS_SCENE_RENDER_ELEMENT_TEXT`,
whose renderer resolves hardcoded `STATE SCENE` / `STATE 1` / `STATE 2` / `STATE 3`
labels and uses the older unbounded text helper. The shell/diagnostic pages also
call that helper directly, but authored V2 objects project to
`PS_SCENE_RENDER_ELEMENT_RUNTIME_TEXT`, a separate bounded/clipped path. They do
not trigger the legacy-text full-raster fallback. Shell overhaul remains deferred
until after the canonical egg / Studio handoff work; it is not part of this slice.

## Admitted LPBAM Cycle Handoff and Phase-Reuse Plan (2026-10-11)

### DIAGNOSIS

Plain English: retaining assets and one raster avoids flash reloads and cold
scene draws, but the candidate still draws successive animation phases to prove
the entire cycle fits. Later, sleep preparation can build the same cycle again.
The first cost delays the visible response; the second extends awake work after
it. They are different costs and must not be reported as one measured saving.

- Observed: the user confirmed correct animation and return to STOP2 after the
  retained-raster change. The `165655` capture measures 91.62 ms candidate
  composition/packing, including 34.30 + 34.82 ms clipped transition draws.
- Expected: authored changes remain generic object changes, with exact admission
  before publication, while proven unchanged phase pixels and payloads are reused.
  An underline is not a special primitive. Selected/deselected icons may start,
  stop, or change animation according to the egg; firmware must not assume that
  selection only moves a static object or preserves an animation schedule.
- Evidence: `PS_LpbamDisplay_CheckFullSceneAnimationProfiled` runs 0 -> successors
  -> 0 and retains deduplicated payload slots but previously discarded the
  transition-to-slot map. `PS_HW6_DisplayOwner_PublishDevelopmentWaiting` clears
  payload-generation eligibility for a newly published program. Therefore
  `PS_HW6_DisplayOwner_CompileWaitingAnimationPayload` cannot reuse those private
  admitted payloads and takes its full composition/production-packing path.
- Root-cause hypothesis: the single raster reference is the preceding phase,
  not the equivalent retained phase of the old cycle. Separately, admission and
  production packing lack a transferable completed-cycle representation.
- Confidence: HIGH for the observed transition work and the duplicate-work code
  path. The manual first-update trace does not measure later sleep preparation;
  its duration and any target saving remain unmeasured. Trace timestamps are
  instrumented elapsed work, not optical panel completion.

### Implemented First Slice: Carry Exact Admission into Playback

Status: firmware implemented; native tests/build pass; two target captures confirm
successful publication and admitted-cycle handoff. Subsequent low-current STOP2
residency is not established by these manual first-update captures.
This is a foundation for phase-aware reuse, not its implementation and not a claim
that the measured 69.12 ms transition drawing has been removed.

- The ordinary-RAM admission workspace now retains per-transition chunk counts,
  chunk-to-payload indices and a success-only sequence validity field. Every new
  check invalidates that field, including failed/partial checks and final-wrap
  failure. This does not change the admission verdict or its capacity accounting.
- After the matching candidate's successful prepared transfer and waiting-program
  publication, thDisplay validates the complete admitted map and copies declared
  payload bytes into the existing SRAM4 arena. Active, prearmed or compiled DMA
  state rejects the handoff. UI rendering already retires those states before
  this point. No live production bytes are changed by malformed-map rejection.
- Candidate receipt, source/lease, activation, scene and exclusive-workspace
  checks remain in `PS_HW6_RTOS_CandidatePublish`. The owner additionally requires
  exact equality with its copied waiting program. The raw packing helper is not
  a substitute for these identity checks and does not accept external package
  bytes as an admitted workspace.
- No candidate pointer survives publication retirement. Copied slot numbering
  can differ from the production row packer's preferred-slot layout; ordered
  transaction pointers and transition metadata determine DMA playback. Tests
  compare that actual transaction stream, not physical slot number equality.
- HOLD does not install or revive an autonomous cycle. Animated publication
  records the new production payload generation. Existing sleep preparation
  reuses it and rotates descriptor traversal to the reconciled current phase.
  Queue building, clock grants, readiness, first-interval programming and STOP2
  admission remain at their existing boundaries. Any other payload writer
  invalidates reuse; the existing full preparation path remains available.
- Ownership: Runtime supplies the pinned candidate; Display owns admission,
  copying, production payloads and descriptors; Storage ownership is unchanged.
  No heap, new pixel arena, retained media lease, schema/capability, clock policy,
  awake fallback, or deferred admission is introduced. STATIC/REALTIME -> STOP
  uses this path; FLASHING behavior is unchanged.
- FW0 Debug main RAM: 780,888 bytes (+40, 5,544 bytes remaining). SRAM4 remains
  15,480 bytes. The new map uses existing bounded capacities; TraceX stays enabled.
  ELF SHA-256: `24633FE244E48CDA62762B3B576B9309E83D8E8D4C1968712285E5A809256739`.
- Verification: 62 focused native/Python tests pass (61 existing plus the cycle
  handoff test). New coverage compares ordered payloads and transition metadata
  with the independent row packer for every framebuffer byte, every band seam,
  cycle lengths 1..12, full 18-chunk capacity, shared payloads and wrap-around.
  It checks rejection isolation, each failed projection, owner gates, candidate
  scratch overwrite after handoff, phase rotation, generation invalidation and
  saturation. Publication tests cover handoff failure and prohibit it after a
  failed transfer or waiting publication.

Hardware validation: use the existing manual LEFT capture on the installed pet.
The prints helper now includes explicitly labelled live publication/generation
facts; they are not frozen trace markers and an immediate visible-update pause
may precede the handoff. Preserve that dump, then resume and verify animation and
normal low-current STOP2. Do not use automated wake timing or debugger-in-low-power
current measurements as substitutes. No latency improvement is claimed yet.

Target evidence: `__fw0_tracex_snapshot_20261011_175214.trx` and
`__fw0_tracex_snapshot_20261011_175640.trx`, both 131,072 bytes. Both contain the
STOP2-return boundary and LEFT input, mode 1, zero wraps/marker errors, successful
preparation/publication, and 24 MHz HCLK at the measured wake boundaries. Manual
active=1/complete=0 is valid. The second capture was requested for the underline
above the animated pet; the markers do not themselves encode object positions.

| Instrumented elapsed work | `175214` | `175640` |
| --- | ---: | ---: |
| Wake recovery | 120.37 ms | 115.87 ms |
| Frame preparation | 8.48 ms | 8.48 ms |
| First projection clipped drawing | 35.71 ms | 1.41 ms |
| Candidate drawing/packing | 127.78 ms | 92.17 ms |
| Panel transfer | 20.94 ms / 122 rows | 6.54 ms / 38 rows |
| STOP2 return to transfer completion | 322.05 ms | 264.70 ms |

Both retained nine graphics frames / 5,232 bytes with zero new reads, three frame
projections and no cold full-raster draws inside candidate preparation. The live
handoff snapshots show publication request/complete/status 5/5/0 and 11/11/0,
matching object/live payload generations 2/2 and 8/8, and successful admission of
two phases / eight chunks in both cases. Reuse counts 1 and 10 are cumulative;
they do not identify which cycle was reused or measure that cycle's sleep work.

The first capture's first projection contains an additional 34.30 ms clipped
draw. In the second, the two following phase-transition draws still cost 69.94 ms
combined. This supports proceeding with generic retained-phase references; it
does not support assuming that the underline's position alone determines cost,
or attributing a particular damaged region to the pet without model evidence.
Different phase alignment is a plausible explanation for the first-projection
variation, not a proven object-level attribution. These are software transfer
boundaries, not optical panel completion. No speedup from the handoff itself is
isolated by this pair of captures.

### Next Slice: Retained Phase References, Not Object Exceptions

Before changing the compositor, prove an ownership/lifetime map for the existing
production frame buffers and old immutable waiting program. An old cycle payload
is a sparse transition, not a self-contained frame: unchanged bands must come from
a valid base image. Applying old transitions on top of a newly patched image can
leave stale pixels and is not a valid reconstruction method.

The intended bounded path is to reconstruct an old phase from an immutable old
base and its complete transition map, compare its projected model with the new
phase, then recompose only actual damage into private candidate pixels. Preserve
layering, masks, polarity and old/new bounds; repack bands only where their target
bytes differ. Keep the old reference separate from candidate edits until the new
cycle has passed exact admission. Publication and production promotion must not
overwrite the reference while it is still in use.

Source/content generation, scene activation, program identity and actual phase
correspondence must be proven; equal frame IDs or equal step counts are not enough.
Changed cadence, starts/stops, visibility and schedule length either get a proven
phase mapping or take the existing full preparation path. No deferred admission
or assumption of a static underline/icon is permitted. Full-frame/payload oracle
tests must include animated-to-static, static-to-animated, animation replacement,
overlap, source replacement and failed preparation before target timing claims.

### Buffer/Lifetime Inspection for Retained Phases (2026-10-11)

Inspection baseline: `291e9e8` (admitted-cycle handoff). This subsection is an
implementation design, not a claim that retained-phase rendering is implemented.
No firmware or debugger changes were made during this inspection.

| Existing storage | Current role | Proposed retained-phase role and lifetime |
| --- | --- | --- |
| `ps_lpbam_display_frame_a`, 3,024 bytes ordinary RAM | Full-cycle production packer scratch | Immutable published step-zero image, copied from successful admission during handoff; valid only for that production payload generation |
| `ps_lpbam_display_frame_b`, 3,024 bytes ordinary RAM | Second production packer scratch frame | Remains fallback scratch; not required as another persistent phase surface |
| Candidate `raster_cache.frame` plus `raster_cache.model` | Mutable canonical-polarity raster and its model | Reconstruct an old phase afresh here, normalize its polarity, then let the existing clipped compositor turn it into the new phase |
| Candidate `packing.previous` / `packing.target`, 3,024 bytes each | Adjacent new-cycle outputs for exact admission | Unchanged: hold new-cycle pixels, never the immutable old reconstruction base |
| Production payload arena, 10,512 bytes SRAM4, plus transition map | DMA wire bytes for the published cycle | Read-only old-phase reconstruction source while checking a candidate; replaced only after successful publication/handoff with DMA stopped |
| `ps_hw6_object_waiting`, 3,624 bytes | Display's pointer-free published program | Old-phase model source; remains unchanged until publication replaces it |
| Working and committed renderer framebuffers, 3,024 bytes each | Normal presentation / last successful transfer | Leave untouched by private phase reconstruction; neither is proof of the autonomous panel's current phase |

Sizes of standalone objects were checked against the current FW0 ELF symbol
table. Candidate workspace is 27,976 bytes total, already including its raster,
model, snapshot, private payload slots and two packing frames. The proposed role
change needs small identity/validity metadata, not another 3,024-byte allocation
or a bank of twelve full frames. Actual metadata/stack cost must be checked in
the implementation build; the current 5,544-byte main-RAM margin is not a new
allocation budget to consume casually.

Writer audit: `PS_HW6_DisplayOwner_CompileWaitingAnimationPayload` and
`PS_HW6_DisplayOwner_PrepareDevelopmentObjectWaiting` use frame A/B only after
`PS_LpbamDisplay_BeginPreparedAnimation`, which resets payload generation before
their frame writes. `PS_LpbamDisplay_ComposeExperimentFrames` writes both before
the pattern builder calls Begin; it needs explicit retained-base invalidation
before those writes, including when called directly. No other frame A/B writers
were found in FW0 C sources. DMA queue construction consumes transaction pointers
into the packed arena, not frame A/B. The published program is replaced in
`PS_HW6_DisplayOwner_PublishDevelopmentWaiting`; NULL/self publication does not
replace its base snapshot. Candidate admission runs in thDisplay, serialized
with production packing/publication, and already refuses active/prearmed LPBAM.

Proposed implementation sequence:

1. On successful admitted-cycle installation, copy the exact step-zero output to
   frame A and mark it with the new payload generation. Every production reset
   and alternate frame-A writer invalidates that mark before writing. Failed
   admission or map validation must preserve the old valid reference.
2. Store the published reference's residency owner/content generation separately
   from the candidate raster key. The latter changes during checks, including
   rejected candidates, so it cannot identify the published cycle. Require a
   matching nonsaturated content generation, source owner, scene activation,
   scene ID, retained base generation and old program before borrowing it.
   Catalog-only or unproven identities continue through the existing path.
3. For each new target phase, choose a valid old phase using a bounded comparison
   of complete projected element models (at most the existing twelve phases).
   Estimated changed old/new bounds can select a cheaper reference; correctness
   must not depend on that estimate. Equal step counts, frame indices or cadence
   alone do not establish equal pixels. Include phase-search/projection overhead
   in measurement instead of claiming the clipped-draw saving as net latency.
4. Copy the immutable step-zero image into `raster_cache.frame`, then apply the
   old cycle's transitions from zero to the selected phase using validated band
   payloads. Never start from a previously edited candidate image. Project the
   selected old model into `raster_cache.model`, convert the reconstructed panel
   polarity back to canonical polarity, and run the existing validated RAM-view
   clipped renderer against the new target model. Existing candidate snapshot/
   model scratch is sufficient; no persistent second old-model copy is required.
5. Continue the existing new-cycle comparison, deduplication and exact capacity
   admission, including its wrap back to zero. Old base/payload/program data stays
   immutable throughout. Only successful publication replaces it. Failure or
   invalid identity falls back to existing rendering, never partial publication,
   in-place patching of DMA payloads, or an awake-animation fallback.

An old phase is a pixel reference, not a timing instruction: any correctly
reconstructed old model/image pair is safe for the existing complete damage
comparison. A different schedule can reduce cache effectiveness without requiring
the firmware to reset animation phase, reinterpret selection, or invent a new
runtime behavior. The new program remains authoritative for every emitted frame,
cadence and transition. This refines the earlier phase-mapping requirement: prove
which old pixels/model were reconstructed and repair all differences; do not
require arbitrary old/new phase numbers to denote the same moment.

The first implementation should retain the existing byte comparison and band
packer. It targets redundant raster drawing, not simultaneous in-place wire-band
patching. Further byte-packing optimization should follow measurements of that
result, avoiding two new correctness mechanisms in one slice.

Required tests: compare every final pixel and ordered packed transition against
full composition; test old/new schedules with different counts/cadences, phase
rotation, animation start/stop/replacement, multiple animated objects, visibility,
ordering, masks, polarity and overlapping static objects. Exercise first-frame
and final-wrap failures, source replacement/eviction, rejected candidates between
publications, generation saturation, alternate production writers, and prove that
old reference bytes remain unchanged throughout candidate admission. Run the
existing manual user-input capture after host/build verification. Playback timing,
clocks, STOP2 admission, package fields and out-of-bounds sprite policy are outside
this slice.

### Retained-Phase Rendering Implementation (2026-10-11)

Status: implemented in FW0 after `291e9e8`; Debug build and 63 focused tests pass.
The manual LEFT capture below verifies retained-phase reuse and reduced measured
preparation time. The user confirmed no anomalous behaviour in the animation and
normal STOP2 check. This is a scoped responsiveness checkpoint, not closure of
the preserved package-error investigation or worst-case latency validation.
Debug ELF SHA-256:
`43A1D4CE6262BD5451859F98498B417D0777D0C94C843FBA5DE7326608C312B6`.

- Successful `PS_LpbamDisplay_InstallAdmittedAnimation` now saves step zero in
  existing ordinary-RAM frame A and records its payload generation. Payload reset
  and the experimental frame writer invalidate the base before overwriting it.
  Ordinary fallback packing does not manufacture a valid reference base. Failed
  admission/map validation leaves the previous published base and cycle intact.
- `PS_LpbamDisplay_CopyRetainedFrame` reconstructs into private caller storage:
  copy the immutable base, then apply the selected old phase's preceding sparse
  transitions. It validates generation, phase, chunk/slot bounds, lengths, arena
  pointer provenance and row addresses before writing. It rejects overlap with
  the immutable base or DMA payload arena. Row copies use validated band offsets,
  not untrusted wire addresses. It changes no production bytes or queue position.
- The Display owner records the publication's residency source/content generation
  separately from candidate raster identity. `GetWaitingReference` lends that
  identity and its old program only with active/prearmed/compiled LPBAM absent and
  matching retained payload generation/count. New program publication retires
  the previous source key; HOLD does not revive an autonomous reference. The
  ordinary full packing path remains available after invalidation.
- `PS_ObjectDisplay_CheckWaitingViewsReferenced` checks the residency owner,
  content generation, scene/activation and payload generation before use. It
  searches the bounded old program for a low-damage projected model, using the
  area of changed visible old/new element bounds as an estimate. The estimate
  affects performance only, not correctness. An exact visual match ends search.
- Each target composition reconstructs afresh into the existing raster cache,
  projects its corresponding old model and normalizes old scene polarity. The
  unchanged RAM-view clipped renderer validates the new model and redraws all
  differences in layer order, then applies the new polarity on output. The new
  program still supplies all frames and timing; no selection/underline/pet
  exceptions, animation restarts, equal-cadence assumptions or schema fields exist.
- Identity mismatch uses the existing cached/cold path; reconstruction failure
  clears raster validity before ordinary full drawing. Invalid target assets still
  fail admission. Candidate failure cannot overwrite the published reference.
  Existing new-cycle band comparison, payload deduplication, capacity checks,
  wrap, prepared first publication and admitted payload handoff are unchanged.
- Debug main RAM is 780,904 bytes (+16 from the handoff milestone), leaving 5,528
  bytes; SRAM4 remains 15,480 bytes. No new framebuffer, persistent full-model copy
  or heap use. Disassembly shows local stack frames of 48 bytes for reference
  seeding and 80 bytes for reconstruction including saved registers, not large
  on-stack images. These local sizes are not a measured whole-thread high-water mark.
- Tests cover reconstruction of every framebuffer position and every phase of
  cycles 1..12, full payload capacity, shared bands, stale generations, alternate
  writers, corrupted map/row headers, alias rejection and rejection isolation.
  Renderer tests compare every output frame and packed transition against full
  composition over changed phase counts/cadences, motion, visibility, overlap,
  ordering, masks, polarity, animation/HOLD changes, missing assets, capacity
  rejection, source replacement and rejected candidates between valid ones.
  Unchanged phases produce zero element draws. The older 62 focused tests remain
  green; the added phase oracle also checks that production state stays unchanged.

Observability: machine wake event `0x5178` stages 64/65 record reconstructed frame
count and old-phase search count for the candidate. Raster event `0x5171` stages
7/8 enclose reference search/reconstruction. Existing stage 58 remains the number
of completed frame projections; a reconstructed frame still counts. Include new
search/copy intervals in total packing latency. The unchanged manual LEFT capture
workflow remains authoritative; the prints helper also labels corresponding live
counts, which must not be confused with frozen events. A zero reconstructed count
means the reference path was not used successfully, not automatically a fault.

#### Target Evidence: Retained-Phase LEFT Wake

Preserved capture: `TraceFiles/__fw0_tracex_snapshot_20261011_194502.trx`.
SHA-256: `05F3C8D5201843EBFBD85EB8B8BE880D2528DA69D563E36CC34D8C5027BFC46B`.
The dump contains STOP2-return stage 0 and LEFT input, with no wraps or marker
errors. HCLK is 24 MHz at the recorded wake markers. Manual pause after the visible
underline move leaves active=1/complete=0; this is valid, not a failed freeze.

| Interval | Previous 175640 capture | Retained-phase 194502 capture |
| --- | ---: | ---: |
| STOP2 return to recovery complete | 115.8733 ms | 115.6532 ms |
| Frame preparation | 8.4780 ms | 8.5676 ms |
| Candidate composition and packing | 92.1670 ms | 43.6537 ms |
| Panel transfer, 38 rows | 6.5447 ms | 6.5448 ms |
| STOP2 return to transfer completion | 264.6975 ms | 215.2808 ms |

Recorded stages 64/65 are 3 reconstructed frames / 6 old-model comparisons,
matching three completed projections. Resident assets remain 9 frames / 5,232
pixel-mask bytes, with zero newly read frames/bytes. No cold full raster occurs
inside candidate composition. Reference searches total approximately 13.8683 ms
and reconstruction 3.3420 ms; both are included in the 43.6537 ms total. Candidate
preparation and publication report success. Live publication 19/19, matching
payload generations 16/16 and successful admission corroborate the captured work;
the cumulative reuse counter alone is not proof of work in this wake.

Preparation is 48.5133 ms shorter and return-to-transfer completion is 49.4167 ms
shorter than the preceding same-row-count capture. These are individual traced
observations, not worst-case bounds. The timing begins at the recorded STOP2
return, not the physical joystick edge. Transfer completion is the software
DMA/driver boundary, not optical acknowledgement from the slave-only panel.
Instrumentation adds overhead; this capture is not a current measurement.
The remaining approximately 116 ms recovery interval is not reduced by this
milestone. No clock, power, sleep admission or authored timing policy changed.

### Retained State Frame on Wake (2026-10-11)

Follow-up to `4e949a4`, scoped to Display wake reconciliation. A state change
inside the active scene is not a scene transition. An animation phase is not a
logical state transition either. This change reconstructs the required frame
of the existing state before input delivery; it does not replace or re-enter
the scene/state or restart its animation.

Diagnosis from the preserved `194502` trace: owner resume acknowledgements finish
at 38.6186 ms after STOP2 return. Display handles the wake command from about
39.6129 ms until its acknowledgement at 115.3187 ms. The runtime barrier releases
at 115.6532 ms and LEFT is published at 115.9337 ms. The approximately 75.7 ms
Display interval includes snapshot/stop, full frame composition, statistics,
presentation and phase mapping. Renderer validation is recorded inside it, but
the old panel trace scope did not cover this path: these data do not resolve
the exact raster/transfer split or prove that no transfer occurred.

`PS_HW6_DisplayOwner_AbortLpbamStop2AndResume` previously always rebuilt the state
frame through the object projection and full model renderer. It now attempts
retained reconstruction after successful progress snapshot and playback stop:

- Require the selected waiting descriptor to identify the published object
  program and composer, matching sequence count, stopped DMA/prearm and a valid
  published payload generation. The existing reconstruction validates phase,
  base generation and sparse transition maps before copying.
- Reconstruct into existing ordinary-RAM frame B. Frame A and the production
  payload arena remain unchanged. Compiled descriptors may still exist during
  wake reconciliation, but autonomous IO must have stopped successfully.
- `DisplayRenderer_PrepareWaitingAnimationPixels` copies the reconstructed
  pixels into the working framebuffer and performs the same committed-frame
  dirty comparison and statistics as the full-render path. It does not use the
  candidate-publication reset, change the waiting descriptor or commit pixels.
- Preserve existing row presentation, successful-transfer commit, preferred
  phase mapping, remaining-interval handling and readiness retirement. Do not
  infer physical panel state solely from a RAM image or omit reconciliation
  following interrupted autonomous transfer.
- Invalid reconstruction/identity uses the existing full-render fallback.
  Snapshot/stop failures still fail the handoff without rendering. Ordinary
  awake waiting-frame callers retain the previous full-render path; this slice
  does not change their behaviour, admission policy or authored timing.

Trace stages `0x5178` 66/67 enclose the wake display handoff (end value is status,
0=OK). Stage 68 reports retained-frame reuse (1) or full-render fallback (0).
Panel stages now cover the wake render inside that interval; distinguish those
from the later input-driven publication. Existing capture scripts remain the
workflow; no debugger, clock or power-setting changes are required.

Debug build and all 64 focused regression tests pass. RAM is 780,904 bytes and
SRAM4 is 15,480 bytes, both unchanged;
ROM 817,664 bytes. No new persistent framebuffer or heap use. ELF SHA-256:
`9EBDF0C96EAFB780B54E4EEEAF013A201DDF9D4DDAD1BB9CE4A9649A0B68D75E`.
The new native fixture exercises real reconstruction, renderer preparation and
row-presentation code for all 1..12-phase cycles and both polarities. It verifies
exact pixels, no composition on reuse, one dirty row, no-change transfer elision,
failed-transfer preservation, invalid committed-frame full-row presentation,
timeline/focus preservation, owner/identity/count/generation/map rejection,
full-render fallback, fallback failure and pixel-buffer argument/alias rejection.
Hardware completion is simulated; this is not optical or mid-DMA target proof.
The user confirmed correct animation and normal low-current STOP2 after the
target capture below. The deferred package-error evidence remains open and
untouched; this checkpoint does not establish mid-transfer wake correctness or
worst-case latency.

#### Target Evidence: Retained Wake Frame

Preserved capture: `TraceFiles/__fw0_tracex_snapshot_20261011_203136.trx`.
SHA-256: `5F7B0DE4A66A2DABA649CCA3F7132E53867A3B396B1A103F241A4C00AC4ABCD3`.
The trace contains STOP2 return and LEFT, with no wraps or marker errors and
24 MHz HCLK throughout the measured wake/update interval. Manual pause with
active=1/complete=0 is valid. The later incomplete awake-animation tail does not
invalidate the already completed input-driven publication.

| Interval | Previous 194502 capture | Retained-wake 203136 capture |
| --- | ---: | ---: |
| STOP2 return to owner resume barrier complete | 38.6186 ms | 28.6319 ms |
| STOP2 return to recovery complete | 115.6532 ms | 66.0628 ms |
| Candidate composition and packing | 43.6537 ms | 43.6941 ms |
| State-update transfer, 38 rows | 6.5448 ms | 6.5458 ms |
| STOP2 return to state-update transfer completion | 215.2808 ms | 164.6628 ms |

Wake handoff stages 66..67 span 29.6394..65.7150 ms (36.0756 ms), with success
status and stage 68=1 proving retained-frame reuse. The wake render's dirty-row
result is zero and it makes no panel transfer. The subsequent input-driven
publication transfers 38 rows and succeeds; its candidate still reconstructs
three phases, examines six old models and reads zero new asset frames/bytes.

Return-to-transfer completion is 50.6180 ms shorter. Approximately 9.9867 ms of
that difference is in owner resume, not attributable to this rendering change.
The previous approximately 75.7 ms Display-command interval and the new 36.1 ms
handoff have slightly different marker boundaries, so their difference is an
approximate comparison, not an exact raster-only saving. These are individual
instrumented observations, not physical input-edge-to-optical timing or current
measurements.

Remaining work: 25.8701 ms lies between wake dirty-comparison completion and
the statistics marker, spanning `DisplayRenderer_CountBlackPixels`; the trace
shows a brief timer-thread interruption in that interval. Another 3.4400 ms
is inside statistics filling. Full-frame statistics still run when no dirty
rows need transmission. No statistics optimization is included in this milestone.

## Proposed Retained Compositor for Reactive Updates (2026-10-08)

Status: design proposal, not implemented. Existing transaction admission and
ownership rules remain authoritative until the implementation and its contract
changes are reviewed. The immediate objective is input-to-visible-update latency,
not merely a shorter interval before STOP2.

### Current Gap

The renderer retains working and committed flattened framebuffers plus a legacy
cursor background. It does not yet retain a separate pixel surface for every
logical layer. Object metadata in RAM describes layer order and geometry, but
does not preserve pixels hidden underneath another object. The current machine
path treats changed visuals as a new candidate: load the waiting program's frame
set, compose/check its cycle, then compose and publish the first frame. Dirty-row
transport happens after this preparation. The intra-preparation raster cache
does not address that architectural delay.

### Retained State and Temporary Work

Display should own a persistent displayed-scene record: package identity, scene
activation, successfully presented model and revision, canonical composed pixels,
and the validity of those pixels relative to the panel. Animation preparation
must not overwrite or invalidate that record merely to use temporary workspace.

Authoring decision: expose one object stacking order (bring forward/send backward),
not mandatory BACKGROUND/SCENE/UI/OVERLAY categories. Internal layers and backing
buffers are implementation details, not reserved full-screen surfaces per object.
Existing eggs must retain their current layer/z-order interpretation; define the
new authoring-to-runtime mapping without silently reordering existing content.
For a bounded change, damage comprises the old and new affected bounds. Restore each
damaged region from the scene background and recompose all intersecting visible
elements in layer order, clipped to that region. Unaffected pixels remain intact.
This covers moves, removals, visibility, frame changes and ordering changes, not
just menu cursors. Inversion and unbounded legacy drawing need an explicit full
damage path. Damage tracking must include autonomous animation progress.

Two storage choices must not be confused:

- Separate full-screen pixel layers preserve composition intermediates directly,
  but require a deliberate RAM budget. At 168 x 144, each 1-bit plane is 3,024
  bytes. Four pixel planes are 12,096 bytes; four coverage masks would add another
  12,096 bytes, before composed output, metadata and DMA staging. Coverage is
  necessary where white pixels and transparent pixels differ.
- Retained objects plus one canonical composed image can recompose damaged
  regions without storing every layer as a full-screen bitmap. It requires the
  assets of intersecting objects to remain available. The existing clipped
  raster implementation supplies part of this mechanism, not its lifetime rules.

Prefer the second as the initial bounded implementation; do not silently claim
that it implements independent per-layer pixel storage. No new large allocation
is authorized by this proposal. Produce an ownership/lifetime map for existing
buffers before choosing which can hold persistent state. Current shared candidate
scratch is not persistent storage merely because its bytes have not been erased.

### Agreed Sprite Clipping Scope

Support sprites partially outside any screen edge, including negative positions.
Fully offscreen sprites remain valid objects and generate no pixel writes. Moving
an object offscreen still damages its previously visible bounds. Preserve opaque
white, transparency masks, stacking order and source stride when clipping.

The blitter accepts a rectangular clip region internally. Intersect destination
bounds with the screen and damage rectangle once, derive the corresponding source
offset, and visit only the intersecting pixels/spans. Do not create a cropped
asset copy, an oversized offscreen framebuffer or per-pixel boundary checks.
Author-defined viewports, cameras and scrolling tile maps are outside this pass.

Object definitions and live object positions already use signed int16 coordinates;
the render-model positions are currently unsigned uint16 and the sprite renderer
rejects any screen overrun. Audit projection, bounds validation, damage arithmetic,
authoring checks and package compatibility together. Preserve signed positions
until clipping, use widened endpoint arithmetic, then convert only proven visible
coordinates for panel addressing. This is not permission to reinterpret an
existing unsigned wire field as signed or loosen unrelated asset validation.

Tests must cover all four edges/corners, complete exclusion, re-entry, overlapping
masked sprites, unaligned source bits, old/new damage and coordinate extremes.

### Fast Visible Transaction

1. Runtime stages a logical update and its actual target presentation at the
   current reconciled animation time; it does not restart unrelated animations.
2. Display validates the delta and computes damage against its retained model.
3. Resolve only assets needed for that damage. Available, identity-valid RAM
   assets require no flash read. Missing assets use bounded Storage-owned reads;
   a cursor move must not fetch an unchanged pet elsewhere on the screen.
4. Compose privately, submit changed panel rows, and acknowledge actual transfer
   completion. Commit presented pixels/revision only after success. Scheduling
   a thread or accepting a request is not presentation completion.
5. Prepare or reuse autonomous playback for the resulting steady state. This
   derived work must not be required before step 4 can show the update.

Step 5 changes the current exact-cycle-admission-before-commit rule and therefore
needs an explicit contract change, not just reordered calls. Before committing
the logical transaction, prove its active presentation and required actions are
supported. An autonomous-capacity refusal after publication must have a defined,
bounded fallback that preserves authored cadence; it must not silently stop
animation, repeatedly retry admission, or turn a valid visible interaction into
a late package error. Define that fallback and its power implications before
enabling deferred preparation. No bypass is implemented by this document.

### Lifetimes, Sleep and Failure

- Display owns composition and panel IO; Runtime owns scene logic; Storage owns
  flash reads. DMA buffers cannot be modified until their completion/abort receipt.
- Source identity and memory ownership generation authorize reuse, not frame IDs
  alone. Replacement, shell takeover, effects sharing storage, cancellation and
  failed publication require explicit invalidation or preservation rules.
- Retained RAM is not an active IO lease or transaction and must not itself block
  STOP2. Temporary preparation must release its resources on every terminal path.
- After autonomous playback, reconcile which frame reached the panel before
  using a retained image as the damage baseline. If that cannot be established,
  perform one explicit resynchronization rather than treating stale pixels as
  current. Do not continuously restart or recompile to recover phase alignment.
- Later input supersedes obsolete sleep preparation through bounded cancellation;
  stale completion cannot publish or arm a superseded scene revision.

### Implementation and Acceptance Order

First map persistent model/pixel/asset storage and all writers, then establish
retained Display ownership and invalidation tests. Add incremental composition
with byte-for-byte full-render equivalence for overlap, masks, removal, movement,
text, inversion and layer-order changes. Integrate the fast visible transaction
only after deferred autonomous admission has a defined failure policy.

Trace input delivery, damage preparation, real source reads/bytes, dirty rows,
panel submission/completion, and subsequent sleep preparation using the same
transaction/revision identity. Do not derive input-to-pixels from pre-WFI timing.
Test cursor-only changes, concurrent animation, rapid input, effect restoration,
shell/resume, package replacement, missing assets and failed/late DMA completion.
For a warmed cursor-only update with no overlapping changed animation, require
zero sprite reads and no full-cycle composition before panel transfer. Separately
verify phase correctness, eventual STOP2 and PPK2 current; a faster visible update
must not hide an indefinitely awake device.

### Buffer Ownership Map and Proposed Boundaries

Observed in the Debug build based on HEAD 371bf591 with uncommitted wake/raster
work. These are linker allocations, not runtime high-water measurements.

| Existing storage | Bytes | Current writer/lifetime | Retained-design constraint |
| --- | ---: | --- | --- |
| Working framebuffer | 3,024 | Display composition; also shell/clear paths | Keep as pending composition, never mistake pending pixels for presented pixels |
| Committed framebuffer | 3,024 | Display copies after successful presentation | Preserve as last confirmed panel image; autonomous DMA progress requires explicit reconciliation |
| Cursor background | 3,024 | Legacy shell/cursor renderer | Not spare storage while legacy rendering remains; any overlay of uses requires exclusive mode ownership |
| Candidate storage | 65,536 | Runtime/candidate loaders, frame loading, effects and validation | Existing shared scratch is not a permanent scene asset store; partition or replace its ownership before retaining pointers |
| Display preparation workspace | 27,928 | Display projection, packing and private raster cache | Temporary cycle generation must not overwrite the retained model or canonical pixels |
| TraceX ring | 131,072 | Trace instrumentation | Planned reclaim, not available until tracing replacement/removal is implemented and verified |

The preparation workspace contains two full frames, payload and wire scratch,
model/snapshot storage and a raster cache. Do not count that cache again as a
separate allocation. Live autonomous payloads and descriptors are additionally
in SRAM4; they cannot be reused while DMA owns them. Main RAM has 5,776 bytes of
linker headroom and SRAM4 has 904 in this build. Do not treat either number as
unused stack space or authorize new large buffers from it.

Proposed ownership split:

- Display retains the last presented object model and canonical composed image.
  Candidate release must not erase them. Keep a distinct validity/revision record
  for confirmed panel state, especially after partial or failed DMA transfers.
- A fixed scene-media working set owns sprite pixels independently of a single
  render request. Storage fills reserved ranges; Display consumes immutable ready
  ranges. Releasing a request is not eviction. Replacement or scratch reuse cannot
  overwrite a range still referenced by the retained scene or an in-flight draw.
  An active scene need not retain every asset in the egg or every future frame.
- Temporary preparation projects future animation states and builds a candidate
  autonomous program. Its publication is tied to the scene revision. Only a
  matching completed program may replace live DMA data after owner retirement.
- Shell takeover, effects, scene replacement and package installation must
  explicitly preserve, suspend or retire retained state. A generic scratch
  acquire cannot silently invalidate the displayed scene's backing assets.

Before allocation changes, enumerate every writer of candidate storage, including
resident candidate copying, detached validation, effect frame copies, installed
scene preparation and borrowed frame loading. Add rejection/invalidation tests
for each owner transition. This map identifies those classes of writers; it does
not claim that a persistent allocator or a complete writer audit is implemented.

### Sleep Preparation Must Be Cancellable

Proposed rule: establish that active rendering, source reads and their completion
messages have drained before closing the Runtime service path. Once Power starts
quiescence, an owner that still needs another owner to finish work must produce a
bounded BUSY/cancel result, not wait for a service that Power has just blocked.
Power backs out, restores service and retries only after a relevant state change.
Do not lengthen acknowledgement timeouts to hide a dependency cycle.

Autonomous-capacity refusal remains an explicit design decision. A possible
fallback is deadline-driven awake presentation with compatible sleep between
frames where safe; this costs more energy and must be reported. It is not yet
approved as a target capability. Until such a fallback or a conservative prior
capacity guarantee exists, retain current admission semantics for those cases.
Do not commit a visible update on an unsupported promise of later LPBAM success.

### Deferred Package-Error Regression (2026-10-08)

User chose to defer a targeted fix during the retained-renderer redesign. Current
firmware is not a clean stability checkpoint. Keep this regression open through
the new owner-handoff and RTC-wake tests.

Preserved files under firmware/peepshow_hw6_fw0, SHA-256:

- renderer_pkg_failure_ram.bin:
  12f6c2546f1c16ced5c859cb3ee450e9ec16a52118ee41ff170bd8bd4acbebb7
- renderer_pkg_failure_sram4.bin:
  afba8bea0c2eeb20282798ed82f5b1106e5bf6016aa89ba05e10a7922444d6c4
- renderer_pkg_failure_flash.bin:
  1bb28d1d78a3eceec4cb4fb4974623ae9a3e6a624c37970d47799a2b2a0d4aad

The dumped .text matched all 749,704 bytes of the local build. HEAD alone does
not identify that build because firmware changes were uncommitted. Boot 11 is
current; the retained HardFault record belongs to boot 2 and is not this failure.

Evidence from live probes and saved RAM (100 Hz kernel ticks):

- RTC wake at tick 2572; wake mask 0x20. Timer delivery advanced from 3 to 4.
- Candidate/publication 17 completed successfully. Host was RUNNING, status zero,
  when field failure source 0x100 was recorded.
- Next sleep attempt began at tick 2680. Its WFI and wake ticks remained zero;
  enter status was NOT_RUN. It did not enter STOP2.
- Quiesce acknowledgement array was {NOT_RUN,0,0,0,0,7,0}; Storage index 5 timed
  out. Quiesce failure mask 0x08 also records a Display owner failure.
- Machine recovery began at tick 3681; the failed sleep attempt ended at 3683.
  Display wake-abort snapshot failed at 3683. Its render status remained the
  default HAL_ERROR because no valid snapshot permitted rendering. That is not
  evidence of a failed pixel transfer.
- Recovery completed at tick 3712 and retired the live host. LPBAM fault remained
  latched. Successful cleanup does not explain or clear the initiating defect.

Confirmed: failed preparation before sleep, followed by package recovery.
Hypothesis: a blocked owner-service dependency and Runtime's 1,000-tick wake
barrier timeout contributed to the failure chain. The initiating Storage stall
and Display refusal are not yet proven. The renderer changes are neither proven
causal nor cleared by these observations. Acceptance must exercise RTC timer
updates, active source reads, clock handoffs and failed sleep entry, not only
joystick responsiveness and successful STOP2 cycles.

### Live detached metadata lifecycle integration (2026-10-11; target scene replacement confirmed)

Installed startup now connects the existing candidate verifier, selected-image
loader, loaded Runtime binding and frame-table APIs. This is an internal migration
milestone, **not** removal of the public 65,536-byte whole-package restriction.

- Where both metadata images fit, the existing Storage-owned 64 KiB workspace
  supplies two stationary 32 KiB scene banks. The resident planning pass includes
  conservative space for the MGS1 envelope/package IDs; larger metadata retains
  the existing resident compatibility path, rather than gaining a new rejection.
- Runtime's existing candidate/frame scratch temporarily supplies the integrity
  window and catalog/media metadata. All-scene verification uses the inactive
  decoded bank and metadata region, not a competing reservation of Storage's
  install-validation workspace. No additional large byte array is introduced.
- After full verification, startup copies verified audio descriptors into the
  private loader transaction. They contain package offsets, not payload pointers;
  cancellation leaves the old active catalog unchanged. The existing commit
  publishes them only after initial admission.
- `PS_MachineCandidateVerify_ReleaseScratch` explicitly retires validation
  witnesses while retaining the stationary parent/index/source pin. Subsequent
  close must never clear scratch now owned by rendering or an active scene.
- Entry metadata is read into bank 0 and decoded there. Power's local-time wait
  retains that prepared runtime; it does not decode/re-enter the scene again.
  The parent parks before presentation uses the released frame scratch.
- Same-package scene replacement reads only the selected destination metadata
  into the inactive bank. The source stays published while reads, time admission
  and output preparation complete. Publication uses the loaded-source identity;
  frame asset/string tables switch to the destination, and a stopped effect
  producer is rebound before its former metadata bank can be reused.
- Pending reads retain their destinations through cancellation, timeouts and IO
  failures. Existing recovery drains output and metadata before returning loans;
  a retiring host may cease to match a closed read parent while its separate
  source/metadata leases still protect a draining owner. Retired is not reusable.

Remaining resident dependencies are deliberate and still block larger public
eggs: installed source acquisition requires a complete staged blob; startup's
capacity planning/private compatibility catalog and output identity/preflight
still use that blob. The public profile, embedded pet, package fields and Studio
capabilities are unchanged. Neither larger-egg support nor target correctness is
claimed by this integration.

Host coverage includes real verification/image loading and loaded publication,
repeated inactive-bank replacement, pending Storage cancellation, deadline and
read-error recovery, plus poisoning released verification scratch. Hardware
HASH/flash execution, output admission and RTOS scheduling are substituted in
those tests; they do not establish target timing, sound or panel behaviour.

Target acceptance: launch the existing installed pet; exercise selection and
available actions/audio; exit to the shell and relaunch; verify ordinary STOP2
return. Also exercise an existing multi-scene package in both directions before
claiming target scene-replacement acceptance. While halted during stable playback,
`__fw0_detached_package_snapshot.gdb` reports the selected path and ownership
state without changing debugger, power or tracing settings. Keep the unresolved
package-error evidence above; this change does not resolve that investigation.

Local verification for this slice: FW0 Debug builds (RAM 781,752 B, leaving
4,680 B; SRAM4 15,480 B; ROM 824,672 B). The two pre-existing unused owner-helper
warnings remain. Seven focused native suites ran 47 tests: 44 passed, three
existing skips. Two known blockers were explicitly excluded: canonical poop
export is still 92,492 B against the unchanged 65,536 B profile, and the audio
effect bench requires an absent generated project. Early index/hash deadline
tests also check that detached launch enters retirement rather than remaining
in the compatibility verifier's continuation branch. These are local results;
target acceptance was still outstanding at that build checkpoint.

Subsequent target checks reported no anomalous behaviour. The existing installed
pet snapshot showed detached playback with a parked, retained verifier and
package-backed audio. The archived, documented 17,888-byte retained-pet fixture
was then installed without importing archived firmware. The user observed scene
variables reset on fresh entry and retained pet selections across scene changes.
The snapshot showed ten replacement attempts, zero failures, status 0, active
scene 2/activation 12, both metadata images READY and no pending reads or output
preparation. Display publication matched scene 2/activation 12. These establish
the tested scene-return/bank-reuse behaviour, not larger-egg acceptance, physical
audio completion or numerical sleep-current measurements. The captured 13 STOP2
entries and 0x3000 blocker mask are cumulative/instantaneous software observations,
not proof of current sleep readiness. Unresolved package-error evidence remains.

### Installed-source identity for loaded-frame publication (2026-10-12)

Loaded-machine frame publication now captures the active scene's stationary
verifier, exact source epoch/generation/size, source lease and package activation.
It checks that identity at submission, commit and Display publication, alongside
the existing scene/activation, owner receipt and lifecycle checks. The captured
identity is a borrow of the host-held pin, not another broker lease: Runtime must
retain the verifier and pin until output retirement. Cancellation, lost queue wake
hints and late Display completion do not release borrowed frame storage early.

Detached host playback, same-package scene replacement and loaded effect
restoration select this path explicitly. Failed identity checks do not fall back
to resident bytes. Resident compatibility keeps its original source/catalog
checks. Direct transient frame delivery retains its existing frame-reader/output
ownership protocol; this slice changes waiting-program publication/restoration.

Startup's resident capacity planning, private catalog activation and initial
display preflight are deliberately unchanged, as are whole-egg acquisition and
the public 65,536-byte profile. No new arena, schema, exported capability, clock
or sleep policy is introduced. Removing the remaining startup dependencies is
the next step; this change alone does not permit reclaiming the resident egg.

FW0 Debug builds with RAM 781,792 B (4,640 B free, +40 B), ROM 825,392 B and
SRAM4 15,480 B. Existing unused owner-helper warnings remain. Target validation
of this publication-identity slice is pending. The existing detached snapshot
helper now reports configured output/restoration identity paths; those flags
alone do not prove output execution or completion.

Local verification: ten focused suites ran 60 tests, with 56 passing and four
skipped for absent pinned Studio fixtures. The unchanged canonical 92,492-byte
export/65,536-byte profile blocker and missing generated audio-effect bench were
explicitly excluded. Tests cover exact source/pin/package-activation mismatch,
same-package scene return, no resident identity dependency for loaded output,
stale publication rejection, cancellation and late/lost-wake receipt retirement,
and both resident/installed effect restoration. Older harnesses were brought up
to date with prepared-pixel publication, trace IDs and detached recovery fields;
failure injection now corrupts admission receipts rather than catalogs/views no
longer consulted after raster preparation. Physical output is still target work.

Subsequent target acceptance for commit `10ce94d`: the user reported no anomalous
behaviour after the retained-pet scene-return test. The capture showed four
replacement attempts, zero failures, scene 2/activation 5, both metadata images
READY, and no pending metadata or output preparation. Output and effect-restoration
installed-identity flags were both 1. Those flags describe configured paths:
this test does not establish target effect-restoration execution. The parked
parent remained leased with no pending request or held guard. The 12 STOP2 entries
and 0x3000 blocker mask are software observations, not a current measurement.
The unresolved package-error evidence above remains unresolved.

### Private verified startup catalog transaction (2026-10-12; not yet live)

Startup's remaining resident catalog decode and initial display preflight are
coupled: the preflight still obtains its sprites by copying the resident egg.
This bounded slice supplies the catalog transaction needed to separate them;
it deliberately does **not** switch the live launch path or skip display admission.

`PS_EggStateLoader_PrepareVerifiedMachineCandidate` consumes the existing complete
READY machine-package witness, not an unverified index or media-only result.
It copies bounded offset-backed audio descriptors and package/scene summary
fields into the existing private loader context, captures the stationary parent
and exact source/pin, and shares the resident transaction's serialization and
non-reused token sequence. It does not decode any scene, read payload bytes,
allocate storage or acquire another source lease. Verification scratch may be
released after preparation; the parent and its continuous source pin may not.

Commit checks source epoch/generation/size and pin epoch/token/client before and
after one bounded admission callback. The old catalog remains active throughout
that callback. A failed receipt or stale parent discards the private transaction;
success publishes copied audio/summary data without a resident blob or sprite
catalog and explicitly clears resident-source identity. The callback is for an
already completed initial-display receipt, not a place to start or wait for new
asynchronous work. Loaded scene binding and physical publication remain separate.
Wrong tokens and wrong transaction kinds cannot consume another preparation;
matching cancellation discards private data without releasing the caller's pin.
Direct audio activation is refused while any private transaction is held, and
the resident audio-preparation adapter cannot replace a verified transaction's
descriptors with another source's data.

Native tests use the real all-scene verifier and loader, then overwrite the
transport's old resident bytes before preparation and verification scratch before
commit. They exercise stale source/pin fields, parent closure/pending/error,
callback refusal/re-entry/source mutation, cancellation, token exhaustion,
audio descriptors surviving scratch reuse, and a no-audio package clearing old
cues. Source IO and HASH are harness substitutes; these are lifetime/transaction
proofs, not target output or timing evidence.

The next integration must prepare the actual initial waiting program (including
entry actions/local time exactly once), load its bounded frame views, and get
the Display owner's matching preflight receipt before this commit. Its failure
path must drain pending reads and Display borrowers before releasing metadata or
source loans. Live resident capacity planning, whole-package acquisition and the
65,536-byte public profile remain unchanged. No new package fields, target
capabilities, Studio changes, sleep policy or large RAM arena are introduced.

FW0 Debug builds with RAM 781,824 B (4,608 B free, +32 B), ROM 825,432 B and
SRAM4 15,480 B. The verified-only entry points are not wired into live startup;
target launch acceptance for that integration remains future work. No new GDB
capture or flash is required to exercise this locally tested transaction slice.

Local verification covered 85 tests: 81 passed and four skipped for absent pinned
Studio fixtures. The final combined run exposed one older resident-isolation
harness missing the loaded-scene implementation in its link inputs; that harness
was corrected and its test passed on rerun. Resident-only harnesses have a
fail-closed, assertion-bearing verifier stub; detached suites link and exercise
the real complete-package verifier. Two previously documented tests remained
explicitly excluded: the canonical 92,492-byte export against the 65,536-byte
profile, and the absent generated audio-effect bench. Whitespace checks passed.

### Live verified catalog and loaded initial preflight (2026-10-12)

The detached installed-startup path now uses the private verified catalog
transaction above. After complete-package verification it copies the bounded
audio/catalog summary, loads the entry metadata image, and releases verification
scratch. It no longer repeats the resident catalog decode or uses the whole-egg
copy for initial Display admission. Resident compatibility is unchanged.

Runtime lends the parked verifier to the host before completing verification,
including while the host is still VERIFYING. The host samples required local
time, evaluates entry actions once, and loads the resulting initial waiting
program's frame views through the existing bounded frame loader. Display checks
those views through an explicit preflight-only candidate (internal mode 8).
That candidate cannot publish pixels or commit Audio. It retains its borrowed
frame bytes until its exact completion and retirement receipt; opportunistic
candidate reaping cannot reclaim them. Modes 7 and 8 preserve the loaded-frame
cache because they borrow it rather than overwrite its arena.

Only successful preflight retirement permits the short verified catalog commit
and loaded-scene binding. The committed catalog has no resident blob/sprite
catalog identity. Normal startup then attaches the existing frame binding and
publishes through the installed-source path, retaining the previously evaluated
entry effects. It does not rebind Audio through the resident-source adapter.
The preflight itself is not panel transmission or proof of visible output.

Startup cancellation, deadline expiry and failure use the existing frame drain:
pending Storage writes and Display borrowers retire before scratch, metadata,
or source pins can be released. Recovery permits bounded CPU continuation when
that drain is runnable; pending owner work still waits for its notification or
deadline. The launch verifier cannot steal a borrowed startup read receipt or
reuse its workspace. Failed scratch reclamation remains fail-closed.

Local verification covered 91 focused tests: 87 passed and four were skipped
for absent pinned Studio fixtures, including targeted reruns after updating old
synchronous-startup and cache-mode harness assumptions. Coverage includes the
real detached loader/host with its old resident egg bytes poisoned after
verification, initial loaded publication, one-time entry actions across local
time and repeated Display waits, private preflight refusal, pending Storage and
Display cancellation/timeout with late completion, scene replacement, source
identity, Audio/catalog isolation, recovery ordering and frame-cache reuse.
Native owner/HASH substitutes establish software lifetime behaviour, not target
timing or physical IO. The canonical 92,492-byte/profile-limit test and missing
generated audio-effect bench remain explicitly excluded for their documented
reasons; they are not newly passing.

FW0 Debug builds with RAM 781,840 B (4,592 B free, +16 B), ROM 829,352 B and
SRAM4 15,480 B. ELF SHA-256:
`2dbfc9dec55b72a1f191d5c16232573070b1d89792f8a0d788ef641c050e1d88`.
No new arena, public package field/capability, clock, power policy, or Studio
change is introduced. Whole-package acquisition, resident capacity planning and
nonnull compatibility placeholders still exist: this is **not** permission to
reclaim the staged egg or lift the 65,536-byte public profile. Those remaining
startup dependencies are the next migration work after target acceptance.

Target acceptance is pending. Flash FW0 with the existing installed retained-pet
fixture; check launch/selection/animation, repeated Local Test visits resetting
local state while pet conditions survive, shell Resume, and normal return to
STOP2. The existing `__fw0_detached_package_snapshot.gdb` now reports startup
preflight phase (2 = passed) and resident catalog identity (0 on this detached
path), alongside the established metadata/source lifetime fields. These flags
do not prove panel output or low current. The earlier unresolved package-error
capture remains preserved and unresolved; this change does not diagnose it.

#### Target regression: resident-sprite dependency at the LPBAM edge

The first target check of this integration failed: the user reported frozen
animation and no return to STOP2. The detached snapshot showed RUNNING/status 0,
startup preflight PASSED, no resident catalog identity, and a parked, pinned
parent with no pending read/guard. That established startup lifetime progress,
not working animation or sleep admission.

The follow-up capture (attachment
`07f4e003-6f7a-497a-8c95-5e54db11b656/pasted-text.txt`) isolated the regression:
four-frame/300 ms payload admission succeeded, retained payload generation was
5 with 698 reuses, but the latest edge render returned HAL_ERROR. There were
719 edge runs/rearms, prearm remained NOT_RUN, and autonomous commit count was
zero. One cumulative STOP2 entry was historical, not evidence of current sleep.

`PS_HW6_DisplayOwner_RenderWaitingSequenceFrame` called the common waiting-frame
renderer with wake reuse disabled. That skipped retained reconstruction and
called the resident sprite composition callback. With the verified-only catalog
now empty of resident sprites, this failed before prearm despite successful
payload reuse. Startup tests had substituted Display receipts and did not cover
this later handoff; the earlier owner test even expected the ordinary entry
point to recompose. The diagnosis was approved before this correction.

The common renderer now attempts the existing retained-frame reconstruction for
both the prearm-edge and wake paths. Existing program/context/count/generation
and active/prearmed guards remain intact. Compiled-but-unarmed descriptors are
already compatible with the helper: it reconstructs into frame B without
altering immutable frame A or the DMA payloads. Existing dirty-row comparison
and successful-transfer commit are unchanged. Wake-only trace markers remain
wake-only. The legacy composition path is unchanged when no matching retained
frame exists; no awake-animation fallback or power-policy change was added.

A native regression uses the extracted production RTOS edge and waiting-frame
functions, owner transfer, real retained payload reconstruction and renderer
dirty-row commit. With sprite composition unavailable it tests all four cycle
positions, rotated descriptor starts and exactly one dirty row before the
scripted prearm boundary. It also rejects stale generations, active/prearmed DMA
reuse, and failed transfers without prearming or committing failed pixels. A
mutation restoring the former edge path fails the regression. Hardware clocks,
timeline resolution and prearm are substitutes, so target acceptance is still
required.

Corrected FW0 Debug: RAM 781,840 B (unchanged), ROM 829,344 B, SRAM4 15,480 B.
ELF SHA-256:
`4da864a3b5c87622fe04eb60f3b8d0e31f7fb4d21d83b780c9bedeac3baa2515`.
Retest the same installed pet for animation, user-input wake, scene return and
normal STOP2, then collect the existing detached and STOP2 LPBAM snapshots.
Do not treat the native pass as physical animation or low-current proof. The
separate historical package-error evidence remains unresolved.

Correction verification: 29 focused tests ran, 28 passed and one was skipped
for an absent pinned Studio fixture. The shell-waiting harness needed its
missing existing trace declaration/stub added before that final passing run;
no shell firmware change was required. FW0 build and whitespace checks passed,
and the FW0 `.vscode` tracked-file query remained empty. Hardware retest pending.

Target retest accepted: the user reported that STOP2 and animations returned,
with no anomalous behaviour. The capture in attachment
`bfec8bd2-b5cb-4392-a9d3-79e0b467ea5e/pasted-text.txt` showed four autonomous
display commits, eight owner STOP2 entries, successful four-frame/300 ms payload
admission and successful wake-frame mapping (frame 3 of 4). This supports the
reported recovery of the handoff that previously never reached prearm/commit.
At the debugger pause another edge request was in progress: current prearm and
edge-render status were NOT_RUN, with ready/active cleared. Those transient
fields are not another completed failure. No numerical current or optical
latency measurement is claimed. The live startup/catalog integration and its
retained-edge correction are ready for a single checkpoint; the 65,536-byte
profile and remaining whole-egg startup dependencies are still unchanged.

### Private index-based scene image sizing (2026-10-12)

`PS_MachineImageLoad_PlanCatalogCapacity` now computes the largest metadata image
across every scene in a validated core catalog for the exact verified source.
It shares the loader's layout calculation, including complete MGS1 envelopes and
package IDs, objects, controls and shared strings/assets/animation metadata.
Sprite/mask and audio payload bytes do not contribute. This is the exact raw
image size, not decoded-structure storage, verifier scratch or aligned bank size.

Planning issues no reads, reserves no arena, changes no parent/lease state and
does not decode scenes or grant semantic/display admission. A pending read or
non-VERIFIED parent is refused. Identity, slot/type, shared-table and overflow
checks are retained; failure clears the result rather than exposing a partial
maximum. Image loading uses the same calculation and retains its existing
capacity-refusal and borrower lifecycle behavior. No persistent RAM is added.

This helper is not yet called by live startup. The next integration must make
the verified core catalog available before selecting metadata-bank capacity,
while preserving resident compatibility and existing cancellation/lease rules.
Whole-egg acquisition, the resident sizing decode, nonnull binding placeholders
and the 65,536-byte public profile therefore remain unchanged. No larger-package
support, RAM reclamation, new package capability or target behavior is claimed.

Native coverage compares the plan against exact-size image reservations for all
catalog scenes, rejects one-byte-short arenas, and checks a larger later scene,
ignored media payload sizes, missing/duplicate shared tables, optional metadata,
invalid slots/types/counts, overflow and stale source identities. Canary arena
bytes, parent state and read/release counters remain unchanged by planning.
The loader/verifier run passed all 16 tests. The broader host/loaded-binding run
passed 27, skipped three absent fixtures, and encountered the same two documented
errors: the canonical 92,492-byte egg exceeds the unchanged 65,536-byte profile,
and the generated audio-effect bench project is absent. Those are not passes.

FW0 Debug builds with RAM 781,840 B (unchanged), ROM 829,448 B and SRAM4 15,480 B.
ELF SHA-256:
`7b913b8101ab8c611613c22dab9ae3e5648b0aa55e2e3c401fafee558fb1c034`.
Existing unused-function warnings in the owner state-machine source remain.
No hardware capture is needed for this private sizing prerequisite; target
acceptance will follow the later live-startup integration. Historical unrelated
package-error evidence remains preserved and unresolved.

### Live verified-catalog metadata reservation (2026-10-12)

Installed `BeginInstalled` now pins the source without decoding the resident
package or reserving scene metadata banks. Runtime starts the existing verifier
with only its separate read window and core-metadata scratch. After container
integrity and core catalog validation, the new private CATALOG boundary (10)
permits exact image sizing before scene scratch is supplied. This boundary is
not all-scene semantic admission, catalog publication, or permission to play.

`PlanVerifiedStartup` uses the shared image-capacity planner. Images fitting a
32,768-byte bank reserve the existing two fixed Storage-owned banks and continue
media/all-scene verification using bank 1 as private scene scratch. Entry image
loading, verified catalog commit and loaded Display preflight retain their
existing ordering. No preliminary resident scene decode remains on this path.
The original verification deadline spans the catalog pause and continuation;
no per-phase restart or new polling loop is introduced.

Images larger than a detached bank still use the existing complete resident
validator and its metadata sizing/compatibility path. ReleaseCatalog drops only
the core scratch, retaining the verified parent; it supplies no full-machine
witness. Runtime then parks that parent for ordinary resident startup admission.
Retirement continues to drive the candidate wrapper through CLOSED even after
the selected playback path changes to resident, including across pending reads.
This prevents an abandoned DRAINING wrapper from surviving into a later launch.

The source pins, owner-managed memory exchange and drain-before-reclaim rules
are unchanged. Whole-egg acquisition, the complete-resident source lease and
nonnull binding placeholders still remain. The 65,536-byte profile is unchanged;
the larger canonical egg is not yet ready to install. This changes startup
preparation, not package semantics, gameplay rendering, sleep/clock policy or
FLASHING behavior, and introduces no arena or persistent RAM growth.

Native checks poison the resident RAM bytes before BeginInstalled while keeping
the simulated flash source intact, then exercise initial publication and its
pending read/Display cancellation, timeout and late-completion lifetimes. The
split verifier is checked for deferred exact-capacity binding, catalog-boundary
timeout/cancellation, invalid bindings and released scratch remaining untouched.
A valid under-64KiB fixture with more than 32KiB of scene metadata takes resident
startup successfully twice, with source and metadata retirement between launches.
The extracted Runtime coordinator also covers compatibility-wrapper retirement
across an outstanding broker read. Hardware/RTOS substitutes are not target IO
or timing proof.

FW0 Debug: RAM 781,840 B (4,592 B free), ROM 830,960 B, SRAM4 15,480 B.
ELF SHA-256:
`bfab055d2d55031056182097eae23ee5990a6e5e549d3fbec18cdcbe30fef284`.
Target check requested: flash this build and keep the existing installed pet.
Check launch, animation/selection, Local Test reset and retained pet state, shell
Resume, a fresh package relaunch and normal STOP2. Then halt and use the existing
`__fw0_detached_package_snapshot.gdb`; stable detached playback still expects
preflight 2, resident catalog identity 0, host 3, verification 9 and parked parent
6 with no pending read/guard. Those fields do not prove visible output/current.
The unrelated historical package-error evidence remains preserved and unresolved.

Final local verification: 61 tests ran, 58 passed and three were skipped for
absent pinned fixtures. Earlier combined runs identified test harness assumptions
about pre-verification bank reservation and a missing new host callback stub;
those were updated before the final passing run. The canonical oversized-export
test and absent generated audio-effect bench remain explicitly excluded, not
passing. Build and whitespace checks passed, and no FW0 `.vscode` file is tracked.

Target acceptance received: the user reported "looks good" after the requested
check. The supplied detached snapshot shows RUNNING/status 0/detached 1, two
32,768-byte metadata banks, both images READY/status 0 with no pending reads,
startup preflight PASSED and resident catalog identity 0. Verification is
RETAINED/status 0; its parent is PARKED, leased, with pending/held both zero.
Media active/window/guard are zero and frame session is 1. This matches stable
detached playback and supports checkpointing the live sizing integration.
Package activation 1 / scene activation 7 describes the current session; this
snapshot alone does not independently establish a fresh relaunch or measure
physical current, display completion or Audio output. No such measurement is
claimed. Whole-egg staging and the public package-size limit remain unchanged.

### Detached playback bindings without resident placeholders (2026-10-12)

Detached playback/admission and effect producers now have explicit installed
bindings. These borrow the same stationary, verified PARKED parent already held
by the host; they do not acquire or release a source pin. Their resident blob,
size and sprite-catalog bindings are empty. Existing resident APIs remain for
resident/compatibility playback. No package field or authoring capability changes.

Host startup and scene replacement select the installed binding directly, rather
than binding resident bytes and replacing the identity after frame attachment.
Host frame attachment rejects a different parent even with matching numeric
source fields. Effect admission requires the same installed parent, and effect
frame attachment must match it. Clean Stop/Bind preserves a matching attachment
for shell Resume; rebinding that attachment to another parent or resident mode
is rejected without mutating it. Scene replacement retains the existing explicit
retirement and clearing of the old effect-frame attachment.

Detached playback requires loaded-frame preparation before Service. Its resident
synchronous admission callback refuses output, and a detached effect producer
without matching loaded frames faults before drawing. There is no fallback to
resident asset access, no additional arena, and no change to owner queues,
rendering, power/clock policy, STOP2 admission or FLASHING behavior.

Native checks cover rejected missing/unparked/unleased/busy source bindings,
missing frame adapters, mismatched effect sources, clean shell rebind, and real
loaded effect delivery/restoration. The detached host lifecycle checks empty
resident output bindings across initial publication and repeated replacement;
startup still runs with resident RAM bytes poisoned while simulated flash stays
intact. These tests substitute hardware and are not target IO/timing evidence.

Whole-egg staging, complete-resident source acquisition and initial launch routing
remain unchanged. These bindings alone do not authorize reclaiming the egg or
lifting the 65,536-byte public limit. The 92,492-byte canonical pet is still
blocked on the remaining source/startup migration. Historical package-error
evidence remains preserved and unresolved.

FW0 Debug: RAM 781,840 B (4,592 B free), ROM 831,792 B, SRAM4 15,480 B.
ELF SHA-256:
`d23e6ce28e2f7a2af66fd84bf0fe2121a298b9daf5b2c77a3924c66eb6ccd473`.
Target check requested using the existing installed pet: launch,
animation/selection, Local Test reset and retained pet state, shell Resume,
fresh package relaunch and normal STOP2. The existing detached snapshot helper
now reports output and effect resident blob/size/catalog fields: all must be zero
for detached output and any currently bound detached effect producer. Effect
identity is meaningful only when bound; a scene with no effects need not bind
one. These fields show configuration, not completed rendering or physical current.

Local verification: the combined suite ran 62 tests, with 59 passing and three
skipped for absent fixtures. A subsequent targeted replacement/lifecycle run
passed after adding the exact-parent attachment assertion. The known oversized
canonical export and missing generated audio-effect bench tests remain explicitly
excluded, not passing. FW0 Debug build and whitespace checks passed; no tracked
FW0 `.vscode` files or unrelated GDB/trace edits were changed by this slice.

Target acceptance received: the user reported no anomalous behaviour after the
requested check. The supplied snapshot shows host RUNNING/status 0/detached 1,
both metadata images READY with no pending reads, startup preflight PASSED and
no resident catalog identity. Output uses the installed identity with resident
blob/size/catalog all zero. No effect producer is bound in this captured scene,
so effect restoration identity 0 is expected; this snapshot does not exercise
active effect restoration. Verification remains RETAINED/status 0 and its parent
PARKED/leased with no pending read or guard. Media active/window/guard are zero.
This supports checkpointing the binding migration, not reclaiming the whole egg,
lifting the package limit, or claiming physical current/transfer measurements.

### Reader-only host startup seam (2026-10-12)

`PS_HW6_MachineHost_BeginReader` is an internal entry point accepting an installed
reader identity, not a whole-egg pointer. It acquires the existing SCENE reader
pin and compares the acquired epoch, generation and package size with the
requested identity. It takes no RAM-source lease and retains no resident blob.
The source identity alone does not verify or admit a package: Runtime must still
perform catalog/integrity/media/all-scene verification, entry loading, local-time
entry handling and initial loaded-frame Display preflight before publication.

The new entry shares the existing host lifecycle. Its reader pin remains held
across scene replacement, pause, failed preparation and draining retirement.
Pending Storage destinations and Display loans retire first, followed by metadata
reclamation and source release. Failed reclamation/release preserves the host
for the existing explicit retirement continuation. There is no retry loop, heap,
new arena, peripheral access or power-policy change.

An image exceeding the current paired detached metadata capacity returns
`PS_STATUS_UNSUPPORTED` at catalog planning on the reader-only path. It cannot
fall back to resident decoding because no such bytes were supplied. The caller
must close/drain verification and retire the host. The existing resident-installed
entry retains its compatibility fallback, so this private API does not narrow
the currently supported package profile. Live Storage loading and Runtime launch
routing still use that existing entry; they do not yet call BeginReader.

Native coverage runs the detached startup and replacement scenarios through both
entries. Reader-only cases assert that no RAM-source lease was acquired, reject
stale epoch/generation/size and absent mounts, cancel before verification, and
retain the flash pin across pending reads, failed metadata reclamation and failed
release. Startup retains the poisoned-resident-copy checks, entry-once handling,
Display wait/failure and late-completion tests. Oversized metadata still succeeds
through resident compatibility and is explicitly refused without publication on
the reader-only path. These are component tests with scripted hardware, not
target IO, STOP2/current or greater-than-64KiB package acceptance.

FW0 Debug builds at RAM 781,840 B (4,592 B free), ROM 831,936 B and SRAM4 15,480 B.
ELF SHA-256:
`fac1c1259b574593b908c19703849cad56b4f14fedb95c051b1216bb8226c2c5`.
The combined suite ran 61 tests: 58 passed, three fixture-dependent tests skipped.
The initial targeted run exposed a test setup assumption about an already-mounted
reader; explicitly unmounting before the absent-mount case corrected the harness,
without a firmware change. The known oversized canonical export and missing
generated audio-effect bench remain excluded, not passing.
The final targeted lifecycle rerun also passed after adding explicit pause/Resume
checks on both entries: the scene activation/runtime binding survives and the
reader-only path still acquires no resident lease. Whitespace checks passed and
no FW0 `.vscode` file is tracked. Unrelated scripts and historical traces were
left untouched.

No new GDB procedure or target acceptance is claimed for this unconnected seam.
The next integration must replace full-copy-based launch classification/loading
while handling non-machine and resident-compatibility packages explicitly. Whole-
egg staging and the 65,536-byte public profile remain unchanged, and the historical
package-error evidence remains preserved and unresolved.

### Reader-only installed startup and larger machine exports (2026-10-12)

The user retired legacy egg compatibility as a requirement. Installed startup
now mounts/publishes the reader identity without copying package payload into
the staged RAM buffer. Runtime calls the existing BeginReader entry directly;
verified catalog admission replaces RAM-based machine classification. The
installed source view has no blob or resident bytes, and the host holds no
RAM-source lease. Reload while a reader is pinned preserves the old publication
and refuses before physical storage work. Failures after remount clear the new
publication. Power, clocks, renderer caching and STOP2 policy are unchanged.

Staged candidate opening and machine export now use the existing target package
maximum (5,242,880 bytes), not its 65,536-byte resident prefix budget. This is a
file-size ceiling, not a promise that arbitrary contents fit RAM or LPBAM. All
integrity, semantic, metadata, frame-cache and exact Display checks remain.
Staged non-machine eggs and detached capacity failures are rejected rather than
using the resident compatibility bridge. Remaining internal resident test APIs
are not a compatibility commitment and their backing buffer has not yet been
reclaimed. Metadata-bank repartitioning is a subsequent milestone.

Machine profile revision 16 retains its historical identifier, exposes
`package_loading=verified_flash_reader` and marks flash-backed hardware
validation pending. No package fields or runtime semantics changed. The normal
compiler exports the canonical pet at 92,492 bytes, SHA-256
`f126bdc9554c27fa0f2afd514f2c93d6eb1682ed271b802719f899dd4012e69a`.
Its scene-private graph/objects/controls are 3,215 bytes and shared
strings/assets/animation tables are 2,167 bytes: 5,382 bytes total loaded metadata.

The existing detached snapshot helper now reports installed size, zero resident
bytes, host resident pointer/lease and startup copied bytes. Source kind 4 with
zero resident fields establishes software routing, not completed display/audio
or measured low-current STOP2. Historical package-error and trace evidence is
unchanged. Hardware acceptance was pending at the initial local verification;
the subsequent target observations are recorded below.

Local verification: FW0 Debug builds successfully (RAM 781,848 bytes, ROM
831,904 bytes, SRAM4 15,480 bytes). ELF SHA-256:
`525b888cdfc2ac6d6957e648525391da09d2757556f3d2c472a3d42cbed66f4c`.
The final focused run completed 55 tests: 52 passed and three missing-generated-
fixture skips. It covered package source publication, the real reader adapter and
installed loader, staged FileX candidate boundaries, owner continuations,
metadata images, installed media, machine playback and public export. Both
staged candidate admission and reader-only native playback accepted the normal
92,492-byte canonical export. The absent generated audio-effect bench was
excluded explicitly, not counted as passing.

The canonical native harness now services bounded media reads and supports
loaded-view effect submission. Its candidate-retirement stub was corrected to
match the existing firmware rule: an explicitly released unpublished candidate
is retired, so its frame scratch can pass to effect preparation. No firmware
rendering or power workaround was added. Temporary diagnostic wrappers were
removed before the final test run. Whitespace checks passed; no FW0 `.vscode`
files are tracked. Unrelated GDB edits and historical traces remain untouched.

Target follow-up (2026-10-12): the user first reported no anomalous behavior
with the existing 17,888-byte egg, then launched the 92,492-byte canonical egg
and reported that it looked good. Both snapshots show source kind 4 with zero
resident bytes, host blob/lease and startup copied bytes. The canonical snapshot
shows host state/status/detached `3/0/1`, package/scene activation/scene `2/2/1`,
active image phase/status `2/0`, startup preflight `2`, verification `9/0` and
parent phase/leased/pending/held `6/1/0/0`. Output resident blob/bytes/catalog are
all zero; the effect player is bound with an installed identity and its resident
blob/bytes/catalog are also zero. Three audio assets and three cues are configured
through the package-backed path.

This validates greater-than-64-KiB canonical launch on target without a whole-egg
RAM copy. It does not establish physical audio completion, every canonical action,
or measured low-current STOP2. The broad public hardware-validation flag remains
pending rather than treating this launch observation as exhaustive validation.
The old staging allocation has not been reclaimed; the 32-KiB metadata bank is
still an implementation working-set limit, not a new package-size ceiling.
