# Gameplay-group aggregation — API139

This increment supports authoring/save and host preview under `terminal_order_v1`.
Existing projects and canonical examples are unchanged. Browser qualification and
device export remain unavailable; no firmware or browser bundle is rebuilt here.

## Authoring

Add a `group.aggregate` decision to an ordinary response or its typed reusable flow.
Use `scene.response.set` or `scene.machines.set` through `project.apply_commands`.
The schema is `schemas/authoring/group-aggregate-v1.schema.json`. Discovery publishes
`service.hello.group_aggregation`, the effective terminal contract and Scene facilities.
Shared-behavior query callers are explicitly unsupported in this increment. They
remain saveable with readiness diagnostics; Run/build does not silently execute them.

Example: Count Enemies whose Self Health is zero or below, then check whether at
least two match:

```json
{"node_id":"defeated","kind":"group.aggregate","label":"Two enemies defeated?",
 "group_ref":"enemies","mode":"count",
 "predicate":{"kind":"property","property_ref":"Health","operator":"le","value":0},
 "comparison":{"operator":"ge","value":2},
 "when_true":{"label":"Yes","next":"reward"},
 "when_false":{"label":"No","next":"stay"}}
```

`any` and `all` omit `comparison`. `count` requires an integer threshold 0..8 and
an eq/ne/lt/le/gt/ge comparison. The exact count is recorded in debugger evidence;
this increment does not write it into a variable or manufacture scratch properties.
Properties must exist with the same bool/int32 type on every member's behavior.
Boolean predicates permit eq/ne; int32 predicates permit all six comparisons.
Alternatively use `predicate: {kind: state, state_ref: defeated, operator: eq}`;
the State must exist on every member. State predicates permit eq/ne.
These are read-only queries and grant no write permission.

## Membership and ordering

Query every authored member, in group order, including offscreen, hidden and
turn-ineligible members. Turn eligibility is not an implicit query filter. Select
an explicit TakesTurns/Health/State predicate for the desired population. Visibility,
occupancy and behavior activity are unchanged. No events are sent.

Sample current tentative values when the node executes. Earlier actions and settled
group consequences in the same root are visible. Queued sends that have not run are
not yet visible. All members are evaluated without short-circuiting, with one work
charge per member and the existing maximum of eight members. Queries cannot mutate
membership. Missing members/operands reject execution, never count as false.

Empty groups: Any=false, All=true, Count=0. All=true does not imply nonempty.
Use Count when nonempty membership matters. Both branches retain normal ownership,
reference, destination-proof and path-budget checks. No random draws or nested event
execution occur. A query is one decision within the existing eight-decision path limit.

## Editing, debugging and compatibility

Structural errors reject the whole command batch. Missing groups/properties/States
produce authored-path readiness diagnostics and remain editable/saveable. Normal
revision checks, undo/redo, explicit Save and save/reopen apply.

Debugger capability v10 uses the existing decision breakpoint kind and operation
`group.aggregate`. Pause before evaluation, then Logic Step records predicate,
ordered member identities/values/matches, count, aggregate value and chosen branch.
Inspect does not rerun the query. Evidence is tentative until the root commits;
abort or later failure rolls back earlier writes and State changes. Query traces
appear in `terminal_response.aggregates`; common decision results remain available.

Host tests build from empty projects using public commands and cover all modes,
empty groups, current tentative State/properties after ordered turns, skipped-member
inclusion, typed callable flows, invalid edits, missing references, persistence,
debugger inspection/abort and rollback. Legacy canonical pet/dungeon source, preview
and egg compatibility are checked separately. New combat dungeon construction,
browser parity and device transport/runtime qualification remain subsequent work.
