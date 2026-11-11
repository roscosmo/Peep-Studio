# Authoring Admission and Diagnostics Contract

Agreed requirements, 2026-10-13. PeepOS owns validation, resource calculations,
runtime semantics and target limits. Studio presents the shared backend's
results; it must not implement a second admission calculator. This document
defines the author-facing requirements. API82 implements the machine-export
diagnostic additions below; it adds no firmware capabilities or resource grants.

## Author-facing results

The GUI must explain restrictions before export, not merely list maximum state
or machine counts. Report the affected Scene, State combination, objects or
action path where the backend can identify them, with a plain-English reason
and a supported corrective action. Do not call a Scene a State or vice versa.

Separate these outcomes:

- **Blocking error:** malformed/unsupported behavior, exceeded admitted budget,
  conflicting ownership or scene exits. Editing may continue; an otherwise
  usable preview is not proof of device export readiness.
- **Warning/advisory:** backend-reported margin, conservative analysis limitation
  or remaining validation evidence. A GUI warning cannot waive a blocking issue.
- **Not analysed:** absent, stale, incomplete or unsupported analysis. Never show
  missing usage as zero or unknown admission as a pass.
- **Passed conservative checks:** the backend's bounds fit the selected profile;
  this is not a claim of measured current, latency or exact hardware admission.

Every displayed result must belong to the current project revision and selected
target/export profile. Usage and limit need explicit units and scope (package,
Scene, combined visual program or individual clip). Distinguish an exact usage
count from an upper bound. Backend-owned thresholds must drive any near-capacity
warning; Studio must not invent a percentage cutoff or numeric firmware limit.

## Autonomous animation budgets

At the API 80 / FW0 baseline, the independent limits are:

| Resource | Limit | Meaning |
|---|---:|---|
| Combined animation sequence | 12 steps | Steps in the composed autonomous playback cycle |
| LPBAM payload chunks | 18 | Available packed transfer-chunk slots |
| Allocated payload | 10,512 bytes | Backing storage for those slots |

The current frame spans six spatial chunks: 18 payload slots therefore hold
three full frames' worth of payload. This does not restrict playback to three
steps: partial updates and chunk reuse can admit a longer sequence, within the
separate 12-step ceiling. Neither ratio is a guarantee for arbitrary content.

These are not a 12-sprite or 12-chunk limit. Clip cadence, combined cycle,
positions, viewport clipping and affected panel bands influence admission.
Independent object animations must be analysed together where they can appear
in the same visual program; different Scenes do not share one playback cycle.
The display is rotated, so logical horizontal extent affects panel-row bands.
Source frame count, sequence steps, DMA nodes and payload chunks are distinct.

Show, for example, "Low-power animation: up to 20 chunks; target limit 18.
Export blocked by the conservative budget check." This is a hypothetical
example, not a measured result. Do not claim the exact packer used 20 chunks.
Surface backend guidance such as aligning clip timings or reducing animated
extent. Do not automatically change content or silently suppress animations.

The backend distinguishes proven live-only visual combinations from autonomous
or unproven combinations. One-shot activity playback must not automatically
inherit an autonomous-cycle failure. Its eventual settled animation must still
pass autonomous admission. Studio must consume that classification, not infer it
from an object's name, visibility in the current preview, or whether it is a pet.

Over-budget animation is not permission to keep the MCU awake. No new awake
fallback or implicit held-frame downgrade is authorized. Only explicitly exposed
and validated backend policies may be offered to authors.

## Existing service surface and remaining work

`build_issues` and structured compatibility validation results already carry
export restrictions. Compatibility `budgets.waiting_visual_sequences` includes
`limits`, `analysis`, `scene_analyses` and `exact_device_admission_required`.
Machine Scene analyses contain per-choice bounds and, where analysed, live-only
versus autonomous/unproven classification. Use these existing surfaces first.

### API82: failed machine-export analysis

