# Flow authoring audit — 6 December 2026

## Agreed authoring direction

Flows are one-off editor groupings by default. Their execution capability comes
from the containing ordinary response or object behaviour. Reusable callable
functions are a separate, explicitly introduced concept; sharing a behaviour
does not implicitly make its internal Flows callable. Preserve existing authored
sharing without silently converting it. See NEW_AGENT_ALIGNMENT.md.

Follow-up coverage work must expose ordinary conditions inside local Flows
without requiring callable support. Audit legacy preset creation and copy paths,
which still use project definitions, before presenting them as ordinary creation.
Also separate the historical `typed_callable_flow` placement-size marker from
actual execution-context selection; geometry metadata must not gate capabilities.

## Intended behavior

An intentionally unwired flow output finishes the current response without a
State change. “Blocked” describes a condition outcome; it is not a requirement
to draw another wire. This does not mean selecting a historical previous State.
An absent Entry, missing referenced node or unconfigured condition remains
unfinished authoring. These cases must not be silently repaired into success.

## Confirmed findings

1. **Cell clear is converted but its inspector is not.**
   `checkedMovement.captureMovementGraph` converts legacy
   `decision / destination.clear` into `destination.check`, with Clear/Blocked
   branches and a checked position carried by Clear. `movementEditing` applies
   this to embedded and project-linked definitions during editing. This code
   predates the diagnostics pass.
   `FlowNodeProperties` recognizes only `decision` and `target` as conditions;
   `destination.check` falls through to Action, with no editable fields.
   `FlowInspector` also routes the new form past the old parameterized condition
   inspector. This directly explains the reported empty Action inspector.

2. **No-State-change finishing still exists, but is fragmented.**
   `flowEnds` supplies explicit finishes for reachable internal unwired ports.
   `flowAuthoring.finishDisconnectedOutputs` supplies return nodes for absent
   or `unconnected` caller outputs. Load repair only looks up embedded
   definitions, not project-linked definitions. Shared definition edits take
   a different update path. `flowWorkspace` separately filters inactive outputs
   and stores their caller tails as drafts. This needs one consistent contract
   across all paths, not a blanket “missing connection” error suppression.

3. **Checked results and output wires are different concerns.**
   “Every unique flow output needs a continuation” checks whether declared
   outputs and caller continuations match (including extra/duplicate outputs).
   “Bind each returned value…” checks names of results on those continuations.
   Both use CHECKED_DESTINATION_BINDING, but must have separate explanations.
   A visually unwired branch can legitimately finish while still needing its
   internal checked-result bookkeeping. Studio owns that bookkeeping.
   The precise edit sequence producing the author's current mismatch has not
   yet been reproduced; the screenshots alone do not establish which edge was
   removed or which output was added.

4. **Continuation objects are not handled uniformly.**
   `continuations.ts` provides accessors preserving bindings, and many graph
   paths use them. `ordinaryFlows.publishOrdinaryFlows` still casts caller
   continuations to strings and inserts them directly as node destinations.
   This is unsafe for typed outputs carrying `{next, bindings}`. Simply reading
   `next` is insufficient when publishing returned checked values: those values
   and their identities must also be translated correctly.

5. **The condition picker is not a complete condition registry.**
   `flowConditions.checkType` defaults unrecognized decisions to Variable.
   `FlowConditionFields` offers only Variable, Cell clear, Property, Find object.
   This can show the wrong fields for imported supported predicates.

## Exposure matrix

| Condition family | Current flow inspector | Required audit outcome |
| --- | --- | --- |
| Variable comparisons | Exposed; separate legacy parameterized path | Unify local and parameter-bound editing without changing ownership |
| Property/world comparisons | Exposed for recognized forms | Preserve context and parameter bindings |
| Legacy Cell clear | Dedicated and generic paths | Same presentation as checked Cell clear |
| Checked Cell clear (`destination.check`) | Empty Action fallback | Object, direction, collision scope, Clear/Blocked outputs, checked-result use |
| Cell blocked | Classified as Cell clear; configureCell writes clear | Preserve predicate polarity; never silently change blocked to clear |
| Find object | Exposed | Preserve actor, group, facing, range and outputs |
| Received-input comparison | No dedicated flow-node inspector | Context-qualified typed fields |
| Probability / group aggregate | Recognized by graph validation, no dedicated inspector | Verify discovery/context support, then expose appropriate fields |
| Collision / adjacency / distance / movement busy | Not explicitly recognized by the picker | Verify supported forms and bind correct query/property controls |
| Machine State / local-time conditions | No dedicated flow picker fields | Ordinary responses only where supported; do not enable in callable/behaviour contexts by assumption |
| Value join / nested calls / returned values | Not conditions; generic Action fallback is misleading | Dedicated structural/call/result presentation |
| Unknown forms | Generic or misleading fallback | Named, preserved, explicitly unsupported editing state; never blank Action |

Pinned references: contracts/README.md, the checked-destination contract,
API160 ordinary-response State/time contract, callable and behaviour schemas.
Schema presence alone does not grant support in every execution context; fresh
service discovery must gate creation and editing choices.

## Implementation order

1. Add regression fixtures for the current checked condition, local and linked
   calls, unwired Clear/Blocked, typed returned results and detached map edits.
   Verify actual execution ends the response without changing State.
2. Consolidate output finishing and continuation preservation across definition
   changes, disconnect, local publication, staging, Undo/Redo and Save/reopen.
   Keep unknown dangling targets as problems; do not invent State destinations.
3. Give legacy and checked Cell clear the same authoring inspector. Preserve
   capture identities, existing wires and parameter scope when editing fields.
   Expose output behavior clearly, with named outputs and following actions.
4. Replace implicit type guessing with a shared condition descriptor registry
   used by palette, canvas, inspector and diagnostics. Include supported
   contexts, fields, ports and labels. Preserve unknown nodes visibly.
5. Add remaining context-supported conditions, followed by typed result/join
   authoring. Do not equate reusable flows with response-local diagrams.
6. Apply subtype-specific diagnostics at the actual editable condition/output;
   implementation-only result names must not become required author input for
   routine Cell clear → Move authoring.

Acceptance: select each condition and see meaningful fields; edit without
changing its kind/polarity or losing wires; disconnect each output and verify
no-State-change execution; preserve checked values through calls and joins;
repeat across shared/local/behaviour scopes, multiple callers, Undo/Redo,
explicit Save/reopen and map detachment. Include real pointer selection tests.

This audit changes no runtime graph or inspector code. It identifies the
integration gaps to address together rather than hiding validation symptoms.
