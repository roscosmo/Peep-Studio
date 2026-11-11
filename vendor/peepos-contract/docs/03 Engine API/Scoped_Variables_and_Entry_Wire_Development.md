# Scoped Variables and Entry Wire: HW6 Development

Status: API 54 enables normal public export in restricted development profile
`hw6_v2_resident_v1`, revision 7. Shipping-build qualification remains excluded.
The labelled memory-menu fixture has HW6 observation of scene-value reset and
package-driven menu selection restoration. Normal Studio integration is next.

Authority: `Variable_Scope_and_Scene_Entry_Design.md`, the asset pipeline contract,
and platform authority/invariants. Runtime owns candidate values and scene commit;
audio requests still go to the audio owner. No heap, peripheral ownership, clock,
power-mode, FileX gameplay, or background polling changes are introduced.

## Lifetime and Admission

- A fresh package session initialises package and scene variables.
- Scene replacement copies package values by declared package slot and initialises
  destination scene variables. It then executes the explicit entry graph privately.
- Entry actions are ordered; decisions take the first passing branch, otherwise
  the explicit default. Merged paths execute their shared actions once.
- The selected state is the initial object state. There are no state-entry actions.
- Destination rendering admission precedes commit of the scene and its values.
  Rejection leaves the source values and scene unchanged, without emitting cues.
- Committed outgoing SFX precede entry SFX in the request order. Requests do not
  promise sequential playback or reversal of a later peripheral failure.
- Local transitions and timer handlers use the same flattened variable bank;
  integer addition clamps to declared bounds. Boolean addition is rejected.
  Source `reset` lowers to assignment of the declaration's initial value.
- Shell pause/resume retains values and does not rerun entry. A new package
  session/reset starts fresh. This is not saved-game persistence or scene resume.
- Calendar time and its existing suspension rules remain independent.

The current HW6 ceiling is **8 combined scene/package variables per scene**, not
the host authoring ceiling of 32. The public build reports larger projects as
not export-ready without preventing host editing, preview or persistence.
Entry programs are limited to 256 lowered instructions and 24 SFX on any path.
Replacement also checks the combined exit/entry effects against the existing
32-effect capacity. These are wire/resource bounds, not timing knobs.

The immutable package stores declarations and instructions. Runtime borrows
validated views; it does not allocate a retained bank for every visited scene.
The existing active/candidate banks hold values needed for atomic replacement.

## Wire

Container V2 is unchanged. STG1 **graph version 8** has the version-7 body followed
by one ENT1 extension. Previous graph versions retain their exact-size checks;
older firmware rejects version 8. All integers below are little-endian.

ENT1 header, 16 bytes (`<4s6H`):

| Field | Value |
| --- | --- |
| Magic | `ENT1` |
| Extension version / header size | 1 / 16 |
| Variable count / instruction count | Counts of following records |
| Root instruction / reserved | 0 / 0 |

Variable record, 16 bytes (`<BBHiii`): scope (0 scene, 1 package), boolean flag,
package slot, initial value, minimum, maximum. Scene variables come first with
slot `0xffff`; package variables follow with dense slots from zero. This ordering
matches the legacy graph variable records, whose bounds and initial values must
match. All scenes must contain identical package declaration suffixes. A package
cannot mix scoped and unscoped graphs. Boolean bounds are exactly 0..1.

Instruction record, 16 bytes (`<BBHiHHI`): kind, comparison code, reference, signed
value, next instruction, failure instruction, reserved zero.

| Kind | Meaning | Reference/value |
| --- | --- | --- |
| 0 | Terminal state | Zero-based state index; value zero |
| 1 | Assign | Flattened variable index / value |
| 2 | Add, clamped | Flattened variable index / signed delta |
| 3 | Request SFX | Cue index / zero |
| 4 | Compare and branch | Flattened variable index / operand |
| 5 | Unconditional jump | Both zero |

Comparisons: 1 EQ, 2 NE, 3 LT, 4 LE, 5 GT, 6 GE. Other kinds require code zero.
Only comparison instructions use a failure edge; all unused edges are `0xffff`.
Terminal states have both edges unused. Every used edge must point forward within
the program, every instruction must be reachable, and every path terminates in a
state. The decoder checks references, typed operations, reserved fields, exact
length, and worst-path cue count before exposing a view. Runtime Run/getters
require that validated immutable view. Names and editor layout are not encoded.

## Verification and Bench Artifact

Native tests exercise the real loader, graph runtime and candidate display
admission: private rollback, ordered exit/entry cues, fresh scene values,
cross-scene package values, clamping, pause, reset, malformed bytes and the
installable fixture. Host tests cover save/reopen/public export and enforce the
target bounds. Entry SFX/rollback/branch variants have native evidence; they are
not claims of hardware audible output, stack high-water or measured current.

Build the labelled fixture with the normal public encoder:

```powershell
python tools/authoring/build_scoped_entry.py
```

Output: `firmware/peepshow_hw6_fw0/build/fixtures/native_v2_memory_menu.egg`
(2460 bytes; SHA-256
`5ad5ea34002646b9867a231153c79524a1e70fa4b62859bee998889a2a7913b5`).
API 54's normal encoder emits the same bytes as the earlier internal fixture.
The separate Studio-authored/public-service integration remains to be exercised.

This replaces the earlier HOME/AWAY box fixture. The existing scene API 23
firmware already supports it: no additional firmware flash is needed for the
fixture redesign. Install through normal MSC, without development enable helpers.

Purpose: show the difference between a package value that survives scene visits
and a scene-local value that starts fresh on each visit. Both screens are static,
with controls and expected behavior printed on screen. No timings are involved.

- MENU has FEED and PLAY. L/R chooses, A visits the local-value screen, B returns.
  The same item must still be selected on return, using the explicit entry graph.
- LOCAL TEST starts with Value: 0. L/R sets 0/1. After leaving and visiting again,
  it must show 0, while the menu still remembers its selected item.
- The displayed values are finite authored states driven by variable actions and
  entry branches, not a newly introduced dynamic-text binding feature.

Automated native tests check entry ordering, first-match/default/merge paths,
typed variables, clamping, rollback, scope lifetimes, object suspension, restart,
and malformed-package rejection. They also render seven frames using the real
renderer and compare restored-menu, reset-local and restart pixels. These checks
do not require manual button choreography. Physical input/display behavior remains
the small hardware observation, not a substitute for the automated assertions.

Optional diagnostics only if behavior differs (not a required test step):

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_scoped_entry_prints.gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_object_installed_prints.gdb
```

Fixture variable indices: 0 scene `moves` (the local value on LOCAL TEST),
1 package `selection`, 2 package `entries`. Menu entry count increments once per
fresh menu entry; local values reset on fresh scene entry. Snapshot counters alone do not prove visible drawing
or low current.

HW6 observation (2026-09-20): user confirmed local value reset on scene change
and menu selection retention. Installed bytes=2460, generation=42; replacement
attempts/failures/status=12/0/0; display request/complete=35/35, result=0;
held backend requested/selected/status=1/1/0, WFI measured/reconciled=25/25.
These demonstrate the tested installed behavior and recorded sleep/wake work,
not physical current. Pause/restart/rollback and additional branch paths retain
their native-test status unless separately observed on hardware.
