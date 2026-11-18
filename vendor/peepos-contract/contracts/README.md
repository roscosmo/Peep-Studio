# PeepOS contract snapshot for Studio

Read this file first and [API143 reusable actor presentation](../docs/03%20Engine%20API/Reusable_Behavior_Presentation.md), then [the API140 combat handoff](../docs/03%20Engine%20API/Combat_API140_GUI_Handoff.md)
and [the current authoring/debugger handoff](../docs/11%20Development%20Tools/Preview_Debugger_API134_GUI_Handoff.md).
The [general backend handoff](../docs/11%20Development%20Tools/Peep_Studio_Current_Backend_Handoff.md)
contains chronological API increments: older unsupported statements are historical,
not overrides of a newer, specifically qualified contract.

For the runnable browser distribution and its separate file transport, read the
[browser backend integration guide](../tools/authoring/browser_runtime/README.md).
The contract snapshot itself still does not contain the runtime binaries.
For API144 explicit, actor-relative and adjacent-facing destinations, read
[the spatial query implementation status](../docs/03%20Engine%20API/Spatial_Query_Plan.md).
It separates connected device execution from pending physical qualification and
from the remaining distance/ranged-query work.
For API143 live authored inversion and explicit preview restart reasons, read
[the live visual editing contract](../docs/11%20Development%20Tools/Live_Visual_Editing_API119.md).

For API150 Animated Move execution and its pending hardware test, read
[the Animated Move contract](../docs/03%20Engine%20API/Animated_Move_Design.md).

PeepOS owns these files. Studio imports a read-only-in-practice reference snapshot
at one full Git commit SHA; edits originate here and are explicitly reimported.
A snapshot is not a permission boundary by itself: Studio agent tools must have no
write access to the OS checkout. Studio's sync must use the remote, never a local OS path.

## Manifest format 1

`contracts/export-manifest.json` has `manifest_version: 1`, `read_first` and an
explicit `files` array of canonical repository-relative paths. No globs, directory
expansion, traversal, absolute paths, symlinks or submodules are allowed. Fetch the
manifest and every file from the same resolved full commit SHA, preserving paths.
The manifest is fetched separately and should also be retained in the snapshot.
`manifest_version` versions distribution syntax only. Existing API, protocol,
source schema and export-profile versions remain authoritative; this creates no
new API version or capability grant.

The set contains API contracts, their transitive local document/schema links,
public schemas, and source modules declaring discovery/command definitions.
The wider linked documentation is supporting context, not a claim that every
historical or proposed feature is implemented. Python files are readable definitions,
not a standalone installable backend. Imports may require other OS implementation
modules. This snapshot is not the browser worker distribution or an egg build kit.
No firmware, private debug captures, generated build directories, credentials or
local project copies are distributed. Canonical example construction is documented;
this contract snapshot does not include the example assets themselves.

## Capability interpretation

Use the effective execution-semantics contract, service discovery, loaded Scene
capabilities, validation diagnostics and final package readiness together.
Authoring/save, preview, device export and physical hardware qualification are
separate claims. Plans (including Chapter 1), deferred sections and historical
handoffs never enable features. API140's admitted combat export subset supersedes
API139's lack of combat export; full combat hardware qualification is still pending.
Keep the worker's API version consistent with the contract revision you consume.

## Maintaining the list

Keep contracts in their original locations; do not maintain duplicate copies here.
When introducing/changing a public field or command, update its authoritative
contract/schema/discovery definition, then explicitly add newly required paths.
Include linked local documents and JSON `$ref` dependencies recursively. Wiki links
resolve by relative path or unique document basename. Imported wiki links need a
basename-aware viewer/search; normal Markdown relative paths remain preserved.
Source imports and illustrative code paths are not automatic export dependencies.
Review additions so unrelated implementation assets never enter through a wildcard.

Validate committed distribution from the OS root:

```powershell
python -B contracts/validate_export.py --revision FULL_COMMIT_SHA
```

The validator reads the manifest and contents from that commit's Git objects;
working-tree changes cannot contaminate the result. It verifies membership, regular
file modes, safe paths and local document/schema reference closure. For pending
work use `--worktree`, with an explicit `--allow-untracked path` for each new file.
That is a precommit check only, not proof that a remote revision is available.
Commit the list and referenced changes together, validate the resulting commit,
and push it before asking Studio to sync. Git changes are performed by the maintainer.

Studio owns its sync tool and metadata. Stage downloads in a temporary directory
inside Studio, validate the entire set, and replace `vendor/peepos-contract/` only
on complete success. Retain the previous snapshot on failure. Record the remote,
resolved full SHA, manifest version and imported file list (preferably hashes too).
Commit the sync tool, snapshot and metadata in Studio so offline fresh clones can
read the contracts. Snapshot updates must be explicit, never automatic on launch.

## Planned spatial and movement extensions

The [spatial query audit and plan](../docs/03%20Engine%20API/Spatial_Query_Plan.md)
and linked movement-transition plan distinguish existing API143 paths from proposed
cell, distance, ranged-targeting and presentation facilities. They grant no new
discovery capabilities; Studio must wait for the versioned implementation contract.

The [API143 Studio authoring audit](../docs/03%20Engine%20API/Studio_API143_Authoring_Audit.md)
records reproduced linked-flow duplication, live inversion and visibility-latency
limitations plus planned corrections. It does not declare those corrections shipped.
