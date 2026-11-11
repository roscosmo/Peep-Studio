# Combat hardware readiness: source-specific audit

Status: 2026-11-10, API140. **Public combat export and native installed playback
qualification are complete. Operator hardware testing is next.** The canonical
combat and dungeon sources are unchanged. The firmware and public-built egg are
listed in [[Combat_Hardware_Test]].

This audit began at `b831730`; implementation and native qualification now include
the runtime through `65f22ae` plus the public export/readiness connection. Historical
steps below describe how the connections were completed, not outstanding work.

## Exact source and evidence

Audited `examples/authoring/combat.peepproj`, built by `tools/authoring/author_combat.py`.
Its sole Scene is `main`; it uses `incremental_v1` and `terminal_order_v1`.

SHA256:

- `project.json`: `01690f313e415f9928ab663a414d874598b44c901a1c99ebbbfe085547ce39af`
- `scenes/main.state.json`: `d69d6e3a32d9e616198299ee12e0b75b6c8d501858c9c2420ebb2f05546d8de7`

Current evidence against the saved source:

| Check | Result |
| --- | --- |
| Source validation and public readiness | Valid; no build issues |
| `project.build_package` and CLI `build` | Same 67,868-byte egg as the qualified response encoder |
| Fresh discovery and loaded Scene capabilities | Conditional terminal map export; per-project readiness required |
| Native inspection / startup | Cold validation and encoded-receipt reload pass; altered receipts reject |
| Full installed playback | Per-input state/property/position/inventory/menu parity with public preview |
| Existing dungeon | Public encoder and native legacy map regression coverage retained; source unchanged |
| Firmware | HW6 Debug build passes; hardware observations still required |

`test_combat_public_export.py` exercises the real service build and an editable,
preview-valid but unexportable group continuation. Its diagnostic identifies the
authored response node; there is no legacy fallback. `test_firmware_map_inspection`
now attaches the production menu controller and modal coordinator to the production
host, installed loaders, terrain/instance/response execution and inventory owner.
It compares the complete source and temporary public-edit variants after every
input, through cold launch and receipt reload. Variants cover 0/100 hit chances,
loss/restart, both enemies defeated, chest/door victory, pickups, Apply/Cancel and
shell pause/resume inside the menu. No fixture writes gameplay state into native RAM.

Native tests simulate Storage transport and Platform display/audio/input receipts.
They verify actual admitted presentation requests and authored SFX requests; a host
service counter alone would not prove either. Separate list-projection tests compare
pixels with preview, and existing response tests cover FIFO order, whole-root
rollback, ownership and bounded work. These are software observations, not physical
display, audible output, latency or STOP2 measurements.

## What the game actually requires

One ordinary machine has Playing (`start`), Lost and Won States. Three shared
behavior definitions create two independent Enemies, one Chest and one Door.
Seven world entities include the player and two pickups. There are ten presentation
objects, a 12 by 8 map with 32-pixel cells, two background layers, collision and an
initial clamped Follow camera. Actors animate on the existing 250 ms frame cadence.

The ordinary/shared response graphs contain 21 action nodes, 10 decisions,
21 terminals, one target query, three probability nodes, three typed sends,
two `input.apply` nodes, one ordered group node and one group aggregate.
There are **zero callable flowcharts**. These are authored counts, not compiled
memory or event-budget measurements.

The required execution sequence is:

1. Directional input changes facing. A clear adjacent destination permits movement
   and queues `finish_turn`; blocked movement consumes no turn.
2. Attack queries the enemy ahead. A found target has a 75% hit check. Hit delivers
   damage amount 1 before `finish_turn`; miss still consumes a turn. No target tries
   interaction ahead and does not automatically advance the enemies.
3. `finish_turn` visits Enemy A then Enemy B, testing each member's Alive property
   immediately before delivery. Each eligible member and its causal queued events
   settle tentatively before the next member runs.
4. An adjacent Enemy has a 50% damage check. Otherwise it patrols through checked
   movement and reverses at an obstacle. Each instance owns its State and RNG stream.
5. Damage is an authored bounded variable/property subtraction. Enemy Health starts
   at 2; zero clears Alive and enters Defeated, releasing occupancy. Player health
   starts at 3; zero enters Lost with feedback.
