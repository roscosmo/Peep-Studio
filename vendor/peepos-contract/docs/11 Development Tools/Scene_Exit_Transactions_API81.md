# Transactional Scene exits — service API81

Status: implemented for development export; scoped target evidence recorded below.
Capability-wide hardware validation remains pending.

## Studio contract

Use `scene_machines.scene_replacement` and `package_export.machine_profile`,
not a hardcoded service version alone. Machine export profile19 advertises:

- Triggers: `direct_input`, `timer`, `addressed_named_event`,
  `animation_completion`.
- `transaction: settled_event_chain` and
  `conflict_policy: reject_entire_transaction` on Scene replacement;
  the export profile prefixes both keys with `scene_exit_`.
- `scene_exit_action_kinds`: supported ordinary machine actions before an exit.
- `scene_exit_hardware_validation: pending` on the export profile, and
  `hardware_validation: pending` on Scene replacement capability.

Existing declared `scene_exits`, route `target_scene` and `scene_exit_ref` are
used. No package wire or source schema revision is added. Older firmware must
not be assumed to support the expanded semantics because it can parse the egg.
SEQUENCE, PROGRAM and suspension/Open/Return are not added.

A route with a Scene destination cannot also select a machine State or suspend
to shell. It has at most seven ordinary actions plus the encoded exit, within
existing eight-action capacity. Scene-level timer handlers must send to an
owned machine receiver to request departure. Weighted outcomes still select
States, not Scenes. SceneActivated chains cannot immediately depart again.

## Runtime meaning

One root event and all its immediate addressed sends settle privately. Ordinary
actions update the candidate source state; a requested Scene is entered only
after the chain settles and its destination has passed preparation/admission.
That destination sees updated package variables and existing defined retained
machine State selections. Matching Scene requests coalesce. Differing requests
discard the entire transaction, including package writes and sounds, and leave
the source able to accept the next input. A delivered timer occurrence is
consumed even when its transaction fails; it is not retried indefinitely.

Transient object work in the outgoing transaction is not briefly published
before replacing it. On successful departure old Scene timers, inputs, queued
triggers, effects and animation clocks are inactive. Scene-local variables and
timers start fresh when entering again. `retain_state` saves machine selections,
not an entire suspended Scene. Destination startup cues follow outgoing cues
within the existing shared eight-cue transaction bound.

Pre-publication failure cannot partially commit the departure. Physical storage
or output failures retain the existing recovery behavior; this is not a promise
to keep playing through broken hardware, or undo already emitted pixels/audio.

## Diagnostics and limits

`MACHINE_SCENE_EXIT_CONFLICT` identifies a provable chain requesting different
Scenes. The proof follows unconditional recipients across their possible States
and guaranteed flowchart sends. It deliberately does not merge mutually
exclusive State, guarded or weighted alternatives. It is not a complete solver;
dynamic/unproven conflicts remain protected at runtime (`PS_MD_SCENE_CONFLICT`)
and preview (`scene_exit_conflict`). A missing static issue is not a guarantee
against a runtime conflict.

Existing target limits, all-Scene export validation, memory admission and LPBAM
budgets still apply. No additional runtime bank, heap, awake fallback, clock or
sleep policy is introduced. Runtime owns dispatch, retention and replacement;
Display, Audio and Storage retain their existing peripheral ownership.

## Verification and target procedure

Target report, 2026-10-13: the user reported "seems good" after the acceptance
procedure and supplied the final conflict snapshot for the 3,424-byte fixture:

```text
host state/status; package bytes = 3 / 0 / 3424
scene/activation = 1 / 8
playback state/dispatch/core = 2 / 9 / 0
dispatch conflict enum = 9
committed kind = 4
```

This confirms that the observed conflict left Home active and preserved the
previous committed value 4, rather than publishing private value 9. The report
is scoped functional acceptance, not a measured latency/current result. The
single snapshot does not independently prove every trigger, subsequent input,
unchanged activation across the conflict, or low-current STOP2 residency. Keep
the capability-wide validation flags pending rather than infer those claims.

Native tests cover private writes, matching/conflicting requests, timer roots,
retained selections, stale identity, failed destination admission, and borrowed,
owned, asynchronous and reader-backed replacement. Preview tests cover direct,
named, timer and clip exits, destination failure rollback and continued input
after conflict. The final focused suite passed 173 tests, including execution of
the public fixture through the native host. FW0 Debug builds with RAM 781,976
bytes and SRAM4 15,480 bytes (unchanged), ROM 834,072 bytes. The wider historical
export suite still depends on the absent generated Studio pet bench; it is not
claimed as passing. These are host checks, not physical display or STOP2 evidence.

Generate the independent test package with:

```powershell
Set-Location C:\Peepshow\PeepOS
python tools/authoring/build_scene_exit_fixture.py
```

Output: `build/scene_exits/scene_exits.egg` (3,424 bytes), source in
`build/scene_exits/scene_exits.peepproj`. SHA-256:
`67855c7c487a3d71b73ec52f7a10a41c32c10fe557d17521b4a98e1f8723d230`.
The canonical pet is not modified. Reflash the updated FW0 Debug firmware and
install/launch this new egg through the existing workflow.

1. Home shows `EXITS: HOME` and the animated sprite. Press LEFT: remain on Home;
   the conflicting requests must not change the committed package value.
2. Press A: Result shows `DIRECT OK`. Press B to return Home.
3. Press B on Home: Result shows `NAMED OK`. Press B to return Home.
4. Press UP on Home once. Leave controls alone for five seconds: Result shows
   `TIMER OK`. Press B to return Home; wait six seconds and confirm no stale exit.
5. Press RIGHT on Home once. After the two-second finite clip, Result shows
   `CLIP OK`. Press B to return Home; wait six seconds and confirm no stale exit.
6. Press LEFT again: remain Home, then A must still enter `DIRECT OK`.
   Confirm normal animation and return to low-current STOP2 after settling.

Do not pause during the timer/clip waits. No special debugger power settings or
injected events are required. For a read-only snapshot, pause after the final
LEFT, before A, and run the one script below; resume to finish step6:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_scene_exit_snapshot.gdb
```

After that LEFT: Home=1, committed `kind=4` from CLIP OK, dispatch conflict,
no new Scene activation. `kind=9` must never commit. Scene IDs are sorted:
Home=1, Other=2, Result=3. Other must never appear in this test. Snapshots prove
software state only; observe the panel and current separately. Do not measure
low-current behavior with debugger low-power debug enabled.
