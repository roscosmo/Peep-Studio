# Peep Studio

Peep Studio is the desktop shell for authoring PeepShow projects and exporting
`.egg` packages. The Electron application is intentionally a client of the
existing Python authoring service; it does not duplicate package validation,
preview execution, or compilation rules in TypeScript.

## Current shell

- creates a valid writable `.peepproj` with one starter STATE scene, or opens a
  `.peepproj` directory or a writable temporary copy of the checked-in
  STATE example;
- adds blank STATE scenes from the Scene hierarchy, with Python-owned IDs and
  relative source files created on Save;
- lists authored scenes and starts a selected-scene preview directly;
- renders the exact 168x144 1bpp framebuffer returned by Python;
- injects logical A/B/L/R and joystick-cardinal input and advances deterministic preview time;
- shows a package scene-flow graph with Python-rendered scene thumbnails separately from each scene's local logic graph;
- provides placement editing with a fixed project-panel preview, object hierarchy, large editable-area preview, selectable overlays, selected-object inspector, exact X/Y fields, arrow-key nudging, and Python-backed pixel-snapped element movement;
- saves editor-only scene-flow node positions without changing package behavior;
- shows runtime state, variables, validation issues, and package facts;
- saves opened projects in place or copies them with Save As;
- supports bounded undo/redo for service-owned edit commands;
- edits STATE display names, transition targets, existing conditions, and
  existing ordered effects through Python service commands;
- adds actionless scene-flow exits by dragging an empty output slot, retargets existing exits by drag, and deletes selected exits from the keyboard;
- builds and exports the authoritative `.egg` bytes produced by Python.

Device installation, SEQUENCE, and PROGRAM authoring remain outside the current
shell.

## Current backend integration

Open **Canonical pet (working copy)** from the Open menu to copy the configured
PeepOS checkout's `examples/authoring/virtual_pet.peepproj` into a temporary
directory. Save edits there, or use Save As to keep a working project. The
PeepOS-owned example is never edited by this command. The older Example menu
entry remains available.

Machine Scenes use the shared object-editing and preview capabilities while
device export remains gated by the machine export profile and whole-project
readiness. Fields without a supported inspector are displayed as preserved,
read-only records; editing surrounding supported records keeps them.

The existing machine/flowchart inspectors now include capability-discovered
local-time availability/ranges, time reconciliation, random one-shot delay
maximums, finite sprite clips with restore/hold-last and addressed completion,
and persistent object/Scene inversion. Signed placement works through coordinate
entry, dragging and nudging when the backend advertises viewport clipping.
Scene destinations are offered for supported machine input, timer, named-event
and completion routes, not weighted outcomes or direct Scene schedule handlers.
Scene activation cannot immediately depart. The backend validates complete event
chains and conflicts; Studio does not reproduce transaction execution.

Ownership remains explicit. A clip requires the sprite's Appearance write;
object inversion requires its Inversion write; Scene inversion belongs to one
machine. Set these in Write ownership / Scene inversion ownership before adding
actions. State inversion overrides also require their machine to own that
property. No writer is silently assigned. A timed invert effect is separate
from persistent inversion. Host editing does not grant device export: both
advertised machine export profiles must admit the features in the project.

The reviewed backend is now service API85 / machine profile22. Availability is
still capability-discovered, not inferred from those version numbers. Generic
appearance predicates support explicitly scoped Boolean/integer variable
comparisons. Text objects support ordered literal/variable tokens alongside the
existing literal-text editor. PeepOS resolves and validates text, including
declared-range box fit and shared memory; Studio does not format variable values
or estimate token budgets. Unknown predicates/tokens remain read-only and are
preserved by surrounding edits. These are not pet-specific controls.

The canonical Status view is a State within the existing Scene, not another
Scene. Its visibility, heart selectors and decimal care-mistake text use those
generic capabilities; other machines and timers continue running.

The project inspector's **Backend resources / Check resources** requests the
shared compatibility report, including when device export is blocked. Build
failures retain structured issues and their report across IPC. Reports show
backend statuses, units, bounds, contributors, source checksums and target hash;
they are invalidated by edits, reloads, profile rediscovery and backend restart.
This is on-demand analysis, not filesystem monitoring or hardware qualification.
All Scenes are included. API85 animation-profile counts are diagnostics, not
combination-count limits. Live-only LPBAM resources retain their not-applicable
status even when a numeric bound exceeds an autonomous limit. Shared working-set
RAM and package bytes are reported separately; no local admission calculator or
percentage-based warning is added.

The reconnect button beside the API indicator restarts the backend, rediscovers
capabilities and reloads the last saved project. Save or undo project changes
first: reconnect is disabled while the backend project is dirty. A backend exit
invalidates preview, build and undo/redo state; unsaved backend edits cannot be
recovered after that process exits. Reconnect does not replay edits automatically.

Headless verification from the Studio root:

```powershell
npm run typecheck
npm test
npm run test:canonical
```

`npm test` runs every TypeScript unit-test file, including headless inspector
callback/rendering checks, plus audio, sidecar/preload lifecycle and
checkout-resolution tests. `test:canonical` uses disposable copies
of the PeepOS example for edits, undo/redo, save/reopen, preview and public export;
it verifies the reviewed canonical hash and confirms the source is unchanged.
Neither command launches or controls the desktop GUI.

Existing Node/Python integration harnesses resolve PeepOS through
`PEEPSHOW_FIRMWARE_ROOT` with the sibling fallback. Browser fixture imports use
the same root through Vite's `@peepos` alias. Historical fixture tests still need
their named examples/generated benches; they are not canonical-pet acceptance.
Legacy fixture generators with `--create` now write under Studio's
`dist/fixtures`, never into PeepOS. Generated exports stay under Studio's `dist`.

Manual app checks (user verification):

1. Open the canonical working copy; select its Scene and inspect Placement and
   machine logic. Confirm the pet preview and input selection work.
2. Change one object property, undo/redo, save, then reopen the copied project.
   Newer clip/time/inversion fields should remain present and unchanged.
3. Build and export the unchanged pet: expect 94,664 bytes and SHA-256
   `b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7`.
4. Reconnect after saving. Confirm API discovery and project preview return,
   while Export stays disabled until a fresh build. Confirm reconnect is
   disabled while edits are unsaved.

These checks establish host/editor behavior, not hardware qualification.

Step-2 manual checks (use a canonical working copy and undo changes afterward):

1. Placement: set a sprite's X to -5, then move it across an edge with dragging
   or arrow keys. Check clipping and undo/redo. Toggle its default Inverted
   property; verify a State override only after declaring its machine writer.
2. Logic: inspect the Day/Night flowchart's nested Local time available/range
   conditions. Change a range, Apply flowcharts, then undo. Ranges may wrap
   midnight; the end is exclusive. Changing a range alone does not run it.
3. Select the Scene's machine inspector: inspect Local-time reconciliation and
   the random timer's maximum delay. Edit/apply/save/reopen on the working copy.
   Random delay is one-shot only; disable it before choosing periodic recurrence.
4. In the appearance flowchart, inspect finite clip end policies and completion
   machine/event fields. In the Light machine's transition, inspect persistent
   Scene inversion. Check Apply and undo without dropping surrounding fields.
5. For a working project with another machine Scene and a declared Scene exit,
   inspect a timer/named-event/completion transition's Scene destination. Weighted
   outcomes still select States. Export remains subject to shared backend checks.

The headless canonical checks cover placement, inversion, time, timer and clip
field edits, undo/redo, save/reopen and public export, while preserving the
original example and its exact export identity. Scene-exit eligibility is covered
by unit tests; the multi-Scene app check above remains manual. The tests do not
launch the app. API85 checks also cover variable-selector and token-text edits,
Status entry/return, continued timer work while Status is selected, inspector
server rendering and a real failed-export resource report on a disposable copy.
The unmodified PeepOS source is hashed before and after the checks.

For this increment, the short manual smoke check is: open a fresh canonical
working copy, press Down then A to view Status, then B to return. Inspect the
care-mistake text without a crash, and request Backend resources from the project
inspector. The broader frontend/logic-layout redesign remains separate work.
Animated icons, age/discipline mechanics and cosmetic pet changes remain deferred.

## Run

From the Peep Studio repository root:

```powershell
npm install
npm run dev
```

Peep Studio consumes the shared authoring service, schemas, examples, and
capability contracts from the PeepOS repository. When the repositories are
checked out as siblings under `C:\Peepshow`, no extra configuration is needed.
Otherwise set the firmware repository explicitly:

```powershell
$env:PEEPSHOW_FIRMWARE_ROOT = 'C:\path\to\PeepOS'
```

Use `PEEPSHOW_PYTHON` to select a Python executable when `python` is not the
correct command. The sidecar runs from the firmware repository:

```powershell
python -u "$env:PEEPSHOW_FIRMWARE_ROOT\tools\authoring\egg_tool.py" service
```

The Python process uses protocol version 1 and is owned by the Electron main
process. The React renderer has no Node.js access.

## Ownership

- `electron/main.ts`: desktop lifecycle, project/save dialogs, Python process,
  and filesystem export. Shared authoring paths resolve from
  `PEEPSHOW_FIRMWARE_ROOT`.
- `electron/preload.ts`: narrow context-isolated IPC bridge.
- `src/`: presentation and user interaction only.

The PeepOS repository is the authority for the editor-to-OS boundary. Studio
may expose only capabilities already published by PeepOS; it may combine
existing capabilities into friendlier UI abstractions, but it may not invent
new egg fields, package semantics, runtime behavior, or target capabilities.
If Studio needs a new capability, add and document it in PeepOS first, then
consume the resulting contract here.
