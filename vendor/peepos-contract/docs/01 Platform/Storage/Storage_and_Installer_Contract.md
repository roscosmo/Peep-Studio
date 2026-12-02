# Storage and Installer Contract

This document defines active HW6 storage ownership, flash behavior, region model, USB staging/export mode, and installer isolation. Retained HW5 behavior must be revalidated on HW6.

### Install browser (2026-11-23)

Product Install entry uses a metadata-only staging-directory listing. This is
distinct from the legacy candidate-validation SCAN operation: listing must not
enter Installer, retire the paused package, validate through shared runtime
scratch, erase/program flash or remove Resume. Storage publishes a bounded
filename snapshot after closing FileX/LevelX and parking its owner. UI/Display
read it only after workflow completion; navigation is locked while it changes.

The initial browser holds eight root-directory `.egg` filenames of up to 127
bytes each, in directory order. Other files are ignored. Additional or longer
names are counted as omitted and the browser reports that limitation; names
are never truncated for file selection. Firmware uses fixed storage, no heap.

Selecting a filename opens confirmation. B cancels without retiring anything.
Only A on confirmation enters the existing package-retirement/Installer path.
Storage then reopens that exact filename, performs full validation, and continues
to installation only on success. A missing/invalid selected file fails; another
file is never substituted. Candidate discovery, validation and loading apply the
same explicit filename filter, allowing other staged eggs to coexist. The
unselected legacy scanner retains its single-candidate behavior.

Install confirmation ends the paused session even if subsequent validation
fails; existing installed-slot protection and transaction rules still apply.
Launch remains a separate action after successful installation. Native tests
cover non-destructive workflow routing, navigation/cancel, exact-name reopening,
missing-file refusal and validation-to-install continuation. Hardware acceptance
of the confirmed-install path is pending. The user confirmed listing, cancel,
and Resume on hardware.

Install confirmation uses one detached validation transaction. Its successful
container, semantic and initial-output result remains bound to the same staged
source and is carried directly into the persistent writer; Storage does not
retire it and submit the same bytes for a second validation/display pass. A
standalone Scan remains non-mutating. Missing or stale validation receipts,
cancelled ownership, source identity changes and writer failures still refuse
installation. Native continuation coverage checks one validation token, one
persistent write and one terminal result across success and failure paths.
Hardware timing of this single-pass path remains to be measured.

For execution-level USB bring-up and regression recovery steps, use [[USB_MSC_Bring-up_and_Recovery_Runbook]].

Developer USB mode and the MSC/CDC personality split are defined in [[USB_Development_Mode_Contract]].

Platform firmware update and development security phasing are defined in [[Platform_Firmware_Update_and_Development_Security_Policy]].

## Hardware and Middleware

| Item | HW6 Selection / Intent |
|---|---|
| External flash | `AT25SL128A` serial NOR flash |
| Bus | `OCTOSPI1` quad mode |
| DMA RX | `GPDMA1_CH4`, `GPDMA1_REQUEST_OCTOSPI1` |
| DMA TX | `GPDMA1_CH5`, `GPDMA1_REQUEST_OCTOSPI1` |
| Filesystem middleware | FileX |
| Flash translation | LevelX custom NOR interface |
| USB export | USBX MSC |
| USB developer control | USBX CDC, dev-only, mutually exclusive with MSC in v1 |

External flash is the only persistent storage besides internal MCU flash.

## Ownership

- `thStorage` is the sole owner of external flash, OCTOSPI1, storage DMA, FileX, LevelX, USB MSC media, mount state, and host-export state.
- Other threads use `qStorageReq` only.
- No direct filesystem or flash operations are allowed outside `thStorage`.
- Engine and Reference Game code consume package, asset, save, and settings APIs only.

### Installed Reader Lifetime

Installed machine startup publishes a flash-reader identity (epoch, generation,
size), not a resident package pointer. Source API 6 reports
`PS_PACKAGE_SOURCE_INSTALLED_READER`, zero resident bytes and no RAM-source lease.
The host acquires that exact identity before verification and retains its reader
pin through playback, pause, replacement and draining retirement. Integrity,
catalog, all-scene, media and initial loaded-frame Display admission remain
mandatory. A descriptor or a scheduled thread is not successful admission.

Storage reserves publication before clearing the old reader. If the old reader
is pinned, clear returns BUSY and cancellation preserves the old publication.
Failures after successful clear invalidate the new load. No whole-package or
prefix payload copy is made during installed loading. Physical reads remain
bounded Storage-owner operations; FileX is not used for gameplay.

USB machine candidates use the target package maximum, independently of RAM
workspace sizes. Non-machine staged packages are unsupported. Staged metadata
capacity refusal is terminal, with no resident fallback. Exact working-set and
Display admission still apply; the existing 32 KiB metadata banks are an interim
implementation constraint, not a package-format limit. Greater-than-64-KiB
target acceptance remains pending until recorded in the working-set evidence.

### Resident Source Lifetime (remaining internal/bring-up APIs)

Package-reader API 3 routes existing audio and pre-playback verification reads
through `ps_package_reads`. Storage completes the exact epoch/token/client key
it claimed. Event flags are wake hints, not completion identity. Outstanding and
unconsumed completed reads refuse clear/remount; persistent loading checks this
refusal before physical storage work. Full package-source leases remain separate.

Adapter metadata and broker calls use short ThreadX interrupt-posture guards on
the single-core target. No physical I/O, waits or notifications occur within those
guards. Physical reads still run only on Storage through the existing flash path.
Cancellation of an in-flight read retains its destination until Storage finishes;
a timeout is not permission to overwrite it. Scene/presentation clients use the
leased adapter. The older resident interfaces below are not installed startup.

The resident host entry pins a complete resident package before decoding or
publishing references into it. The source API exposes one non-wrapping read-lease
token, independent of package generation. The token remains held through pause,
owner timeouts and retirement until dependent owners stop and the active scene
is detached. Failed preparation releases its lease only when no references were
published. A failed release retains the host for explicit cleanup; it never
silently frees the source.

Begin-write, commit and abort cannot invalidate a pinned resident source.
Begin-write returns null/zero outputs on refusal. A successful begin reserves
the writer until successful commit or abort; commits without a begin are refused.
Invalid commit arguments retain that writer reservation for abort. Short C11
atomic-flag guards serialize source metadata; callers attempt once and return
failure on contention, with no waiting loop on a held guard. An abort refused
by contention leaves the reservation intact. Storage must resolve that retained
reservation before another write; it must not assume a void abort released it.

Persistent loading must acquire the write reservation before clearing or
remounting the package reader, or performing storage work. Refusal returns BUSY
without changing reader/source contents. Errors after reservation invalidate the
new load and abort its write, including hardware preparation failure. A missing
installed package also aborts the reservation.

Only exact, fully resident buffers can receive a machine lease. Interior,
partial-resident and unavailable source views are refused. Acquisition pins the
currently published bytes before decoding, not a previously resolved generation. Immutable
external test/embedded blobs receive token zero and retain their caller-owned
lifetime; this is not permission to reuse a mutable external buffer. The writer
API remains Storage-owned. This lease does not independently authorize flash
installation, MSC, or machine export, and does not retrofit leases onto legacy
runtime consumers.

Internal model-3 machine install validation runs on Runtime using an empty host's
fixed scratch, with stopped owners and the existing Storage candidate reservation.
It validates the complete resident container and preflights the initial composed
display without binding a scene, publishing catalogs or acquiring a source lease.
The GDB embedded-install path requires a machine package to be paused in shell
before installation. Its installer-entry command may reach Runtime's stopped-owner
retirement check, but must not bypass that check. Storage checks the resulting
runtime status and INSTALLER class after the command ACK, before showing INSTALLING
or requesting validation/flash work. An ACK alone only means the command was handled.
Only single-scene machine packages are admitted at this bring-up stage; public
machine export remains disabled pending target evidence. A validation timeout
does not release Storage's reservation early. Display preflight owns a separate
copy until its owner completes. This check does not perform flash writes itself.

## Region Model

External `AT25SL128A` regions use the following fixed HW6 map. All boundaries
are aligned to the `4096`-byte erase sector.

