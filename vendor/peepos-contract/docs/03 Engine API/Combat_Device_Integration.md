# Authored combat device integration

Status: 2026-11-10, API140. Public export/readiness and complete installed native
combat playback are connected. The unchanged combat egg and matching firmware are
ready for the operator qualification in [[Combat_Hardware_Test]]. **Hardware results
are still pending.** The canonical dungeon remains unchanged.

## Current hardware scope

[[Combat_Hardware_Readiness_Audit]] is the current completion record. The sections
below are historical implementation increments; their old private-only readiness
warnings describe those increments. Public export now uses that installed encoder
for its admitted terminal-order map subset, with authored-path refusals elsewhere.
There are no callable flowcharts in the combat example. Wider typed/nested flow
support is not implied by this hardware milestone.

## Original export gaps (historical baseline)

The following table records the starting gaps. Completed connections are recorded
below; it is not the current support matrix. The combat source uses
terminal_order_v1, not the legacy installed contract.
Removing readiness refusals would not create an equivalent executable:

| Source facility actually used | Missing installed connection |
| --- | --- |
| Machine participation and terminal responses | compiler.py refuses the newer startup contract; terminal_order.py retains response programs as private preview metadata. machine_wire.py lowers legacy response routes, not the ordered programs. |
| Branch actions and terminal State destinations | Native routes support actions/flows and one destination. Ordered response nodes and branch-selected terminals need versioned transport and bounded admission. |
| Ordered Enemy groups and eligibility | gameplay_groups.py attaches host execution programs; installed membership, eligibility and bounded dispatch need encoding and runtime integration. |
| Target query, typed damage, receiver input.apply | targeted_inputs.py carries transaction-local receiver identities and arguments. Native ps_sm_event_t has no typed argument transport; captured identities, ownership and argument lifetime need an installed representation. |
| Probability nodes | Existing native RNG is reusable, but probability nodes and independent stream advancement need to be carried in ordered programs. Weighted legacy routes are not a substitute for arbitrary in-response draws. |
| Group aggregation | All-enemies-defeated decisions need installed group operands and candidate-state evaluation. |
| List inventory menu | map_export.py requires V2 object presentation. Combat uses list presentation with count rows and ownership-gated choices; it must gain device support without replacing the authored menu. |

Camera Follow, cardinal checked destinations, terrain/occupancy, approach-restricted
interaction, imported sprites/clips/audio, pickups, scope suspension and restart
already have installed facilities for the older dungeon. They still require
integration and parity tests with the new contract. Existing implementations are
reuse candidates, not proof that the combat project is already supported.

## Runtime foundation completed

`ps_sm_definition_t.terminal_order` is an explicit native opt-in. When set, route
actions and inline flows run before the destination State change and automatic
State-timer reconciliation. Inline predicates observe earlier candidate writes
and the old State. Queued receivers execute after the sender commits; effects,
variables and State remain private during preparation. A failed terminal discards
the candidate including sends, writes and timer changes.

Zero retains the existing core behavior, including its historical distinction
between definitions with and without flows. Existing SMG1/SMW1 decoders initialize
the field to zero. No package revision is enabled by this increment. This field
alone does not implement ordered response graphs, branch terminals, participation,
typed delivery, groups or new menu presentation. Do not set public support flags.

Native regression tests cover both ordering modes, preceding-write visibility,
queued delivery, automatic State timers, generation-exhaustion rollback and an
invalid mode. Existing core/wire replay tests and ARM compile/stack checks pass.
This does not constitute full firmware or target qualification.

## Response transport admission completed (first subset)

[[Response_Program_Transport]] defines private RSP1 v1. The encoder carries ordered
action/decision/terminal nodes using existing compiled operands, with source-path
errors. Native admission independently verifies graph roles, machine ownership,
forward edges, reachability and worst-path limits. Multi-machine and corrupt-input
tests, ARM stack checks and legacy regressions pass.

The admitted subset now has explicit native execution through the existing
candidate/commit core. Actions and decisions run in order, terminals change State,
and SEND remains queued. Private operand routes are excluded from dispatch.
Whole-chain event qualification includes legacy routes/inline flows and response
branches, rejects cycles, and conservatively bounds the queue by total descendants.
The standalone qualifier conservatively limits this to 33 total deliveries
(root plus 32 descendants), not a measured FIFO peak. The mixed instance qualifier
below uses the existing external FIFO capacity and local SEND-batch bounds. Legacy
callers and admission are unchanged.

