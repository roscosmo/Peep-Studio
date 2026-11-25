# API157 received values and callable writable bindings

API157 completes the public authoring, preview and admitted HW6 package path for
received-value comparisons/forwarding and callable visual/Facing bindings under
`terminal_order_v1`. Saved projects retain the authored calls and bindings; the
compiler expands them privately without relay handlers or scratch properties.

## Received values

An `input.compare` response node compares the current typed input argument with
one static operand. Exactly one side must be
`{"received_argument_ref":"Amount"}`. The other side may be a literal, variable,
reusable-behavior Self property or ordinary world reference. Signed `int32`
supports `eq`, `ne`, `lt`, `le`, `gt` and `ge`; Boolean supports `eq` and `ne`.
True and false edges remain normal authored response continuations.

Callable `int32` and `boolean` parameters may receive the current argument:

```json
"arguments": {
  "incoming": {"received_argument_ref":"Amount"}
}
```

The helper may use that parameter in `input.compare` and may forward it to an
`input.apply` node. `input.apply` still requires a separately supplied writable
variable or reusable-behavior property binding. The receiving declaration fixes
the argument name and type; a call cannot rename an undeclared payload or change
its type. Dynamic construction/forwarding of a new outgoing event payload remains
unsupported. Use an explicit literal send or retain the value in an owned authoring
property when that is the intended game model.

Checks and writes execute in diagram order inside the existing root transaction.
A later failure rolls back the comparison path, writes, queued recipients and
terminal State change together. RSP1 revision 11 carries the typed comparison;
RSP1 revision 12 additionally makes `input.apply` writes to bounded variables
saturate to their declared minimum and maximum. Bounds are the variable invariant;
Studio should not ask the author to repeat them or expose a routine Clamp option.
Literal assignments outside a declaration remain authoring errors, while runtime
received values are safely bounded. Older package revisions retain their existing
strict out-of-range behavior.

## Writable visual and Facing bindings

Callable declarations add two reference types:

- `visual`, with `access: "write"`, binds an ordinary Scene object or a reusable
  behavior's `Self`/named visual binding. It may be used by
  `object.play_effect`, `object.play_clip` and `object.cancel_clip`.
- `facing`, with read or write access, binds an ordinary named Facing world
  reference or a reusable behavior's named Facing property. A generic callable
  operation uses `"facing_ref":{"parameter_ref":"direction"}`; expansion emits
  the correct ordinary `reference_ref` or behavior-local `property_ref`.

The caller does not gain authority by passing a reference. Ordinary calls require
the calling machine's existing effect/visual ownership and Facing writer. Shared
calls require a writable `semantic: "facing"` Self property, and every concrete
instance must resolve its own visual binding during normal instance preparation.
Effects, clips and Facing changes therefore remain instance-isolated.

`visual` is deliberately not a general object-writing capability. Visibility,
position and other object writes continue to use the existing `object` parameter
and exact property ownership. Missing instance visual bindings and foreign/read-only
Facing targets are authored-path execution diagnostics. They can be saved as
unfinished work but block strict Run and package build.

## Public operations and persistence

No new transport or private qualification operation is introduced. Use the
existing `scene.flowcharts.set`, `scene.response.set` and `scene.machines.set`
transactions with normal project revisions. Atomic command batches, undo/redo,
explicit Save and ZIP save/reopen retain the authored definitions and calls.

Discovery is authoritative:

- `service_api_version: 157`
- `execution_semantics.contracts.terminal_order_v1.callable_flows`
- `targeted_inputs.received_comparisons`
- per-Scene `flowcharts.typed_calls` and ordinary/shared response capabilities
- installed response-program revision 11 for received comparisons and revision
  12 for bounded `input.apply` saturation

The published browser worker is qualified with an ordinary received argument,
callable comparison and `input.apply`, an ordinary visual/Facing call, reusable
Enemy Self visual/Facing calls, undo/redo, ZIP save/reopen, preview execution and
byte-identical native/browser egg output.

Physical HW6 qualification on 2026-11-25 used the API157 fixture with Health
declared as 0..3. Repeated A-button damage at Health zero continued to play the
authored flash and left-Facing actions without PKG ERROR, then returned to STOP2.
This qualifies bounded received-variable saturation and its transaction/output
continuation; it is not a blanket qualification of every callable binding.

## Studio presentation

Studio should expose received arguments as typed values available only within the
current receiver response. Callable argument pickers should offer **Received
Amount** only when the call is inside a compatible typed receiver. Visual and
Facing parameters should use typed pickers, not free text, and show the resolved
ownership error at the exact call argument. Do not generate relay events, hidden
variables or duplicate per-instance helper graphs.
