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
readiness. Newer actions and conditions without an inspector are displayed as
preserved, read-only records; editing surrounding supported records keeps them.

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

`npm test` runs every TypeScript unit-test file plus audio, sidecar/preload
lifecycle and checkout-resolution tests. `test:canonical` uses a disposable copy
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
3. Build and export the unchanged pet: expect 92,664 bytes and SHA-256
   `899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d`.
4. Reconnect after saving. Confirm API discovery and project preview return,
   while Export stays disabled until a fresh build. Confirm reconnect is
   disabled while edits are unsaved.

These checks establish host/editor behavior, not hardware qualification.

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
