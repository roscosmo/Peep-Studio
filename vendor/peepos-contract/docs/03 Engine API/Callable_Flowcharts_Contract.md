# Callable Flowcharts

Version boundary, 2026-11-05: the implemented fixed-reference, plain-return flow contract below remains the compatibility baseline. [[Authoring_Foundations_Contract]] agrees typed call bindings, named outcomes, bounded nested calls and terminal-order responses for a new explicitly versioned model. Those facilities are not API120 support; no automatic migration is implied.

Status: API 61 restricted public export and native execution, 2026-09-27.
The explicit-call pet installed from cbeff66 was confirmed working on hardware.
Public export produces the identical 17,040-byte artifact. This is the supported
single-scene development subset, not shipping support or proof of every graph.

This concretises the agreed invocation and single-writer direction in
[[Authoring_Logic_Evolution]]. Existing [[Scene_Presentation_Selectors]] remain
unchanged until an explicit migration. No new scene type, worker, polling loop,
state-entry action system or second Logic workspace is introduced.

## Purpose And Scope

A flowchart is a scene-owned callable decision graph. It has no active state,
timer or independent lifetime. A machine route invokes it at a specific action
position. Conditions choose one path, ordered actions execute, and completion
returns control to the next caller action. An appearance decision is one use of
this general primitive, not a hardcoded flowchart category.

The first integration targets scene-machine packages. It does not retroactively
change the ordering of existing legacy scene transitions. Flowchart definitions
may be shared by several callers in the same scene without duplicating execution
or changing ownership. A call is not a new asynchronous event or transaction.

No waits, delays, graph cycles, calls from one flowchart to another, direct state
assignment, implicit variable-change triggers, or implicit reevaluation are
supported initially. A flowchart cannot suspend, exit the scene or enter shell.
Use existing addressed events to request behavior from another machine.

## Source Records

Use an optional `flowcharts` collection in the existing scene's `machine_logic`
record for the first integration. This is a storage location, not ownership by
any one machine or a requirement to nest its editor canvas inside a machine.
Each definition has:

| Field | Meaning |
| --- | --- |
| `flowchart_id` | Stable scene-local ID, preserved on rename and layout edits |
| `display_name` | Author-facing label, not runtime identity |
| `variable_writes` | Existing scoped variable reference declarations |
| `object_writes` | Existing object/property write declarations |
| `root` | Entry node ID for every explicit call |
| `nodes` | Stable-ID node records |
| `layout` | Optional node-ID keyed editor positions; excluded from runtime encoding |

Invocation action:

```json
{"kind": "run_flowchart", "flowchart_ref": "appearance"}
```

Calls have no arguments or return value in the first increment. They can read
scene/package variables and machine states through explicit predicates. The
existing scene determines the reference namespace; no cross-scene calls exist.

Reuse the structural conventions of `scene_entry.py`, not its fresh-entry-only
executor or restricted action list:

| Node kind | Required fields in addition to `node_id`, `kind` |
| --- | --- |
| `decision` | Ordered `branches` and required `default` target |
| `actions` | Ordered `actions` and required `next` target |
| `return` | None; ends the invocation successfully |

A decision branch has `when` and `next`. The first true branch wins; otherwise
execution follows `default`. There is no fall-through, parallel branch execution
or sampling at decision nodes. Existing weighted machine routes remain available.
Several paths may join a shared node. Every complete path must reach a return.
Canvas coordinates and node-array ordering do not determine control flow.

Predicates reuse the current selector Boolean structure, extended with the
existing typed variable comparison record:

```json
{"machine_ref": "hunger", "state_ref": "hungry"}
```

```json
{"variable_scope": "package", "variable_ref": "care_mistakes", "operator": "ge", "value": 3}
```

`all`, `any` and `not` compose these predicates using existing Boolean conventions.
Comparisons retain existing integer/Boolean typing and operator restrictions.
Do not add an arbitrary expression language, object-reference variables or time
polling as part of flowchart support. Predicates have no side effects.

## Example: Appearance