| Region | Start | Length | Notes |
|---|---:|---:|---|
| settings/config | `0x00000000` | `64 KiB` | protected |
| communication bonding | `0x00010000` | `64 KiB` | protected |
| calibration | `0x00020000` | `64 KiB` | protected |
| save data | `0x00030000` | `512 KiB` | protected |
| installed index/metadata | `0x000B0000` | `64 KiB` | protected |
| active installed package/blob | `0x000C0000` | `5 MiB` | protected; the only launchable game package |
| firmware update staging + game data | `0x005C0000` | `5 MiB` | protected; dedicated firmware-update staging plus project-namespaced game data; exact split is reserved before implementation |
| USB staging/export | `0x00AC0000` | `5 MiB` | host exposed only during MSC |
| persistent fault log ring | `0x00FC0000` | `192 KiB` | protected |
| reserved tail | `0x00FF0000` | `60 KiB` | protected; first 8 KiB allocated to field-journal append index, remaining 52 KiB reserved |
| bring-up scratch | `0x00FFF000` | `4 KiB` | destructive tests only |

The field-journal index occupies `0x00FF0000..0x00FF1FFF` within the reserved-tail
region. Its two rotating erase sectors are Storage-owned and never host-exposed.
No other subsystem may allocate those bytes. Journal records remain at their
existing addresses and retain their format and full 192 KiB capacity. See
[[HW6_Field_Diagnostics]] for checkpoint commit ordering, migration and recovery.

Required regions:

| Region | Purpose | Host Exposed | Owner |
|---|---|---|---|
| settings/config | Platform settings | No | `thStorage` |
| communication bonding | BLE pairing/bonding data | No | `thStorage` through `thComm` request |
| calibration | joystick/input/display/sensor calibration | No | `thStorage` |
| save data | Platform and Reference Game compatibility saves | No | `thStorage` through save API |
| active installed package/blob | one installed game/content raw blob | No | `thStorage` / Engine package API |
| installed index/metadata | active package index, versions, integrity data | No | `thStorage` / package manager |
| firmware update staging | private staged Platform update artifact and update transaction records | No | Platform update flow / `thStorage` |
| game data | remaining protected content-reserve capacity, namespaced by stable project ID | No | `thStorage` through game-data API |
| persistent fault log ring | boot/fault records, reset evidence, crash summaries | No | `thStorage` through fault supervisor request |
| USB staging/export | package staging, host transfer, debug export surface | Yes | host while exported, `thStorage` otherwise |
| logs/screenshots/debug export | copied/exported diagnostic artifacts | Indirect only | `thStorage` |

Rules:

- settings, calibration, communication bonding records, saves, installed blobs, installed indexes, and persistent fault logs are never directly host-writable.
- USB MSC exposes only staging/export storage.
- VBUS presence alone is external-power evidence, not evidence that a USB data host is available for MSC.
- v1 USB MSC and USB CDC developer control are mutually exclusive personalities.
- persistent fault logs remain in a protected ring region; firmware may copy/export diagnostic summaries into the staging/export volume.
- host access must never expose internal storage regions directly.
- Platform firmware update artifacts may be transferred through staging/export or CDC developer upload in the future, but applying them is a distinct Platform-owned update/recovery flow.
- package install must not rewrite Platform firmware, bootloader/recovery regions, or native executable app slots.

### Active Package And Transaction Record

Product lifecycle supports exactly one active game package. The former A/B
layout is a FW0 bring-up durability mechanism, not the product package model
and not a user-visible package catalog.

- the active package slot is `0x000C0000..0x005BFFFF` (`5 MiB`);
- one `.egg` must fit entirely in that slot;
- package bytes begin at the first byte of the active slot and remain in the
  canonical `.egg` format without a storage-specific wrapper;
- unused bytes after `package_size_bytes` are ignored;
- only a complete, validated transaction record may authorize package launch;
- a pending, interrupted, invalid, or absent package transaction routes boot to
  the shell. It must never launch partially programmed package bytes.

The second former package slot, `0x005C0000..0x00ABFFFF`, is a protected
content reserve. Before implementation it must be split into:

- a dedicated raw firmware-update staging region, large enough for the maximum
  accepted signed update artifact and its transaction records; and
- the remaining project-namespaced game-data region.

The exact split is deferred until the firmware artifact maximum, bootloader
apply model, and update record format are defined. It must be fixed in the
flash map before either game-data allocation or firmware update support is
implemented. Package install, package runtime, MSC, and packages themselves
must not access firmware-update staging as game data.

Additional packages are retained as transferable `.egg` library artifacts in
the host-visible staging/export volume and installed into the active slot only
when selected. They are never boot candidates, runtime asset sources, or raw
installed package slots.

The package-index region begins with two independent erase-sector records:

- index A is `0x000B0000..0x000B0FFF`;
- index B is `0x000B1000..0x000B1FFF`;
- `0x000B2000..0x000BFFFF` remains reserved for future transaction and
  package-metadata expansion;
- each record contains format version, generation, transaction state, package
  size, package identity hash, package SHA-256, flags, and a record CRC32;
- each record has an exact commit marker stored separately from its CRC-covered
  body and programmed only after the body has been read back successfully;
- a record is valid only when its marker, format, bounds, transaction state,
  and CRC32 all validate;
- boot selects the newer complete record. A newer pending or failed
  transaction blocks package activation and enters the shell; no complete
  record means no installed package;
- generation comparison must remain deterministic across `uint32_t` wrap.

FW0 now uses transaction-record format 2 (independent of the egg format).
The two protected index sectors form a journal, not two package slots. Old
format-1 A/B records are ignored, including records pointing at the old second
slot. The approved migration requires reinstall: boot only reads the index,
does not erase old package bytes, and enters the shell when no format-2 `VALID`
transaction exists. Settings, calibration, bonding, saves and staging are not
migrated or cleared. The former second slot remains untouched content reserve.

The little-endian record body is 256 bytes: magic `0x31494745` at offset 0,
format `u16=2` at 4, body size `u16=256` at 6, generation at 8, transaction
state at 12, package size at 16, identity hash low/high at 20/24, zero flags
at 28, package SHA-256 at 32..63, CRC32 at 64, and erased bytes at 68..255.
Fields not otherwise qualified are `u32`. CRC32 covers the body with its own
four bytes treated as zero. The separately programmed `u32` commit marker
`0x54494D43` is at offset 256. States are `PENDING=1`, `VALID=2`, `FAILED=3`.
Generation zero is reserved; increment skips zero. Conflicting equal-generation
records or a half-range generation difference reject selection deterministically.
The current writer leaves `PENDING` after an error; the reader also recognizes
`FAILED`. Index/install probes use API 3; storage-layout probe uses API 2.

Single-slot replacement order is mandatory:

### Installed launch receipt

Installation retains validated per-Scene preparation budgets and, from
compatibility revision 25, a semantic startup proof. The proof is authority only
after Storage binds it to the matching committed `VALID` transaction. Runtime
still parses the mounted container/index, compares its declared digest with the
proof, validates the core catalog/media needed for startup, then loads and admits
the selected entry Scene through the live output path. It does not repeat the
full package payload hash, all-Scene semantics or complete map payload sweep.

The fixed 512-byte little-endian `PLR1` payload contains:

| Offset | Content |
|---|---|
| 0 | Four-byte magic `PLR1` |
| 4 | Payload size, 512 |
| 8 | Validator/layout compatibility revision, currently 25 |
| 12 | Committed installation generation |
| 16 | Package byte count |
| 20, 24, 28 | Scene count, entry Scene, audio cue count |
| 32..63 | Package SHA-256 |
| 64..127 | Exact 64-character target-profile hash |
| 128 onward | One 28-byte row per Scene, in catalog order |
| Remaining bytes through 507 | Canonical zero padding |
| 508..511 | IEEE CRC32 over bytes 0..507 |

Each row stores `bytes`, `alignment`, `graphics_allowance`, `map`,
`graphics_measured`, `graphics_frames`, and `peak_bytes`, as seven u32 values.
The format covers the existing eight-Scene target limit, not a new gameplay
limit; a compile-time check prevents silently exceeding the wire capacity.
Pointers, source epochs, leases, activation and live game state are never stored.
CRC is corruption detection, not authentication or evidence of successful install.
The final committed index record, exact generation/size/SHA/profile binding and
current compatibility decoder together provide the startup proof.

Compatibility revision is a protocol constant, not a tuning knob or build ID.
Changes to validation guarantees or retained native layouts require a revision
bump. Target-profile changes independently invalidate the receipt. Routine builds
with unchanged contracts do not.

Revision 26 accounts for the prefab-timer retained instance/receiver layout.
An incompatible revision or target profile requires explicit reinstall. Storage
retains the newest committed record and package bytes, refuses publication for
launch, and reports `PS_STATUS_REINSTALL_REQUIRED`. Boot and Play show
`REINSTALL REQUIRED` / `OS UPDATED`; there is no automatic revalidation or
receipt rewrite for incompatible installs. The user can return to Install and
install the same source egg to validate it and persist current budgets. No
older journal record is substituted, and failed/interrupted installation retains
the existing transaction guarantees.

