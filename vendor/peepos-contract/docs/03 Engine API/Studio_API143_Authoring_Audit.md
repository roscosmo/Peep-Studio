# API143 Studio authoring corrections: audit and plan

Status: diagnosis and planned corrections only, 2026-11-15. No backend,
firmware, runtime bundle or canonical example was changed by this audit.
These corrections precede the new [spatial queries](Spatial_Query_Plan.md) and
[grid movement transitions](Input_Active_Gameplay_Plan.md).

## Tested artifact and method

Tested the downloaded published release `browser-api143-5e85ad2ae579`:
`peepos-browser-api143-5e85ad2ae579.zip`, SHA-256
`598fce9a93e303ac4844e90a78e9ac9f7b8552d4bc68033834d93f2db6229c93`.
The actual worker reported API143, protocol 1 and backend source
`5e85ad2ae579f0706184a834c6fc11b5620abcbb`, not a worktree candidate.
Every file listed in its SHA256SUMS was verified before running the harness.

Desktop headless Chrome 157.0.8103.52 on this Windows host, same-origin
localhost HTTP. Public RPC and file transport only for functional reproductions.
Temporary projects, downloads and results are under `build/gui-audit-api143/`:
`audit.cjs`, `audit.json` and `profile.json`. These are local diagnostic scratch,
not supported public operations or release artifacts. The canonical dungeon and
Studio checkout were not edited. Disposable combat source was read from the pinned
commit with git archive, then changed only in the worker's project session.

A second, separately named scratch worker added cProfile start/stop instrumentation.
Its Python backend bytes were unchanged. Its profile measures call paths, not normal
latency, and does not qualify a distributable worker. No profiling hooks were added
to the public worker. No new Android, device or physical audio qualification here.

Studio reports interactive success for API143 Enemy duplication and direct reusable
SFX/effects/clips. Record that as Studio evidence, not new hardware qualification or
proof that every duplication combination is correct.

## DIAGNOSIS: linked flowcharts detach during actor duplication

### Plain English

A duplicate actor can leave working logic but destroy its shared-definition links.
The operation writes a private execution representation into saved authoring source.
The reproduction is trustworthy because it runs through the released worker, checks
execution diagnostics before duplication, and persists the result through ZIP reopen.
Next: preserve authored links while reconciling only intended actor changes.

### Observed and expected behaviour

The disposable map Scene has two called project-linked helpers. Both have typed
variable, integer and destination parameters; an assignment action precedes a Cell
clear decision, which returns pass/blocked to caller-connected State terminals.
Before duplication there are no execution issues. A guaranteed out-of-bounds cell
takes blocked -> Lost; an open adjacent cell takes pass -> Start. Both assignments
set health to 1 and execute without transaction rejection.

Public `scene.actor.duplicate` places `enemy_copy` at column 2, row 5 with
`copy_connections:false`. Both `flowchart_links` disappear; `flowcharts` now contains
embedded `check_left` and `check_down`. Project definitions and caller routes remain
unchanged. Both branch/action behaviours still work after duplication and reopening.
Undo restores the exact previous document; redo restores the detached document;
explicit Save and archive reopen preserve it exactly.

Expected: independent actor state/properties and remapped placement bindings, with
shared flow references and unrelated graph content preserved. Sharing must only end
through the explicit Make independent operation.

### Technical evidence and cause

`entity_editing.apply()` invokes `authoring_foundation.project_for_execution(...,
_editing=True)`. That function still invokes `flow_library.prepare()`, which resolves
links into embedded callable definitions and removes `flowchart_links` in its private
view. Actor duplication changes the Scene. `entity_editing.reconcile()` then replaces
`result['machine_logic']` with a remapped copy of the entire projected graph, rather
than preserving unrelated authored components. This saves the lowered representation.
All named modules are under `tools/authoring/peepshow_authoring/`.

The existing browser `qualify.cjs` duplication check adds an embedded typed Helper;
it never creates a project-linked helper, so it cannot detect this identity loss.
Confidence: HIGH. Other actor/template operations use the same reconciliation path;
their exposure needs regression coverage, not an untested claim that all fail alike.

### Planned correction and acceptance

Reconcile intended changes against authored source. Preserve linked ordinary and
behaviour definitions, aliases, parameters, outputs, layout and unresolved drafts.
Do not blindly restore the entire old graph and discard legitimate cloned bindings.
When copy_connections affects a linked flow, retain shared identity and express
instance-specific connections through the existing authored binding/call site; do
not mutate a shared definition as a hidden side effect. If a case cannot be expressed,
refuse atomically with an authored-path explanation rather than silently detach.