Targeted tests cover ordering, both decision branches, queued receivers, terminal
failure rollback, private routes, mixed legacy/response chains and budget boundaries.
These are native host and ARM compile/stack checks, not a full firmware or hardware test.

Installed transport for this subset is now connected below. Startup participation
and public-export capability are not enabled.
Checked-move proof routes, CALL within responses, Scene terminals and combat-specific
nodes remain explicit refusals.

## Shared response delivery and preparation interface completed

Qualified Scene and shared-behavior programs now feed the existing mixed receiver
FIFO. Each instance borrows its definition's program but keeps independent State
and property bindings. Admission follows actual per-instance output connections,
rejects cycles and proves the full initial-root chain against retained queue and
work limits. The existing whole-root owner retains Scene, instance and world
changes together; a late receiver failure or rejected output rolls them all back.

The private `PS_InstanceScene_BindResponses` interface validates and attaches these
views to fresh unpublished Scene controls. Existing controls and decoder paths
remain legacy unless explicitly supplied response views. Retirement clears the
borrowed pointers. Scene sizing already accounts for the expanded receiver/control
structures; installed storage for the views and source bytes is now connected below.

Native tests cover two independent instances sharing a program, ordinary Scene
receivers, preceding-write queries, late query and terminal failures, rejected
output, cyclic output routes, mismatched definitions and budgets, multiple initial
roots and retirement. Targeted legacy menu/inventory, instance routing/lifetime,
Scene layout and response/wire ordering regressions pass, with ARM compilation.

## Installed response storage and receipt connection completed

MGW1 revision 5 carries an RSB1 bundle associating optional Scene and per-behavior
RSP1 programs with exact materialized definitions. Existing revisions 1..4 remain
legacy. Unscoped and scoped terrain envelopes use the common installed preparation
path; program bytes stay in the immutable metadata prefix and native views are
reserved in the Scene arena before controls.

Inspection and runtime both include these bytes/views and per-instance routing
scratch in their plans. Existing receipt encoding is sufficient: runtime checks
its recalculated bytes, peak and alignment before publication. Fresh controls bind
the qualified programs to the existing mixed dispatcher. Retirement releases the
borrowed views with the Scene; no program payload is copied into a separate pool.

Native installed tests pass fresh inspection and launch, movement/collision,
retirement, encoded receipt reload, and rejection of a wrong receipt budget.
Scoped revision-5 inspection, malformed envelopes with valid container integrity,
alignment/capacity boundaries and legacy map regressions are covered. These are
software qualification results, not a full firmware build or a hardware claim.
See [[Response_Program_Transport]] for the wire and lifetime contract.

Qualification caveat: the older `test_dungeon_menu_budget` ARM test expects the
frozen fixture to exceed 65,536 bytes. It instead reports 62,872 bytes and fails
its refusal assertion at `native_dungeon_menu_budget.c:473`. An isolated run of
committed b115794 source reproduces the same assertion and exact budget. This
increment does not fix that pre-existing test assumption; its later ARM lifecycle
checks therefore were not reached. Native legacy pet, owner lifetime and viewport
checks, installed response tests and targeted ARM/debug-stack checks pass.

**Still not a hardware-testable combat egg:** startup participation now has a
private installed qualification path, but only the bounded terminal-source subset described below is connected;
remaining response/combat operands are not connected. Public export and discovery remain
unchanged; the qualification fixture is not a public combat export.

## Startup and response execution increment (2026-11-10)

The private installed startup projection uses the same participation rules as
strict preview. It excludes disconnected owners/subscriptions and preserves all
connected machine entries without saving a Scene-entry anchor into the project.
The current native runtime starts those entries independently; no new scheduler,
persistent mask or memory pool is needed. Scoped dungeon inspection exercises the
projection together with retained response association.

RSP1 v2 adds existing non-nested ordinary flow calls and a single terminal effect
for resolved Scene destinations. Calls use the existing executor and ownership
checks, with conservative action/check admission and response-aware descendant
event costing. Calls and all remaining actions precede the terminal. Scene requests
remain staged effects handled by existing transition owners. RSP1 v1, legacy graph
revisions, receipt layout and the dungeon source are unchanged.

Core/native tests cover current-State visibility inside calls, FIFO delivery,
call-plus-continuation costs, cycle/work refusals, Scene-effect terminals and
rollback. Installed tests cover v2 loading/receipt reload, scoped CALL admission
and scoped startup inspection. The scoped CALL test does not run gameplay. Public export/readiness/discovery have not been enabled. No full
firmware build or hardware qualification is claimed for the combat example.