`service.hello.package_export.admission_diagnostics` advertises this surface.
Machine source is encoded and structurally validated internally before applying
the same admission checks used by strict public export. Rejected candidate bytes
are never returned as a package. The compatibility endpoint retains the resulting
animation analysis even when admission fails. This does not relax public parsing,
export, install or runtime validation. Model-2 source-only analysis is not added.

`project.build_package` errors `PACKAGE_NOT_READY`, `PROJECT_INVALID` and
`PACKAGE_BUILD_FAILED` include `details.project_revision` and
`details.compatibility_report`. Existing `details.issues` remains available for
readiness/source failures. `project.compatibility_report` returns the same report
for that revision. Studio must reject stale revisions and consume report source
checksums and target-profile identity/hash, rather than retaining old green badges.

Within `budgets.waiting_visual_sequences`:

- `status` is `passed_conservative`, `blocked` or `not_analysed`. Missing analysis
  has `analysis: null`, an empty `scene_analyses` and a `reason`; never zero usage.
- Machine `scene_analyses[scene_id]` includes `status`, existing method/choice
  counts, and `choices`. A visual-combination capacity rejection instead records
  `status: not_analysed`, `reason: visual_combination_limit`, the requested count,
  `visual_combination_limit` and no choices. The separate issue blocks export.
- Each choice has revision-local `choice_id`, `scene_id`, `visual_choices`
  (object ID, frame reference and animation reference), effective `issues`,
  `status`, existing bounds and `mode`. These are conservative appearance
  combinations, **not proven reachable machine State combinations**.
- `contributors` identifies each animated object's ID, animation reference,
  source path, affected panel bands and horizontal-position count. All permitted
  horizontal positions are included, including mutually exclusive placements;
  hidden animation is not assumed absent. Contributors are not a minimal set of
  offending objects and their individual bands must not be summed as chunk usage.
- `resources.combined_steps`, `.chunks` and `.payload_bytes` each contain `used`,
  `limit`, `unit`, `measurement: upper_bound`, `scope: combined_visual_program`
  and `status`. Bounds are not measured device packing or runtime RAM use.
- For a proven `live_only` choice these autonomous resource statuses are
  `not_applicable_live_only`, even when the bound exceeds the limit. Other
  per-clip/timing restrictions remain in the choice's effective `issues` and can
  still block it. An incomplete reachability proof never discharges a limit.

Budget admission and overall export readiness are separate: a different package
restriction may block export even when animation checks pass. Source/encoding
failure may prevent analysis entirely. No near-capacity warning threshold is
introduced. Existing `limits`, bounds and conservative/exact-device flags remain.
Without an exported blob, package checksum is null and package-size admission is
not claimed, even if source-side animation analysis passes.

Regression coverage includes failed service export/report agreement, retained
object attribution, 12/18/24-chunk bounds, byte limits, unknown analysis, visual
combination capacity, non-entry Scenes, live-only classification and deterministic
reports. The canonical pet remains 92,664 bytes with SHA-256
`899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d`.