This abbreviated definition illustrates the graph and call contract. It is not a
complete project. Machine, state, sprite and animation references must exist in
the containing API 60 project.

```json
{
  "flowchart_id": "appearance",
  "display_name": "Appearance",
  "variable_writes": [],
  "object_writes": [{"object_ref": "pet", "properties": ["visual_ref"]}],
  "root": "choose",
  "nodes": [
    {
      "node_id": "choose", "kind": "decision",
      "branches": [
        {"when": {"machine_ref": "hygiene", "state_ref": "dirty"}, "next": "dirty"},
        {"when": {"machine_ref": "hunger", "state_ref": "hungry"}, "next": "hungry"},
        {"when": {"machine_ref": "mood", "state_ref": "sad"}, "next": "sad"}
      ],
      "default": "happy"
    },
    {"node_id": "dirty", "kind": "actions", "actions": [{"kind": "object.select_visual", "object_ref": "pet", "animation_ref": "pet.dirty"}], "next": "done"},
    {"node_id": "hungry", "kind": "actions", "actions": [{"kind": "object.select_visual", "object_ref": "pet", "animation_ref": "pet.hungry"}], "next": "done"},
    {"node_id": "sad", "kind": "actions", "actions": [{"kind": "object.select_visual", "object_ref": "pet", "animation_ref": "pet.sad"}], "next": "done"},
    {"node_id": "happy", "kind": "actions", "actions": [{"kind": "object.select_visual", "object_ref": "pet", "animation_ref": "pet.happy"}], "next": "done"},
    {"node_id": "done", "kind": "return"}
  ]
}
```

`object.select_visual` is a general flowchart action for the visual selection now
available through selectors, not a claim that existing `object.set_frame` switches
animation clips. It accepts exactly one of `animation_ref` or `visual_ref`. Existing
asset-reference, dimensions, looping and combined schedule checks still apply.
Do not overload a frame override with incompatible animation-selection semantics.

## Execution Order

1. Match the triggering machine route and evaluate its guards against current
   transaction state; select its outcome.
2. Stage its destination state, when specified, before executing its actions.
3. Execute each action in authored order. A `run_flowchart` action enters its root
   immediately and uses the same private transaction data.
4. Evaluate the selected graph path. A node sees earlier actions' writes, including
   writes from preceding nodes or earlier receivers in the event chain.
5. A return continues the caller's next action. It does not re-enter the machine
   state, refresh its activation identity or restart its state timers.
6. Complete the existing bounded addressed-event chain and admit the final display
   and ordered effects before publishing once.

Guards see the source state; a called flowchart sees the destination. An action-only
route retains the current state. False guards, unhandled events and weighted
remainders do not cause implicit calls. There is no intermediate active
"transitioning" state. A duration-bearing operation requires an authored state.

Addressed sends still enqueue recipients in existing FIFO order. They are not
synchronous calls: `send Feed; run Appearance` does not mean Hunger has handled
Feed. Instead Hunger's successful transition explicitly calls Appearance. Each
recipient in a multi-machine check may call it; only the final accepted presentation
is published. No deferred-call queue or special "after everything" mode is needed
for this increment.

Flowchart actions use existing supported variable, object, timer-control, SFX and
addressed-send semantics, subject to ownership and the target's action advertisement.
Unsupported actions must be rejected, not silently ignored. No nested flowchart
invocation is admitted, even where a static call graph would be acyclic initially.

There is one transaction, not a commit on every call/return. Later rejection rolls
back machine states, variables, object edits, visual selection, timers and PRNG
advancement across the whole chain. Already consumed root/timer events retain the
existing no-implicit-retry behavior. SFX and display writes are not released early.

## Writer Ownership

Extend the existing writer identity from machine ID alone to a tagged owner:
machine, flowchart or existing selector. Ownership is declared once per scoped
variable or object property within the active scene.

- A machine's direct action must have that machine's write permission.
- A flowchart's action must have that flowchart's write permission.
- Calling a flowchart does not transfer its permissions to the caller and does
  not borrow the caller's write permissions for arbitrary graph actions.