## Terminal source and checked-movement increment (2026-11-10)

The private terminal qualification compiler now consumes real project source through
startup projection and ordinary/shared response compilation. RSP1 v3 retains the
existing checked-movement proof guards, with failed rechecks rejecting the entire
candidate. SEND budgeting follows full response paths rather than treating private
node operands as independent event handlers.

Fresh-project tests use public commands to create the map, entity and behavior
bindings. Native installed tests execute clear, wall-blocked and bounds-blocked
movement, plus two independent behavior instances sharing checked-move logic.
They also exercise encoded receipt reload, budget mismatch refusal and retirement.
Source save/reopen and canonical bytes remain unchanged. See
[[Response_Program_Transport]] for limits and the distinction from older fixtures.

This remains private qualification: public readiness/discovery do not advertise
terminal combat export. Unsupported group/typed-target operations and unconverted
legacy action-plus-State routes are refused rather than silently lowered to old
semantics. No canonical dungeon source or existing public export behavior changes.
No full firmware build or hardware test is claimed for this increment.

## Typed recipient/argument transport and execution (2026-11-10)

TIP1 covers immutable literal arguments, ordinary recipients, behavior instances
and each shared instance's explicitly bound Target. RSB1 revision 2 retains the
suffix; untyped revision 1 remains byte-identical. RSP1 v4 now binds typed send and
receiver input.apply nodes to this exact transport. The existing mixed FIFO carries
recipient/payload identities without expanding the core event record or adding an
argument heap. Receiver SET/add/subtract uses existing owner-controlled journals
with strict type/range validation and whole-chain rollback.

Static admission follows actual per-instance Targets, rejects typed cycles and
payload-free routes into typed inputs, and checks the complete work/queue claims.
Native tests execute retained bundle views through two shared instances and an
ordinary owner, including late failure, overflow, missing ownership, suspension,
stale/cancelled output and cleanup. Existing dungeon/receipt paths and Cortex-M33
stack regressions pass. This is not full combat package or hardware qualification.

Remaining: selected Target/group operands, callable argument specialization and
qualification of the complete combat source (including probability, aggregation
and list-menu presentation).
Public combat readiness/export stay disabled. See [[Typed_Input_Transport]].

## Authored typed-node installed lowering completed (2026-11-10)

The private terminal-source compiler now consumes ordinary `send_input`, fixed
behavior-instance recipients, shared bound-Target sends and receiver `input.apply`.
It generates exact RSP1 v4/TIP1 associations after operand compilation, rather than
using preview's payload-free proof relays. Receiver ownership/type checks and
source diagnostics are retained. Static event admission follows actual recipients;
empty send operands still count as actions. Default preview and existing source
versions are unchanged, and the canonical dungeon is not edited.

Public-command fixtures build complete eggs from empty projects, save/reopen them,
and run through installed inspection, retained preparation, encoded launch receipts,
and native host input delivery. Cases cover two independent instances, Boolean
property SET, authored Health subtraction, ordinary variable updates, sender terminal
visibility, late failure rolling back all prior writes/States, receipt-budget refusal
and retirement. They use fake Storage/Display ports and are software qualification.

The full combat example still cannot export: selected Target queries, ordered groups,
probability/aggregation and list-menu connections remain. Public readiness/discovery
remain fail-closed; this milestone does not supply a hardware-test egg.

## Moving-group target operand qualification completed (2026-11-10)

The private GQT1 source compiler and native admission/selection adapter now bind
ordinary target queries to exact map, world, instance and eligibility identities.
Selection reuses the existing world/instance journals and cell selector. It supports
moving/offscreen members and candidate Boolean eligibility, rejects ambiguous
matches and preserves live state on failure. Source fixtures begin with public
commands and exercise save/reopen, undo/redo and incomplete-reference diagnostics.

This is an operand milestone, not installed selected-target execution. The private
terminal egg compiler still refuses this source path. Next connect the query to
response-local capture, selected-recipient typed delivery, possible-recipient chain
admission and retained Scene storage/receipt preparation. Ordered group turns and
aggregation are separate work. See [[Group_Target_Query_Transport]] for format,
limits, test boundaries and the unchanged public readiness restrictions.

## Selected-recipient payload operand connection

