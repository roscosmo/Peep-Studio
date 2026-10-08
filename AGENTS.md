# Peep Studio Agent Rules

Peep Studio is a client of the PeepOS firmware repository.

- PeepOS is authoritative for egg format, package schema, target capabilities,
  authoring semantics, and the runtime contract.
- Studio must not introduce a capability that PeepOS does not already expose.
- Studio may provide abstractions or convenience tools that compose existing
  PeepOS capabilities. For example, one UI tool may author an oval by
  combining existing circle and line primitives when that remains within the
  published contract.
- When a new capability is required, define and implement it in PeepOS first,
  update its authoritative documentation/schema/tooling, and only then add
  Studio support.
- Do not bypass capability validation, hardcode unsupported package fields, or
  make the GUI the source of runtime semantics.

The shared firmware repository is selected with `PEEPSHOW_FIRMWARE_ROOT`.
When the two repositories are sibling directories, Studio defaults to the
nearby `PeepOS` directory.