Regression cases: linked typed clear/blocked flows with actions and caller terminals;
unused/broken links; nested links; shared behaviour definitions; copy_connections
false and true; placement changes; template operations using this adapter; undo/redo;
Save/reopen; edits to the shared definition still affecting both intended callers.
Keep unrelated definitions and Scene data byte-for-value equivalent where unchanged.
Test preview and existing export behaviour, not only document shape.

## DIAGNOSIS: authored inversion is excluded from live updates

### Plain English

The renderer can invert a sprite, but the authoring live-update classifier does not
allow this property. This is a missing live-edit facility, not an SFX/effect failure.
Next: extend the safe live visual subset without overwriting runtime ownership.

### Observed, expected and evidence

On a normal screen sprite, public `object.set_defaults` with `inverted:true` succeeds
as an edit but returns `preview_update: restart_required`. Undo and redo then return
`not_started`: the running preview has already been invalidated, so they do not
resurrect it. Current behaviour is explicit, not a silent automatic restart.

`preview_edit.CAPABILITY.live_visual_patch.properties` and `visual_candidate()`
allow only x/y/visible. `service._prepare_preview_edit()` consequently chooses
restart_required and `_finish_preview_edit()` invalidates the player. The renderer
in `preview.py` already combines pixel values with object inversion and temporary
effect inversion. No new firmware inversion effect is required to solve this request.
Confidence: HIGH.

### Proposed first support boundary

Support default inversion for active screen sprites that have no conflicting runtime
or active-State override. Stage rendering before publishing the accepted revision;
preserve State, variables, elapsed time, animation phase, queued events, audio and
focus. Temporary inversion effects retain their established composition and phase;
editing the default must not restart, cancel or replay an effect or clip.

Initially retain explicit restart-required handling for world-bound objects,
menu-owned objects, pending modal transitions and conflicting runtime/State overrides.
Debugger-owned execution retains its existing edit guard. These are conservative
proposed boundaries, not claims that world/menu inversion is intrinsically impossible.
Report why a live update cannot be applied. Do not treat equality with the old default
alone as sufficient ownership proof where authored/runtime writers can coincide.

Undo/redo should patch the current running presentation under the same eligibility
checks, without rewinding gameplay. They restore authored defaults, not historical
gameplay snapshots. A newly active override can make undo require restart even when
the original edit was live. Save/reopen preserves the new default independently.
Mixed transactions, render failure and stale revisions must remain atomic. Test
plain sprites, transparent pixels, State/runtime overrides, active invert/shake/clip,
world/menu exclusions and audio/focus invariance. Exported default semantics stay
unchanged; live editing is a host capability, not a device hot-reload claim.

## DIAGNOSIS: visibility edit cost scales with unrelated catalog data

### Plain English

API143 still pauses editing/preview for hundreds of milliseconds on a large catalog.
Most measured work is repeated project-structure copying, execution preparation and
identity/report generation. The evidence does not justify blaming the display
renderer or promising that a new rendering engine would solve it.

### Released-worker results

Publicly create a terminal-order project, upload a one-pixel PNG, register 1/257/4097
frame records with asset.upsert, and add 1/25/25 screen sprites with object.add. All
sprites reference f0; remaining frames are unrelated to the rendered scene. Reset
preview, advance 123 ms and alternate one sprite's visibility seven times using
project.apply_commands. Timing includes worker RPC and full response receipt, excludes
Studio rendering, and excludes asset import/initial preview preparation. No preview
advance runs concurrently. Every edit returns visual_updated and preserves the
machine's State and elapsed time. Synthetic workloads are comparable in counts, not
claims to be Studio's identical private projects.

| Catalog frames | Objects | Seven-edit range | Median |
| --- | --- | --- | --- |
| 1 | 1 | 20.5-22.3 ms | 21.5 ms |
| 257 | 25 | 67.4-80.1 ms | 72.3 ms |
| 4,097 | 25 | 453.8-518.3 ms | 473.1 ms |

### Profile evidence and root cause

Separate cProfile run, 4097-frame visibility edit: 3,255,804 calls, 2.821 seconds
with profiling overhead (normal worker timing is the table above). Cumulative times
are nested and MUST NOT be summed:

- `project.apply_project_commands`: 0.678 s.
- `service._prepare_preview_edit`: 0.407 s; `visual_candidate`: 0.403 s.
- `service._project_document_result`: 1.714 s.
- Four `project_for_execution` calls: 1.423 s; three `execution_issues` calls: 1.156 s.
- `deepcopy` across all callers: 2.183 s.
- Two `execution_identity` calls: 0.375 s; three fingerprint calls: 0.375 s.

`apply_project_commands` copies asset catalogs even for object defaults.
`visual_candidate` fingerprints before/after whole bundles to prove no other change;
`processing_cache._json_default` hashes byte content and expands dataclasses.
The document response asks for execution diagnostics, world reports and Scene
capabilities, with repeated execution-view construction/copying. This remains
substantial even with existing asset-processing caches. Confidence: HIGH for this
workload; exact dominant shares on Android or asset-heavy maps need separate testing.
The profile is not evidence of a package rebuild or optical/display latency.

### Planned efficient public path

Keep normal project.apply_commands revision checks, atomic commit and undo/redo.
Do not make Studio issue unsafe parallel preview requests or bypass diagnostics.
Use declared command changes plus verified dependency identities to avoid touching
unchanged catalogs, frame payloads and unrelated Scene logic. Prefer immutable/shared
unchanged data and revision/dependency-keyed results over blanket deep copies.
Reuse one transaction analysis across execution issues, world reports and capabilities;
invalidate on every dependency that actually affects the result. Keep old full-path
validation as a correctness comparison in tests, not as recurring hidden duplicate work.

Stage only necessary presentation changes and publish after successful rendering.
No build/asset decode should be needed for a default visibility/inversion-only change.
Existing full-document responses still impose serialization/transfer cost: measure
that residual separately. If material, propose a negotiated delta/result mode rather
than silently dropping fields or requiring a private Studio-only endpoint. No new
public operation or response omission is approved by this diagnosis alone.

Acceptance: same workloads, more unused assets, active animation/audio, map and menu
exclusions, mixed command batches, stale revisions, render failures, invalid bindings,
undo/redo after intervening gameplay, Save/reopen. Record median/tail worker time and
phase counts, demonstrate unrelated assets are not repeatedly processed, and compare
diagnostics/normalized documents against the normal path. Do not set a hardware or
Android responsiveness promise from these desktop measurements.

## Implementation and distribution order

1. Preserve linked authored logic during duplication and related reconciliation.
2. Connect live inversion with explicit eligibility and ownership diagnostics.
3. Remove repeated unrelated work from live visual transactions; measure again.
4. Run functional and performance tests against the actual newly packaged worker.
   Recheck empty-project editing, incomplete Save/reopen, preview/debugger, scoped
   input/audio and existing export readiness. Preserve the canonical dungeon.
5. Publish compatible browser runtime and pinned contract snapshot with real API,
   protocol, source SHA, artifact hashes and tested limitations. A Python checkout
   change alone is not delivery to Studio. Reuse the existing release automation.
6. Resume spatial-query contracts and grid movement transitions only after this
   authoring correction slice is qualified and communicated.

No new gameplay semantics, firmware changes or device reflash are proposed for these
host corrections. Do not update discovery to claim live inversion before it exists.

## Follow-up: duplication correction implemented locally

The first correction is implemented in `entity_editing.restore_linked_logic` and
reconciliation: execution-expanded library definitions are removed only when
unchanged, their authored links are retained, and attempts to mutate a shared
expansion fail as `ACTOR_ASSEMBLY_LINKED_EDIT`. Nested flow links, embedded behaviour
flow links and project behaviour links are covered. Legitimate instance/placement
changes and explicitly copied connections are retained.

Five focused public-service/reconciliation regressions pass. Actual packaged-worker
qualification also passes linked typed actions and clear/blocked State destinations,
exact undo/redo and ZIP Save/reopen, plus the existing empty-project and presentation
acceptance. This is a compatible API143 correction, not a published update yet.
Final qualification: 52 Python tests passed (5 focused and 47 adjacent actor/template/
removal/library regressions). `build/browser-api143-linked-flows-candidate2.zip`
passed the actual-worker acceptance, including existing pet/dungeon/combat builds,
with SHA-256 `52f081da10dd08118f5b90fb5ccbc55b37bc523a0b61d30dfa55b7a9b6989b27`.
The manifest reports API143/protocol 1, base commit
`e4c8d1e94fa0adfe53100592e41bc61929f745e3`, per-file worktree provenance and
`qualification_candidate:true`. This is intentionally not a remotely published
release. Commit and publish from that committed source before Studio integration.
No firmware changes or dungeon edits; no new hardware qualification is implied.
At that duplication checkpoint, inversion and visibility latency were not yet
implemented. The following update supersedes the inversion status only.

