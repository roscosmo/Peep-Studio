# Presentation Selectors: API 56

Current export boundary: [[Scene_Machines_API58_Export_Handoff]]. API 58 admits
the restricted single-scene development subset through the public builder;
false runtime/export flags below describe the original API 56 handoff.

## Status

API 56 adds public selector editing commands, per-scene discovery and persisted
shared preview support. The OS-authored selector pet was reported working on two
HW6 units on 2026-09-24, including the corrected GDB embedded-install path.
The reference is committed with OS checkpoint `522acd6`.

This evidence covers the internal single-scene pet fixture, not every authored
machine package. Machine and selector `runtime`/`export` flags remain false until
the public machine encoder/profile increment is ready. Normal
`project.build_package` still reports `SCENE_MACHINES_EXPORT_UNSUPPORTED`. Studio
must not add an encoder workaround or infer export permission from API version.

## Discovery and Commands

Read `service.hello.scene_machines.presentation_selectors` and
`scene_capabilities[scene_id].presentation_selectors`. The per-scene field is null
unless machine logic exists. The two command names also appear in the V2 supported
command catalog. Submit them through normal `project.apply_commands` with the
normal revision checks, undo/redo, save/reopen and Save As semantics.

Set replaces the scene's complete selector list atomically. Stable `selector_id`
values identify authored selectors; rule array order is priority. To edit, add,
delete or reorder one rule, submit the updated list. No firmware mutation occurs.

```json
{
  "kind": "scene.presentation_selectors.set",
  "scene_id": "pet",
  "selectors": [{
    "selector_id": "pet_appearance",
    "object_ref": "pet",
    "rules": [
      {"when": {"machine_ref": "hygiene", "state_ref": "dirty"}, "animation_ref": "pet.dirty"},
      {"when": {"machine_ref": "hunger", "state_ref": "hungry"}, "animation_ref": "pet.hungry"},
      {"when": {"machine_ref": "mood", "state_ref": "sad"}, "animation_ref": "pet.sad"},
      {"animation_ref": "pet.happy"}
    ]
  }]
}
```

Remove all selectors:

```json
{"kind": "scene.presentation_selectors.clear", "scene_id": "pet"}
```

Source persists at `machine_logic.presentation_selectors`. Existing
`scene.machines.set` remains a whole-graph replacement: Studio must preserve this
field when editing other graph properties. Dedicated selector commands leave the
machine definitions, routes, input recipients and timers unchanged. Clear restores
ordinary object presentation on fresh preview; it does not mutate the running unit.

## Authoring Meaning

This is a presentation selector, not another state machine or transition target.
It reads settled machine states and selects one visual for one sprite object.
It cannot write states/variables, send events, reroll probabilities or poll time.
Keep it in the scene logic workspace without inventing machine-to-machine state
connections. No new selector node-layout commands are advertised in this increment.

Each rule has exactly one `animation_ref` or static `visual_ref`. First matching
rule wins. The last rule must be unconditional; earlier rules require `when`.
Predicates are machine/state checks or recursively composed `all`, `any`, `not`:

```json
{"all": [
  {"machine_ref": "hunger", "state_ref": "hungry"},
  {"not": {"machine_ref": "hygiene", "state_ref": "dirty"}}
]}
```

The selector exclusively owns its object's visual selection. Remove competing
machine `visual_ref` writers. Other object properties can retain their existing
owners. The target must be a sprite, with all selected frames matching its size.

Evaluate at fresh entry and after the whole addressed-event chain settles. A new
clip starts at frame one; unchanged selection preserves phase even if a different
rule matched. Returning to an earlier clip restarts it. Suspend/resume preserves
selection and relative phase. Rejected transactions preserve prior committed
states, selection and phase; no partial receiver result becomes visible.

Discovery publishes limits: 8 selectors, 8 rules each, 16 predicate tokens,
nesting depth 8, `all`/`any` arity 2..8, looping clips with at most 12 steps and
4 distinct frames. These do not waive combined schedule/package limits.

## Reference and Studio Work

Use `G:/PEEPSHOW/build/machine_pet_selector_bench/pet.peepproj` as the readable
OS-authored source reference. It uses the GUI's four clips, one pet object and
the original independent Input/Mood/Hunger/Hygiene logic. No GUI behavior graph
was copied. Reference PNGs are next to that project.

Please replace the overlapping pet-body objects in the Studio fixture with one
sprite controlled by the selector above. Keep behavior machines, addressed care
events and 60-second probability checks independent. Do not create a combined
pet-state machine. Bored uses Happy artwork until a separate clip is authored.

Preview check: R All Bad -> Dirty; L Clean -> Hungry; A Feed -> Sad; B Play ->
Happy. R then A changes Hunger while keeping Dirty selected and its phase intact.
No timed choreography is required. Use normal public commands and save/reopen;
leave export disabled and return the source project for the next encoder increment.
