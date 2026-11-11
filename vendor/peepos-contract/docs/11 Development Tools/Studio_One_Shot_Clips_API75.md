# Studio One-Shot Clips: API 75

Status: development-restricted public machine export. Hardware validation is
pending. API 74 source actions and preview semantics remain unchanged.

## Discovery And Admission

Machine and per-scene `object_clips` advertise runtime/export true and status
`development_restricted`. Machine export profile revision is 11; container
version remains 2. Normal `project.build_package` uses the shared encoder.

Eight distinct start-target sprites per scene are admitted, with eight live clip
slots separate from invert/shake. Clip definitions share the existing 32-effect
catalog budget; animations have at most twelve steps. Hold-last occupies a slot
until cancellation or replacement. Every possible finite frame and base selection
participates in conservative display admission. Exact device admission remains
mandatory. A start/cancel uses the existing exclusive visual writer, including
flowchart owners. State-level visual overrides on targets remain prohibited.

This increment does not alter the canonical pet or the installed embedded egg.
Eating/food integration follows through the normal public build path.

## MPR1 Revision 10

All integers are little-endian. The 24-byte header and existing tables remain.
After visual/selector tables come transient records, calendar records and then
finite clip records. Each finite record is twelve bytes:

| Offset | Type | Meaning |
| --- | --- | --- |
| 0 | u16 | Target object index |
| 2 | u8 | Existing machine/flowchart visual owner |
| 3 | u8 | End policy: restore=0, hold-last=1 |
| 4 | u16 | Shared ANI1 animation index |
| 6 | u8 | Completion enabled, 0 or 1 |
| 7 | u8 | Completion machine index |
| 8 | u8 | Completion named event index |
| 9 | 3 bytes | Reserved, zero |

Disabled completion requires zero machine/event. Frames and durations come from
ANI1, not duplicated package records. The native loader expands them into bounded
immutable specifications and validates duration, dimensions, ownership and events.

The twelve-byte footer is a new four-byte prefix plus the existing eight bytes:

- Clip-definition count, local-time-predicate flag, zero, zero.
- Calendar count, reconciliation enabled/machine/event, transient count,
  retention mask, activation machine/event.

The local-time flag must match SMG1. Reconciliation requires local-time support.
Host/native decoders validate counts, exact sizes, reserved bytes and references.

Effect kind 8 starts a clip by definition index. Kind 9 cancels by object index;
no dummy animation or definition is required. Both require revision 10. Older
revisions remain supported. Sources without clip actions retain their old bytes.

## Resources And Verification

Each native definition occupies 108 bytes, 32 per decoded scene bank. The two
resident banks add 6912 bytes RAM. No heap, clock, sleep-policy or peripheral-owner
change is introduced. Live timelines borrow their own scene's immutable definitions
and retire through the existing lifecycle.

HW6 Debug link: main RAM 740688/786432 bytes, 45744 spare; ROM 700120 bytes;
SRAM4 15480/16384 bytes. This is static allocation accounting, not worst-case
stack or power evidence. Two pre-existing unused-function warnings remain.

The 81-test final regression set passes: public service export/reload, unchanged
old artifacts, loaded start/pause/completion/hold/cancel, cancel-only scenes,
malformed records, native clip transactions/producer, and installer/replacement.
Hardware animation, controls and sleep still need observation with the canonical
pet integration. Studio should not create a separate pet or encoder workaround.