- Any active machine in the scene may call the shared flowchart. Calls are
  sequential under the transaction executor, never concurrent workers.
- A flowchart may read other machines' states or variables without owning them.
- Two flowcharts, or a machine/selector and a flowchart, cannot directly own the
  same property even when their writes happen to agree or their paths are exclusive.
- State overrides count as writes. They cannot override a flowchart-owned visual
  property behind its back. Distinct properties of one object may have distinct owners.

Variable assignment remains `assign`, `add` or `reset` with existing type/range
rules; ownership does not grant direct writes to another machine's active state.
Cross-machine requests remain explicit sends. Cycle admission must account for
the sends reachable through every caller's flowchart paths, rather than ignoring
edges hidden inside a call. Existing conservative event-cycle rejection remains.

## Visual Selection And Phase

Flowchart output stages a desired visual identity, not an immediate display update
or playback restart. Resolve final per-object selection once at the settled
transaction boundary, comparing it with the previously committed selection.

- Same final clip: preserve its phase, including when intermediate calls selected
  other clips before the final selection returned to the original clip.
- Different final clip: start its first frame at the accepted transaction time.
- Static frame: stop that object's animation as with existing selector output.
- Rejected transaction: preserve the old clip and phase.
- No call: retain the previously selected visual; do not derive a new one from
  changed variables or machine states.

This action selects a visual; it is not an explicit restart-playback command.
Repeated calls do not imply repeated redraws. Retained-display eligibility still
depends on the complete transaction, including audio and other effects.

At scene start, authored object defaults must be valid without a hidden flowchart
call. Initial pet conditions can use matching default artwork. A future explicit
entry invocation needs its own entry contract; do not add implicit state-entry
actions merely to evaluate Appearance. Shell resume preserves the committed visual
and phase; it does not rerun the flowchart.

## Validation, Storage And Compatibility

API 76 checks immediate send cycles by (machine, event), including sends from
every node of each called chart. Calling a chart which sends a different event
back to the caller is allowed if the resulting address graph is acyclic. Returning
to the same handler address is rejected even behind a condition. This does not
permit chart recursion, chart graph cycles or synchronous event dispatch.

Required source/native admission includes unique stable IDs, valid references,
typed predicates/actions, one writer, valid root/edges, reachability, no cycles,
complete return paths and bounded resource usage. Native execution also requires
a work budget independent of source validation. Exhaustion rejects the transaction;
it cannot hang the runtime, publish half a path or retry automatically.

Measure and specify numeric limits before advertisement: flowcharts per scene,
total nodes, branches/predicates/actions per node, and total flowchart work across
an entire external-event chain. A per-call limit alone is insufficient when many
recipients invoke a chart. Calls do not increase the existing queue, 64-event
chain or eight-cue budget. Host limits below are not native capacity promises.

Definitions are immutable package data with validated references/offsets. Prefer
borrowed resident bytes and bounded iterative traversal, following compacted
machine routes. No heap, recursion, per-node live state, additional owner thread,
runtime FAT access or eager maximum-sized graph copy is required.

Existing source reference tracking must include graph conditions/actions/calls:
deletion and rename protection, undo/redo, save/reopen and Save As use the shared
backend. Layout and display names must not change executable package bytes.
Editor highlighting consumes bounded execution evidence; it must not execute the
graph itself. Runtime/export readiness remains a whole-project backend decision.

New behavior requires explicit source opt-in, capability discovery and a checked
wire/execution revision. Determine concrete version numbers when implemented.
Old firmware must reject unsupported records cleanly; it must not execute the
new action as an old opcode. Existing API 59 selector packages retain automatic
settled evaluation and their current bytes. Migration is explicit and requires
adding invocation sites and transferring ownership, not merely changing a label.

## Automated Acceptance Cases

These are end-to-end implementation requirements, not a blanket test-pass claim. Build small
numeric graphs and virtual-time replays; use the same source through shared preview,
encoder, native decoder and execution. Keep tests independent of the live Studio
checkout and random waiting on hardware.

