# Peep Studio Agent Rules

Read [NEW_AGENT_ALIGNMENT.md](NEW_AGENT_ALIGNMENT.md) before planning or changing
Studio. It records agreed editor ownership, visual semantics and working rules.

Incomplete/non-executable work is normal authoring state: preserve and save it.
Never invent wiring, Entry selections or execution order to satisfy validation.
Report unfinished work at build/export; never silently omit it or export stale logic.

Peep Studio is a client of the PeepOS firmware repository.

- PeepOS is authoritative for egg format, package schema, target capabilities,
  executable authoring semantics, and the runtime contract.
- Studio owns editor interaction and presentation. Diagram positions, connection
  bends and visual detail levels are editor metadata, not hardware capabilities.
  A missing persistence hook is not a hardware restriction; see the alignment
  document before proposing backend work for editor-only features.
- Studio must not introduce a runtime or package capability that PeepOS does not
  already expose. This does not restrict Studio-only editing interactions.
- Studio may provide abstractions or convenience tools that compose existing
  PeepOS capabilities. For example, one UI tool may author an oval by
  combining existing circle and line primitives when that remains within the
  published contract.
- When a new runtime or package capability is required, define and implement it in PeepOS first,
  update its authoritative documentation/schema/tooling, and only then add
  Studio support.
- Do not bypass capability validation, hardcode unsupported package fields, or
  make the GUI the source of runtime semantics.

The shared firmware repository is selected with `PEEPSHOW_FIRMWARE_ROOT`.
When the two repositories are sibling directories, Studio defaults to the
nearby `PeepOS` directory.
