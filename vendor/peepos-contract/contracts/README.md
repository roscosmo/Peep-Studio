# PeepOS contract snapshots

Read this file first, then the
[API160 ordinary response State/time contract](../docs/03%20Engine%20API/Studio_API160_Ordinary_Response_State_Time_Conditions.md),
[API159 visual placement and Scene background contract](../docs/03%20Engine%20API/Studio_API159_Visual_Placement_and_Scene_Backgrounds.md),
which defines semantic cell alignment, white/black non-map canvases and
full-viewport map base colour. Then read the
[API158 branch convergence contract](../docs/03%20Engine%20API/Studio_API158_Branch_Convergence.md),
which defines bounded graph joins and shared-tail execution. Then read the
[API157 received values and callable bindings contract](../docs/03%20Engine%20API/Studio_API157_Received_Values_and_Callable_Bindings.md),
which defines typed received comparisons/forwarding and ordinary/reusable
visual/Facing bindings. Then read the
[API156 targeted Scene thumbnail contract](../docs/03%20Engine%20API/Studio_API156_Targeted_Scene_Thumbnails.md),
which defines dependency-scoped entry previews without resetting live gameplay.
Then read the
[API155 Scene lifecycle contract](../docs/03%20Engine%20API/Studio_API155_Scene_Lifecycle_Contract.md),
which defines reversible Scene deletion, empty-project persistence and the
preserved-reference diagnostic policy. Then read the
[API154 objectless map contract](../docs/03%20Engine%20API/Studio_API154_Objectless_Map_Contract.md),
which removes the artificial visual-object minimum from map Scenes while
preserving the map, machine and entry-State requirements. Then read the
[API153 target-scoped authoring contract](../docs/03%20Engine%20API/Studio_API153_Target_Authoring_Contract.md).
It defines the creatable HW6 palette, compatibility-source behavior and the
independent author/save, strict-preview, build, installed-runtime and hardware
qualification fields. The
[API152 Studio capability audit](../docs/03%20Engine%20API/Studio_API152_Capability_Audit.md)
is the detailed audit that led to that contract.
Use the [API143 reusable actor presentation](../docs/03%20Engine%20API/Reusable_Behavior_Presentation.md),
[API140 combat handoff](../docs/03%20Engine%20API/Combat_API140_GUI_Handoff.md)
and [authoring/debugger handoff](../docs/11%20Development%20Tools/Preview_Debugger_API134_GUI_Handoff.md)
only for their narrower implementation history and detail.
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

## Game-design audience

`contracts/game-design-manifest.json` defines a smaller read-only mechanics
profile for chat and game-design agents. It selects only files already approved
by this master export, adds all public authoring schemas from that approved set,
and resolves JSON schema references from that set. Its document list is curated
to current mechanics rather than recursively importing every linked historical
handoff. The full master snapshot retains that wider reference closure. The
profile does not grant a new capability or provide write access to this checkout.

`contracts/build_game_design_pack.py` generates a deterministic ZIP containing
the selected contracts, logic-only canonical pet and dungeon examples, actual
public `service.hello` discovery, a mechanic index, per-file hashes and pinned
source metadata. Committed browser-backend releases attach that ZIP and its
checksum beside the runnable worker. Worktree builds are marked as candidates
and cannot be published by the release tool.

Inside the pack, read `START_HERE.md` and `DESIGN_AGENT_PROMPT.md` first. The
design agent must keep author/save, strict preview, package build, installed
runtime and physical hardware evidence separate, and must report unsupported or
uncertain mechanics instead of inventing hidden relays or scratch properties.

For API150 Animated Move design and lifecycle detail, read
[the Animated Move contract](../docs/03%20Engine%20API/Animated_Move_Design.md).
The API153 target contract records the corrected hardware status and current
context limits. Projectile status is likewise summarized there.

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
API139's lack of combat export. Use the API154 objectless-map contract together
with the API153 target contract for current
palette decisions and the API152 audit for the detailed capability inventory.
Keep the worker's API version consistent with the contract revision you consume.

For HW6 Studio integration, host preview alone is not an authoring grant. The
normal palette must expose only semantics with a complete public author, preview,
package-build and installed-runtime path for the selected target. Structurally
valid unfinished use of those supported semantics remains saveable; a semantic
that the target cannot build must not be offered merely because host preview can
run it. API153 implements that target-scoped integration plan. API154 removes
the visual-object package minimum; Studio must not create an anchor object merely
to make a map Scene buildable. API155 adds Scene deletion as an authoring and
persistence operation; it does not make an empty project runnable or buildable.
API156 adds filtered authoring thumbnails; it does not change strict Run or
package-build readiness. API157 admits received-value comparisons/forwarding and
callable visual/Facing bindings through preview and the installed package path;
bounded variable writes saturate to their declarations, while dynamic outgoing
payload construction remains unsupported.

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
records the historical linked-flow duplication, live inversion and
visibility-latency investigation. The API152 audit supersedes its status summary.
