# Authored dungeon memory breakdown

Baseline measured 2026-11-02 against `aacf2ec` (camera and restricted-interaction device
connections). The implementation result below supersedes the baseline capacity refusal.

## Independent budgets and counted definitions (2026-11-03)

Implemented after `f0a54ec`, without changing the canonical dungeon or raising
its Scene limit. Both rooms now prepare and initialize in the production ARM
65,536-byte arena. This is software execution of production preparation, not
hardware playback, timing or STOP2 qualification.

| Reservation | Before | After |
|---|---:|---:|
| Complete Scene | 65,920 | 61,048 |
| Remaining Scene capacity | -384 | 4,488 |
| Three shared definition headers and tables, aligned | 5,208 | 336 |
| Complete instance region | 8,940 | 4,068 |
| Scene arena capacity | 65,536 | 65,536 |
| Separate Display candidate capacity | 65,536 | 65,536 |

The 4,872-byte saving comes from content-sized behavior definitions. No map
layers, actors, menu entries, effects, collision or interaction rules were cut.
Map/cache/background still costs 24,404 bytes, actor graphics 7,712, pause
lifecycle 8,728 and the menu controller 1,136. These remain substantial costs;
4,488 free bytes is useful but does not establish sufficient capacity for every
real game. The remaining headroom work below is still relevant.

Profile version 5 separates `package.resident_prefix_bytes` (existing Scene
capacity name) from `package.display_workspace_bytes`. They emit independent
`PS_TARGET_PROFILE_PACKAGE_RESIDENT_BYTES` and
`PS_TARGET_PROFILE_DISPLAY_WORKSPACE_BYTES` macros. Both remain 65,536. Increasing
Scene capacity no longer implicitly enlarges Display storage; any increase still
requires whole-image RAM and ownership/lifecycle qualification.

Each shared definition now has an 84-byte ARM descriptor and aligned tables
sized to its actual machine, State, event, effect, variable, timer and route
counts. The immutable tables are retained once per behavior in the Scene-owned
definition region. Instances retain independent state and bindings. Ordinary
Scene controls retain explicitly owned fixed table backing (1,688 bytes); their
internal decoder API now takes that backing explicitly. Copying a definition
copies borrowed pointers, not its data; owners must remain stationary until all
borrowers retire. The wire formats and authored semantics are unchanged.

Growth checks execute matching compact/fixed definitions, not just sizeof:

| Definition content | Compact ARM bytes | Previous fixed descriptor |
|---|---:|---:|
| 2 States, 2 events, 0 variables, 2 routes | 108 | 1,736 |
| 16 States, 16 events, 8 variables, 32 routes | 388 | 1,736 |
| 64 States, 64 events, 32 variables, 128 routes | 1,252 | 1,736 |
| 32 distinct tiny definitions | 3,456 | 55,552 |

These totals include definition headers and decoded tables only. Serialized
logic, operands, instances, routing, world transactions, art and presentation are
additional. They are not a claim that 32 fully equipped enemies fit this Scene.

Verification includes malformed-input parity, exact/short/unaligned capacity,
alias refusal, retained table lifetime, random-timer backing, shared independent
state, actual dungeon inspection/preparation and ARM stack limits. Temporary
planning controls no longer survive unrelated deeper preparation calls. One
pre-existing startup test ceiling was corrected: committed headers already
produce a 176-byte StartOutput frame and 1,096-byte caller chain. This refactor
does not increase that frame. Other existing stack ceilings remain unchanged;
new compact definition sizing/validation paths are included explicitly. The
installed compact validation path measures 3,436 bytes including context/library
allowances, leaving 2,708 bytes in the 6,144-byte Runtime stack. This is a named
path bound, not a whole-program stack proof.

Debug links at RAM 759,584 / 786,432 (26,848 bytes free), ROM 1,104,200 and SRAM4
15,480 / 16,384. Static RAM rises by 80 bytes; Scene savings are within the
already reserved arena. No linker, clock, power policy or diagnostic buffer was
changed. TraceX remains present. Launch receipt compatibility is 8; old native
budgets must be revalidated/reinstalled, never reinterpreted.

Reproduction artifacts: `build/authored_dungeon/memory_breakdown.json`,
`current_device_preparation.json`, and `definition_scaling.json`. Egg unchanged:
102,448 bytes, SHA-256
`a8862e50a6f831d9617d3ac658d32ccbffb81a3b1bd3878952c0cdfbc271a107`.
Debug ELF SHA-256:
`d70523a2864d57532e613dfb217d17ccf30ec1fc9ef736189593696862a3ae82`.
The build still includes the pre-existing whitespace-only `main.c` edit, outside
this change. The previously recorded isolated effect-media simulation failure
is not resolved here. Public device export is not enabled by these measurements.

## Historical baseline (2026-11-02)

### Finding

The current Scene needs **65,920 bytes** in a 65,536-byte reservation. That is
not 64 KiB of game rules. Map caching, graphics, fixed-capacity transaction
workspaces and decoded definitions dominate. Saving the 384-byte excess would
leave essentially no content headroom and is not the intended resolution.

