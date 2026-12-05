# Variables workspace — approved 5 December 2026

Replace the hierarchy's variable list with a title-bar Variables workspace.
Use a fitted top-left Add variable control, searchable table and right inspector.
Expose Package and Scene scopes from the pinned public contract; machine write
permissions are references, not a third declaration scope. Keep stable identifiers,
existing typed initial-value validation and package type-conversion safeguards.

Tags are many-to-many, author-defined editor metadata keyed by scope, Scene and
variable ID. Support tag chips, Any/All matching, Untagged, name/tag search, scope
filter and clear filters. Editing tags participates in layout Undo/Redo and explicit
archive Save/reopen, with no runtime command or preview reset. Remove orphan tags
when declarations are deleted. Keep selected-variable details visible while filtering.

Inspector: existing value/type fields, tag assignment/removal, reference locations
and guarded deletion. Reference links navigate to the owning logic; backend reference
validation remains authoritative. Initial values never masquerade as live values.
Filters and selection are workspace view state, not authored gameplay.

Verify with the bundled worker: package and Scene declarations, duplicate IDs across
scopes, tag filters, metadata history/archive roundtrip and native workspace rendering.

## Implemented and verified

The mounted browser test creates package and Scene variables with the same ID,
assigns separate tags, exercises Any/All filtering and name/tag search, restores tags
with Undo/Redo, saves and reopens the actual ZIP, and deletes/undoes a Scene variable
with its tags intact. Light/dark captures are in dist-test/variables/. Production
build passes. Reference detection is an authoring aid; runtime deletion validation
remains authoritative for references not covered by a navigable logic location.