6. Chest interaction is approach-restricted. Its Opened output drives animation,
   sound and Door unlock. Using the Door wins only if all authored enemy members
   are in Defeated. This includes offscreen and turn-ineligible members.
7. Walk-on potion/shield pickups update inventory. The pause menu has root,
   equipment and items pages, inventory-backed labels, a shield availability condition,
   confirmed/cancelled equipment draft and shell interruption support.
8. Restart re-enters this same Scene and resets the authored state. This combat
   example has no second room. Potion use and an equipment damage bonus are not
   authored features; their absence is not a device integration gap.

## Existing connections that must be reused

| Required facility | Current device evidence and remaining qualification |
| --- | --- |
| Machine participation, ordered action/decision/terminal responses | Private installed subset exists. Public exporter still rejects this contract. Full combat association is unqualified. |
| Typed fixed/bound/captured recipients and `input.apply` | Connected to the bounded mixed receiver FIFO with ownership and whole-chain rollback; targeted native fixtures exist. Must pass within this complete game. |
| Target query and response-local captured identity | RSP1 v5, TIP1 and retained GQT1 associations reach installed loading and encoded receipts. Captured identity survives later position changes. This is not ordered group-turn execution. |
| Terrain/occupancy, checked cardinal moves, initial Follow camera, restricted interaction | Existing installed paths and dungeon regressions; qualify with the new response graph. No new camera subsystem is required. |
| Sprites, animation/effects, audio, pickups, inventory, draft owner, pause/shell, restart | Existing runtime facilities. Reuse them; their presence alone does not qualify the complete combat egg. |
| Menu navigation | Existing MNV1 navigation plus MNC1 v2 list roles reach retained loading and candidate presentation; whole-game lifecycle replay remains. |

Relevant implementation: `installed_terminal.py`, `response_program_wire.py`,
`map_qualification.py`, `menu_device_bindings.py`, `menu_component_wire.py`, and
firmware `ps_scene_machines.c`, `ps_machine_dispatch.c`,
`ps_hw6_machine_host_menu.inc`. Native fixtures use host owner ports; they do not
prove physical display, audio or STOP2 behavior.

## Integration closure, in implementation order

### 1. Ordered groups and the all-defeated query

**Connected for the exact combat forms.** The private compiler now retains the
ordinary `finish_turn/enemies` group followed by Stay, and `exit/victory` all-State
equality aggregate. RSP1 v6/RSB1 v4 associate GGP1 membership and GGA1 State operands
with the existing FIFO and candidate journals. Retained arrays, whole-chain costs,
inspection and encoded receipt reload are qualified by authored native fixtures.
This includes captured damage before the group, eligibility changes caused by a
prior member's outputs, offscreen members and late failure rollback.

No arbitrary continuation support is claimed: additional actions or a State change
after an inline group, other aggregate modes, and shared/callable group nodes remain
refused. Those forms are not used by this combat source. See
[[Response_Program_Transport]] and [[Combat_Device_Integration]] for the transport
and tests. Private complete combat compilation now includes the list-menu connection in step 3.

Two ordinary SEND actions are insufficient: each member's descendants must finish
before the next member's eligibility check. The complete root still rolls back if
any later member fails. The victory query must examine all authored members,
including defeated members excluded from turns, using candidate States.

Completion evidence: encoded public-source fixtures preserve member/descendant
order, eligibility changes, offscreen membership, all-defeated outcomes and late
failure rollback. Cold inspection and receipt reload agree on storage and bounds.
Only the all-members-State-equals query is required by this example; broader
aggregation is not a prerequisite.

### 2. Probability branches

**Connected for the exact ordinary/shared combat forms.** RSP1 v7 carries literal
percent and branch destinations; native `RunResponse` uses the existing bounded
sampler, preserving diagram order and terminal semantics. Both branches remain
part of static admission even at 0/100. Per-instance RNG state is now retained and
included in the same before/after commit journal and Scene/receipt byte budget.