Private TIP1 v2 now carries a selected send's GQT1 query identity and its complete
candidate instance/behavior/signature set. Public-source fixture compilation checks
Found dominance and exact query associations without rewriting the project. Native
admission checks candidate identities and compatible payload types; a captured
instance resolves to one concrete delivery even after its position changes. The
production mixed-cost lookup uses the maximum cost across all candidates and waits
for every candidate cost to resolve.

The operand milestone is now followed by the executable connection below.
RSP1 v4 still refuses selected sends without capture; the new v5 path requires
exact target association and Found dominance rather than weakening that refusal.

## Selected response execution and retained queries completed (2026-11-10)

Private terminal compilation now emits ordinary query/capture/send nodes (RSP1 v5)
and a retained GQT1 suffix (RSB1 v3). Native preparation associates actual map,
grid, binding and instance identities, qualifies every possible recipient chain,
and preserves these views through normal Scene loading and encoded receipts.
The original FIFO delivers the captured identity after sender actions/terminal;
receiver position changes do not cause reselection. Eight local captures per
response and existing bounded work/queue limits apply. No new damage semantic,
queue, runtime allocation or parallel executor is introduced.

Public-operation fixtures pass cold inspection and receipt reload, Found/Missing,
movement between capture and delivery, repeated responses, ambiguity and late
arithmetic failure rollback. Corrupted semantic associations and changed receipt
budgets are refused. Fixed/bound typed execution and the canonical dungeon remain
regression references; neither authored example is rewritten. These are native
software tests with host Storage/Display ports, not hardware qualification.

Still pending for this example: ordered group turns, probability/aggregation and
list-menu device presentation, followed by complete combat export and hardware
qualification. Specialized callable arguments are a separate capability, unused
by this source. Public readiness remains fail-closed.

## Native ordered group FIFO and State aggregation (partial step 1)

The native mixed receiver dispatcher now accepts private, immutable group endpoint
and member tables. An internal barrier in the existing FIFO keeps a member's
ordinary, instance and typed descendants ahead of the next member. Eligibility
is read immediately before each member. The barrier and members consume bounded
queue storage; nested group delivery refuses. No recursive dispatcher, second
queue, live write, peripheral access or allocation is introduced.

`PS_MachineDispatch_GroupAllStates` reads every member's tentative instance State,
including offscreen and turn-ineligible members. Empty groups return true. Invalid
members/State operands reject and poison the evaluation journal; no partial result
is returned. The existing world/instance journals and final presentation Resolve
retain whole-root rollback, including rejected output admission.

Private GGP1 v1 transport is now encoded by `gameplay_group_wire.py` and decoded by
`PS_MachineDispatch_DecodeGroups` into caller-owned disposable arrays. Its 24-byte
little-endian header contains magic, u16 version/header size, u32 total bytes,
group count, member count and reserved zero. Each 16-byte group row contains
machine/event/first-member/count. Each 16-byte member row contains
instance/event/local eligibility binding/expected boolean. UINT32_MAX eligibility
means unconditional and requires expected zero. Groups are limited to 128 and
members to eight per group. Contiguous exact spans, unique endpoints/members,
actual named inputs, boolean bindings and separation from ordinary handlers,
bridges and typed signatures are validated. Failed decoding does not rebind the
receiver context; disposable output arrays must not alias its current tables.

`PS_MachineDispatch_GroupCost` conservatively sums the endpoint and all member
causal-event costs, without eligibility pruning, and adds the barrier slot to its
queue bound. Unresolved or excessive costs refuse. This helper does NOT replace
whole-chain cycle/nesting and combined-root admission.

Qualification: Python wire round-trip/corruption tests, real native mixed-FIFO
ordering/eligibility/aggregate/rollback tests, existing mixed and response receiver
regressions and ARM compilation pass. The new tests use the real world projection
and Resolve path. Existing authored dungeon and combat sources are unchanged.

### Authored group nodes, retained Scene storage and receipts

The group-then-Stay and all-members-State-equals forms used by the saved combat
source are now connected through RSP1 v6 and RSB1 v4. See
[[Response_Program_Transport]] for exact fields, admission and limits. Native
source-to-installed tests include output-before-next-member ordering, eligibility
changes, aggregation, late-member rollback, captured typed damage before turns,
cold inspection, encoded receipt reload and altered-budget refusal.

Retained group/member arrays scale with authored counts. Aggregates borrow the
immutable Scene prefix; they do not reread Storage during a turn. Existing Scene
planning feeds inspection receipts and runtime verification. Native ARM checks
retain the existing stack limits without adding a live dispatcher copy to admission.
The canonical dungeon and combat sources remain unchanged.