This supersedes the revision-25 incompatible-receipt full-verification fallback.
Legacy format-2 installations retain their existing full-verification route.
Corrupt or identity-mismatched current receipts never grant the fast path;
their existing full-verification handling is unchanged. Storage I/O errors
remain fail-closed. Revision 25 introduced the committed semantic startup proof;
revision 26 retains that proof model and selected-Scene live admission checks.

Revision-26 native qualification: older/future receipts refuse without flash
writes, retain package bytes and never select an older journal record;
reinstalling the same egg creates an accepted current receipt. Boot and Play
both route to the specific message, defer under Power overlays, and do not carry
the message into unrelated later failures. Existing interrupted-write tests pass.
The Debug build and bounded Storage/Runtime stack checks pass (checked paths
plus reserve: 3488/3584 and 3856/6144 bytes respectively; external leaves are
covered by reserve rather than measured). On 2026-11-29 the user confirmed
the revision-26 reinstall-required message, successful reinstall and launch,
short START, shell resume and return to STOP2. This qualifies the incompatible
receipt recovery workflow; it is not an install-latency or current measurement.


The receipt-bearing Storage API writes transaction-record format 3. The existing
256-byte body and commit marker at offset 256 are unchanged. Body offsets 68,
72 and 76 contain receipt size (512), receipt CRC32 and compatibility revision;
bytes 80..255 remain erased and the body CRC still covers them. The receipt is
at sector offset 512, entirely inside the same protected 4 KiB sector. Ordinary
writer calls still produce format 2 records and carry no receipt authority.

Storage copies the immutable validated draft, verifies its package size/hash
against the pinned source, assigns the upcoming VALID generation and validates
encoding before publishing PENDING. It programs/read-verifies the receipt before
the final VALID marker. Intermediate scans cannot overwrite the pinned draft.
No erase range, flash layout, timeout or owner is changed.

Scan first selects the newest structurally valid journal record, THEN checks its
receipt. Incompatible receipts disable availability without selecting an older
VALID record; corrupt/mismatched proofs cannot authorize the fast path. A newer PENDING still blocks an older
VALID. Format 2 remains readable for ordinary callers but `ReadReceipt` refuses
it. The read API rescans and preserves caller output on refusal. Index probe API
4 adds receipt descriptor/status evidence. Runtime must not consume probe fields
as a substitute for the Storage-owned read/mount handoff.

Native tests execute the production writer and scanner with failure at every
simulated flash operation, including partial program/erase failures. They check
that any available result is the intact old or completely committed new package,
plus corruption/incompatibility/no-stale-fallback, receipt identity, generation
wrap and the ordinary format-2 path. These are transaction-model tests, not proof
of physical power-cut behavior. Successful map installation inspection copies
its checked per-Scene budgets and package digest into a pointer-free Runtime-owned
draft before inspection scratch is retired. The draft is bound to that validation
request token. Storage accepts it only after the same request completes successfully
and its readers retire; missing or stale draft tokens refuse installation. An
ordinary machine candidate similarly records exact immutable image bytes for
each Scene after complete READY validation and initial-output preflight. Both
routes use the format-3 receipt writer. Compatibility revision 24 introduces
ordinary budgets; older receipts require reinstall and never gain authority by
being decoded under the new firmware.

Storage mount decodes a compatible receipt for either route before parking flash
and publishes a copied receipt with the exact mount epoch/generation/size.
Runtime retrieval refuses
while publication is being replaced, on lock contention, or for any different
source identity. Legacy publication and abort invalidate receipt access;
a cancelled remount preserves the previous publication. Format-2 packages have
no receipt and retain full launch inspection during this migration. A malformed
format-3 receipt is not treated as a legacy package.

The candidate verifier has a separate RECEIPT_MEDIA continuation: a verified
container/core catalog must match the receipt digest, generation, size, Scene
count and entry Scene before media verification starts. Its result also checks
audio cue count. It neither visits all Scenes nor verifies map payloads again,
and never reports ordinary READY or INSPECTED. The receipt remains borrowed until
scratch release/closure; release retains only the pinned parent/catalog. Native
tests supply the trusted receipt boundary explicitly; they are not proof that an
unvalidated map can be installed.

Installed launch obtains this mount-bound copy at verified CATALOG and
uses RECEIPT_MEDIA through the aggregate's distinct RECEIPT phase. It does not
reserve an all-Scene inspection arena. Selected-Scene loading uses the saved
budgets and still decodes/prepares the Scene, checks actual layout against those
budgets, preflights output, and publishes through the existing host path. Ordinary
machine launch recomputes every Scene's immutable image size against the receipt,
then verifies media and loads only the entry Scene. Checked-map launch retains its
aggregate payload and binding checks. The
same immutable copy remains lent across retained-parent room changes/restarts
until package retirement. Aggregate block/tile inspection counters remain zero
on receipt launch, rather than claiming work that did not run. Wrong digest or
catalog identity refuses before preparation; a wrong selected-Scene budget still
refuses before publication. Native tests cover inspection-to-receipt wire round
trip followed by production Runtime launch, animated dungeon output, two-room
transitions/restart, mismatch rejection and cleanup. Hardware timing remains to
be measured; no timeout extension or 250 ms guarantee is implied.

Runtime produces budgets only from successful complete installation inspection.
Storage binds them to the committed generation and validated package identity;
launch obtains them through the Storage-owned mount, never a debugger selector
or structural routing hint. Package integrity and selected-Scene preparation,
bounds, allocation and ownership checks remain required. Receipt decode is
failure-atomic and rejects corrupt, truncated, incompatible and mismatched data.

### Single-slot replacement sequence

1. fully validate the staged source artifact before erasing the active slot;
2. publish a newer `PENDING` transaction state that blocks package launch and
   routes boot to the shell;
3. rescan and confirm committed `PENDING`, then erase and verify retirement of
   the other journal sector before changing package bytes. No older launch
   record may survive once its referenced package starts being overwritten;
4. erase and chunk-program only the active package slot through `thStorage`;
5. read back and validate the installed bytes, container integrity, SHA-256,
   and required package semantics;
6. write and read-verify a complete `VALID` transaction record last, in the
   sector opposite `PENDING`, then rescan before publishing availability.

The fixed-buffer FW0 writer verifies every installed byte against the immutable
candidate already checked for container integrity, SHA-256 and semantics by
`thRuntime`. This preserves validation ownership; `thStorage` does not invoke
the runtime loader or HASH peripheral. An uninterrupted first install uses
generations 1 (`PENDING`) and 2 (`VALID`); a replacement normally advances by two.

An interruption after `PENDING` is published may lose the previous game
package, but it must leave the device recoverable through the shell. Reinstall
is then required. Automatic rollback to the previous package is deliberately
not a product guarantee. Game data and firmware-update staging are not erased,
programmed, or selected by package replacement.

The HW6 FW0 USB and embedded install paths use this single-slot writer.
MSC reclaim remains transport-only: it closes the
host-exported filesystem path and parks ownership without automatically
installing, launching, or publishing package prompts. The PACKAGE menu keeps
`USB FLASH` separate from `PACKAGE INSTALL`.

The product installer must scan and validate a reclaimed staged `.egg`, publish
the single-slot transaction state, chunk-program and verify the active slot,
then publish `VALID`. Package install and launch remain separate user actions.

Host-native transaction tests cover partial/full interruption after every
mutation, I/O failures, corrupt readback, legacy records, pending/failed records,
generation conflicts/wrap, reinstall recovery, protected-region preservation,
reader mount bounds and the full 5 MiB low-level writer bound. They exercise
the actual layout/index/reader code against simulated NOR; they are not physical
power-cut or installed-package hardware acceptance. Separately, the 2026-09-11
device check passed embedded V1 install, PLAY and normal reboot, then same-slot
reinstallation (generation 2 to 4) and PLAY/reboot again. Both writes verified
all 321,480 bytes with zero mismatches. This is not different-artifact replacement,
physical power-cut or V2 acceptance; see [[Package_Workflow_Validation_Runbook]].
Restricted V2 install and activation were initially implemented for the single-scene,
fully resident, input/timer/object profile in `PeepPkg_V2_Development_Layout.md`.
Entry and each staged transaction require exact display-owner admission; a
loader-only pass cannot authorize them. On 2026-09-11 the restricted 2196-byte
GUI V2 fixture passed hardware boot, reinstallation and launch after correcting
the runtime stack allocation. The capture confirms installed source 3, model 2,
active scene, slot 0 generation 4, completed admission and completed drawing.
The follow-up passed user-observed installed A/B animation continuity and settled
sleep accounting (WFI returns/measured/reconciled 5/5/5, clock status 0), with
completed drawing and admission status 0. Precise installed cadence/current
measurement and physical power-cut acceptance remain separate.
Authoring API 42 introduced the conservative single-scene V2 export subset;
the Studio build/export/USB round trip subsequently passed for that fixture.
The 2026-09-15 firmware increment admits up to eight V2 scenes in the same
65536-byte resident limit through normal preflight and installed activation.
Every scene's initial presentation must pass exact display-owner admission
before storage replacement; later scene changes require fresh destination
admission. Exits have no actions and enter the destination default state afresh.