| Case | Setup and required result |
| --- | --- |
| Source guard / destination read | Hungry -> Full selected while Hungry; invoked Appearance observes Full |
| Ordered writes | Earlier route action assigns 3; chart branches on 3; chart writes 4; next route action sees 4 |
| Explicit invocation only | Change a read variable without calling; selection does not change until a later call |
| Branch ordering | Two predicates true; only the first branch's actions run |
| Fallback and return | No predicate true; default path executes, then caller continues exactly once |
| Shared paths | Two incoming branches join a node without duplicate execution |
| Action-only invocation | Machine state and activation remain unchanged; no state timer rearm |
| No applicable transition | False guard / no-change outcome causes no call or effect |
| Queued sends | Caller sends Feed then calls; chart sees pre-recipient Hunger; recipient transition's call sees Full |
| Several recipients | Mood/Hunger/Hygiene each call after their transition; final appearance reflects all processed changes |
| Intermediate clip changes | Original A, staged B then A; final A retains phase and does not restart |
| Changed clip | Final B differs from committed A; B starts at frame one on commit |
| Late failure | After several successful calls, inject admission failure; no state/value/visual/SFX leak |
| Writer conflicts | Reject duplicate machine/flowchart/selector ownership and competing state overrides |
| Caller permissions | Caller can invoke owned writes but cannot perform them directly; chart cannot write caller-owned fields |
| Indirect event cycle | A chart sends back to a caller in an immediate cycle; reject the graph |
| Structural corruption | Missing IDs, invalid edges, dead nodes, cycles, unsupported calls and malformed wire spans reject |
| Bounds | Exact declared limits succeed; each plus-one source/native case rejects; cumulative call budget exhaustion rolls back |
| Lifecycle | Fresh start uses defaults without a hidden call; shell resume retains selection and phase |
| Editor persistence | Rename/move preserve IDs and egg bytes; save/reload/undo preserve graph and call sites |
| Old content | Existing pet selector egg remains byte-identical and executes with unchanged selector semantics |

Before changing native transition order, also test state-timer activation, explicit
self-transitions, generation overflow and rejected transitions. Preview uses a
legacy route executor internally; changing only its machine-state map is not
sufficient evidence of complete parity.

## Implementation Order

1. Add the explicit source contract, shared commands/reference tracking and
   capability-gated preview with automated ordering/ownership tests.
2. Add versioned compact encoding, bounded native execution and whole-chain
   visual/effect integration, measuring RAM, stack and work bounds.
3. Exercise the same existing pet logic through explicit Appearance calls and
   automated preview/native phase and rollback comparisons.
4. Advertise the supported subset only when the complete public build/admission
   path is ready. Give Studio one shared contract, not an encoder workaround.

Nested-machine activation and fixed-cadence timers remain separate increments;
their absence must not be hidden inside this flowchart implementation.

## API 60 Host Increment

Discovery: `service.hello.scene_machines.flowcharts` and the machine scene's
`scene_capabilities[scene_id].flowcharts`. Non-machine scenes have a null
per-scene entry. `host_editing` and `host_preview` are true; `runtime` and
`export` remain false. Existing selector capabilities do not change.

Commands replace the complete collection atomically:

```json
{"kind":"scene.flowcharts.set","scene_id":"pet","flowcharts":[]}
```

```json
{"kind":"scene.flowcharts.clear","scene_id":"pet"}
```

Use `scene.machines.set` to edit route call sites and ownership together when
needed. Whole-project validation prevents clearing a called chart or deleting
referenced states, variables, objects or assets without repairing references in
the same transaction. Source persistence and undo/redo include names and layout.

Host bounds are eight charts, 128 total nodes per scene, eight actions per node,
eight branches per decision, sixteen predicate tokens, and depth eight. Every
node must be reachable and every path terminate. One external-event chain gets
4096 work units shared across all receivers/calls. Each action, visited node and
postfix predicate token consumes one unit; the complete predicate is charged even
when the host can short-circuit a pure read. Exhaustion rejects the private transaction.
The existing 32 queued events, 64 delivered events and eight SFX limits still apply.