## Follow-up: live authored inversion qualified locally

The [live visual editing contract](../11%20Development%20Tools/Live_Visual_Editing_API119.md)
now includes inversion, discovery version 4 and explicit restart exclusion reasons.
Safe screen-object edits preserve gameplay, clip/effect phase, focus and audio.
Declared inversion writers are excluded even when their value equals the old
source default. World/menu objects and active-State overrides are also excluded;
no runtime override is overwritten by the live patch.

Qualification: 46 Python tests passed (8 editing, 24 clip/effect including the new
live-edit case, and 14 dependency/debugger regressions). The actual worker passed
public inversion/history/reopen tests, active effect preservation and same-value
writer exclusion, plus existing pet/dungeon/combat package builds and linked-flow
qualification. Canonical dungeon source remains unchanged.

Artifact: `build/browser-api143-live-inversion-candidate1.zip`, SHA-256
`d5d2f175aa20f187346ae21f09c5c3fd8ea245e07d4e99ceae5d41f1a0360d82`.
Its manifest reports API143/protocol 1, base commit
`dd0ebcb9c50078a6c89576196b4357c42871e0df`, worktree provenance and
`qualification_candidate:true`. Acceptance is saved alongside the ZIP.
This candidate is not a remote Studio release. No Android performance or hardware
claim is implied. Visibility transaction latency remains the next separate task.

## Follow-up: visibility transaction processing qualified locally

Defaults-only edits now share unchanged resource records; mixed edits retain the
full-copy path and all existing validation. Execution projection copies map records
it can change, not unrelated sprite/audio catalogs. Live classification compares
unchanged resources without payload hashing. Execution diagnostics reuse one result
per exact bundle per public request, rather than repeating execution preparation.
Normalized frozen-frame metadata avoids repeated base64/hash processing through a
budgeted session-cache entry; changed frames and project loads invalidate it.

No public operation, response omission, revision rule, undo/redo or export semantics
changed. Full-copy/uncached report equivalence, source isolation, invalid/stale edit
rollback, frame cache invalidation/budget and active preview exclusions are tested.
The report regression observes two execution projections instead of four; no
execution diagnostics are omitted. Image import is prohibited by a test during
visibility apply/undo/redo. Existing render-failure atomicity tests still pass.

Reproduce with `node tools/authoring/browser_runtime/measure_visual_edits.cjs <bundle-directory>`.
This maintainer client verifies archive/file hashes, uses only public worker calls,
checks history and ZIP Save/reopen at each size, and writes `.visibility.json` beside
the artifact. It is not shipped as a private Studio API. Seven alternating edits per
size; initial import/preview preparation and Studio rendering excluded. Baseline is
the previous live-inversion candidate, tested on the same desktop Edge version.

| Frames / objects | Before median / max | After median / max | Full response bytes |
| --- | --- | --- | --- |
| 1 / 1 | 25.9 / 30.2 ms | 18.8 / 22.1 ms | 161,113 |
| 257 / 25 | 82.8 / 94.5 ms | 45.5 / 54.5 ms | 279,459 |
| 4,097 / 25 | 452.5 / 486.9 ms | 154.6 / 171.6 ms | 1,883,128 |

The largest median fell about 66%. These are desktop measurements, not Android
promises or proof all residual time is transport. Full-response serialization,
source validation and rendering remain; a negotiated delta response is not part
of this change. No private profiling hook is used by the measured worker.

Final artifact: `build/browser-api143-visual-cost-candidate3.zip`, SHA-256
`e0d4f52d54da9386cfb61db49f4e15a94adb3725f2367b0bf826725f35b3b457`.
API143/protocol 1, base commit `993513ed01d88b195b72b8d521b4c3f9c52e6a89`,
worktree provenance, `qualification_candidate:true`. Actual-worker acceptance also
passes prior linked duplication, live inversion, empty-project authoring and
pet/dungeon/combat export checks. All three egg hashes match the baseline candidate.
The dungeon source and firmware are unchanged. Publish from the committed source
before asking Studio to integrate; this local candidate is not a release.