For a published immutable resident V2 package, scene changes reuse the loaded
container, scene table and asset catalogs. They must not repeat whole-package
CRC/audio-bank validation on each input. Destination descriptor/profile checks,
fresh graph construction, and exact display-owner admission remain required.
The loader uses serialized private scratch, leaving the active catalog unchanged
on rejection. A display candidate still owns a leased private byte copy: metadata
reuse requires exact equality with the active package, and every borrowed span
is rebased into that private copy before it is queued. Exit, installed reload,
and a new loader publication attempt revoke active-metadata reuse, including
failed load attempts. New install/preflight candidates keep full validation;
an identical pointer or package ID alone is not candidate identity.

Installed HOME/AWAY functional hardware testing passed on 2026-09-16, including
four successful scene replacements and 19 reconciled sleep intervals. Public
multi-scene export remains disabled pending the Studio fixture and remaining
acceptance work. See [[V2_Multiscene_Installed_Test_Runbook]].
See [[Peep_Studio_Restricted_V2_Export_Handoff]] and
[[V2_Installed_Package_Test_Runbook]]. Exact firmware admission remains required.

The private `DecodeV2SceneCandidate` preparation API can validate an entire
resident V2 scene set and decode a selected destination without publishing it.
It does not widen storage preflight or installed admission: existing production
entrypoints still require one scene. Private display-owner admission now checks
a selected destination or all scenes' initial presentations using the existing
leased candidate copy; a timeout retains that copy until matching completion.
These APIs neither publish a scene nor continue a failed batch on late completion.
Development-only fresh runtime replacement now stages and admits the destination
before committing its instance; failed exits preserve the source. This does not
change installed entry or preflight. Its hardware proof remains required before the
installed restriction is lifted. See [[V2_Multiscene_Preparation]].

The FW0 preflight implementation now checks SHA-256, the complete container and
chunk CRCs, target residency, and every included scene/state using the native
loader and descriptor validator before presenting `VALID`. It repeats preflight
on the bytes reread for install before any package erase/program/commit. This
also applies to the embedded SWD install source. Runtime validation remains in
place. Local native tests pass; this change is awaiting hardware acceptance,
not a new target-proven milestone. See [[Package_Workflow_Validation_Runbook]].

`thStorage` owns a fixed candidate workspace with mutually exclusive detached
verification and resident-byte views. Machine candidates retain FileX/LevelX
during bounded detached validation from `thRuntime`, the HASH owner. Successful
machine installation retains the same file through programming and readback;
scan-only acceptance and resident fallback close it after reader retirement.
Preflight has independent
loader/catalog scratch and must not overwrite the active package context,
resident bytes, or reader handle. A timed-out validation retains its candidate
reservation until the runtime owner finishes, preventing a late read of reused
storage. The low-level `InstallValidated` API still requires its caller to have
performed semantic preflight; it is not itself a second scene-loader entrypoint.

The persistent transaction also accepts a synchronous Storage-owned source
reader. The caller must hold the exact validated source immutable and exclusive
through return, outside the destination/index regions. Every read checks its
captured nonzero identity; zero-length reads check identity without transferring
bytes. Reads fill the whole requested range or fail, retain no destination,
and must not recurse into the installer. Package reads are at most one physical
program page. Header/footer snapshots and page scratch are fixed static memory.
The final identity check precedes publication of the VALID journal record;
failed reads/identity checks cannot commit the new package. This is not a new
semantic verifier or lease-acquisition API. The existing memory entry points
wrap this transaction. Successful staged machine installation now uses the
retained session directly after Runtime readers retire and the broker is cleared.
Workspace/session ownership remains held until programming ends and source
cleanup succeeds. No reopen occurs between validation and programming.

Staging scan, staged installation, and embedded SWD installation now submit a
tagged validation request and return to the Storage owner loop before collecting
its result. A candidate is not `VALID` merely because its envelope passed, and
an embedded install remains active until persistence and cleanup finish. The
shared continuation retains candidate/clock ownership across cancellation until
retirement; failed clock release is quarantined. Both staged and embedded machine
packages use the detached candidate source and owner-turn coordinator. Successful
machine scans and staged installs can finish without the resident bridge.
See [[Flash_Backed_Package_Working_Set_Design]].

The detached candidate transport now has a Storage-only read-only FileX session
API. It reuses the resident loader's directory selection and envelope checks,
but retains the file after reading its header and serves target-window-bounded
seek/read requests. It does not advertise semantic acceptance. An epoch/size
handle rejects stale sessions; USB MSC, scan, validation, formatting, smoke tests
and resident loading cannot reuse the shared FileX/LevelX context while held.
No separate media cache or whole-file buffer is allocated.

The integrating owner must retain staging exclusion and flash/clock ownership
through candidate-broker retirement, then close file, media and LevelX in order.
A failed close stops cleanup and quarantines the context until reset; it must
not release uncertain handles or silently retry. Open-failure cleanup uses the
same rule. Failed cleanup leaves a nonzero session epoch. A successful open
only proves envelope readability, not HASH or scene validation.

This session API is connected to live staged scan/install. Runtime itself never
calls the session read callback or FileX: Storage services bounded requests.
Staged hardware acceptance remains pending.

The Storage owner now provides `OpenStagedCandidate` / `RetireStagedCandidate`
to couple this retained file with the existing candidate workspace and caller's
stationary read broker. Open reserves scratch before opening the envelope-only
session and binding bounded reads; it retains the current resident source-size
limit. It refuses an already mounted broker rather than taking over its source.
No complete-file buffer is populated during this phase. Storage performs bounded
container/model classification before submitting machine candidates to detached
validation. Non-machine candidates retain the original resident validator;
classification/read failures are not a compatibility fallback.

Successful detached machine scan admission includes semantics and acknowledged
display preflight. Storage must retire the broker/session/scratch and park
successfully before publishing `VALID`; no resident reload is needed on this
path. Submission alone, abandonment, or failed retirement cannot accept a scan.
Explicit capacity fallback and non-machine scans retain resident validation.
`VALID` is advisory, not permission to install previously checked bytes: a later
installation reopens and revalidates its source. Successful detached machine
installation then programs from that exact session, without a resident pass.
The admission result must include semantic and acknowledged display success,
with no capacity fallback or abandonment. Runtime readers/guards must retire
before Storage clears the broker and begins direct session reads. The session
epoch/size and workspace token remain pinned until programming and cleanup end.
Read, identity or programming failure cannot trigger a resident retry. Cleanup
failure quarantines the source and scratch even after a successful flash commit;
no success UI, parking or clock release is allowed in that case.
Non-machine and explicit capacity-fallback installs retain the resident bridge
and fresh admission token. Their admission phases share the original deadline.

Package validation uses `package_validation_timeout_ms` (default 30,000 ms),
converted to kernel ticks for both Runtime admission and Storage's continuation.
Any fallback resident pass receives only the remaining total budget; bridge loading
counts against it. Ordinary owner acknowledgement timeouts are unchanged.
This is a failure deadline, not an added wait or a retry allowance.

The caller retains staging exclusion, ready flash and its Storage clock until
retirement succeeds. After Runtime admission retirement, cleanup checks scratch
eligibility without releasing it, retires the broker, closes file/media/LevelX,
then releases scratch. READY, pending reads, source leases and guards block
cleanup. Failed close quarantines the session and scratch without automatic
retry; a failed Open with a nonzero returned token likewise forbids parking or
clock release. Generic scratch release cannot bypass a staged reservation.
Tokens reject stale cleanup; no new polling, clock policy or gameplay FAT access
is introduced.

The detached machine candidate coordinator now obtains core and media metadata
through the same leased read port used for container verification. It sequences
container integrity, core catalog, media payload checks and every scene's
semantics under one overall deadline. All arenas and decoded-scene scratch are
caller-supplied and separate from active runtime storage. READY retains the
source lease and owner guard and proves semantics only, not display admission.
Cancellation, including failed Begin cleanup, must reach CLOSED before the
owner reuses scratch, retires the candidate broker or closes the FileX session.
This coordinator is connected to embedded and staged machine-package admission.
The staged path closes its retained file before scan acceptance or the remaining
installation/capacity-fallback resident bridge.

