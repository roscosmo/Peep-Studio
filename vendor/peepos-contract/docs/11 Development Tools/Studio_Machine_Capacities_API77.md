# API 77: Event and Flowchart Capacity

Machine/timer limits and RAM figures below are historical; API 78 expands them:
[[Studio_Machine_Capacities_API78]].

This expands the general model, not pet-specific logic. Discover limits rather
than duplicating fixed numbers in Studio.

| Capacity | Previous | API 77 |
| --- | ---: | ---: |
| Authored named events | 16 | 64 |
| Combined named/input/timer events | 32 | 96 |
| Callable flowcharts | 8 | 32 |
| Input bindings | 32 | 32 |

`scene_machines.maximum_events` retains its named-event meaning; new fields
`maximum_total_events` and `maximum_inputs` expose the other boundaries.
Export profile revision 13 keeps `maximum_events` as the combined device count,
and adds `maximum_named_events` and `maximum_inputs`. Individual maxima need not
fit together: 64 names plus 32 inputs plus any timers exceeds 96.

Machines remain 8, combined timers 8, states 64, routes 128, variables 32,
effects 32 and objects 64. Flowcharts share 128 total nodes. Queue depth stays
32, event chains 64 and flow work 4096. Machine/timer expansion follows later.
No polling, peripheral, scheduling or power-policy changes are introduced.

## Representation

SMG1/MPR1 layouts and version selection are unchanged; byte-sized IDs/counts
already fit. Old firmware rejects expanded content through its capacity checks.
Use matching device capabilities. Existing smaller projects retain their bytes.

Cycle validation uses three-word event sets per machine and one machine's
scratch set, conservatively including all routes/branches. Validation rescans
are bounded by machine, route and pass limits, not run per animation frame.
Flows remain packed borrowed bytes. Input storage no longer scales with events.

Debug RAM rises 128 bytes to 773,632, leaving 12,800 bytes unallocated. SRAM4
stays 15,480 bytes. ARM logic definition grows 1,432 to 1,496 bytes; the two host
scene definitions account for the static increase. Live logic bank stays 856.

ARM stack checks report 224 bytes for dependency checking and 160 for its
validation caller. These are per-function frames, not whole-call-chain usage.
Keeping the checker out of line avoids merging its scratch into the caller;
it does not eliminate nested stack cost.

## Verification

Coverage includes IDs 31/32, 63/64 and 95, high-ID cycles, the 32nd flowchart,
64 named events plus inputs/timers, native decode/execution, preview and public
export/reload. Node/work bounds and old artifact byte identity remain tested.
Expanded hardware behavior and worst-case validation duration remain unmeasured.
The canonical pet and its installed egg are unchanged.
