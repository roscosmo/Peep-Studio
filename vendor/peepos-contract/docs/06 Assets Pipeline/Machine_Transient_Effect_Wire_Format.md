# Machine Transient Effect Wire Format

Public development-restricted format as of API 66, 2026-09-28. See
[[Studio_Object_Effects_API66]] for target limits and hardware evidence.
The MGS1 envelope and SMG1 action stream are unchanged. MPR1 version 6 extends
the presentation catalog with kind 6, whose reference indexes a transient definition.
Versions 1 through 5 reject kind 6. Scenes without effects retain their existing
version and byte representation, even when the internal encoder option is enabled.

## Layout

Keep the 24-byte MPR1 header, writers, effect references, inputs, variable slots,
visual definitions and selectors in their existing order. Append 1..32 effect
definitions, then four bytes: definition count, retained-machine mask, activation
machine, activation event. The last three bytes retain version-5 meanings, including
255/255 for no scene activation event. All multi-byte integers are little endian.

Each definition occupies 20 bytes:

| Offset | Field |
| --- | --- |
| 0 | uint16 object array index |
| 2 | uint8 owning machine index |
| 3 | uint8 kind: invert=1, shake=2 |
| 4 | uint32 duration milliseconds, positive |
| 8 | uint32 step milliseconds, positive |
| 12 | uint16 amplitude: invert=0; shake=1..32767 |
| 14 | uint8 completion enabled: 0 or 1 |
| 15 | uint8 completion recipient machine |
| 16 | uint8 completion named event |
| 17 | Three reserved zero bytes |

With completion disabled, recipient and event must both be zero. Otherwise the
machine must exist and the event must be named/addressed, not an input or timer.
Targets must be sprites. All definitions for the same object must declare the
same owner, matching every referencing logic effect's owner. Existing presentation
and scene validation still applies, including scene replacement action restrictions.
Exact section size is checked before accessing definition records.

Firmware decodes into 32 fixed records owned by each immutable scene descriptor;
it does not cast unaligned wire bytes to native structs. Two live-host banks add
1,280 bytes of RAM. This catalog is distinct from the eight concurrent timeline
slots: many actions can target the same sprite, but only one effect per sprite
runs at once. No heap or new thread is introduced.

The internal encoder requires explicit `_object_effects=True`. Source validation,
container integrity, all-scene decoding and initial display admission are still
required. The option does not change service capabilities or public readiness.