The current `65536`-byte staged-RAM source remains a bring-up MSC source bridge,
not the installed slot size or the product package limit. The product installer
must stream source bytes in bounded chunks and support the full `5 MiB` active
slot. The current installed-package runtime keeps a bounded resident prefix and
uses target-proven storage-owner reader windows for nonresident audio ranges.
Generalized large-asset coverage remains open. Runtime never reads through
FileX.

## Persistent Fault Log Region

Reserve a small protected ring region near the end of external flash for persistent fault evidence.

Rules:

- region is not host-exposed and is not part of USB staging/export
- region is separate from settings, calibration, bonding, saves, installed packages, indexes, and staging
- writes are append/ring style with magic, version, sequence number, timestamp or boot counter, CRC, and fault class
- a failed write must preserve the previous valid record
- early boot faults before storage is mounted use debugger/SWO/serial where available, then later faults use the protected ring
- export to host is by firmware-copy into staging/export only, never direct mount exposure

Exact offset and size are assigned during the flash-layout pass.

## Data Source Rules

- Runtime/package assets are read through [[Package_Asset_Loading_API_Contract]] from installed raw blob storage or bounded cached RAM.
- Installed package blobs use the `PeepPkg` container defined in [[Package_Blob_Format_Contract]].
- FAT/FileX is staging/debug export only.
- No FileX/FAT reads are allowed during active gameplay/audio runtime loops.
- No mount/unmount churn is allowed inside active runtime loops.
- Music streaming sources must be raw installed blob storage into bounded buffers, not FAT.

## External Flash Device FSM

| State | Meaning |
|---|---|
| `FLASH_OFF` | flash path inactive or not yet touched |
| `FLASH_RESET` | bus/device reset sequence in progress |
| `FLASH_PROBE` | JEDEC/device identity and liveness probe |
| `FLASH_CONFIG` | quad/OCTOSPI configuration and protection checks |
| `FLASH_READY` | flash ready for read/program/erase requests |
| `FLASH_BUSY_READ` | read transfer active |
| `FLASH_BUSY_PROGRAM` | program transfer active |
| `FLASH_BUSY_ERASE` | erase operation active |
| `FLASH_DEEP_POWER_DOWN` | flash placed in low-power deep power-down |
| `FLASH_RECOVERING` | bounded recovery after bus/device error |
| `FLASH_ERROR` | flash unavailable or recovery exhausted |

Flash rules:

- deep power-down whenever idle and Platform policy allows
- no sleep entry during active read/program/erase
- every operation has an explicit timeout
- wake/resume must revalidate device liveness before use
- recovery retries are bounded

## Storage Ownership FSM

| State | Meaning |
|---|---|
| `STORAGE_OFFLINE` | storage unavailable, not initialized, or failed |
| `STORAGE_INIT` | storage owner initializing objects and flash path |
| `STORAGE_FLASH_READY` | flash device ready, filesystem not yet mounted |
| `STORAGE_LOCAL_MOUNT` | local FileX/LevelX mount in progress |
| `STORAGE_LOCAL_READY` | firmware owns storage and internal regions are available |
| `STORAGE_QUIESCE_LOCAL` | local users are being drained before export/install/sleep |
| `STORAGE_PREPARE_USB` | staging/export volume is prepared for host ownership |
| `STORAGE_USB_STAGING_EXPORTED` | host owns USB staging/export volume |
| `STORAGE_USB_STAGING_DIRTY` | host wrote or changed staging/export volume |
| `STORAGE_USB_RELEASE` | host export is ending and firmware is reclaiming ownership |
| `STORAGE_INSTALLING` | package install/commit operation active |
| `STORAGE_RECOVERING` | bounded recovery path active |
| `STORAGE_SAFE_MODE` | normal shell blocked because storage/settings/calibration unavailable |
| `STORAGE_ERROR` | unrecovered storage fault |

Storage rules:

- normal shell requires storage because settings and joystick calibration are required for usable operation
- storage failure routes to safe mode, not normal shell
- all local clients must be blocked before USB export
- firmware must reclaim and rescan staging/export after USB release
- install commit must never authorize a partial package; an interrupted
  single-slot replacement routes boot to the shell for recovery and reinstall

## USB Staging / Export FSM

| State | Meaning |
|---|---|
| `USB_STAGE_OFF` | USB staging/export inactive |
| `USB_STAGE_PREPARE` | staging volume prepared and local users blocked |
| `USB_STAGE_EXPORTED` | USB MSC visible to host |
| `USB_STAGE_HOST_ACTIVE` | host IO observed |
| `USB_STAGE_HOST_DIRTY` | host changed staging/export volume |
| `USB_STAGE_RELEASE_REQUESTED` | user/system requested exit from flashing/export mode |
| `USB_STAGE_RESCAN` | firmware reclaimed volume and is checking contents |
| `USB_STAGE_READY_FOR_INSTALL` | staged package/debug data ready for processing |
| `USB_STAGE_ERROR` | USB staging/export fault |

USB export rules:

