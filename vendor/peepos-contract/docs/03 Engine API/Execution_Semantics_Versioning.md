# Execution semantics version boundary - API121

API134 adds actual variable, inventory-count, machine-State and local-time decision operands to the host debugger. Studio can explain the selected branch using recorded values without evaluating the condition again. Pending/short-circuited checks must not be shown as false. See [[Preview_Debugger_Foundation]]; source behavior, legacy execution and device export limits remain unchanged.

API133 adds recorded spatial predicate evidence, affected world-write values and stored object before/after values to the host preview debugger. Typed object and behavior-property parameters now expose checkpoint values. Inspect never reruns collision/adjacency queries or renders an object. See [[Preview_Debugger_Foundation]] for exact coverage and pending-versus-committed semantics. Existing source behavior and export support are unchanged.

API132 adds explicit startup debugging through project.preview_reset(debug_mode=logic/state/run). Machine initialization remains atomic; Scene Activated response actions, decisions, calls and queued recipients are stepable, including restart and room-entry paths. Entry effects remain private until settlement. See [[Preview_Debugger_Foundation]] for retry/discard, input ownership and legacy-entry limitations. Existing execution semantics and device exports are unchanged.

API131 added typed flow-call inspection to [[Preview_Debugger_Foundation]]: resolved parameter bindings/access, checkpoint values for variable/literal parameters, and selected output-to-caller continuations. This is inspection over the existing executor, not a source migration. At API131, startup stepping was pending; API132 adds it below the atomic initialization boundary. Full operand inspectors and Draft Run remain unavailable.

API130 checkpoint: [[Preview_Debugger_Foundation]] adds explicit time/timer advancement and atomic lifecycle checkpoints to API129 logic/State stepping. Scene change/restart, scoped menu navigation, host receipts and shell suspend/resume use the existing executor and ownership protocol. Startup instruction stepping, full operand inspectors and Draft Run remain unavailable. Existing source semantics and device export are unchanged.

API128 checkpoint: [[Project_Behavior_Library]] adds project-level v3 shared-behavior definitions, explicit Scene links and independent copies that include linked flow dependencies. Existing instance bindings and independent state are preserved. Host authoring/preview only; arbitrary ordinary-machine library bodies, migration, device export and Draft Run remain unavailable.

API127 checkpoint: [[Project_Flow_Library]] adds project-level typed definitions, explicit Scene/shared-behavior links and independent copies including nested dependencies. Host authoring and preview only; existing projects are unchanged. At that checkpoint behavior libraries were pending; API128 adds the v3 behavior library described above. Migration, device export and Draft Run remain pending.

API126 checkpoint: [[Typed_Callable_Flows]] adds opt-in typed literal/reference parameters, caller-connected outputs and bounded nested calls for terminal_order_v1 host preview. Legacy flows retain their writer/order semantics. At that checkpoint, runtime value expressions, project libraries, migration and device export remained pending; API127 adds the typed flow library described above.

Status: implemented host authoring/discovery boundary, 2026-11-05. Targeted
public-service compatibility tests pass. No firmware, egg format or execution
ordering change. This is the first increment of [[Authoring_Foundations_Contract]],
not implementation of its planned terminal-order model.

## Source and discovery

Optional project field: `project.execution_semantics: "api120_v1"`.
Missing means the existing API120 contract, without inserting a field on load,
normalize, ordinary edits or Save. The identifier is independent of project/Scene
schema versions, authoring_mode and the service API number. It includes the
existing schema-specific executors; it does not impose machine rules on legacy
Scenes without machines.

Both ordinary and incremental project schemas reference
`schemas/authoring/execution-semantics-v1.schema.json`. API122 also accepts the opt-in machine_startup_v1 source contract; see
[[Machine_Startup_and_Participation]] for its host-only support and preserved response
ordering. API123 also accepts terminal_order_v1; see [[Terminal_Order_Execution]]
for its ordinary-machine host subset. api120_v1 remains the missing-field default.
Null, unknown identifiers and planned authoring_v2 are refused with
`EXECUTION_SEMANTICS_UNSUPPORTED` at `project.execution_semantics`; they are never
interpreted as old logic. In-memory public compiler entry points also refuse them.

