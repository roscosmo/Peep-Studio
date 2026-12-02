# PeepOS API159 browser backend — transport version 1

This is a self-hosted browser runtime for public PeepOS authoring, preview and
admitted egg compilation. It is not Studio or a new game executor. No Python,
Electron, companion process or developer tools are required on end-user devices.
The worker has no private qualification, eval or finished-example operations.

## Hosting and initialization

Extract the complete distribution under one same-origin directory. Serve over
HTTPS (localhost HTTP is acceptable for development), not file://. Serve .js/.mjs
as JavaScript, .wasm as application/wasm and .json as application/json. Do not apply
SPA fallback HTML to missing runtime files. No cross-origin isolation, SharedArrayBuffer,
server RPC, COOP/COEP or threads are required. Allow worker-src 'self', connect-src
'self', and script-src 'self' 'wasm-unsafe-eval' under CSP; test stricter deployment
policies against your chosen browser. Python and all dependency wheels are local
runtime/ files. No CDN request is required by this distribution.

```javascript
const worker = new Worker(new URL('./peepos/worker.js', location.href), {type:'module'});
worker.postMessage({id:1, kind:'init'});
// response: {id:1,result:{manifest,hello,versions,pyodide}}
```

Use unique correlation IDs and a pending-request map. Worker replies are
{id,result} or {id,error:{code,message}}. Initialization is once per worker; replace
a worker after failed initialization. init checks actual service.hello API against the manifest and
protocol 1. Read returned versions rather than inferring Python from old lock-file
metadata. manifest.json identifies exact source, packaging provenance and hashes.
A qualification_candidate has uncommitted packaging and/or backend sources and is not a release build.
The --backend-worktree option is for precommit worker qualification only; it records
per-file source hashes and a base commit, with no claimed committed backend revision.

All operations are serialized inside the worker. Studio must also serialize its
revision-sensitive UI/preview operations and use returned revisions, never send
several commands with the same stale project_revision. Worker replacement loses
in-memory sessions. There is no filesystem persistence, autosave or service worker.
Installation-free does not imply offline across reloads: Studio owns caching,
IndexedDB/OPFS and recovery. Once all resources are served locally, no outside
network service is involved.

## Public service operations (kind: rpc)

```javascript
worker.postMessage({id:2,kind:'rpc',request:{
  protocol_version:1,id:'hello',operation:'service.hello',params:{}
}});
// result is the unchanged public envelope: {protocol_version,id,ok,result|error}
```

Transport errors and public service errors are separate. No PoC measurement wrapper
is present. Discover commands/schemas/capabilities from service.hello and the loaded
Scene. RPC has the existing 1 MiB JSON request limit. Keep authoring/save,
preview, export readiness and hardware qualification separate. Do not rebuild an
egg for ordinary editing or rendering; honor preview_update/preview_snapshot and
revision invalidation fields. project.build_package remains an explicit operation.

## Browser files (kind: transport; not authoring commands)

Send {id,kind:'transport',request:{operation,...}}. These operations only manage the
worker's virtual filesystem; they do not edit the active document model.

