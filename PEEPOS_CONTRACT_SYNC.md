# PeepOS contract snapshot

Start reading at [the imported contract README](vendor/peepos-contract/contracts/README.md).
The snapshot under `vendor/peepos-contract/` is available offline in a fresh Studio
clone. It contains exactly the manifest-listed files, the original manifest, and
Studio-generated `_snapshot.json` recording the remote, full commit, manifest
version, every imported path, byte count, Git blob ID and SHA-256 hash.

The current import is `06d9e76c4ad443f53ec41a0f9171406a65380c45`, whose discovery declarations describe service API159 and protocol 1. The original baseline `dad638688a23cda304adf8205d6543ab9bc14f30` predates the manifest and is refused.

## Explicit update

Requires Node.js and Git, plus normal GitHub Git credentials if access is private.
No npm dependencies need installing for these commands. Run in Studio:

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
node scripts/sync-peepos-contract.cjs --revision 06d9e76c4ad443f53ec41a0f9171406a65380c45
node scripts/sync-peepos-contract.cjs --verify
node --test tests/contract-sync.test.cjs
```

For an update, replace the SHA with the new full **pushed** contract-export commit.
Branches, tags, abbreviated hashes and local repository paths are not accepted.
The tool fetches that commit into a disposable bare Git repository inside Studio,
resolves and checks its identity once, then reads the manifest and files exclusively
through that commit's tree/blob objects. It does not fetch into Studio's `.git`,
change Studio branches/index, or inspect a local PeepOS checkout. Authentication
uses Git's normal credential helper; never paste credentials into the URL or files.

Downloads, Git storage, staging, backups and child-process temporary storage stay
inside `.peepos-contract-sync/`, which is ignored by Git. No startup code calls the
sync tool. It does not install or execute any downloaded Python.

Manifest format 1 requires `manifest_version: 1`, `read_first: contracts/README.md`
and an explicit `files` array. Every path is checked for traversal, absolute paths,
Windows path aliases, duplicate paths (including case collisions), file/directory
conflicts and reserved metadata paths. Git modes reject symlinks and submodules at
every path component. Each blob is hash-checked before writing; the whole staged
snapshot is verified before publication. Limits are 10,000 listed files, 32 MiB
per file and 256 MiB total. No globs or directory expansion are supported.

## Failures and recovery

Fetch, manifest, missing-file and integrity failures never replace the existing
snapshot. A repeat import produces identical metadata and leaves an identical
snapshot in place. Removed manifest entries disappear only on successful updates.
The existing snapshot must also pass verification: hand edits or unexpected files
are not silently overwritten. Correct contracts in PeepOS and reimport; restore a
damaged Studio snapshot from its committed version before retrying.

Publication uses two directory renames: the previous snapshot is kept as a backup
until the complete replacement is installed. A failed install rolls the backup
back into place. This is not a crash-atomic filesystem exchange: interruption
between renames can leave the backup at `.peepos-contract-sync/lock/previous`.
If Windows blocks rollback too, the tool preserves that directory and prints its
location. It never deletes the surviving previous snapshot.

An interrupted sync leaves the lock directory; subsequent syncs refuse to proceed.
First establish that no sync/Git process is still using it. If the destination is
missing, restore `lock/previous` to `vendor/peepos-contract` and run offline verify.
Do not delete the lock/backup before recovery. If the destination is present and
verified, leftover staging/backup storage can be removed. All cleanup stays inside
Studio. Do not work around access errors by deleting the vendored snapshot.

`.gitattributes` disables line-ending conversion, filters and ident expansion for
vendored files so content hashes remain valid after Windows or Linux checkout.
The verifier requires no network, Git repository or backend. Tests include an
offline copy with only the snapshot files present.

## Backend compatibility is a separate check

Importing contracts does **not** update Studio's browser worker or select a runtime.
The separate browser entry installs the matching published runtime through
`npm run browser:runtime`. See [BROWSER_STUDIO.md](BROWSER_STUDIO.md) for launch,
deployment and the specific authoring workflow tested. Contract sync alone still
does not install or qualify a runtime.

For a selected backend, obtain its fresh public `service.hello` response and save
it inside Studio (for example `dist-test/backend-hello.json`). Then:

```powershell
node scripts/sync-peepos-contract.cjs --verify --hello dist-test/backend-hello.json
```

The command checks API/protocol versions against the pinned source declarations,
read as text without importing Python. It accepts the result object or the normal
`result` response envelope. A mismatch or missing declaration fails visibly.
Plain `--verify` explicitly reports that backend compatibility was not checked.
Matching version numbers are necessary but do not prove a feature is supported:
use current discovery, loaded Scene capabilities, validation and public build
readiness. Distinguish authoring/save, preview, device export and physical hardware
qualification. Historical handoffs, Chapter 1 plans and qualification builders do
not enable authoring or export features.

## Commit the complete milestone

The maintainer commits the sync code, tests, usage instructions, original snapshot
and generated metadata together. The agent does not commit or stage changes.
Review unrelated existing changes before staging files in full. Use explicit,
noninteractive file lists; do not use interactive patch staging:

```powershell
git diff -- AGENTS.md
git add -- .gitignore .gitattributes package.json PEEPOS_CONTRACT_SYNC.md scripts/peepos-contract-source.cjs scripts/sync-peepos-contract.cjs tests/contract-sync.test.cjs vendor/peepos-contract
git diff --cached --stat
git commit -m "Add pinned PeepOS contract snapshot synchronization"
git status
```