- host owns the staging/export FAT volume while MSC is active
- MCU FileX/FAT remains unmounted while host owns the staging/export volume
- USB CDC developer control is not active while MSC owns the staging/export volume in v1
- `B` button is the minimal local exit/cancel input during flashing/export mode
- display may show a static "flashing" or installer screen and then remain mostly inactive
- runtime rendering/audio/gameplay are disabled or policy-limited during export
- MSC export may run while VBUS is present; VBUS is expected during active host export but is not sufficient to enter export by itself
- `thStorage` owns FileX/LevelX, the MSC media bridge, and export/reclaim sequencing, but USB and OCTOSPI clock selection is requested through `thPower`; FW0 routes storage service requests through the storage clock requester slot so MSC export/reclaim request `USB_DEVICE_ACTIVE | OCTOSPI_ACTIVE`, explicit flash/staging provisioning and staged package loads request `OCTOSPI_ACTIVE`, and cleanup releases the storage requester only after FileX/LevelX are closed and the physical flash operation is complete. Flash wake/revalidation and flash deep-power-down commands must both execute while `OCTOSPI_ACTIVE` is held. STOP2 resume and quiesce may therefore acquire this capability temporarily around the corresponding storage-owner command, then release it after the flash reaches its required physical state.
- Quiesce must not rely solely on an early READY/asleep observation: earlier owner work can change Storage before its command is dispatched. FW0 rechecks before dispatch and includes an existing Storage grant or outstanding clock request. Normal sleep, START and battery barriers all suppress Storage's intermediate clock releases. Already-parked Storage with no outstanding grant/request requires no new flash clock.
- An accepted Storage quiesce command retains this protection after an ACK timeout. Power must not erase its result with a new barrier or withdraw its clock until Storage publishes completion. The existing Power service checks that completion; it does not reissue the flash command. A failed late clock release remains blocked and observable until reboot, without automatic release retries. Other owner timeout policies are unchanged.
- The Storage owner also checks its capability, peripheral clock gate and selected kernel-source readiness before issuing deep-power-down. A refused command is an error, not successful sleep; the first-failure probe distinguishes refusal from a command actually attempted. This guard does not choose or enable clocks.
- HW6 evidence `EV-HW6-20260812-P1-CLOCKSTORAGE-039` validates the MSC export/reclaim portion of this requester wrapper: active MSC held the storage requester at `ST=0x3`, selected `CLK_IO_HIGH`, and blocked STOP2; reclaim released storage to `ST=0x0`, returned to `REACTIVE_BASE`, cleared required/managed/readback clock domains, and parked USB/VDDUSB/HSI48 plus PLL2.
- HW6 evidence `EV-HW6-20260812-P1-FLASHINIT-040` validates explicit flash/staging provisioning through the same requester wrapper: flash init requested `OCTOSPI_ACTIVE`, completed erase/LevelX/FileX/FAT provisioning with status `0x0`, released storage clocks with flash/release statuses `0x0/0x0`, and the next MSC export mounted as an intentionally empty staging volume.
- HW6 evidence `EV-HW6-20260814-P1-STORAGEATTACH-063` validates the reset-safe non-destructive attach/check path: attach requested `OCTOSPI_ACTIVE`, woke/probed flash, read JEDEC `1f 42 18`, validated layout, returned storage to `STORAGE_FLASH_READY` with flash in `FLASH_DEEP_POWER_DOWN`, released the storage clock requester, and parked OCTOSPI without erase or format.
- HW6 evidence `EV-HW6-20260814-P1-STOP2STORAGE-064` validates STOP2 post-wake storage recovery: when storage was already attached and flash was in deep power-down, `thPower` temporarily applied storage `OCTOSPI_ACTIVE` during post-STOP owner resume before asking storage/flash to revalidate, then released the requester and re-parked OCTOSPI.
- export prep must not use detached USB-park checks that reject VBUS; detached parking and active MSC export are different states
- reclaim disables the bridge export policy, stops/disconnects USB, closes FileX/LevelX, returns the clock policy to base, then records whether staging/export needs firmware rescan
- normal MSC export must only open an already-provisioned staging/export volume; it must not erase, format, or auto-repair flash as a side effect of host export
- destructive staging/export provisioning is a separate `thStorage` command for manufacturing, bring-up, or explicit recovery, and must be initiated intentionally before MSC export is retried
- explicit provisioning may bootstrap storage/flash from `STORAGE_OFFLINE` / `FLASH_OFF` to the normal flash-ready precondition before it erases and formats only the USB staging/export region
- explicit provisioning may emit sparse SWO lifecycle tokens (`REQ`, `WAK`, `LAY`, `ERS`, `FMT`, `DON`, `ERR`) under [[Debug_and_Observability]] so operators do not need to pause the target to guess completion timing
- MSC entry/exit is an OS service request routed to `thStorage`; temporary GDB helpers are callers of that route, not a separate storage lifecycle
- UI-originated MSC entry and package-install overlay actions must pass system-action admission before `thStorage` receives the request. Admission does not own flash or USB; it only decides whether the action may start now, whether active package runtime must be suspended first, or whether the request is denied because another system overlay is already active. MSC exit remains admitted while the overlay is active.
- HW6 evidence `EV-HW6-20260814-P1-ADMISSION-053` validates this admission layer with the dry-run MSC-enter helper: active `LP_MODULE` runtime was suspended by `thRuntime` before admission returned success, without starting USB MSC.
- FW0 package-page USB transfer scaffold is another caller of that same route: `thUI` may request MSC enter/exit, but `thStorage` still owns export, host ownership, FileX/LevelX open/close, reclaim, and any diagnostic rescan. MSC is transport only: reclaim must not automatically install, launch, or publish package prompts just because files were copied.
- during HW6 FW0 USB/storage bring-up, explicit provisioning and MSC service requests may also show temporary display cues through `thDisplay`; these cues are observation-only and must not decide storage, USB, erase, format, or reclaim behavior
- MSC UI is an overlay: successful reclaim restores the UI page/state underneath the MSC cue; error and recovery states may remain on the MSC overlay until handled.
- FW0 reclaim may run a bounded staging/export root-directory classifier for diagnostics: it opens FileX/LevelX only under `thStorage`, classifies the reclaimed volume as `EMPTY`, `UNSUPPORTED`, `PACKAGE_CANDIDATE`, `MULTIPLE`, or `ERROR`, closes FileX/LevelX before returning, and performs no package import or install writes. This classifier must not decide whether MSC reclaim itself succeeded; safe USB teardown/parking is the transport completion condition. Directories are counted for diagnostics but do not make a single package file unsupported, because host operating systems may create metadata directories. `PACKAGE_CANDIDATE` is a filename-level hint only for exactly one `.egg` file, not an automatic install prompt.
- FW0 retains a read-only 64-byte minimum package-envelope check for one clean candidate. It is an early classifier only, not permission to display `VALID` or install. Explicit package scan follows it with full native preflight. The legacy envelope reason remains envelope-specific; the separate workflow probe reports the full preflight status, failing scene ID and reason.
- Selecting `PACKAGE INSTALL` from the PACKAGE menu asks `thStorage` to scan the reclaimed staging volume. This is the first point where product UI decides whether copied files should be considered for package install.
- That explicit selection discards the paused game before scanning: `thRuntime` must complete installer admission and retire the machine, audio, and display session before `thStorage` begins. Merely opening the PACKAGE menu does not discard it. Failed retirement prevents the scan; validation must not bypass the active-machine guard.
- After scan/validation cleanup, a bounded installer-complete or installer-error command returns Runtime to the shell before the result is published. There is no paused session to resume, including when validation fails or the user backs out of a valid prompt. The previously installed egg remains available for a fresh launch; scanning and validation alone do not erase or replace it.
- Pressing `A` on a valid package prompt currently uses the bounded `65536`-byte bring-up path. The product replacement reopens the staged `.egg` under `thStorage`, validates it without a full-RAM copy, publishes `PENDING`, chunk-writes and verifies the active package slot, then commits `VALID` last.
- After a product commit, `thStorage` publishes an installed-package handle source rather than a complete installed-RAM copy and reports `INSTALLED` to the package browser. Pressing `A` then asks `thRuntime` to validate required metadata and activate the package. Install and launch remain separate user actions.
- Runtime never reads FAT/FileX. A package must be exited before installer admission replaces its active package context. The persistent A/B write/index/select/boot-launch path and bounded installed-package audio reader are target-proven bring-up behavior. Full pre-commit validation is implemented and locally tested but awaits target acceptance. Single-slot migration, streamed MSC installation without the complete staged-RAM bridge, reset injection at every install stage, uninstall, package quarantine, and generalized installed-asset coverage remain open.
- HW6 evidence `EV-HW6-20260813-P1-PKGMSC-043` validates the earlier package-page force-rescan path that auto-prompted after reclaim. That behavior is now classified as bring-up scaffolding only; product MSC remains transport-only, and package selection/install belongs to the package browser. HW6 evidence `EV-HW6-20260813-P1-RUNTIME-044` validates the runtime-host installer overlay around that earlier scaffold; it does not define final package-browser UX.
- if MSC export detects an unformatted or invalid LevelX/FileX staging volume, it reports recovery-required state and leaves formatting to the explicit provisioning command
- normal boot may ask `thStorage` to run a USB boot-park cleanup command; this command only parks generated USB device hardware and refreshes clock readback, and must not mount FileX/LevelX, initialize package storage, expose MSC, or prove storage readiness

## USB Data-Host Detection And MSC Gate

VBUS detection and MSC export are separate lifecycle gates.

VBUS may:

- wake power/USB policy
- enable charger and external-power handling
- allow lightweight USB protocol detection where power policy permits it

VBUS must not:

- directly prompt for installer/export mode
- directly hand staging/export storage to USB MSC
- directly quiesce active gameplay or runtime storage ownership

Preferred v1 gate model:

| Gate | Meaning | Storage Consequence |
|---|---|---|
| `VBUS_PRESENT` | external power is present | charging/power policy only |
| `USB_ACTIVITY_DETECTED` | USB reset or equivalent protocol activity from a real data host was observed | host detection may continue; no MSC storage export |
| `USB_ENUMERATED` | a lightweight USB personality reached successful host enumeration/configuration | PeepOS may expose a USB-host-available status or offer installer/export |
| `MSC_AVAILABLE` | user/system policy allows the installer/export offer | UI may prompt for MSC entry |
| `MSC_ACTIVE` | installer/export entry accepted and MSC personality active | `thStorage` quiesces local users and exports staging storage |

Rules:

- actual USB protocol activity or successful enumeration is required before MSC availability is offered.
- Diagnostics must label one-time MCU VBUS samples as external-power samples, not host proof; MSC activation, USB configuration, and SCSI/media callbacks are data-host proof in FW0 export captures.
- FW0 exposes a USB availability scaffold in the owner state-machine probe: external-power-present is PMIC/MCU VBUS evidence, data-host-seen requires MSC SCSI/media traffic, msc-available is future UI eligibility only, and msc-active means host currently owns staging/export. This state does not start MSC by itself.
- a charger or USB-C power bank that provides VBUS without usable USB data must remain an external-power/charging case and must not trigger an MSC prompt.
- lightweight host detection/enumeration may run while gameplay continues when Platform policy allows it.
- pre-MSC detection should be lightweight control/status or protocol detection only; it is neither MSC storage export nor the CDC developer personality unless explicit dev-mode policy selects CDC.
- lightweight detection must not mount/export MSC media, relinquish flash ownership, run SCSI/block traffic, or expose host writes before installer/export entry.
- MSC entry must quiesce runtime/storage clients before host ownership of the staging/export FAT volume.
- the active USB personality may re-enumerate when switching from lightweight detection to MSC.
- exact pre-MSC descriptors and USBX implementation detail belong to the USB owner implementation and validation, not package/runtime code.

## USB Personalities

PeepShow v1 uses mutually exclusive USB personalities.

