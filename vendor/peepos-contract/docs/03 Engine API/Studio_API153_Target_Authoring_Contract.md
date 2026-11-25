# API153 target-scoped authoring contract

Status: implemented host-service contract; browser-worker qualification must use
the matching API153 artifact. This increment changes public authoring discovery
and validation. It does not add firmware gameplay semantics.

API154 supersedes only the visual-object package minimum below: map Scenes may
contain zero visual objects. All other target-scoped policy remains current.

## Purpose

Peep Studio must not offer a semantic for an HW6 project merely because the host
preview can execute it. API153 makes the selected target an explicit authoring
boundary and separates five claims:

1. the source may be newly authored and saved;
2. strict preview can execute it;
3. package compilation supports it;
4. the installed runtime executes it;
5. physical hardware evidence exists for the stated subset.

The authoritative machine-readable registry is
`service.hello.target_authoring`. Loaded project and Scene results also expose
the same target contract and an authored-path `target_issues` array.

## Target policy

For `hw6_fw0_development`, Studio shall show a normal palette entry only when
its selected context reports all of:

- `author_save: true`;
- `strict_preview: true`;
- `build_supported: true`;
- `installed_runtime: true`.

`hardware_qualification` is independent. A pending hardware result does not
change whether the API path exists, but Studio must not describe it as physically
qualified.

An incomplete use of a supported semantic remains editable and saveable.
`execution_issues` blocks strict Run, while `build_issues` blocks Build. Package
requirements such as all Scenes being map-bound or containing a visual object
are readiness constraints, not reasons to fabricate author content.

## Unsupported compatibility source

Old projects may contain host-only semantics. API153 preserves those projects:

- load and explicit Save do not rewrite them;
- `target_issues` reports the exact authored path and feature;
- strict Run fails with `PREVIEW_TARGET_UNSUPPORTED` before execution;
- unrelated edits, Remove/Migrate operations, undo and redo remain available;
- `project.apply_commands` rejects a new or modified unsupported occurrence with
  `TARGET_AUTHORING_UNSUPPORTED` and leaves the revision/document unchanged.

The guard compares stable authored identities and semantic fingerprints. It is
therefore not a generic build-readiness check: adding an unfinished supported
map, State, object or connection remains a normal incremental edit.

## Current compatibility-only contexts

The API153 HW6 palette excludes:

- machine-State and local-time conditions inside ordinary response graphs;
- inventory comparison predicates;
- runtime camera follow/look-at actions;
- world/layer/group visibility configuration and actions;
- explicit legacy execution scopes;
- list-row inventory quantity text.

Legacy fixed-reference flowcharts and installed shared behaviors remain separate,
supported contexts. Actor-output responses are also supported through an explicit
build projection into owned ordinary event routes; their source identity is not a
firmware record. Typed callable flows are build-supported through bounded
expansion into terminal response programs; project links are materialized before
that expansion. Their source definitions and links are not firmware records, and
every expanded action and condition must still be supported in the destination
response context.

## Source-level reuse

The registry no longer relies on one ambiguous `export` Boolean:

| Facility | `runtime_encoded` | `build_projection` | `build_supported` |
| --- | ---: | --- | ---: |
| Actor template link | false | materialize resolved actor before encoding | true |
| Project behavior link | false | materialize referenced behavior before encoding | true |
| Project typed-flow link | false | materialize link, then expand bounded calls | true |

The link relationship is not a firmware object. Build support describes the
resolved authored result, subject to the support of every contained component.

## Package-wide requirements

`service.hello.target_authoring.package_requirements` advertises the current map
profile restrictions explicitly:

- development packages only;
- every Scene in a map package must be map-bound;
- each installed map Scene currently needs at least one visual object;
- Menu components are present in all Scenes or no Scenes;
- installed inventory requires a V2 Menu in every Scene;
- exact installed admission remains required.

Studio may offer explicit convenience workflows, but PeepOS does not silently
create a Player, visual anchor, Menu, machine or handler to satisfy these rules.

## Corrected capability claims

Map profile revision 9 distinguishes inventory pickups and graphical quantity
text from unsupported inventory predicates/list-row quantity text. It names
directional targeting, coordinated presentation, Animated Move and projectiles,
and records the existing reference-fixture hardware evidence. Individual
capability fields remain the finer-grained authority.

Source-level capability dictionaries retain legacy `runtime`/`export` fields for
compatibility, while adding `runtime_encoded`, `build_projection` and
`build_supported`. New Studio code should use the explicit fields and the
target-scoped registry.

## Public error and result fields

- Discovery: `service.hello.target_authoring`
- Loaded/edited project: `target_issues`
- Validation: `project.validate.target_issues`
- New unsupported edit: `TARGET_AUTHORING_UNSUPPORTED`
- Strict Run of compatibility source: `PREVIEW_TARGET_UNSUPPORTED`

All errors retain normal revision checks and atomic transaction behavior.

## Compatibility and non-goals

- Existing supported project source and package bytes are unchanged by this
  discovery/validation increment.
- Existing unsupported source remains readable and saveable; it is not silently
  migrated or deleted.
- This contract does not implement Draft Run, inventory predicates, runtime
  camera actions or visibility actions. Typed flow source identity is not
  installed; the bounded expanded response program is installed instead.
- Browser transport and virtual files remain separate from public authoring
  commands. Studio must consume a worker that reports API153; updating contracts
  alone is insufficient.

## Acceptance

The release gate is:

1. discovery reports independent support dimensions and package requirements;
2. a public transaction introducing a machine-State condition in an ordinary
   response is rejected atomically with an authored path;
3. a compatibility project containing that source loads and saves unchanged;
4. strict Run reports `PREVIEW_TARGET_UNSUPPORTED`;
5. Remove, undo, redo and save/reopen preserve the intended source;
6. supported pet, dungeon and map workflows retain their previous package bytes;
7. the actual browser worker reports API153 and repeats the transaction and
   compatibility-source acceptance workflow.
