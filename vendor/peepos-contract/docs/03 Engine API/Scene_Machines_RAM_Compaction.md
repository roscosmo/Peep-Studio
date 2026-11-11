# Scene Machine Route RAM Compaction

Historical compaction checkpoint. Subsequent capacity expansion and current RAM
figures are in [[Scene_Machines_API59_Capacity_Handoff]]; the API 58 limits and
measurements below describe this checkpoint, not the latest advertised profile.

Implemented 2026-09-25 against baseline `5edb632`. This is a representation-only
optimization before increasing the API 58 limits. No new authoring capabilities,
package version, exported capacities or gameplay behavior are introduced.

## Representation

Previously each decoded route reserved eight guards, eight outcomes and eight
actions per outcome. A route was 624 ARM bytes; sixteen routes reserved 9,984
bytes, even for a transition with no actions. The current pet uses fifteen
routes, fifteen outcomes, ten actions and no guards: its serialized route bodies
are only 380 bytes, within a 442-byte SMG1 logic section.

Decoded package definitions now borrow the immutable SMG1 bytes and retain a
seventeen-entry 32-bit route-offset index. Guards, outcomes and actions are read
into small local values when needed, without expanding a whole route on the stack.
Header and record spans are checked; byte-wise reads support unaligned data.
Outcome traversal is bounded by the existing eight-outcome limit. There is no
full package validation or filesystem/flash-owner transaction on each event.

The bytes already live in the resident package. This does not introduce an extra
copy, dynamic allocation, external-flash mapping or runtime FAT access. The
existing package source lease must remain held until machine retirement, just
as for borrowed object/selector metadata. Decoder output is unpublished and is
cleared on failure. Runtime definitions and borrowed bytes must remain immutable.

The existing native C descriptor path remains available through a caller-owned
immutable route table, rather than an inline array in every definition. This lets
native tests construct numeric graphs and compare them with decoded packages; a
constant C table can also reside in firmware flash. The installed host allocates
no expanded native route table. Both representations use the same execution and
semantic validation code, not separate interpreters.

Transaction banks still point to one shared definition. Mutable state, variables,
timers, queues, PRNG and object staging/rollback are unchanged. No owner, clock,
STOP2, LPBAM or peripheral configuration is changed.

## ARM Measurements

Measured from the pre-change and rebuilt HW6 Debug ELF, not host `sizeof` results.
Nested rows are not additive.

| Allocation | Before | After | Saved |
| --- | ---: | ---: | ---: |
| Machine definition | 10,832 B | 928 B | 9,904 B |
| Decoded machine scene | 11,480 B | 1,576 B | 9,904 B |
| Complete static machine host | 28,768 B | 18,864 B | 9,904 B |
| Linked ordinary RAM | 714,848 B | 704,944 B | 9,904 B |
| Unallocated ordinary RAM (786,432 B region) | 71,584 B | 81,488 B | +9,904 B |
| SRAM4 used | 15,480 B | 15,480 B | 0 B |
| ROM used | 654,352 B | 655,480 B | -1,128 B |

Bank/stage/dispatch workspace sizes remain 824/848/13,728 ARM bytes.
The legacy scene descriptor remains 13,432 bytes. Linker headroom is not a
measurement of thread-stack high-water or ThreadX pool availability.

ARM `-Os` per-function stack reports: Stage 112 bytes, Validate 144 bytes,
Decode 88 bytes; packed access helpers use at most 24 bytes individually.
These are static function frames, not full call-chain high-water measurements.
The regression test caps individual core/decoder frames at 256 bytes.

## State Capacity Separation

- `PS_SM_STATE_MAX=64` remains the core state-ID/ownership ceiling.
- `PS_MACHINE_SCENE_STATE_MAX=8` now independently expresses the current admitted
  machine-scene profile; it no longer borrows the legacy descriptor limit.
- The reusable object bank accepts up to the existing 64-state wire ceiling.
  State override records remain borrowed, not allocated as per-state framebuffers.
- `PS_SCENE_OBJECT_ACTIVE_STATE_MAX=8` separately bounds simultaneous composition;
  the selected-state scratch array has not grown.
- Legacy scene admission stays at eight. Public machine export also stays at
  eight; a nine-state machine scene is explicitly rejected in native tests.

Future capacity work must update source, export, native admission and advertisement
together. Increasing indexed route capacity now adds four bytes per index entry,
plus actual encoded content, rather than 624 bytes per unused maximum-sized route.
This is not permission to increase event-chain or per-list work bounds blindly.

## Verification

The final combined run passed 85 targeted native/host/export tests; this is not
a claim that the entire repository test suite was run.

- Full-capacity native/packed comparison: sixteen routes, eight guards/outcomes/
  actions per list, state ID 63, signed integer extremes and unaligned input.
  512 transactions cover every weighted outcome and remainder, with explicit
  aborts and equal staged results. Invalid indices and packed reserved fields fail.
- Truncated/corrupt wire records, native/preview seeded replay, variables, timers,
  ownership, lifecycle, queue/chain bounds and rollback regressions pass.
- Object tests accept 64 possible states without growing active-state storage;
  machine admission still rejects a structurally valid nine-state definition.
- Public export identity and the existing pet's native installer/all-twelve-
  condition raster checks pass. The 16,816-byte pet egg remains SHA-256
  `5bd84e4dfc2fd4b0fe419253e26d50404845c0306ad57b85cb90c58ca15b7e86`.
- Full Debug firmware build passes. Two existing unused static functions in
  `ps_hw6_owner_state_machines.c` still generate warnings.

Hardware confirmation of this firmware revision is pending. Keep the existing
installed pet; no new egg or authoring changes are necessary. Confirm ordinary
care controls, shell pause/resume, animation and scheduled wake behavior after
flashing. No new latency or current-saving claim follows from these RAM figures.
