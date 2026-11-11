# Variable Presentation Selectors — API83

2026-10-13. Service API83, machine export profile20. Implemented in shared
validation, preview, compiler, independent decoder and FW0. The threshold/reset
and STOP2 bench check passed on 2026-10-14; broader hardware validation remains
pending. No changes to canonical pet content in this increment.

## Authoring and discovery

Use existing `scene.presentation_selectors.set` / `.clear` commands. A conditional
rule's `when` accepts the following leaf alongside existing machine/State leaves
and `all` / `any` / `not`:

```json
{
  "variable_scope": "package",
  "variable_ref": "hunger",
  "operator": "lt",
  "value": 25
}
```

Both `scene` and `package` require explicit scope. The variable must be declared
in the current Scene or package. `int32` accepts eq/ne/lt/le/gt/ge and an int32
literal, including negative extrema; `bool` accepts only eq/ne with a JSON Boolean.
No coercion, implicit scope, arithmetic, variable-to-variable comparison or clock
predicate. Comparison literals need not lie within the declared variable range.
Missing or mistyped references are errors, not default zero. Deleting a referenced
variable must repair its selectors in the same valid edit.

Discover `scene_machines.presentation_selectors.conditions` (`variable_compare`)
and `.variable_comparison`; the export profile exposes the same record as
`package_export.machine_profile.selector_variable_comparison`. Its fields include
`scopes`, `explicit_scope_required`, per-type `operators`, `literal_type`,
`read_only`, `requires_variable_writer`, `wire_encoding` and `hardware_validation`.
The latter remains `pending` for broader qualification, independent of the limited
bench result below and older State-only hardware evidence.
`predicate_schema` points to
`schemas/authoring/presentation-selector-predicate-v1.schema.json`.
That schema defines shape; shared semantic validation additionally checks
references, declared types and bounded nesting/token counts.

## Runtime and limits

Selection reads the final private candidate values at the existing settled event
chain/fresh-entry boundary. It never writes a variable or requires a gameplay
writer for a read-only dependency. There is no extra thread, queue, peripheral
read, heap use or polling timer. Existing Runtime/Display ownership is unchanged.
STOP/STATIC presentation can change after an existing event; REALTIME evaluation
uses the same chain boundary. FLASHING and sleep policy are unchanged.

First match wins; the final unconditional fallback is mandatory. A selector owns
only the sprite's visual reference; all existing exclusive-writer checks apply.
Static/looping outputs must fit the existing dimensions and bounds. Unchanged
visual identity preserves phase, including when a different rule selects it.
Changed selection restarts the newly selected clip. Rejected admission rolls back
both variable changes and visuals. Hidden objects still use the committed values
when subsequently shown; no inactive Scene's local variables can be referenced.

Limits remain 8 selectors, 8 rules, 16 postfix tokens/rule, source depth 8, 2..8
Boolean children, 12 clip steps and 4 distinct clip frames. Export still considers
every rule output conservatively, not just the initial or currently true branch.
No LPBAM capacity warning or rejection is discharged using the variable's value.

The marked eight-byte selector token encoding is specified in
[[Scene_Presentation_Selectors]]. It requires updated FW0; older firmware rejects
the section. State-only selector bytes remain unchanged. No extra static RAM is
allocated: FW0 Debug RAM is 781,976 bytes; SRAM4 is 15,480 bytes.

## Verification and next increment

Self-contained tests cover explicit scopes (including matching IDs), read-only
variables, int32 comparisons/extrema, Boolean restrictions, nested predicates,
final-chain rather than intermediate writes, pause/resume, unchanged clip phase,
admission rollback, malformed native/host records, public export/discovery,
persistence and conservative branch admission. Native schedule checks compare
resolved output against the candidate program. These are not hardware evidence.

Target acceptance must separately observe threshold-driven sprite changes,
continuing animation and return to low-current STOP2 using updated firmware and
a newly exported variable-selector package. Canonical numeric Status content
awaits bounded variable text; clock tokens and minute refresh remain separate.

Local verification: 130 self-contained tests pass and FW0 Debug builds. The
broader machine-export module's 14 tests require the absent generated
`build/studio_pet_machine_bench/pet.peepproj` fixture. The older canonical hunger
native test fails its load assertion with both committed and updated firmware;
it is not counted as a pass. No unrelated test/fixture repair is included here.
The canonical egg still builds byte-identically: 92,664 bytes, SHA-256
`899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d`.

## Target acceptance fixture

Observed 2026-10-14: the user confirmed that L reset followed by two A presses
holds the selected sprite's eyes closed, and that the device enters STOP2 normally.
This accepts the threshold/reset and STOP2 check for this increment. The initial
repeat-test confusion was resolved by explaining the counter and reset; it is not
evidence of a selector fault. An on-screen counter would make the fixture clearer;
numeric text remains a separate increment. Boolean-gate toggling, shell Resume and
the wider lifetime matrix were not separately confirmed in this report.

Generate with `python tools/authoring/build_variable_selector_fixture.py` from
the PeepOS root. Output: `build/variable_selectors/variable_selectors.egg`,
1,804 bytes, SHA-256
`50e25d63ffef959ae4031151413fd7bbab715589049ba612673af546700e8d83`.
It uses existing portable bench artwork and the ordinary public compiler.
Flash the updated FW0 build, install this egg and launch it outside the shell.
No GDB injection or timer manipulation is needed.

1. Both sprites initially blink. The left sprite is an unaffected reference.
2. Press A once: count 1, right sprite still blinks. Press A again: count 2,
   right sprite holds its closed-eye frame; left sprite keeps blinking.
3. Press R: the Scene Boolean disables the condition, so the right sprite blinks.
   Press R again: the right sprite holds closed again; count remains 2.
4. Enter the shell and Resume: the same selection and variable values remain.
5. Press B once: count 1, right sprite blinks again. L resets count to 0 and
   enables the Boolean. Count is clamped to 0..3 by existing variable semantics.
6. In both animated and selected-still cases, leave controls untouched and
   confirm return to normal low-current STOP2 with the reference still animating.

The two sprite positions and threshold are authored fixture data, not firmware
exceptions. Do not mark `hardware_validation` complete until target observations
are reported. There is no need to replace the canonical egg for this bench.
