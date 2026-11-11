# Scene Machine Capacity: API 59

Implemented 2026-09-25 after route compaction at `bde7f7e`.
This expands the existing development-restricted machine model, not its semantics.

## Studio Contract

Discover service API 59 and `hw6_machines_resident_v1` profile revision 2 through
`service.hello.scene_machines.export_profile` or
`service.hello.package_export.machine_profile`. Per-scene discovery and
whole-project `export_ready` / `build_issues` remain authoritative.

| Capacity per scene | API 58 | API 59 |
| --- | ---: | ---: |
| Machines | 4 | 8 |
| Total states across machines | 8 | 64 |
| Total routes across machines | 16 | 128 |
| Objects | 64 | 64 |

These are independent ceilings, not a promise that every maximum-sized graph fits
all package, visual or execution budgets simultaneously. There is still exactly
one exported machine scene. Legacy non-machine scene export remains at eight
states. No schema migration, new command or wire-format version is needed.
Packages exceeding the old bounds require this updated firmware; the unchanged
pet package remains byte-identical and needs no reinstall.

Unchanged limits include 32 combined variables, eight timers, 32 native events,
16 authored named events, eight guards/outcomes/actions per list, 32 presentation
effects, 32 queued events, 64 events per settled chain, eight SFX cues per chain,
256 conservative selector choices and the 65,536-byte resident package ceiling.
Writer ownership, deterministic ordering, rollback, random sampling, timer
lifetimes and selector phase behavior are unchanged. Calendar integration,
machine scene replacement, authored shell exits and shipping remain unsupported.

`maximum_lowered_bindings=1056` is a private host-preview projection bound:
32 authored input/timer bindings plus 128 routes times eight outcomes. These
synthetic handlers do not become firmware timers or events and must not be
presented as additional authorable timer capacity. Real binding checks remain.

GUI can expand its existing workspace using the advertised counts; it needs no
frontend interpreter, encoder, migration or new pet fixture. Prefer developing
the existing readable pet rather than asking for manual maximum-size sequences.

## Resource Measurements

HW6 Debug ARM ELF measurements, not desktop `sizeof`. Nested rows are not additive.

| Allocation | Compacted API 58 | API 59 | Increase |
| --- | ---: | ---: | ---: |
| Machine definition | 928 B | 1,384 B | 456 B |
| Decoded machine scene | 1,576 B | 2,032 B | 456 B |
| Machine bank | 824 B | 840 B | 16 B |
| Machine stage | 848 B | 864 B | 16 B |
| Dispatch workspace | 13,728 B | 13,776 B | 48 B |
| Complete static machine host | 18,864 B | 19,384 B | 520 B |
| Linked ordinary RAM | 704,944 B | 705,464 B | 520 B |
| Unallocated ordinary RAM | 81,488 B | 80,968 B | -520 B |
| ROM | 655,480 B | 655,504 B | 24 B |
| SRAM4 | 15,480 B | 15,480 B | 0 B |

The legacy scene descriptor remains 13,432 bytes. TraceX allocation, linker,
thread stacks, clocks, owner topology and sleep policy are unchanged. Linker
headroom does not measure ThreadX pool availability or stack high-water.

ARM `-Os` individual frames: Stage 112 B, Validate 152 B (was 144), Decode 88 B.
The packed-route helpers remain at most 24 B each. These are not whole-call-chain
or measured hardware stack maxima. Eight-bit cycle masks, 64-bit state membership
and route sentinel compatibility are checked at compile time.

## Work Bounds And Evidence

Verification: 260 targeted authoring, public-export, native execution, object,
selector-command and package regression tests pass. Full HW6 Debug build and
`git diff --check` pass. This is not a whole-repository test-suite claim.
Four older `test_machine_selectors.SelectorTests` cases fail before execution:
`build_pet_selector_fixture.source()` combines its older object bounds with the
live Studio artwork, which now has different frame dimensions. The same errors
were reproduced with the committed pre-change backend modules. That fixture
repair is not included; pinned current-pet package/native checks pass. Two stale
pet-test expectations (export disabled and a 32-binding projection cap) were
updated to the current advertised contract.

Route selection still scans in authored order, now at most 128 records per event.
At most 64 events are consumed/reserved per settled chain: up to 8,192 route
header visits in the pessimistic scan bound, with existing bounded guard/outcome/
action work. Larger graphs can therefore take longer despite low extra RAM.
There is no claim that worst-case latency is unchanged. Profile real expanded
pet interactions before adding route indices or widening transaction limits.

Automated coverage includes a public-exportable eight-machine/64-state/128-route
graph, host/native addressed-chain agreement through machine seven and state 63,
pause/resume, reset, timer advancement, and rejection of 9/65/129 counts and a
cycle through machine seven. Many weighted routes exceed the old private
32-binding preview limit. The native core also exercises every route at maximum
list sizes, unaligned bytes, all weighted outcomes, remainders and rollback.
That deliberately oversized core-only payload does not bypass package admission.

Existing pet export remains 16,816 bytes, SHA-256
`5bd84e4dfc2fd4b0fe419253e26d50404845c0306ad57b85cb90c58ca15b7e86`.
Expanded-capacity hardware validation is pending and is advertised separately;
the earlier four-machine pet evidence is not evidence for maximum-size latency
or power. No debugger attachment or new PPK2 measurement is part of this change.