This closes the exact ordered-group/aggregate connection needed by combat, not
arbitrary pending continuations: a group followed by more actions or an explicit
State destination remains refused at its source node. Broader aggregation remains
unsupported on device. No public readiness or discovery flags change yet.

At the ordered-group milestone, probability and list presentation still blocked
a complete combat egg. Both are connected by the subsequent milestones below;
hardware qualification remains outstanding.

### Authored probability execution and independent instance streams

RSP1 v7 now encodes the three probability nodes in the unchanged combat source.
The existing bounded sampler runs at the visited node, with both branch costs
admitted regardless of chance. Ordinary draws stay in the Scene candidate; shared
draws use independent per-instance seeds retained and journaled with State.
Publication rejection and later receiver failure roll back draws as well as writes.
Scene entry restores authored seeds; suspension preserves them. See
[[Response_Program_Transport]] for the versioned fields and native evidence.

Source-generated installed fixtures combine target capture, typed damage, ordered
groups and aggregation with probability. They compare native results to preview
through cold inspection and encoded-receipt loading, including independent extra
turns and endpoint/rejection-sampler cases. Scene sizing includes the expanded RNG
journal. Existing dungeon/source and legacy dispatch regression tests remain.

At the probability milestone, the exact saved combat source reached
`MENU_DEVICE_BINDING` at `scenes[main].menu_component` because list presentation
was not yet bound to installed output. The list connection below clears that
refusal without removing the menu or changing any authored gameplay. Public
export and discovery remain unchanged until full-package qualification.

### Installed list presentation (2026-11-10)

The private encoder now builds the unchanged complete combat source, including
its V2 list menu: 67,868 bytes. `installed_menu_list.prepare` lowers list panels,
titles, entries and markers to ordinary UI objects without changing the project.
MNC1 wire v2 retains row/scroll roles. The existing menu controller projects those
roles into its private candidate and publishes through the existing output receipt.
Object-menu wire v1 and the canonical dungeon source remain unchanged.

Native projection matches preview for page changes, scrolling, unavailable and
hidden entries, chosen markers, confirmation/cancellation and rejected candidates.
Complete combat inspection/cold startup/encoded receipt reload pass; altered
receipt budgets refuse. Cortex-M33 software preparation measures 44,940 bytes with
7,040 bytes of graphics allowance and an 8,728-byte menu workspace. This does not
prove complete-game modal/shell replay or physical rendering/audio/STOP2. Receipt
compatibility advances to 9; reinstall is required after flashing this layout.

The current list renderer draws inventory-backed labels; numeric counts are in
its snapshot, not rendered list glyphs. Object-menu quantity text is unchanged.
Public terminal export/discovery and full-game qualification remain below.

## Remaining implementation order

Use the source-specific work packages and completion evidence in
[[Combat_Hardware_Readiness_Audit]]. In order:

1. **Connected for this source:** ordered Enemy groups and their all-defeated query
   through the bounded transaction/FIFO, retained Scene storage and receipts.
2. **Connected for this source:** the three probability nodes, independent instance
   streams, rollback and retained storage/receipt sizing.
3. **Connected for this source:** list presentation through existing UI objects,
   navigation, inventory, drafts, pause ownership and output receipts.
4. Connect public terminal-source export and qualify the complete unchanged combat
   source through inspection, encoded receipts, Scene preparation and execution.
5. Build firmware with explicit provenance and test that egg on hardware, retaining
   canonical dungeon regressions. Do not expand this milestone to unused features.

## Acceptance before handing over an egg

Compare seeded draws, typed-damage-before-turn ordering, independent Enemy state,
blocked movement, defeated-member exclusion and group victory. Test Chest/door,
walk-on pickups, menu counts and confirmed/cancelled drafts, restart resets,
menu/shell interruptions and audio cancellation. Check rollback on malformed or
exhausted programs and verify static Scene/display/event admission.

On hardware test initial launch, movement, pickups, combat, defeat/victory,
restart during animation/audio, menu/shell return and STOP2. Measure input-to-display
separately from input-to-yield. Preview parity is not evidence of hardware timing.

Platform remains sole owner of peripherals, clocks and sleep. No new Scene type,
heap, parallel gameplay executor, runtime FAT access or package power policy is
introduced. Unrelated working-tree firmware changes are not build provenance.
