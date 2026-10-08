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