Supported flowchart actions are declared in `action_kinds`. Variable operations
retain existing typing and clamping. Timer controls target authored Scene timers
in ordinary flows and the current placed instance's declared Prefab timers when
the call occurs inside a Prefab Behavior. They never target another instance's
timer and never wait inside the call.
`object.select_visual` is restricted to flowchart-owned sprite `visual_ref`.
It accepts a same-size frame or looping clip within existing clip bounds.
No automatic conversion of selectors or entry calls is performed.

Preview snapshots expose `flowchart_execution.trace` (chart/node IDs), `work`
and `rejection`. This describes execution in the last transaction, not continuous
polling or an independent running machine. Rejected work cannot publish effects.

At the API 60 host checkpoint, any nonempty flowchart collection produced `FLOWCHART_EXPORT_UNSUPPORTED`, even
if uncalled. The normal internal package encoder rejects it too. A source with an empty
collection retains existing export behavior. No flowchart metadata/opcode is
written to an egg in this increment.

`test_flowcharts.py` covers explicit calls, destination reads, successive-call
visibility, ownership, indirect sends/cycles, persistence/discovery, rollback,
visual phase, shell-action coexistence and chart/node bounds. Native parity,
device presentation parity remains a later implementation stage.

## Native Core Checkpoint

`compile_machine_logic(..., _flowcharts=True)` is an explicit internal **logic
test** path. Normal package compilation does not set it. It emits SMG1 revision 2
only for nonempty flowcharts. Existing revision-1 output remains byte-identical.
The native section loader and presentation adapter support internal flowchart
tests. At this core checkpoint installed admission was blocked; the internal
package checkpoint below supersedes that restriction. Public support remains off.

Revision 2 stages the destination and its state-timer activation before actions.
Revision 1 retains its old action-before-destination order. Calls run inline;
sends enqueue normally. Flowchart writes use owner tags 128 through 135, distinct
from machine indices. A call does not grant the caller that ownership. Validation
incorporates every called chart's sends into the existing conservative cycle test.

### Compact Encoding

All integers are little-endian; records use byte readers, never unaligned native
struct loads. The existing 24-byte header and route records remain. Header version
is 2, and byte 23 holds 1..8 flowcharts instead of reserved zero. After the route
records comes a flow section containing `(count + 1)` 32-bit offsets followed by
the charts. Offsets are relative to this section; the first equals table size and
the terminal offset equals section size. Each chart starts at its root.

Node header: kind u8 (return=0, actions=1, decision=2), count u8, record size u16,
and next/default offset u32. Return has count/next zero and size eight. Actions
contain the existing eight-byte action records. Decisions contain ordered branches:
target offset u32, token count u8, three reserved zero bytes, then eight-byte
postfix tokens. Machine-state tokens are `(1, machine, state, 0, i32 zero)`;
variable comparisons `(2, variable, comparison, 0, i32 value)`; NOT/AND/OR use
opcodes 3/4/5 and zero operands. A predicate has 1..16 tokens and leaves one value.
The default edge is mandatory. CALL is action opcode 9 with chart index target
and zero event/value. Calls are forbidden inside charts.

Topological emission makes all edges strictly forward within their own chart.
Native admission checks exact node boundaries, reachable nodes, record lengths,
reserved bytes, references, ownership and predicate stack shape. Backward edges,
cross-chart edges, unreachable nodes and truncated records reject. There is no
per-node RAM table or recursive traversal. Definitions borrow immutable bytes
which must outlive all runtime banks.

The native bank carries one cumulative work counter, reset only on an external
input/timer post, not between recipients. Nodes, actions and visited postfix
tokens charge the 4096-unit limit. Native predicates evaluate all operands;
host predicates may short-circuit pure reads but charge the same complete postfix
token count before evaluation. Work accounting is advertised explicitly.
The core retains its eight deferred-effect references per receiver limit;
overflow rejects rather than writing beyond the stage. These are opaque effects,
not proof of audio playback or rendered pixels. Whole-chain rollback is still the
adapter's responsibility; the test harness exercises private chain/discard behavior.

### Measurements And Verification

