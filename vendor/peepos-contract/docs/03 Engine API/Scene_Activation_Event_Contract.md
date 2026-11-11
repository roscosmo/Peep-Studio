# Scene Activation Event

Status: API 62 source/preview and internal native startup implementation,
2026-09-27. Public export and advertised device support remain disabled pending
hardware validation. No Retain State or multi-scene machine execution is enabled
by this increment.

Authority: [[Authority_and_Invariants]],
[[Asset_Pipeline_and_Package_Tooling_Contract]], [[Callable_Flowcharts_Contract]].
This resolves the explicit presentation-initialization boundary in
[[Authoring_Logic_Evolution]].

## Authoring

An optional `machine_logic.scene_activated` record addresses one existing named
event to one existing machine:

```json
"scene_activated": {"machine_ref": "input", "event_ref": "opened"}
```

Declare `opened` in the ordinary named-event list and handle it through ordinary
machine routes. Edit through `scene.machines.set`; omission removes the binding.
No second action language, implicit broadcast or state-entry action is introduced.
The binding survives save/reopen and normal command undo/redo. Discover it through
`service.hello.scene_machines.scene_activated` and the per-scene field of the same
name. Whole-project readiness reports `MACHINE_ACTIVATION_UNSUPPORTED` while
device export remains off.

The chosen event is an ordinary named event. Authors may also send it explicitly;
the once-only guarantee applies to automatic scene activation delivery, not to
separately authored sends using the same event name.

## Ordering And Lifetime

1. Establish destination scene variables, package values and all machine states.
2. If authored, deliver the activation event to its specified recipient.
3. Settle its entire bounded addressed-event chain, including explicit flowchart
   calls. Existing exclusive-writer and destination-before-actions rules apply.
4. Admit the resulting initial presentation before publishing the destination.
5. Publish the initial presentation and its deferred effects through the normal
   Display and Audio owner adapters.

The event may call Appearance, set owned values, operate timers, play SFX or send
addressed events. A targetless handler does not re-enter a state. A targeted
handler may change only its own machine. False guards and unhandled events are
consumed without an implicit retry. No elapsed game time is charged for candidate
preparation.

Activation runs on first entry and is intended for every future scene replacement,
after fresh/retained states have been established. Shell Resume and display
republishing do not deliver it. Restart creates a new activation. Retaining a
machine state will not suppress this scene-level event; that integration remains
future work.

Do not infer a flowchart call from scene entry, a variable change or restoring
pixels. Only the explicitly authored handler actions invoke charts. An omitted
binding preserves existing package behavior exactly.

## Failure And Bounds

All work uses the existing private event-chain transaction, queue, action, effect
and flowchart budgets. There is at most one activation binding per scene, using an
existing named-event slot. No heap, new thread or peripheral owner is introduced.

Failed preparation discards the destination, including variable/state changes,
PRNG changes and SFX. Validation may execute the chain against private scratch to
check its resulting presentation, but this publishes nothing and does not consume
a live activation. Accepted startup cues are held until first output publication;
they are consumed once and never replayed by Resume/republish.

The initial source contract rejects activation-reachable routes that leave the
scene or exit to shell, including sends and flowchart paths. This check follows
event addresses conservatively through all guarded/weighted outcomes. It does not
forbid unrelated input routes from exiting. This avoids recursively activating
destinations before their first publication.

## Encoding And Native Integration

MPR1 revision 4 retains the 24-byte header and preceding tables. A two-byte trailer
after visual/selector data stores the machine index and named-event index. Both
must be in range and the event must be a named event, not an input/timer binding.
Length checks include the trailer. Revisions 1-3 retain their existing meaning
and bytes. Revision 4 may use existing SMG1 revision 1 or 2 as appropriate.

`PS_MachineScene_Start` prepares an unpublished bank and marks activation pending.
`PS_MachineScene_Activate` consumes that pending attempt through the existing
dispatcher. The host holds the result privately until final candidate admission;
it does not perform Audio or Display publication through the pure callbacks.
Failure requires discarding the destination, not retrying its consumed attempt.
The prepared effect batch is transferred to playback for its first publication.
Republishing has an empty initial batch.

## Verification

Automated checks cover explicit versus absent calls, destination visibility,
addressed chains, malformed bindings, private rollback, once-only activation,
startup audio deferral, silent shell resume, restart, persistence and export
rejection. Existing public pet artifact identity tests still pass.

Native tests execute the firmware decoder, dispatcher and host/playback path with
substitute peripheral transport. They prove logic and publication ordering, not
audible output, visible hardware pixels or current consumption.

HW6 firmware build passes. RAM is 705,576 bytes (+24), ROM 660,768 bytes, SRAM4
15,480 bytes. No clock, DMA, linker, sleep policy or embedded fixture changes.