`service.hello.execution_semantics` publishes the accepted values, missing-field
policy, schemas, command, persistence and contracts. The api120_v1 contract states
existing ordering, queue/rollback rules and limitations. Its device_export value
is `existing_profile_subset_and_readiness`, not unrestricted export permission.
The authoring_v2 row is explicitly `planned_not_accepted`: save/preview/export
are false. Its planned_semantics describes design intent, not editable support.
Draft Run is deferred/unsupported; migration_supported remains false. Existing
capability flags, destination_before_actions and incomplete_preview are unchanged.

Project document responses and project.validate report execution_semantics with
`effective`, `source`, `supported` and `issues`. Source is `explicit` or
`implicit_api120_compatibility`. This report is not inserted into normalized
source or compiled eggs.

## Public pin operation

Use project.apply_commands with the current project_revision:

```json
{
  "kind": "project.execution_semantics.pin",
  "execution_semantics": "api120_v1"
}
```

Schema: `schemas/authoring/execution-semantics-command-v1.schema.json`.
Optional command_id follows the existing command envelope. No Scene ID is needed.
Pin records the already effective contract; it is NOT migration or a switch to
new behaviour. It changes only the project field. It supports revision checks,
atomic batches, undo/redo and explicit project.save. Until Save, disk is unchanged.
An accepted pin/undo/redo preserves an active preview because explicit and implicit
api120_v1 have identical execution identity. Unknown versions cannot use this path.
Source dirty/history identity still distinguishes presence and absence of the field.

Existing projects do not need pinning. Studio must not mass-pin or migrate them
as part of opening, and must not offer authoring_v2 as an executable selection.
The future migration needs the review/report/recovery contract in the design;
this increment intentionally provides no fake migration command.

## Compatibility evidence

`tools/authoring/tests/fixtures/api120_execution_compatibility.json` was captured
before implementation, at b4f99d189c190fe6b4ec98b97d2e8da0bec798b8 using API120.
It records canonical virtual_pet and dungeon normalized-source hashes, public egg
hashes/sizes, and nine preview observations each: initial publication, four
inputs (Right, Down, A, B), release and 250 ms advances. Observations include
framebuffer hashes and available State/machine/package-variable values.

The test replays each project with no field and with explicit api120_v1. Source,
preview and compiled bytes must match the captured baseline (apart from the
intentional source marker). Canonical example files are never rewritten. The
baseline eggs were 94,664 bytes (pet) and 85,280 bytes (dungeon). These are fixture
identities, not resource capacity guarantees or a new hardware test.

Additional existing semantic tests cover destination-before-inline-flow checks,
preceding-call writes, sender completion before queued receiver, and rollback of
State/writes on work exhaustion and late receiver failure. Source tests cover
empty incremental projects, Save/reopen, undo/redo, stale revisions, failed batches,
unknown markers, published schemas and preservation of running previews.

Do not regenerate the baseline to hide a regression. An intentional example
change requires review of its source and expected preview/export effects, then an
explicit baseline update. Passing these bounded scenarios is compatibility evidence,
not proof of every possible event sequence or new hardware qualification.

## Delivered opt-in increments

API122 delivers [[Machine_Startup_and_Participation]] under machine_startup_v1.
API123 delivers [[Terminal_Order_Execution]] under terminal_order_v1 for ordinary
host machines: decisions see preceding writes and State changes occur at terminals.
API124 extends the latter to shared behaviours, actor output responses and map
host execution, including sequential checked-destination proof and transaction
rollback. The existing map adapter requires all Scenes to be map-bound. Neither
contract supports device export or implicit migration.
Existing api120_v1 projects retain their original execution and export behaviour.

API125 adds explicit [[Shared_Trigger_Precedence]] to terminal_order_v1. Only
routes with authored trigger_scope opt into the new coverage model; unannotated
handlers are unchanged. Mixed old/new handlers for one machine/event require
explicit resolution. Existing project contracts are never migrated implicitly.
