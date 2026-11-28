# Housekeeping author checks

All items below are implemented. Automated results are recorded separately;
unchecked boxes mean the author has not confirmed the interaction yet.

- [ ] Launch → New Project: centred logo, stable button positions and larger icons.
- [ ] Workspace order: Scene flow → Scene → Logic → Map → Assets, separated from system controls.
- [ ] Scene flow and its palette use the existing Studio artwork.
- [ ] Collapse each panel from its own header and reopen it from the corner icon. No panel toggles remain in the toolbar.
- [ ] Workspace/system controls are separated by a gap, with no hard divider.
- [ ] Header Build and Problems are icon-only. Problems is grey/disabled when clear, activates for a reported issue and returns to grey when resolved.
- [ ] System/imported font changes preserve the text box. Both expose Width/Height and support resize undo/redo.
- [ ] Scene View background changes only the editor; a map game still Runs/Builds while the author views White or Black.
- [ ] An older saved map/background conflict names Game background and can be repaired explicitly, without an AUDIO_AUDITION_FAILED banner.
- [ ] Scene placement has Sprite (including animations), Text, Rectangle, Oval and Line; no separate Animation tool.
- [ ] Text defaults to the actual PeepOS system glyphs and offers imported fonts.
- [ ] Assets → Fonts imports TTF/OTF files, previews them, renames/deletes them and offers Place text in Scene.
- [ ] Imported-font text remains editable: text, font, pixel size and alignment regenerate its bitmap.
- [ ] Black/White paint choices work before placement and on selected artwork.
- [ ] Font import/rename/delete, text creation/edit/delete and colour changes can be undone/redone.
- [ ] Save/reopen retains original fonts, generated artwork and editable text settings.
- [ ] Light/dark themes and narrower windows remain usable.
- [ ] Settings retains separate Light mode colour and Dark mode colour choices; switching themes updates the toolbar, footer and all primary panel dividers consistently.
- [ ] Filled/unfilled Rectangle, circle and oval change immediately, with undo/redo.
- [ ] Sprite stays active for repeated overlapping stamps; Select chooses existing artwork.
- [ ] Snap 8 px stays as chosen when leaving Scene and returning or reopening. Toggling it and selecting artwork never move existing objects.
- [ ] Pixel-accurate dragging supports Undo/Redo; a horizontal/vertical drag preserves the untouched coordinate. [Focused snap checks](PLACEMENT_SNAP.md).
- [ ] Every artwork type stays at its drop position while the edit completes; rapid moves and Undo/Redo do not flash old positions. [Drag checks](PLACEMENT_DRAG.md).
- [ ] Scene placement opens with a clear properties area. Selecting artwork or a painting tool shows only its properties; Scene management, machine controls and Delete Scene stay out.
- [ ] The horizontal divider matches the main panels’ 6 px thickness and the active application colour.
- [ ] Scene inspector keeps properties above Layers, both visible. Drag the horizontal divider; collapse/reopen and reload retain its size. Each part scrolls independently.
- [ ] Layers selects covered artwork and reorders it by dragging or forward/backward buttons.
- [ ] Layers is one stack, with no Foreground/Scene/Background headings. Dragging and forward/backward controls move artwork anywhere in it.
- [ ] Properties has no Layer or Visible control; the row eye icon changes visibility.
- [ ] New text, shapes, sprites and animations join the front. Existing projects keep their order when opened. Visibility, deletion, history and Save/reopen preserve artwork and ordering.

Current per-tool inspector review: [Scene placement inspector checks](PLACEMENT_INSPECTORS.md).

## Automated evidence — 27–28 November 2026

- Drag handoff GUI: seven checks cover eight normally authored visual forms,
  frame-by-frame continuity through delayed real worker requests, two rapid
  moves, a pending return to old coordinates, exact history, refusal recovery,
  workspace exit and Save/reopen.

- Pixel placement/snap GUI: nine fresh-project checks reproduce the previous
  reset and click-rounding defects, then verify persisted preferences, every
  workspace, unchanged source for toggles/selection, jitter/cancellation, precise
  dragging/history, untouched axes, runtime pixels and Save/reload/reopen.

- Placement inspector GUI: 16 fresh-project checks cover all palette tools,
  grouped Sprite/animation selection, persistent current preview/full name through
  library scrolling/filtering, collapsed-by-default placed selectors with
  pointer/keyboard disclosure and no project work, dimension changes with one-step history,
  runtime animation, Save/reopen and dark/narrow layout. Selector browsing sends
  no project work; ordinary paint edits and animation ticks reuse thumbnail pixels.

- Theme/divider GUI: seven checks cover separate saved light/dark colours, legacy
  preference migration, shared 6 px dividers (including Settings and emulator),
  floating/docking, reload/reopen and unchanged project files/history with no
  authoring/build/preview work.
- Toolbar GUI: launch/project geometry, disabled launch controls, centred brand,
  no overlap and navigation at 1920, 1280, 1024 and 760 pixels; light/dark Settings.
  Build/Problems are icon-only; a fresh-project deletion produces a real issue,
  activates Problems and opens its diagnostics. Undo restores the Scene and
  returns Problems to its disabled greyscale state.
- Font GUI: fresh-project placement/import/rename/history, text regeneration,
  font switching, consistent box dimensions/resizing/history, deletion, Save/reopen
  and placing more text after reopening.
  System text in the design canvas matches the emulator framebuffer pixel for pixel.
- All 95 system glyphs match the pinned public asset compiler.
- Housekeeping/background GUI: 11 checks from New, including panel collapse/reopen,
  independent view metadata, zero backend work or map repaint during view changes,
  live map preview with audio on a plain view, Build, Save/reopen and explicit
  recovery of a saved incompatible game background before audio preparation.
- Placement/Layers GUI: 22 checks, including all shape fill kinds,
  overlapping sprite stamps, pointer drag/cancel, one flat stack, visibility,
  deletion/history/reopen and real runtime framebuffer comparisons. A public-worker
  mixed-band archive verifies unchanged source on open, ordering across former
  boundaries, exact Undo, visibility/reopen and new text/shape front placement. Divider resizing
  by mouse and keyboard, Escape, remembered split and independent scrolling.
- Layers public worker: 32 objects across multiple legal command batches retain
  State overrides and logic, support exact undo/redo and fresh-worker reopen.
- Scene/layout models: 28 checks pass.

Commands after `npm run browser:build`:

```powershell
node tests/run-browser-housekeeping-ui.cjs
node tests/run-browser-theme-ui.cjs
node tests/run-browser-fonts-ui.cjs --verify-system-font
node tests/run-browser-layers-worker.cjs
node tests/run-browser-background-ui.cjs
```

## Current backend Build limit

The non-map text project passes strict Run. API159 rejects its Build with
“Device export for this startup contract requires a supported terminal-order
map package.” The same text artwork passes Build after the test explicitly
creates/paints/attaches a map and selects Map background. Studio does not create
maps or objects to bypass this restriction. This is the existing API159 Build restriction recorded in [BROWSER_STUDIO.md](../BROWSER_STUDIO.md).
No new hardware qualification is claimed.

Performance and flow interaction checks remain in
[FLOW_AUTHOR_CHECKLIST.md](FLOW_AUTHOR_CHECKLIST.md).