| Personality | Interface | Storage Owner | Purpose |
|---|---|---|---|
| normal installer/export | MSC only | host owns staging/export while mounted | universal package copy and artifact export |
| developer console | CDC only | firmware / `thStorage` | structured package upload, live-safe Platform tuning, telemetry, and capture commands |

Rules:

- VBUS attach alone must not enter or prompt for MSC installer/export behavior.
- boot USB parking is not a USB personality and not data-host detection; it is firmware-owned cleanup of PCD/USB clock/VDDUSB/HSI48 state before normal runtime.
- flash/staging provisioning is not MSC entry; it is an explicit `thStorage` maintenance command that may erase and format only the USB staging/export region. HW6 evidence `EV-HW6-20260812-P1-FLASHINIT-040` validates this as a destructive provisioning path, not as a side effect of MSC export.
- after USB data-host detection/enumeration and explicit installer/export entry, normal user transfer uses the MSC personality unless explicit dev-mode entry policy is active.
- CDC developer mode must not expose MSC at the same time in v1.
- CDC package upload writes through firmware-owned staging and `thStorage`, not a host-mounted FAT volume.
- CDC live tuning uses owner-routed, typed, validated Platform knob commands; it must not write raw memory directly.
- composite `MSC + CDC` is future work and requires new validation before use.

## Installer Mode Behavior

The shell MSC enter/reclaim, package scan/install and PLAY paths use a bounded
owner-routed workflow. `thUI` accepts the action without waiting for admission or
storage. `thDisplay` must finish the initial `STARTING` transfer before runtime
preparation and storage work are dispatched. Later stage notifications show
reading, validation, erase, writing, verification, commit and loading activity.
They are observation-only and may be coalesced/skipped if a stage finishes
before the display consumes it; the first notice is mandatory.

Only one workflow is accepted at a time. Repeated input does not queue another
install, and normal animation/redraw cannot overwrite its busy notice. Completion
is retained until `thUI` consumes it even if the notification queue is full.
Critical power/shutdown display commands are not suppressed. STOP2 is blocked
while the workflow or candidate validation is active; normal policy resumes
after completion. PLAY/boot loader errors restore `SHELL / REACTIVE / RUNNING`
and request the recoverable package error prompt, not the locked fatal shell
error page. B returns to package tools and START reaches the shell menu without
retrying the failed egg. Shell buttons and joystick navigation do not depend on
the failed package lifecycle. Terminal installer errors retain failure
diagnostics but return runtime ownership to the shell. Absence of a package
still uses EGGLESS; neither recovery path erases installed data.

No clock profile changes accompany this workflow. Phase wall times, sampled
HCLK and clock-policy OSPI frequency are recorded for target measurement.
These are not CPU-utilization measurements. The existing MSC capability request
selects 160 MHz; an otherwise unopposed flash-only package request uses the
24 MHz base profile. Hardware acceptance and the exact observation limits are
listed in [[Package_Workflow_Validation_Runbook]].

Installer/export mode is mostly unusable by design.

Allowed behavior:

- static Sharp Memory LCD status screen
- minimal input monitoring, especially `B` to exit/cancel when safe
- USB MSC host transfer
- no CDC developer control unless the active personality is explicitly developer CDC mode
- storage owner staging/rescan/install flow
- diagnostics explicitly allowed by policy

Disallowed behavior:

- active gameplay
- normal runtime audio
- non-installer storage clients
- host and MCU writing the same FAT/staging region simultaneously

## Platform Update Boundary

Package install and Platform firmware update are separate.

Normal package install consumes `PeepPkg` package data and commits validated package/content blobs and indexes.

Future Platform firmware update consumes a distinct Platform update artifact and must enter Platform-owned update/recovery policy before any firmware image is applied.

Rules:

- a Platform update artifact may arrive through MSC staging/export after host release.
- a Platform update artifact may arrive through CDC developer upload if developer mode supports that command family.
- both transfer paths must feed the same Platform-owned validation and apply flow where both are supported.
- `thStorage` may store or stage the artifact, but it does not decide firmware trust policy.
- package manager validation must reject Platform update artifacts as packages.
- the update flow must preserve or document recovery from failed update before production use.
- exact bootloader layout, update-slot strategy, signature enforcement, and protection settings are deferred until flash layout and Platform lifecycle are stable.

## Save and Settings Rules

### Joystick Calibration Records

The protected calibration region begins at `0x00020000` and is not
host-exposed. FW0 uses its first two 4 KiB sectors as calibration records A and
B; the rest of the 64 KiB region remains reserved for later Platform
calibration records.

- each record contains an explicit little-endian format version, generation,
  fixed joystick payload, CRC32, reserved bytes, and a separate commit marker
- `thStorage` is the only thread that scans, erases, programs, verifies, or
  commits these records
- a save preserves the selected record, erases and verifies the alternate
  sector, programs and verifies the body, writes the commit marker last, then
  rescans before publication
- boot selects the newest valid generation using wrap-safe comparison; an
  erased region produces no selection, while same-generation records with
  different payloads are a conflict and are not overwritten automatically
- normal joystick input is gated until boot resolution completes; no valid
  selection routes the shell to button-navigable joystick calibration

- Package saves and package-owned settings use [[Package_Save_Settings_API_Contract]].
- settings writes must be power-fail safe
- BLE pairing/bonding records must be power-fail safe and preserve the last valid record on failed update
- persistent fault-log writes must preserve the previous valid record on failed update
- joystick calibration must be available before normal shell/game input is considered usable
- save schema versions must support migration paths
- write frequency assumptions and wear strategy must be documented
- save/settings regions are not host-writable
- package-owned settings are separate from Platform settings/config

## Failure Policy

Storage failure is platform-critical.

If settings/calibration/storage cannot be validated:

- normal shell must not start
- route to `STORAGE_SAFE_MODE`
- expose diagnostics or USB recovery if safe
- never allow gameplay/runtime launch

If external flash is unavailable:

- package/runtime assets are unavailable
- saves/settings may be unavailable
- install/update is unavailable
- safe mode is required

## Validation Cases

### Tagged Scene and Presentation Read Transport

Reader API 4 exposes source Acquire/Release and keyed Submit/Finish/Cancel for
Scene and Presentation. Acquire returns the mounted identity and its lease in
one short metadata critical section. The caller must check that source against
the package it intends to load. The lease prevents remount during idle gaps;
release refuses outstanding reads, including unconsumed completed results.

The RTOS asset-read bridge submits to the existing Storage executor. Every read
is bounded by the current reader-window budget; destinations cannot overlap any
outstanding client buffer. Audio retains its existing adapter and priority.
Scene/Presentation completions cannot change the legacy audio request status.
Aggregate Storage service/completion counters include all clients, while the
legacy request fields still describe Audio only.

Begin returning OK means the caller must retain the destination until Finish
returns OK or Cancel returns OK. Finish's operation status is separate from the
result's I/O status and cancellation flag. A failed notification send can race
an older queued Storage wake: if Storage already owns the destination, Begin
returns its key and the caller must collect the cancelled completion. Bounded
wait timeout never authorizes destination reuse. The caller must explicitly
cancel/retire remaining work without spinning.

These APIs do not replace package/USB mode admission or owner quiesce barriers.
Future loader/cache callers must join those barriers before becoming active.
No larger machine package capability is advertised by this transport increment.

### Package-owned immutable asset residency (2026-11-03)

Runtime can bind one fixed byte cache to a verified, leased package parent.
This storage is disjoint from Scene, graphics, proof scratch, parent controls
and read destinations. The HW6 allocation uses `package_asset_cache_bytes`
(currently 16,384; zero disables it) and `package_asset_cache_entries`
(currently 128) from the knobs system. It introduces no heap or retained
borrower pointers. Scene and Display budgets are not reduced to fund it.

Only explicit asset reads participate. Ordinary verification/metadata reads
retain their existing keyed Storage path. Cache identity includes the parent,
full mounted source, continuously held source lease and complete read port.
Park/Resume and Scene replacement retain residency; Close, drain or transfer of
the source pin detaches it. A new lease or package starts cold. Keys are package
byte ranges, never Scene IDs or CRC equality alone. A contained range may hit.

An asset hit copies into the caller's validated private destination and returns
`cached=1`, with no outstanding read or completion key. It does not fabricate a
Storage acknowledgement. A miss follows the existing bounded Submit/Finish/
Cancel protocol. Only successful, uncancelled Finish stores bytes; cancellation
intent prevents insertion even if physical completion races cancellation.
Destination ownership on misses is unchanged, including failed cleanup.