ARM Cortex-M33 sizes compared with the recorded API 59/60 baseline:

| Structure | Before | Now | Increase |
| --- | ---: | ---: | ---: |
| Machine definition | 1,384 B | 1,400 B | 16 B |
| Live logic bank | 840 B | 848 B | 8 B |
| Logic stage | 864 B | 872 B | 8 B |

HW6 Debug build: ordinary RAM 705,512 B (48 B above baseline), 80,920 B
unallocated; ROM 658,440 B; SRAM4 unchanged at 15,480 B. No linker, thread-stack,
clock, power or TraceX allocation changes. ARM `-Os` individual stack frames:
Stage 104 B, Actions 104 B, Validate 184 B, Decode 104 B, predicate 40 B. These
are compiler frames, not whole-call-chain or measured hardware high-water marks.

`test_firmware_flowcharts.py` compiles the real C decoder/executor and tests
destination visibility, successive calls, queued recipient ordering, effect
ordering/overflow, cumulative budget exhaustion across recipients, private-chain
discard, timer activation, action-only calls, generation exhaustion, truncations,
bad boundaries/owners/opcodes and hidden send cycles. Existing native machine,
presentation, scene and package regressions and pinned pet byte-identity tests
remain required. No new hardware result is claimed at this checkpoint.

## Native Presentation Checkpoint

`compile_machine_scene(..., _flowcharts=True)` connects the internal logic path
to real object decoding, queued-recipient dispatch and final display admission.
At this presentation checkpoint normal public and internal package encoders did
not enable this option, and the native package visitor independently rejected
flowcharts. The internal package checkpoint below supersedes those test-only
restrictions, not the public export restriction.

Flowchart writer tags apply to position, visibility and frame operations. Visual
selection uses effect kind 4 and MPR1 revision 3. The 24-byte header is retained;
u16 at offset 22 is the visual-record count. Six-byte records (object, frame,
clip, all u16 little-endian) follow variable mappings and precede automatic
selectors. Existing revisions 1/2 remain byte-identical. Records borrow immutable
section bytes; there is no expanded per-object selection table.

A 32-bit pending-effect mask follows the private chain across recipients. The
last selection for each object wins. At chain completion, the final identity is
compared with the original committed object: unchanged identity preserves phase;
a different clip begins at frame one. Intermediate A -> B -> A selections never
restart A or publish B. Explicit frame operations retain their existing ordered
semantics; a deferred visual selection is resolved afterward, as in preview.
Automatic selectors retain their existing behavior and cannot share a visual
writer with a flowchart.

Only the finalized candidate is submitted to display/audio admission. Rejection
leaves committed states, variables, object data and animation phase intact and
releases no staged cues. Calls still occur only at authored `run_flowchart`
actions; loading or entering a state does not implicitly evaluate charts.

Native tests cover changed/static selections, same-identity phase, A -> B -> A
across queued recipients, ordered movement/visibility, pause/resume, uncalled
charts, malformed visual records and late admission rollback including audio.
These exercise real C execution with a host admission substitute, not physical
display or audible-output evidence. The pinned public pet bytes remain unchanged.

HW6 Debug build: RAM 705,552 B (+40 B), 80,880 B unallocated; ROM 659,864 B;
SRAM4 15,480 B unchanged. No new heap, peripheral access, thread, clock or power
policy. Public discovery remained host-preview-only at that checkpoint.

## Internal Package And Pet Bench

`build_machine_test_egg(bundle, _flowcharts=True)` explicitly enables internal
SMG1 revision 2 / MPR1 revision 3 package construction. Its default and the public
encoder remain blocked for nonempty charts. API discovery is unchanged.

The native package visitor now accepts these revisions through the existing
bounded scene loader. It validates all charts, including uncalled ones, references,
writer ownership, forward-only edges, node/action limits and visual records before
activation. Existing container integrity and catalog validation still apply.
Install checking neither runs charts nor consumes live session/activation IDs.
Only the entry display program is preflighted at install; this is not exhaustive
proof of every reachable presentation. Each subsequent event chain still must
pass bounded execution and transactional display/audio admission before commit.
Malformed charts reject without replacing the active package/catalog.

