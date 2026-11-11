# Studio Machine Retention API 63

Status: source/preview and internal live native replacement, 2026-09-28.
Historical API 63 contract. Hardware retention, local reset, shell Resume and
reset checks are now confirmed. API 64 supersedes the export restrictions below;
see [[Studio_Machine_Multiscene_API64]] for current discovery and admission.

## Authoring

Each record in `machine_logic.machines` accepts optional `retain_state: true`
or `false`. Omission means false. Use the existing `scene.machines.set` command;
normal undo/redo and project save/reopen apply. Do not add a separate remembered
scene mode, duplicate state variables, or automatic flowchart execution.

Discovery is `service.hello.scene_machines.retain_state` and per-scene
`retain_state`. Host editing/preview are true; runtime/export are false. The
export profile still permits one machine scene only. Both source readiness and
decoded-package admission reject retention with `MACHINE_RETENTION_UNSUPPORTED`.

## Lifetime

- Records are keyed by package session, scene and machine, not display name.
- First visit uses the declared entry state. On return, opted-in machines use
  their last committed state; other machines initialize fresh.
- Scene Activated runs explicitly after all selections exist. It can call an
  authored appearance flowchart. Historical transitions/actions are not replayed.
- Scene variables, animation clocks, timer generations and PRNG initialize fresh.
  Package variables continue. Action-start timers are not implicitly restarted.
- Shell pause/resume preserves the running scene, without another activation.
- Reset/restart creates a new session and discards retained selections.
- Failed destination preparation cannot publish source departure records or
  destination changes. The source remains usable.

The semantics are defined in [[Authoring_Logic_Evolution]] and
[[Scene_Activation_Event_Contract]].

## Native Preparation

MPR1 revision 5 appends three bytes after visual/selector data: retained-machine
bit mask, activation machine index, activation event index. An absent activation
uses `255/255`; partial sentinel pairs are invalid. Bits outside the declared
machine count are invalid. Revisions 1-4 retain their original encodings. Sources
without retention or scene exits continue to emit the previous revision and identical bytes.
Internal scene exits use revision-5 presentation effect 5, containing the numeric
destination scene ID. Every referenced destination must exist in the package.

`PS_MachineScene_PrepareRetained` constructs an unpublished runtime and a separate
candidate retention record. It does not call peripherals, publish a loader
catalog, replace the active scene, or consume Scene Activated. Its caller must
run activation and admit output before publishing either candidate. Rejection
discards both. `PS_MachineScene_StartStates` validates ownership of every restored
selection and initializes timers against those selections.

Retention records contain 8 scene rows x 8 machine state indices, 8 validity
masks and a 32-bit session token: 76 bytes. Candidate and committed records need
152 bytes together. The live host now uses two fixed scene/runtime banks and
candidate/committed records. The large dispatch and raster workspaces remain
shared. Destination startup and output admission happen privately before the
active bank changes. Rejection consumes the exit request but leaves the source
and committed retention records intact; it does not retry automatically.

Successful replacement discards old queued input/timers. Exit SFX precede
destination startup SFX in one reserved batch. Existing voices keep using the
unchanged, package-wide immutable asset catalog; scene replacement does not stop
them. Shell suspension retains its existing stop/discard behavior.

The internal encoder currently supports direct input exits with zero to seven
SFX actions. Native dispatch rejects replacement following other receivers or
pending addressed work, or with outgoing state/variable/timer mutations. Combined
exit/startup SFX must fit the eight-cue batch. This is not general scene-exit
support for timer/addressed event chains. Public export remains blocked.

## Verification And Remaining Work

Automated tests cover preview leave/return, restoration before explicit startup,
shell Resume, reset, persistence, invalid options, export rejection, private native
preparation, scene identity, default/non-retained selections, fresh clocks/PRNG,
stale input rejection and invalid-state rollback. Existing public pet and
flowchart artifacts remain byte-identical.

Live-host tests additionally cover rejection, stale queued input, retained return,
fresh local values, ordered exit/startup audio, unchanged catalog under an active
voice, shell Resume and reset. The real Display reservation harness checks future
activation admission and cancellation without publication.

HW6 build after scheduling-identity and static-display selection fixes:
RAM 711,416 bytes (+5,840), ROM 665,432 bytes, SRAM4 15,480 bytes (unchanged).
Main RAM headroom is 75,016 bytes; SRAM4 headroom is 904 bytes. Existing sleep
safety checks and clock/linker configuration remain unchanged. See
[[HW6_Machine_Scene_Replacement_Validation]] for the fixture and hardware steps.

Still required before enabling device/export capability:

- Verify the readable pet's leave/return/reset and shell Resume on hardware.
- Static LOCAL TEST sleep/return is confirmed; no numerical current claim is made.
- Reconcile the bounded native exit subset with the public profile before
  advertising multi-scene machine export.

Do not enable public multi-scene machine export from this API version alone.