Both rooms have the same measured layout. The ordinary machine has two States,
15 events and 14 routes; three shared behavior definitions serve four instances.
There are eight world entities, ten world values, three menu pages and seven menu
entries. These counts are small compared with the fixed capacities reserved.

## Method and limits

`tools/authoring/tests/audit_current_dungeon_memory.py` instruments a temporary
copy of `native_current_dungeon_prepare.c`. It runs the existing full native
inspection and the actual ARM production preparation code in Unicorn. It reads
the planner offsets and ARM `sizeof` values before initialization. A test-only
128 KiB arena allows the complete layout to be measured; the unchanged 64 KiB
profile is separately tested and correctly refuses it at terrain admission.

These are admitted reservations, not measured peak active data or physical
hardware high-water marks. No flash, target execution or power/timing claim is
made. Host pointer sizes give a different total (69,856 bytes); use the ARM
65,920-byte result for this device. Shared immutable data, transaction copies,
cache loans and asynchronous ownership cannot be discarded simply because two
regions appear to hold similar information.

Reproduce with the existing GCC/ARM toolchains and Unicorn dependency:

```powershell
Set-Location C:\Peepshow\PeepOS
$env:PATH = 'C:\msys64\ucrt64\bin;' + $env:PATH
$env:PYTHONPATH = 'tools/authoring;tools/authoring/tests'
python tools/authoring/tests/audit_current_dungeon_memory.py
```

Outputs: `build/authored_dungeon/memory_breakdown.json` and
`build/authored_dungeon/memory_audit_test.log`. The JSON includes each measured
expression and the temporary harness hash. The test includes expected capacity
refusal; a passing test does not mean the egg is ready to install.

## Complete Scene reservation

These non-overlapping rows sum to exactly 65,920 bytes. Alignment gaps are
included in the identified rows.

| Allocation | Bytes | Interpretation |
|---|---:|---|
| Retained package sections and map prefix | 10,394 | Packed graph, objects, strings, asset/animation metadata and bindings |
| Decoded world operands/metadata and alignment | 1,026 | Runtime forms alongside retained source |
| Map viewport cache and background bitmap | 24,404 | Largest allocation; detailed below |
| World positions, properties and write journal | 544 | Eight entities, ten values, twenty write slots |
| Resolved text and alignment | 32 | One quantity-text entry, two tiny banks |
| Actor graphics allowance | 7,712 | Measured allowance for 33 frame entries |
| Pause lifecycle workspace | 8,728 | Mostly full candidate and staging banks |
| Menu controller/component | 1,136 | Fixed-capacity navigation and controller state |
| Shared definitions, instance data and scratch | 8,940 | Includes decoded definitions and local operands |
| Instance controls | 420 | Runtime coordination |
| Routing preparation scratch | 794 | Reserved gap remains in final layout |
| Actor/query bindings and terrain residency | 1,790 | Includes four resident collision blocks and read jobs |
| **Total** | **65,920** | **384 beyond current capacity** |

The retained graph itself is 4,936 bytes, and includes more than just ordinary
State transitions. It must not be described as the total runtime logic cost.

### Map cache: 24,404 bytes

`PS_MapStorage_Plan` in `Core/Src/ps_map_storage.c` reserves:

- 3,024 bytes for the composed background bitmap.
- 53 tile slots at 340 bytes each: 256 payload bytes, 60 cache-control bytes,
  and 24 bytes for two viewport references/ID sets. Total: 18,020 bytes.
- Eight map-block slots at 420 bytes each: 256 payload bytes, 108 cache-control
  bytes and two 28-byte viewport references. Total: 3,360 bytes.

There are two viewport reference sets but **one shared tile/block payload pool**.
`ViewportInputs` in `ps_scene_memory_plan.c` bounds capacity for two coexisting
viewports, capped by the map catalog. In this fixture it reserves all 53 tiles.
This is a conservative admission policy, not evidence that every viewport needs
53 distinct tiles simultaneously. Nor is it permission to halve the cache:
replacing a displayed viewport must remain safe while old readers hold loans.

Planner-only sensitivity: eight extra tile slots add 2,720 bytes; four extra
map-block slots add 1,680 bytes. Halving tile slots to 26 yields 15,224 bytes,
but that configuration has **not** been admitted or tested for this game. It is
a cost illustration, not a proposed working reduction.

### Pause/menu: 9,864 bytes

The 8,728-byte lifecycle allocation contains a 3,016-byte presentation candidate
and a 5,520-byte presentation staging workspace: 8,536 bytes between them.
The remaining 192 bytes cover the modal coordinator, scope state and bindings.
The separate component/controller allocation is 1,136 bytes.

These are fixed-size structures, not storage proportional to seven menu entries.
The navigation model has capacities of 32 pages, 256 entries, 16 drafts and depth
eight. Adding a menu entry within those bounds does not allocate another complete
workspace. Metadata, item graphics and text can still increase elsewhere.

The copies implement safe candidate preparation and rollback. Any reduction must
preserve confirm/cancel, interruption, shell nesting, owner receipts and recovery.

