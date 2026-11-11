# Persistent Object Inversion — API 80

Status: implemented; host/native validation and FW0 build pass; scoped hardware
acceptance recorded on 2026-10-13. PeepOS owns the semantics, schema, export and firmware.
No Peep Studio changes are included.

## Authoring contract

All scene-object kinds support optional boolean `defaults.inverted` (default
false), boolean state override `inverted`, and action:

```json
{"kind":"object.set_inversion","object_ref":"pet","mode":"toggle"}
```

Modes are `normal`, `inverted`, `toggle`. Machine/flowchart owners declare
`inverted` in the object's `object_writes` properties, with the existing
exclusive-writer rules. Existing object default, override and action-edit
commands carry these fields; no special cursor or pet behavior exists.

Actions change the stored property. State overrides temporarily cover it.
Toggling under an override changes the value exposed when that override ends.
State changes and shell pause/resume do not reset it. A fresh scene instance
starts from authored defaults, even when machine state selection is retained.
Transaction rejection leaves it unchanged. Animation phase, geometry, visibility
and asset identity do not change.

Only covered pixels exchange ink color. Sprite masks remain masks; shapes and
text become white ink with transparent holes/background. This is not a negative
rectangle around an object. Normal layer/Z ordering still applies. Temporary
sprite inversion XORs with persistent object inversion; whole-scene inversion
is applied last. Object plus scene inversion returns the object's contributed
pixels to their normal color. This does not add text/shape transient effects.

## Discovery and compatibility

Service API 80 exposes `object_inversion` in `scene_object_authoring`,
`scene_machines`, V2 and machine export profiles, and per-scene capabilities.
Status is `available`. Studio should consume the
capability and its supported kinds/modes, not infer support from API numbers.
V2 profile revision is 10; machine export profile revision is 18.

In-memory render API 7 adds element flag bit 1; line direction stays bit 0.
OBJ2/OCT2 revision 2 and MPR1 revision 12 carry the feature. Exact records are
in `schemas/package/PeepPkg_V2_Development_Layout.md`. Matching FW0 is required;
older firmware rejects the new payload versions. Source without inversion
keeps its previous encoding. The canonical care-mistake pet stays 92,664 bytes,
SHA-256 `899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d`.

## Backend and verification

Runtime stages/commits object polarity; Display consumes immutable snapshots.
Polarity participates in unchanged-presentation comparison and dirty-region
identity. Cached composition, clipped sprites, temporary effects, waiting
frames and LPBAM use the same final pixels. No new heap, framebuffer, clocks,
power policy, peripheral ownership or FLASHING behavior.

Native tests cover publication for inversion-only changes, override release,
pause/resume, abort and fresh defaults; decoder byte mutations are compared
against the Python reader. Raster tests cover masked/opaque clipped sprite
inversion, persistent/effect/scene combinations and cached/full composition.
Preview tests also verify animation phase and unchanged canonical export.
FW0 Debug build: main RAM 781,976 bytes (+128; 4,456 free), SRAM4 15,480 bytes,
ROM 833,888 bytes. Existing unused-function warnings remain unchanged.

## Target acceptance

Build fixture from the PeepOS root:

```powershell
python tools/authoring/build_object_inversion_fixture.py
```

Flash the updated FW0 Debug firmware and install the separate
`build/object_inversion/object_inversion.egg`. Do not replace the canonical
project source. The fixture contains an animated pet, white outline on a black
backdrop, and text.

| Control | Expected result |
|---|---|
| A | Toggle pet, outline and title inversion; animation continues |
| B | Toggle whole-scene inversion; combines with object inversion |
| Joystick UP | Existing one-second temporary pet invert effect; persistent value survives |
| Joystick DOWN | Set all three targets normal |
| L | Force targets normal through state overrides |
| R | Release overrides and reveal stored values |
| Joystick LEFT/RIGHT | Move the pet 8 pixels, including through either edge |

After a fresh launch, A should invert the pet, hide the black outline against
its black backdrop, and hide the white title against its white background.
B should swap the entire frame. Return B to normal before override checks.
With the pet inverted, L then R should temporarily restore normal and then
reveal inverted; L, A, R should reveal normal. Use shell Resume to verify the
stored value survives. A fresh launch should restore defaults. Confirm clean
edges, uninterrupted waiting animation and normal low-current STOP2 after
interaction/effect completion. No debugger capture is required unless behavior
differs.

### Recorded result — 2026-10-13

The user reports that the supplied fixture works as described, returns to STOP2
with animation, and shows no issues. This accepts the requested functional
control/override checks and observed animation/sleep behavior on FW0.
Test egg: 2,164 bytes; SHA-256
`f69c6f8e1d19bb8c64710032d6f0f167757cee2e5d397d6a92e32132f746e8ec`.
Evidence is the user's target observation, not a new trace or quantified power
or latency measurement. The canonical pet package was not changed by this work.
