# Scene Presentation Selectors

API83 / machine profile20 adds scoped-variable comparisons while retaining
read-only ownership and the settled-chain boundary. See
[[Variable_Presentation_Selectors_API83]] and [[Bounded_Presentation_Bindings_Contract]].
Variable-selector threshold/reset and STOP2 bench checks passed on 2026-10-14;
broader hardware qualification is pending. Text/clock bindings remain deferred.

Future explicitly invoked flowchart replacement/refinement is specified in
[[Callable_Flowcharts_Contract]]. That draft does not alter the automatic settled
evaluation or package compatibility of existing selectors described here.

## Contract

A selector is a read-only scene presentation rule, not another behavior machine.
It reads final active states and declared variables after an addressed-event chain settles. It cannot
write states or variables, send events, or start independent polling. Fresh scene
entry also evaluates selectors before first publication.

Rules are ordered: the first matching rule selects one animation or static sprite
frame. Exactly one unconditional fallback is required, last. Predicates support
machine/state membership, typed scoped-variable comparisons and `all`, `any`, `not`.
There are no implicit pet rules.

Each selector exclusively owns one sprite object's visual selection. A machine
may own another property of that object, but cannot also own its visual reference.
Two selectors cannot target the same object. Output dimensions must match the
object. Text and rectangle objects are not selector targets in this increment.

Changing the selected clip starts its first frame at the final transaction time.
Selecting the same clip through a different rule preserves animation phase.
Static selection stops that object's animation. Returning to an earlier clip
restarts it; there is no remembered per-clip playback. Shell pause/resume preserves
the current selection and remaining phase.

Selection, machine state, variables, random state and presentation admission share
the existing atomic chain boundary. Rejection retains the prior committed values
and phase. No intermediate receiver state is displayed. A no-change selection does
not itself request a new display program; existing retained-display logic remains
applicable. Other effects, such as SFX, may still require a handoff.

## Bounds and Encoding

- Up to 8 selectors per scene, 8 ordered rules each.
- Up to 16 postfix predicate tokens per rule; source nesting at most 8 levels.
- `all` and `any` accept 2 through 8 children.
- Selected clips must loop, with at most 12 steps and 4 distinct frames.
- Existing combined display schedule, raster and package bounds still apply.

Independent clip restart origins participate in schedule construction. Combining
several independently phased animated objects may exceed the existing schedule
capacity. That is an admission rejection, not permission to align phases silently.

The internal MPR1 version 2 presentation section uses the formerly reserved u16
at offset 18 for the appended selector byte count. Version 1 remains unchanged
and requires zero there. The extension contains a u8 selector count, then each
selector's u16 object, u8 rule count and zero reserved byte. Each rule contains
u8 token count, zero reserved byte, u16 first/static frame, u16 clip (65535 for
static), followed by three-byte postfix tokens. Token operations are state=1,
not=2, and=3, or=4; state operands are machine/state indices, other operands zero.
Only the final fallback has zero tokens. Decoding rejects malformed structure,
references, ownership, visual bounds and trailing data before execution.

API83 extends the selector section itself: count bit 7 means `selector_tokens_v2`;
the lower seven bits remain a count from 1 through 8. In that format every token
is eight bytes: u8 operation, u8 operand A, u8 operand B, zero u8 reserved,
little-endian i32 literal. Operations 1..4 retain their operands and require zero
literal. Operation 5 compares variable index A with the literal using operator B:
eq=1, ne=2, lt=3, le=4, gt=5, ge=6. Variable indices use the same scene-then-package
order as the machine logic. Boolean variables permit only eq/ne and literals 0/1.
References and types are independently checked by host and native decoders.
State-only selectors retain their original count/three-byte tokens. Old firmware
rejects the marked count; it cannot silently treat a variable selector as a State
selector. Rule headers, fallback, limits, outer MPR version selection and ownership
are unchanged. No new persistent runtime storage is required.

The immutable selector bytes are borrowed from the validated package. Runtime
evaluation is bounded and nonrecursive. Per-object live storage adds a clip index
and phase origin; no heap or new thread is introduced.

## Implementation Status

Private world-selector preparation (2026-10-18) reuses the eight-byte predicate
form with operation 8: operands A/B and reserved byte zero, nonnegative i32
index into the existing typed world-guard table. The explicit world graph is
required; ordinary definitions reject this operation. This is not a public MPR
profile extension or runtime Studio capability. Authoring support and private
compiler/preview parity now exist through API87's authoring-only world discovery;
public map preview, export and installed-map integration remain pending. See
[[World_Property_Authoring_API87]].

`SelectWorld` / `InitWorld` receive synchronous read-only access to the matching
world graph. Dispatch passes its active world journal to `FinalizeWorld` only
after all addressed receivers settle, before journal attachment and waiting
schedule construction. Boolean comparisons remain eq/ne with 0/1; integer
comparisons retain signed int32 values. Missing, mismatched or failed access
rejects preparation, never masquerades as a false predicate or fallback.
Selection changes only unpublished candidate storage. Existing exclusive visual
ownership, unchanged-clip phase preservation and joint world/presentation rollback
remain in force. Init failure clears the unpublished bank. No runtime storage,
thread, heap, peripheral work or polling is added.

Shared source validation, preview, internal encoding and firmware are implemented.
API83 advertises variable comparisons for development export, with hardware
qualification explicitly pending beyond the recorded threshold/reset and STOP2
bench check. The following API56 evidence describes the older
State-only increment, not the current capability flags or memory baseline.
The internal pet fixture was reported working on two HW6 units on 2026-09-24.
API 56 adds dedicated authoring commands and discovery; see
[[Presentation_Selectors_API56_Handoff]]. Capability data keeps runtime/export false
pending the public machine encoder/profile increment. This is not permission
for Studio to bypass its ordinary build issues or create its own encoder.

Automated coverage includes all 12 pet condition combinations through native
composition and real raster/packing, preview/native phase parity, Boolean rules,
static fallback, pause/resume, rejected admission and malformed selector bytes.
Artwork-dependent tests currently require the neighboring Studio pet project and
explicitly skip when it is absent. Native execution does not prove physical
animation, DMA continuity or power consumption.

The Debug build uses 714,848 bytes of RAM (71,584 bytes free), 5,648 bytes more than
the preceding atomic-chain checkpoint; SRAM4 remains 15,480 bytes. Runtime stack
remains 4,096 bytes. The large object-init local bank was replaced by a preflight
cycle array; its ARM compiler-reported frame is 392 bytes. These are build/static
checks, not a measured runtime stack high-water mark.