Verification: 96 focused diagnostics/compatibility/service tests pass. The wider
154-test authoring run passes 152; two existing V2 assertions remain stale:
`test_horizontal_motion_expands_bounds_vertical_motion_does_not` expects three
bands for a fully off-screen absolute position but reports two (reproduced with
HEAD's original calculator), and `test_service_build_exact_hardware_fixture_and_capabilities`
expects profile revision8 although committed profile revision10 predates API82.
No firmware or device behavior is changed by this milestone.

Reporting correction, 2026-10-13: reader-backed machine packages now use the
machine export/selected target package limit, not the resident model-2 limit.
The canonical 92,664-byte pet reports 5,242,880 bytes of permitted package
storage and passes that budget. Its 61,959 audio bytes are `flash_backed`, with
the existing 4,194,304-byte sampled-audio bank ceiling (also bounded by package
size). Audio shares total package storage; that ceiling is not a RAM reservation.
The resident model-2 report keeps its previous 65,536-byte shared package/audio
limit and `whole_package` label. Legacy model-1 reporting is unchanged.

The report prefers the parsed execution model when a package exists and the
source's machine profile otherwise. Unbuilt reports do not claim size admission
passed. `runtime_ram` remains `pending_validation`; this fix does not measure or
increase RAM, metadata banks, frame-cache capacity or LPBAM payload capacity.
The existing public fields are retained; no service API or package revision is
introduced by this correction. Public build and compatibility endpoints agree,
and regression checks preserve the canonical egg hash.

## Scene-exit transaction requirements

Implemented for development export in service API81 / machine profile19.
Hardware acceptance is pending; see [[Scene_Exit_Transactions_API81]]:

- Scene exits may originate from input, timers, named/addressed events and
  animation completion.
- Ordinary actions may precede the scene exit. The entering Scene receives the
  transaction's updated package variables.
- Preparing and admitting the entering Scene must succeed before the exit's
  changes or sounds commit. Failure leaves the source Scene active and does not
  partially apply that transaction.
- Conflicting requests to enter different Scenes in one event chain reject the
  entire transaction. Authoring validation catches provable conflicts; runtime
  protection is still required. No silent first/last winner.
- Once exited, the source Scene's timers, queued triggers and effects are no
  longer active. Only the defined retained values/selections survive. Existing
  `retain_state` does not mean retaining animation clocks or a suspended Scene.
- Suspension/Open/Return behavior and SEQUENCE/PROGRAM support remain separate
  capabilities, not implied by this extension.

Normal export must validate every included Scene, including non-entry and
unreachable Scenes, and conservatively check permitted visual choices and
transition work against target limits. Missing proof must not be displayed as a
guarantee. Test coverage and validated authored budgets prevent known content
failures; they cannot guarantee against a physical storage fault. Install-time
and runtime admission, immutable source identity, and transactional rollback
therefore remain mandatory.

## Transactional Scene departure (2026-10-13)

The native dispatcher now settles the complete outgoing event chain in its
existing private workspace. Matching Scene requests coalesce; requests for
different Scenes reject the chain without publishing its variables, State
selections, timers, random state or effects. Timer delivery retains the existing
rule that the delivered occurrence is consumed even if its transaction fails.

The host prepares the entering Scene from that staged departure, copying package
values and defined retained State selections before reusing the workspace for
destination activation. The active source bank and committed retention remain
unchanged until admission/publication. Outgoing transient effects are not carried
into the entering Scene. No additional runtime bank or heap is introduced.

Preview and public export now follow the transaction, and static authoring
validation reports provable conflicting destinations. Dynamic conflicts have a
distinct native result and leave the source playable, without attempting output
admission. Existing physical storage/output fault recovery remains in force;
these changes do not turn hardware failures into successful Scene replacement
or promise uninterrupted playback during hardware recovery. Native tests are
not target display, audio or STOP2 evidence. The canonical pet is unchanged.

Native checks cover same/different Scene requests, staged package writes and
retained selections, timer-root delivery, stale departure identity, and no
outgoing publication. The host integration fixture verifies failed-admission
rollback and successful package-value transfer through borrowed, owned,
asynchronous and detached reader-backed paths, including cancellation/deadline
cases. FW0 Debug builds with unchanged RAM (781,976 bytes) and SRAM4 (15,480
bytes). The wider native run passed 30 tests and skipped three; one existing
audio-effect test could not run because its generated
`build/studio_pet_machine_bench/pet.peepproj` fixture is absent. The new departure
integration test and the original replacement integration test both pass.

## Handoff acceptance

Verify both below/at/over-limit examples and conflicting scene-exit examples
through the shared service. Confirm the GUI shows the correct Scene and resource,
uses backend limits and severities, invalidates stale results, preserves failed-
build diagnostics and does not enable export for a blocked project. Include a
valid greater-than-64-KiB reader-backed egg, missing-analysis cases, and live-only
activity returning to autonomous animation. Neither a successful host preview
nor a green UI badge replaces target evidence.
