# PeepOS game-design API pack

This archive is a read-only mechanics reference for a game-design agent. It is
generated from one pinned PeepOS commit and does not grant access to the PeepOS
checkout, Peep Studio, private qualification hooks or hidden runtime plumbing.

Start with `service-hello.json`, `mechanic-index.json` and
`CAPABILITY_REVIEW_TEMPLATE.md`. Use the documents and schemas linked by the
mechanic index when a design needs exact semantics.

## Truth order

For every proposed mechanic, interpret support in this order:

1. `service-hello.json` from the exact packaged revision;
2. target-scoped discovery under `target_authoring` and `target_profiles`;
3. current versioned contracts and public schemas;
4. strict preview and package-build diagnostics;
5. dated hardware evidence.

Plans, historical handoffs and example logic are not capability grants. Host
preview support alone does not make a mechanic shippable. A mechanic is ready
for the launch game only when its required author/save, strict-preview,
package-build and installed-runtime paths are all supported for the selected
target. Physical hardware qualification remains a separate statement.

## Expected design output

Describe game rules in player-facing terms first, then map them to public
PeepOS primitives. For each mechanic record:

- authored trigger, conditions, diagram-order actions and terminal outcome;
- required objects, variables, events, timers, groups and reusable definitions;
- author/save, strict-preview, build, installed-device and hardware status;
- exact source paths or discovery fields supporting the conclusion;
- any missing capability, without generated relays or scratch properties that
  merely hide the gap.

Use `CAPABILITY_REVIEW_TEMPLATE.md` for the result. If the evidence conflicts,
mark the mechanic `uncertain` and identify the conflict rather than choosing the
more convenient interpretation.

## Included examples

The canonical pet and dungeon entries are logic-only references. Their JSON
shows public construction, States, responses, timers, maps and object bindings;
binary artwork and audio are intentionally omitted. The examples therefore are
not runnable projects inside this archive.

## Generated files

- `metadata.json`: source repository, full commit, versions and per-file hashes.
- `service-hello.json`: actual public discovery from that source revision.
- `mechanic-index.json`: topic routing into discovery, contracts and schemas.
- `START_HERE.md`: generated alias of this file for chat uploads.

Contract changes originate in PeepOS and require a newly generated pinned pack.
Do not edit the extracted snapshot as a substitute for an OS change.