### Shared behavior storage: 8,940 bytes

`RegionBytes` in `ps_instance_metadata.c` reserves a full 1,736-byte
`ps_sm_definition_t` for each distinct behavior. Three definitions cost 5,208
bytes. This definition contains maximum-capacity arrays even for small machines;
packed route/flow data remain borrowed rather than expanded into full route arrays.

One shared `ps_mi_workspace_t` costs another 2,096 bytes. These two categories
account for 7,304 of the 8,940 bytes. The remaining 1,636 bytes contain instance
records, bindings, queues, queries, outputs and decoded behavior-local operands.

Reusing a Patrol does **not** allocate another 1,736-byte definition or another
2,096-byte scratch workspace. Per-instance records include an 8-byte State,
8-byte descriptor, 20-byte access context, 32-byte receiver and 20-byte journal
slot. Those 88 bytes are only a subtotal: local properties, outputs, collision
bindings, event-chain bounds, presentation and wire metadata also contribute.

## Whole-device budget

The existing Debug build reports 759,504 / 786,432 bytes in its main RAM linker
region: 26,928 bytes unallocated. Thread stacks and pool reservations already
occupy that region. SRAM4 has a separate 15,480 / 16,384 allocation; it is not
interchangeable spare Scene memory.

Selected ARM ELF symbols, separate from the internal Scene partition above:

| Allocation | Bytes |
|---|---:|
| TraceX buffer | 131,072 |
| Package/Scene workspace including control | 65,560 |
| Display candidate storage | 65,536 |
| Machine host | 48,256 |
| Audio source windows | 40,960 |
| ThreadX byte pool | 34,816 |
| Field-journal export buffer | 32,768 |
| Display candidate workspaces | 28,016 |
| Scene runtime slots | 26,864 |
| USB byte pool | 26,624 |
| Map development/launch control | 24,144 |
| Joystick capture buffer | 16,384 |
| Package validation Scene | 13,432 |
| Candidate Scene | 13,432 |

This table is selective, not a second full-RAM sum. Some symbols contain working
state for several phases; names alone do not establish that they can be removed
or safely overlapped. In particular, Display candidate storage is active output
scratch and must not be mistaken for a redundant unused Scene copy.

The target profile's `resident_prefix_bytes` currently controls **both** the
package/Scene arena and the separate Display candidate storage, via
`PS_TARGET_PROFILE_PACKAGE_RESIDENT_BYTES`. Static assertions enforce that size
in both places. Increasing it by 32 KiB therefore adds 64 KiB of static RAM,
already more than the reported free main RAM. These budgets need independent
ownership and sizing before increasing Scene capacity.

TraceX, field-journal export and joystick capture alone reserve 180,224 bytes
(176 KiB). This identifies substantial diagnostic capacity to investigate for a
lean build, not 176 KiB proven reclaimable today. Preserve a diagnostic profile
for qualification and measure which buffers are actually omitted in a lean one.

## Direction for real-game headroom

1. Separate Scene and Display capacity contracts. Keep deterministic allocation,
   explicit ownership and whole-image RAM checks. Do not enlarge both through
   the existing shared constant.
2. Make decoded behavior definitions scale with authored counts, or retain
   compact immutable views where safe. A small new behavior should not pay for
   every supported variable/event/route slot. Preserve source compatibility and
   bounded runtime lookup.
3. Right-size pause transaction storage to admitted Scene requirements. Review
   explicitly owned reusable scratch across non-overlapping lifetimes; do not
   silently overlap candidate, live or asynchronous owner data.
4. Improve viewport admission using proven current/replacement requirements.
   Preserve warm-cache behavior and the immediate-display latency work. Avoid
   trading memory savings for the eviction stalls already fixed on hardware.
5. Define debug and lean memory profiles with measured diagnostic costs and
   deliberate allocation to game data. Leave stack and recovery margins.
6. Add public-authoring scaling fixtures: more instances of the same behavior,
   more distinct behaviors, larger ordinary response graphs, inventory entries,
   unique art and map dimensions. Report marginal bytes and remaining capacity
   per category in export diagnostics. Do not promise an actor/game-size limit
   from this single fixture or the record-size subtotals above.

The first implementation milestone should establish independent budgets and
content-scaled definition costs, then repeat this audit and scaling cases. Do not
declare success merely because the current dungeon fits. Pause/cache changes and
lean-profile reclamation need their own ownership and lifecycle qualification.

## Artifact provenance

- Source: `aacf2ec`; audit tooling added after that commit.
- Egg: 102,448 bytes, SHA-256
  `a8862e50a6f831d9617d3ac658d32ccbffb81a3b1bd3878952c0cdfbc271a107`.
- Existing Debug ELF SHA-256:
  `32eac1295ac02feebebed5befa7292e50078589692f58c7c647dd858139b8ca4`.
- That ELF was built with the preceding camera/interaction changes and a
  pre-existing whitespace-only `main.c` change. It is not asserted to be a
  pristine-HEAD build. This audit did not rebuild or flash it.

See [current hardware qualification status](Dungeon_Pause_Menu_Hardware_Test.md).
