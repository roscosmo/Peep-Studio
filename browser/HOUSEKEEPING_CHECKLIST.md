# Housekeeping author checks

All items below are implemented. Automated results are recorded separately;
unchecked boxes mean the author has not confirmed the interaction yet.

- [ ] Launch → New Project: centred logo, stable button positions and larger icons.
- [ ] Workspace order: Scene flow → Scene → Logic → Map → Assets, separated from system controls.
- [ ] Scene flow and its palette use the existing Studio artwork.
- [ ] Collapse each panel from its own header and reopen it from the corner icon. No panel toggles remain in the toolbar.
- [ ] Workspace/system controls are separated by a gap, with no hard divider.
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

## Automated evidence — 27 November 2026

- Toolbar GUI: launch/project geometry, disabled launch controls, centred brand,
  no overlap and navigation at 1920, 1280, 1024 and 760 pixels; light/dark Settings.
- Font GUI: fresh-project placement/import/rename/history, text regeneration,
  font switching, consistent box dimensions/resizing/history, deletion, Save/reopen
  and placing more text after reopening.
  System text in the design canvas matches the emulator framebuffer pixel for pixel.
- All 95 system glyphs match the pinned public asset compiler.
- Housekeeping/background GUI: 11 checks from New, including panel collapse/reopen,
  independent view metadata, zero backend work or map repaint during view changes,
  live map preview with audio on a plain view, Build, Save/reopen and explicit
  recovery of a saved incompatible game background before audio preparation.
- Scene/layout models: 28 checks pass.

Commands after `npm run browser:build`:

```powershell
node tests/run-browser-housekeeping-ui.cjs
node tests/run-browser-fonts-ui.cjs --verify-system-font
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