`tools/authoring/build_flowchart_pet_fixture.py` derives a separate source project
from the pinned `build/studio_pet_machine_bench/pet.peepproj` snapshot. It does not
edit Studio's project. It replaces the appearance selector with an explicit
`Choose Pet Appearance` chart owned by no behavior machine. Each authored
condition-changing transition calls it after staging its destination. Input sends
remain addressed; the minute timer and probabilities are unchanged. No entry call
is invented: the default Happy artwork matches the healthy initial configuration.

The four possible clips are Dirty > Hungry > Sad > Happy (Bored uses Happy).
Calls during the three-recipient All Bad chain publish only the final Dirty
appearance. Feed while already Dirty updates Hunger without restarting Dirty.
Same-clip checks preserve phase; changed clips begin at frame one.

Artifact: `build/flowchart_pet_bench/flowchart_pet.egg`, 17,040 bytes, SHA-256
`78b281d986ddb668754f02e4d670283c26b26c6e465c3bf34abde2e6f7b78754`.
The generated embedded C contains this same artifact for the GDB installer.
HW6 Debug: RAM 705,552 B, ROM 660,080 B, SRAM4 15,480 B. No additional RAM versus
the presentation checkpoint. Hardware behavior was confirmed after cbeff66.

Automated coverage includes the real package validation/activation/lifecycle path,
malformed uncalled charts with valid container integrity, native/preview parity
for care and twenty minute checks, phase continuity, pause/resume, and continued
public export rejection. No physical display, audio or current result is implied.

### Hardware Check

Flash `HW6 FW0: Debug with ST-LINK`, then resume. The firmware flash does not
replace the installed egg by itself. Hold START to open shell before halting and
requesting the embedded install:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_package_persistent_install_enable.gdb
```

Resume until `INSTALLED / A PLAY`, then press A. No timed choreography:

- R, L, A, B shows Dirty, Hungry, Sad, Happy respectively.
- R then A changes Hunger to Full while Dirty keeps animating without restarting.
- Shell pause/resume preserves conditions; reset restores healthy conditions.

This checks explicit flowchart selection on-device, not new pet rules. For an
install error use `__fw0_package_persistent_install_prints.gdb`; success is
status 0 and stage 11. Public flowchart export is enabled by API 61 below.

## API 61 Public Export

`service.hello.scene_machines.flowcharts` and per-scene `flowcharts` discovery now
advertise runtime/export support with `status=development_restricted` and export
profile `hw6_machines_resident_v1`, revision 3. Existing authoring commands and
explicit `run_flowchart` actions are unchanged. No automatic evaluation or
selector migration is introduced.

The normal `project.build_package` path validates and emits SMG1 revision 2 and
MPR1 revision 3. Its reader checks bounded chart tables, forward edges, reachable
nodes, predicates, ownership, nested-call rejection and sends hidden inside
charts when checking event cycles. Bad bytes reject even with valid container
integrity. Public budgets include every declared selected frame/clip plus each
object's default appearance, combined with automatic-selector choices. More than
256 conservative combinations reject rather than silently omitting alternatives.

Limits remain 8 charts, 128 total nodes, 8 actions/branches per node, 16 predicate
tokens, predicate depth 8, 4096 execution work units and 8 deferred effects per
receiver. Runtime exhaustion rejects the private transaction. Static readiness
is conservative capacity checking, not proof that all event chains succeed;
exact device display/audio admission remains required.

Single scene, relative timers, continuous interaction and resident assets/audio
remain the export boundary. Calendar machines, replacement scenes, authored shell
exit, nested calls and shipping packages are not enabled by this increment.

Hardware evidence: the user confirmed the newly installed explicit-call pet
behaved as expected, including the requested appearance and continuity checks.
No new current measurement is claimed. The public-service export test produces
exactly the hardware-tested egg and hash above; this increment needs no firmware
change. GUI should use discovery, whole-project build issues and export readiness,
then the normal build command. No frontend encoder or execution workaround.
