# Scene placement snap correction — 28 November 2026

Snap 8 px is a Studio preference. Its value survives workspace changes, Scene
changes and page reload/reopen. It is not project source and never changes
existing artwork when toggled, displayed or restored.

The fresh-project reproduction confirmed two defects:

- Snap was component-local and reset to on whenever Scene remounted.
- A click started a drag; mouse release rounded the original position even
  without pointer movement. Selecting a rectangle at `(13, 19)` changed it to
  `(16, 16)` after returning from Logic.

The preference now belongs to the application and is remembered locally. A
gesture must cross a small movement threshold before it can change an existing
object. Only deliberately moved axes are snapped. Clicks, small pointer jitter,
Escape and dragging back to the original position leave source and history
untouched. Once a drag has started, it can finish one pixel from its origin,
including at 100% zoom. New placements still use the selected snap setting.

No existing user project was opened or repaired. The change prevents further
accidental edits; it does not guess original positions in previously edited source.

Automated evidence:

- `node tests/run-browser-placement-snap-ui.cjs`: nine checks from New with an
  imported sprite and two shapes at deliberately off-grid positions. Covers
  every workspace round trip, snap toggles, click/jitter/cancellation, pixel and
  snapped dragging, untouched-axis preservation, exact Undo/Redo, live preview,
  page reload, archive reopen and selection after reopening.
- View/preference/selection checks compare complete authored Scene source and
  require zero authoring, build, preview-reset or entry-thumbnail requests.
- The runtime framebuffer retains the sprite's original pixel boundary while
  snap is toggled during Run.
- Pre-fix evidence: `dist-test/browser/placement-snap/reproduced-before-fix.json`.
  Passing report/capture: `dist-test/browser/placement-snap/`.

Author verification remains pending:

- [ ] Turn Snap 8 px off, place artwork between grid lines, leave Scene and return.
- [ ] Toggle snapping and click existing artwork: none of its positions change.
- [ ] Drag artwork with snapping off, then Undo/Redo; repeat with snapping on.
- [ ] A horizontal drag preserves the existing vertical coordinate, and vice versa.
- [ ] Save/reopen retains positions and the selected snap preference.
