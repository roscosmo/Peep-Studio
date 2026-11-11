# API 78: Machine and Timer Capacity

This completes the capacity increment following [[Studio_Machine_Capacities_API77]].
It changes general limits, not pet-specific behavior. Studio must discover the
limits rather than maintain its own copies. Export profile revision is 14.

| Per-scene capacity | API 77 | API 78 |
| --- | ---: | ---: |
| Machines / simultaneously active machine states | 8 | 16 |
| Combined relative and calendar timer bindings | 8 | 16 |
| Named events | 64 | 64 |
| Combined named/input/timer events | 96 | 96 |
| Input bindings | 32 | 32 |
| Callable flowcharts / total nodes | 32 / 128 | 32 / 128 |

States remain 64 total, routes 128, variables 32, effects 32, objects 64 and
package scenes 8. Timer kinds share one budget: eight relative plus eight calendar
bindings fit; sixteen of each do not. Event maxima also share the 96-event budget.
Legacy non-machine scene limits are unchanged.

Scene ownership, addressed delivery, Retain State, shell pause/resume, periodic
phase, calendar coalescing and writer exclusivity are unchanged. No new heap,
polling, thread, peripheral, clock or power policy is introduced. The renderer's
active-state list now accommodates all sixteen machines.

## Wire Compatibility

SMG1 timer flags are already encoded per binding. Native periodic-definition and
pending masks are now 16-bit; the SMG1 revisions and bytes do not change.

MPR1 revision 11 is selected only when retention includes machine indices 8..15.
It uses revision 10's complete layout, including its four-byte clip/time footer
even when clip count is zero. Footer offsets from the end are:

| Offset | Value |
| --- | --- |
| -12 | Clip count |
| -11 | Local-time predicate flag |
| -10 | High eight retention bits; must be nonzero in revision 11 |
| -9 | Reserved zero |
| -8..-5 | Calendar count and time-reconciliation binding |
| -4 | Transient-effect count |
| -3 | Low eight retention bits |
| -2..-1 | Scene activation binding |

Revision 10 still requires both reserved bytes to be zero. Revision 11 retains
all clip, calendar, time and activation checks, and rejects retention bits beyond
the machine count. Revision 1..10 readers remain supported. Existing projects
without high retention bits retain their former revision selection and bytes.
Older firmware rejects revision 11 or expanded counts; use matching capabilities.

## Resource Cost

Debug link: RAM 776,120 bytes, up 2,488 from API 77; 10,312 bytes remain unallocated
in the 786,432-byte region. SRAM4 remains 15,480 bytes (904 unallocated). ROM is
716,568 bytes. These figures include existing diagnostic buffers; they are not
runtime stack high-water measurements or an unrestricted future RAM allowance.

ARM logic definition is 1,728 bytes (was 1,496); live bank is 1,032 (was 856).
Larger banks, scene definitions, retention records and calendar storage account
for the linked growth. Routes and flowcharts still borrow immutable package bytes.

The Cortex-M33 `-Os` stack check retains its 256-byte per-function limit. Dependency
checking separates scratch storage from scanning: frames are 200 bytes for scratch,
96 for traversal and 112 for route inspection, called below the 160-byte validator.
Their nested cost is at least 568 bytes plus called decoding helpers and callers;
splitting frames does not remove that cumulative cost. Timer settlement is 184 bytes.
Full owner-stack high-water and worst-case validation latency still require hardware.

## Verification

Native/source tests cover sixteen-machine addressed execution, restoration of high
retention bits, fresh reset, sixteen periodic flags, high-index cancellation and
restart, paused relative time, sixteen calendar deliveries after pause, combined
capacity rejection, public export/parser agreement and older artifact byte identity.
The firmware builds. Expanded maximum-load hardware behavior is not yet claimed.

The canonical pet source and embedded egg are unchanged. Next pet work remains
three independently displayed poop instances and Clean removing one, followed by
care-mistake accumulation using these general facilities.