The byte/entry rings use bounded FIFO replacement. Overwritten ranges are
invalidated; oversized reads bypass insertion. Cache counters distinguish hits,
misses, copied bytes, stored bytes and evictions. They describe actual byte
reuse, not optical presentation, physical sleep or CPU-exclusive timings.
Residency is an optimization: capacity pressure must reload correctly and
never skip semantic admission or change package replacement barriers.

### Candidate Workspace Reservation

The Storage candidate buffer is now the resident view of one fixed
`ps_package_candidate_workspace_t`. Staged scan/install acquire a nonwrapping
reservation before loading bytes. The reservation remains held across Runtime
validation and, for installation, persistent programming. Finish releases it
only after those consumers retire; a failed load releases its unused loan.
Finish without the matching resident reservation cannot program a candidate.
Scan acceptance additionally permits the explicit successful detached path,
after all source/workspace reservations have retired. Existing Runtime
admission/abandonment remains the authority for
when Storage may call Finish.

The same memory has a detached-verification view containing the coordinator,
decoded scene, cross-scene workspace, bounded read window and metadata arenas.
There is no second candidate-sized allocation or heap. Storage alone changes
the reservation; Runtime may borrow the published view but cannot recycle it.
Explicit nonzero metadata budgets retain the fixed split API. Installation
requests a demand-partitioned view (metadata budget zero): core catalog checking
may use the whole arena, with Scene controls supplied but no Scene byte loan
yet. After the core catalog is validated and its spans retired, media planning
reserves exactly its retained spans plus native alignment. The remaining suffix
becomes the Scene arena before any Scene borrower starts. Runtime changes only
its private borrowed view, never Storage's reservation, token or total capacity.
Media pointers are not moved; later Scene checks retain that fixed boundary.
Insufficient combined capacity fails explicitly, with normal retirement required.
Source bytes must not overlap this scratch. Resident and verification loans
exclude one another. Verification READY is not retirement: release requires an
idle or CLOSED coordinator with no pending read, source lease or owner guard.
Stale release tokens cannot release a later reservation.

Terrain Scene inspection uses a compact decoded layout without the unused
viewport tile/block cache. All decoding, routing, collision-reach checks and
initial projection still run within the actual granted inspection suffix.
This layout is never published for playback. The checker separately computes
the full runtime layout, including viewport caches, graphics, instance controls
and terrain working set, against the existing target Scene capacity. The reach
proof may be reused for pure sizing only while its exact immutable inputs remain
retained; replanning does not write beyond the inspection arena or relocate its
borrowers. After inspection retirement, startup requests the calculated full
Scene loan and reconstructs/checks that layout before execution. The smaller
installer suffix is therefore not an additional gameplay working-set limit.

Regression coverage includes the original 42,596-byte animated dungeon through
the production installer continuation, refusal with an undersized runtime budget,
pure-replan versus full preparation equivalence, and launch/clip-resume tests.
Hardware installation now passes for this package; launch subsequently reaches
the unchanged overall deadline during initial output preparation. Launch success
is not claimed by the installer acceptance.

Map fault recovery treats CLOSING viewport loan returns as bounded Runtime
continuations, not as waits for unrelated owner notifications. Pending reads
still wait for their owner; failed loan returns are not runnable continuations.
No timeout, source verification or ownership requirement is relaxed. The retained
`g_ps_map_launch_timing` record separates elapsed launch stages and inspection
subphases, freezing at playback readiness or first failure before cleanup.
It includes scheduling waits, not CPU-exclusive or optical completion time.
Native readiness/wait/freeze tests and the firmware build pass; recovery timing
and launch cost still require the next hardware capture.

Staged machine scan/install first use the detached view with a retained FileX
source, then the resident view after source retirement. Embedded machine
installation binds immutable internal-flash bytes to the detached view.
Storage serves one bounded candidate read per service call. Runtime advances
the coordinator on ready turns or completion notifications; pending reads do
not create a busy polling loop. A full notification queue retains a due flag;
the existing owner loop can consume it without a new timer or thread.

For embedded validation, Runtime keeps its granted transaction clock through
coordinator closure and final resident preflight. Staged validation uses separate
Runtime transactions for detached and resident phases, while Storage retains
its ownership across both. The coordinator borrows its transaction reservation;
dropping its borrow does not release the transaction clock. Runtime commands
cannot change the active validation context, and quiescence requests cancel
without an early acknowledgement. Cancellation, deadlines, power overlays and
source-mode changes prohibit installation. A failed final clock release leaves
the transaction quarantined; it does not acknowledge retirement or retry the
clock operation. Storage collects detached admission retirement, clears the
candidate broker, closes any retained FileX session, and releases scratch. For
staged candidates it then loads the resident bridge and collects a second
admission result before normal install/park completion.

The former equal split is no longer the installation policy. Native installation
tests use the same demand partition, not a fixture-specific host split.
An explicit arena-capacity refusal may use the original resident preflight,
which independently validates the complete package and display. Read, integrity
and semantic failures do not fall back. Successful detached validation also
still runs that resident bridge: semantic READY alone never permits an install.
This temporary duplicate validation is install-time work, not gameplay overhead.
Display's independently retained candidate copy remains unchanged after timeout.
There is no new package limit or hardware installation/power claim.

### Automatic ordinary/MAP package routing (2026-10-21)

Staged installation and installed boot select the ordinary or MAP verifier from
the completed bounded structural index, not a debugger flag or a retry after
ordinary verification fails. Any MAP roles require at least one map, at least
one tile bank and exactly one binding chunk. Partial roles refuse publication.
This is a route hint only: integrity, metadata, Scene, instance and display
admission still run before installation or playback is accepted.

Storage classifies the installed raw source under a reader lease before mount
publication. Its index scratch is explicitly Storage-owned and separate from
Runtime planning and candidate verification scratch. It reads the header,
table and footer, not a whole-egg RAM copy. Publication includes the route and
mount epoch/generation/size together; Runtime checks that identity before
starting the chosen path. Read/classification/park failures prevent publication.
Runtime cannot reinterpret an in-flight transaction by changing a debug switch.

MAP inspection supplies shared-instance planning when required by the graph;
ordinary eggs retain their existing verifier. The old map enable/disable GDB
helpers are compatibility notices only. Normal PACKAGE INSTALL and boot need
no debugger configuration. This firmware routing change does not itself enable
public Studio map export or animated tiles. Hardware qualification is pending.

### System Validation

1. flash probe/config/read/program/erase succeeds with bounded timing
2. flash deep power-down and wake/revalidate path works
3. local mount reaches `STORAGE_LOCAL_READY`
4. storage failure routes to `STORAGE_SAFE_MODE`
5. VBUS-only charger/power attach does not prompt for or enter MSC mode
6. USB data-host activity/enumeration is detected before MSC availability is offered; normal boot USB parking is explicitly not MSC availability
7. USB MSC exports only an already-provisioned staging/export volume and never auto-formats it during export
7a. reset or fresh boot uses non-destructive storage attach/check to restore flash-ready state without erasing or formatting
8. settings/saves/installed blobs are never host-writable
9. host write/read/delete smoke succeeds on staging/export volume; HW6 evidence `EV-HW6-20260812-P1-MSCSMOKE-041` validates create/read persistence across eject/reclaim/export and delete followed by clean reclaim on the freshly provisioned staging volume
10. firmware reclaim safely returns staging ownership to firmware; any staging classifier is diagnostic/package-browser input and must not auto-install or auto-launch on MSC exit
11. package install never launches a partial image; interruption after the pending marker enters the shell and requires reinstall
12. runtime asset reads use [[Package_Asset_Loading_API_Contract]] over raw installed blob storage, not FAT/FileX
13. installer/export mode keeps display static and only minimal input active
14. logs/screenshots/debug exports are copied into staging/export without exposing internal regions directly
15. persistent fault-log ring preserves previous valid records and is not host-exposed
16. v1 USB personalities are mutually exclusive: MSC mode exposes no CDC developer control, and CDC developer mode exposes no MSC staging volume
17. CDC package upload routes through firmware-owned staging and package validation
18. package install rejects Platform update artifacts and never rewrites Platform firmware regions
19. future Platform update staging uses its dedicated protected raw region and routes through Platform-owned update validation rather than package-manager commit

Related:

- [[Storage_Index]]
- [[USB_Development_Mode_Contract]]
- [[Package_Manager_State_Machine]]
- [[USB_MSC_Bring-up_and_Recovery_Runbook]]
- [[HW6_DMA_Map]]
- [[HW6_Pin_Ownership_Matrix]]
- [[Power_and_Sleep_Policy]]