- project.allocate -> {root}. Allocates a unique worker-local /work/*.peepproj path.
  Then public project.create({path:root,execution_semantics:'terminal_order_v1'}).
- project.import({data_base64}) -> {root}. ZIP must contain project.json at its
  root, not a wrapper directory. Then public project.load({path:root}).
- project.export({root}) -> {data_base64,mime_type}. First invoke public project.save
  with the current revision; export contains saved files, not unsaved session edits.
  Save the resulting ZIP to a browser download or Studio storage.
- file.write({root,path:'imports/unique-name.png',data_base64}) -> {path,bytes}.
  New imports/ paths only; overwrite and source-document editing are refused.
  Register/use that path through public asset/map/audio commands. Uploading bytes
  alone does not add an asset to the project. Choose a new path for replacements.
- file.read({root,path}) -> {path,data_base64}. Reads an existing project resource
  for Studio's asset display. It is not a route to backend or host files.

Archive/individual-file transfer is limited to 64 MiB; expanded archive <=64 MiB,
<=10,000 entries. Duplicate/case-colliding, traversal and nonregular entries fail.
Roots are worker-issued; never construct OS filesystem paths. No user project is
bundled. project.build_package returns package.blob_base64 and package.sha256;
create a Blob/download without modifying package bytes. Device limitations remain
as reported by build_issues, Scene export_ready and the build response.

## Preview, audio and ownership

Use public project.preview_reset, preview_input, preview_advance and preview_debug.
Supply project_revision and (after reset) preview_revision; debugging also uses
its debug_revision. Strict Run rejects incomplete executable work; editing/Save
remain possible. Ordinary terminal-order non-map editing/preview does not imply
non-map terminal-order device export.

Decode framebuffer.data_base64 as packed 1bpp: row_stride_bytes, MSB first; set bit
is black. Use width/height from the response. Draw only the returned committed
framebuffer (or preview_snapshot), not speculative debugger state.

Prepare audio with public project.audio_audition, which returns audio.wav_base64.
Decode/cache it with Web Audio; unlock/resume AudioContext from a user gesture.
Do not audition/recompile on every input. For scoped playback negotiate
scope_host:{version:1} on preview_reset (and audio preparation when required).
Process returned scope_input generation/snapshot_required and scope_audio records:

1. Send preview_input_snapshot with focus_generation and the actual held_sources
   when requested. Input press/release uses the current focus_generation; never
   replay held controls into a new recipient.
2. For scope_audio.pending_stop, stop actual matching Web Audio sources and await
   their ended callbacks. Only then call preview_audio_stop_complete with the
   matching audio_token and success:true. Report failure rather than fake success.
3. Complete a pending scope_menu transition through preview_menu_finish with its
   menu_token, current focus_generation and real held_sources.
4. Drain queued audio via preview_audio_take; play returned audio_commands using
   cue_id, volume/255 and audio_scope. Never play one response twice.
5. On blur/background or host interruption use preview_suspend, settle audio stops;
   preview_resume supplies current focus generation/held snapshot when required.
   Resuming a suspended menu returns to that menu, not implicitly to gameplay.

Advance preview from elapsed monotonic browser time with at most one request in
flight. Include elapsed work time; do not independently animate sprites in JS or
pack future LPBAM frames. Stop the ordinary tick/input pump while the debugger owns
execution; its explicit advance/step/continue commands control time and logic.
For complete endpoint details follow the pinned contract snapshot, especially
Input_Focus_API_Contract, Preview_Debugger_Foundation and Menu_Component_Contract.

## Dependency/provenance boundaries

Pyodide is pinned to 0.29.3. dependencies.lock.json gives every bundled dependency's
original URL, exact version, SHA-256 and size. Its Python wheels deliberately use
the Pyodide-compatible versions, not the desktop requirements.txt versions. The
worker reports actual CPython/package versions. Third-party wheel licenses are
retained inside their archives; runtime/LICENSE is Pyodide's upstream license.
SHA256SUMS.txt covers delivered files; the archive has an adjacent .zip.sha256.
Verify the release hash before deploying; hashes served beside a compromised
artifact are not independent authenticity proof.

## Game-design contract pack

Each qualified prerelease also publishes a smaller, read-only contract pack for
game-design and narrative agents. It is built from
`contracts/game-design-manifest.json` at the same full source commit as the
browser backend and contains the current public capability contract, schemas,
mechanic index, actual `service.hello`, logic-only canonical examples and a
ready-to-use agent prompt. It does not contain firmware, binary artwork/audio,
Peep Studio source or a runnable backend.

The release assets are:

- `peepos-game-design-api<API>-<SHA12>.zip`
- `peepos-game-design-api<API>-<SHA12>.zip.sha256`
- `peepos-game-design-api<API>-<SHA12>.metadata.json`

Check the ZIP hash and metadata before use. The metadata records the complete
PeepOS commit, API/protocol versions and every included file hash. A worktree
candidate is useful for local review but is deliberately rejected by release
publication; only the committed pack paired with the browser artifact is
publishable.

This distribution introduces no new gameplay or firmware semantics. Desktop worker
acceptance results are supplied separately; no fresh Android, browser audio-device,
full combat hardware or Studio UX qualification is implied by packaging.

## API151 Animated Move and projectiles

Discover `scene_machines.animated_move` and `scene_machines.projectile` through
`service.hello`. Their `hardware_validation: reference_fixture_tested` values
refer only to the documented HW6 reference fixtures (2026-11-17 and 2026-11-18).
They do not certify arbitrary authored content or Android performance.

Animated Move uses `scene.animated_move.set/remove`, action `movement.start`,
and condition `movement.busy`. Ordinary machine responses and reusable behavior
responses are supported. Behavior editing supplies `behavior_ref`; the actor is
Self and completion is a local input. Callable-flow starts are unsupported.

Projectile editing uses `scene.projectile.set/remove` and `projectile.launch` in
ordinary terminal-order machine responses. Bind owner, actor, separate visual,
facing/direction, target group, range/terrain policy, travel timing, optional typed
impact input and hit/miss/blocked completion destinations. Reusable-behavior and
callable-flow launch actions are unsupported; do not offer them as executable.

Both support incomplete save, authored-path diagnostics and undo/redo. Strict Run
and export still require complete references and resource admission. These are
public RPC commands; project ZIP and asset-byte IO remain browser transport calls.
Do not add a JavaScript movement/projectile engine: send input and elapsed time to
the worker and display its framebuffers. Arrival/impact are delivered by backend
completion semantics, not by a Studio animation-end callback. Continue using the
existing focus, held-input and audio-stop protocol above during menu/host changes.

API151 release publication requires general worker acceptance plus separate
Animated Move and projectile reports bound to the same archive SHA-256. Reports
cover public descriptor editing, incomplete save/reopen, undo/redo, playback,
menu/shell interruption and native/browser egg equality. Fixture construction is
through public desktop authoring commands; feature edits/execution are then tested
inside the actual packaged worker. This is not full Studio usability acceptance.

## API152 ordered group continuations

Use the existing response graph and `group.next` Completed edge. Actions,
decisions, sequential groups and explicit State/self-transition terminals may
follow a group. Do not strip destinations or synthesize relay events. Discover
support through `gameplay_groups.device_subset.continuation: response_graph`.
The wire extension is RSP1 v10 and requires matching device firmware. Older
source and tail-Stay group encoding remain compatible.

Publication additionally requires the `group-continuation` worker report for
API152+, bound to the same archive SHA-256. It covers public editing, undo/redo,
save/reopen, ordered preview, rollback and browser/desktop egg equality. Native
installed-runtime tests are separate; no new physical-device or Android result
is implied by this browser report.

## API153 target-scoped authoring

Use `service.hello.target_authoring` as the HW6 palette authority. Every context
separates `author_save`, `strict_preview`, `build_supported`,
`installed_runtime` and `hardware_qualification`. Do not infer support from the
older generic `runtime` or `export` fields.

Loaded, edited and validated projects expose `target_issues`. A transaction that
newly introduces compatibility-only source fails atomically with
`TARGET_AUTHORING_UNSUPPORTED`. Existing compatibility source still imports,
saves, undoes/redoes and can be removed; strict Run fails with
`PREVIEW_TARGET_UNSUPPORTED` before execution. This differs from incomplete use
of a supported semantic, which remains saveable and reports `execution_issues`.

The packaged-worker target-authoring qualification covers discovery, atomic
host-only machine-State condition rejection, compatibility-source save/reopen,
strict-Run refusal and Remove/undo/redo. It uses only public worker transport and service RPCs; the
internal Python regression switch is not exposed by the worker.

## API154 objectless map Scenes

An installed map Scene may contain zero visual objects. It still requires a map,
a participating machine and an entry State, but Studio must not synthesize a
Player, marker or invisible anchor. `target_authoring.package_requirements`
reports `minimum_visual_objects_per_scene: 0` and map export profile revision 10
advertises `objectless_map_scenes`.

The packaged-worker qualification creates this Scene from an empty project,
paints a native map, previews and builds it, adds and deletes the only ordinary
object with undo/redo, then saves/reopens and verifies deterministic package
bytes. This qualifies browser authoring, preview and compilation; physical HW6
installation remains a separate result.

## API155 Scene lifecycle

`project.apply_commands` supports `scene.delete` for incremental projects. The
worker may delete an ordinary Scene, the package-entry Scene or the last Scene.
Deleting the entry clears it to `null`; no replacement Scene is generated.
Scene-owned content is removed while independent catalog assets remain.

Incoming Scene references are preserved and returned as exact authored-path
execution diagnostics. The unfinished project can be saved, exported and
reopened, while strict preview and package build remain unavailable until the
author repairs those references and supplies an executable entry.

The packaged-worker qualification exercises ordinary and last/entry deletion,
undo/redo and empty-project save/export/import/reopen. This is browser authoring
and persistence coverage only; Scene deletion is not an installed runtime action.

## API156 targeted Scene entry thumbnails

`project.scene_thumbnails` accepts an optional `scene_id`. With that field it
returns one entry framebuffer and compiles only the selected Scene, its
transitive Scene destinations and referenced assets. Omitting the field retains
the package-wide legacy operation.

Each filtered result includes a stable dependency identity, dependency Scene
IDs and explicit invalidation categories. Editor layout, unreferenced Scenes and
running preview state are excluded. Thumbnail generation does not replace,
restart or advance a live preview. Menu/inventory Scenes use the existing
`scope_host: {version: 1}` negotiation on this operation.

## API157 received values and callable writable bindings

Typed receiver responses may compare their current `int32`/Boolean argument with
a literal, variable, Self property or world reference through `input.compare`.
They may pass that argument into a bounded callable and apply it to a separately
bound writable variable/property. Dynamic outgoing payload construction remains
unsupported. Received `set`, `add` and `subtract` writes to variables saturate to
the variable's declared bounds; Studio should present the bounds as the invariant,
not as a per-action Clamp option.

Callable parameters also include writable `visual` and `facing` bindings.
Ordinary calls resolve existing object/Facing ownership; reusable behavior calls
resolve each instance's Self visual and Facing property independently. Studio
must use the public callable and machine/response commands and must not create
relay events or hidden scratch values.

The API157 release qualifier exercises public editing, discovery, undo/redo, ZIP
save/reopen, repeated-at-bound preview execution, ordinary and reusable bindings, and byte-identical
native/browser egg compilation in the actual packaged worker. Read
`Studio_API157_Received_Values_and_Callable_Bindings.md` from the pinned contract
snapshot for exact source forms and limitations.

## API158 bounded branch convergence

Ordinary, reusable-behavior and actor-output response graphs may connect two or
more branches to one later node. Discovery reports `branch_convergence: true`,
`multiple_incoming_edges: true` and the shared-tail execution rule. The selected
branch reaches that tail once; diagram order, terminal State changes, queued
event ordering and root-transaction rollback are unchanged.

Studio should draw a real graph join and retain the shared node identity. It
must not clone common actions, insert relay events or generate a hidden State.
The API158 release qualifier exercises public editing, both branch outcomes,
undo/redo, ZIP save/reopen and byte-identical browser/native egg compilation.
Read `Studio_API158_Branch_Convergence.md` from the pinned contract snapshot.

## API159 visual placement and Scene backgrounds

`scene.background.set` authors an ordinary Scene as White, Black or Map. White
and Black do not require a generated fill object. Map uses the attached map
asset's base colour across the complete camera viewport, including pixels beyond
the map bounds. Invalid map/background combinations remain saveable unfinished
source but block strict preview and build.

Map entities may retain semantic visual placement with horizontal
left/center/right, vertical top/middle/bottom and optional signed pixel nudges.
Preview and export lower that source to existing world-position offsets; no new
runtime action is generated. Duplication and actor templates retain the semantic
source and independent visual identities.

The API159 release qualifier uses only public worker operations. It checks
discovery, atomic edits, undo/redo, ZIP save/reopen, a full black preview canvas,
semantic alignment lowering and byte-identical browser/native egg compilation.
Physical HW6 appearance is not implied by browser qualification. Read
`Studio_API159_Visual_Placement_and_Scene_Backgrounds.md` from the pinned
contract snapshot.

## API160 ordinary response State and local-time conditions

Ordinary `terminal_order_v1` responses may use machine-State, local-time
availability and local-time-range decision nodes in public preview and map
package export. The installed path uses RSP1 revision 13 and one copied
local-time snapshot per external event chain; no browser-only relay or scratch
variable is generated.

The API160 release qualifier uses only public worker operations. It checks
discovery, atomic response editing, diagram-order preview, undo/redo, ZIP
save/reopen and byte-identical browser/native egg compilation. Reusable
behaviours remain excluded from these State/time operands, and physical HW6
qualification remains pending. Read
`Studio_API160_Ordinary_Response_State_Time_Conditions.md` from the pinned
contract snapshot.

## API161 current canonical virtual pet

API161 adds installed non-map `terminal_order_v1` response packages and a new
canonical pet authored directly from an empty project using public operations.
The historical pet remains unchanged as a regression and hardware-evidence
reference.

The API161 release qualifier imports the committed current pet into the actual
packaged worker, checks discovery and readiness, performs public edit
undo/redo, saves and reopens the project archive, runs the feeding response and
compares the browser-built egg byte-for-byte with the native build. Physical
HW6 qualification remains pending. Read
`Studio_API161_Current_Canonical_Pet.md` from the pinned contract snapshot.