Completion evidence: public-source installed fixtures match preview seeded results,
health and State changes for the player and both enemies, including independent
extra turns, multiple visited samples, unvisited nodes, endpoints and a rejected
sampler value. Native final-publication rejection and late-member failure preserve
committed RNG state. Pause/resume preserves streams; fresh Scene preparation resets
them. Cold inspection, encoded receipts, malformed transport and altered budgets
are tested. Release/Debug ARM checks preserve existing stack ceilings.

The saved combat source is unchanged and all three of its probability nodes now
encode in the complete private egg. This does not qualify full combat
execution, menu interruption or hardware behavior. Callable-flow probability and
parameter support are outside this connection and are not needed by this source.

### 3. List-menu presentation

**Connected through the private encoder and existing installed menu controller.**
The unchanged V2 list source lowers to 35 ordinary UI objects and MNC1 v2 layout
roles; the compiled Scene has 45 objects. No manual source wiring or replacement
fixture is required. Navigation, inventory availability, draft ownership, scope
suspension and output receipts retain their existing paths. MNC1 v1 object menus
remain compatible. Receipt revision 9 invalidates older retained-size records.

Evidence: native selection, scrolling, hidden/disabled entries, Apply/Cancel and
rejected-candidate projections match the preview list. Modal receipt tests verify
candidate graphics and selection commit together and rejected output keeps the
previous state. Full combat inspection, cold launch, receipt reload and altered
receipt refusal pass. The Cortex-M33 software runner prepares the exact complete
image using 44,940 bytes with a 7,040-byte graphics allowance; its menu workspace
is 8,728 bytes. These are preparation measurements, not physical display timings.

Correction to the original audit: list snapshots include inventory counts, but
the existing preview renderer draws labels rather than numeric count glyphs. The
installed list matches that behavior; existing object-menu quantity text is not
removed. Numeric list count rendering is not silently invented by this lowering.

Full-game menu/shell interruptions and output timing still need the integrated
replay/hardware checks in steps 4–5. Public profile refusals remain until that
supported path is connected and qualified.

### 4. Public export and whole-package closure

**Connected and qualified through public operations.** `compiler.build_egg` and
readiness route `terminal_order_v1` map source through `installed_terminal.prepare`
and the existing response encoder. API140/profile revision 3 advertises the
supported subset; source editing and preview remain broader.

The complete source passes native inspection, receipt reload, retained menu binding
and full-game replay. Legacy output remains on its existing encoder. Unsupported
group continuations, broader aggregation, typed/nested flow calls and other
unimplemented forms stay blocked with authored-path diagnostics. Non-map new
startup contracts remain blocked. Installation still performs exact target RAM,
queue and Display admission; host readiness is not that proof.

The prior Cortex-M33 complete-image preparation measurement remains 44,940 bytes,
7,040 bytes of graphics allowance and 8,728 bytes of menu workspace. This increment
changes neither the encoded artifact nor production firmware storage. Host-native
byte sizes are not substituted for ARM receipt budgets.

### 5. Firmware and hardware qualification

Build firmware from identified source with unrelated working-tree changes excluded
or explicitly accounted for. At audit time `Core/Src/main.c` and field-diagnostics
files have unrelated modifications; this audit neither changes nor attributes them.
Do not erase them to obtain a build. Provide matching ELF/firmware and public-built
egg paths and hashes, then flash and reinstall for testing.

Test movement/bounds/occupancy; targeted hit/miss; enemy turn and damage ordering;
defeat removing occupancy/turns; loss; chest approach/unlock; victory; both pickups
and menu availability; apply/cancel; shell from gameplay and menu; restart during feedback;
and return to STOP2. Record input-to-display separately from input-to-yield, including
menu actions. Passing preview tests does not establish hardware latency or sleep.

## Scope control and reporting

No additional flowchart parameters, nested calls, caller-connected exits, runtime
camera actions, smooth movement, dynamic spawning, extra rooms, new menu framework
or Studio changes are required for this hardware milestone. Preserve the canonical
dungeon as regression reference and preserve the authored combat source.

The original audit identified three response-node families, one presentation path
and public/full-package qualification. The node families, presentation, public export and native complete-game execution
are now connected for this source. Operator hardware testing remains.

Report each result as source/save, host/browser preview, private installed subset,
public compiled package, or operator-tested hardware. Public export is available for development hardware testing. Do not describe
combat as hardware-tested until the operator checks pass.
