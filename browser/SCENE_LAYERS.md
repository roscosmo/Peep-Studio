# Scene placement and Layers — 28 November 2026

Scene inspector shows properties above Layers in a horizontal split. Both are
visible and scroll independently. The divider shares the main panels’ 6 px thickness and active application
colour. Light and dark modes have independent colour preferences in Settings. Properties show only the active painting tool or
selected screen-space artwork; with nothing selected, that area stays clear.
Scene management and inherited Logic selections must not appear in placement. Drag the divider or focus it and use Up/Down
to resize; Escape cancels a drag. The divider position is a Studio preference
retained through panel collapse, workspace changes and page reload. Resizing
sends no project or preview work. Layers has no introductory instruction text.
It lists screen-space artwork in one front-to-back stack, with no runtime-band
headings. Rows show artwork previews and names; they select covered artwork
without moving it. Drag or use forward/backward buttons anywhere in the stack.
The eye icon owns visibility. Properties omits Layer, Visible and numeric Order.
Existing mixed-band projects retain their source and visual order on opening.
Only an explicit reorder chooses the required runtime band/order for the moved
artwork; unrelated bands are not migrated. Map entity visuals remain edited in the Map workspace.

The canvas and list use the same runtime composition precedence. New artwork is
placed at the front of the same stack, regardless of whether it is text, a
shape, a static sprite or animation. Sprite remains active
for repeated stamping, including directly over another sprite. Existing artwork
only captures selection/movement while Select is active.

Filled/unfilled shape edits capture their boolean at the click event before the
serialized edit runs. Previously the callback reread a controlled checkbox after
React restored its old value, submitting the old shape kind. The public
object.set_kind capability works; no backend change or bitmap workaround is used.

Reordering composes the existing public object transactions, keeping identities,
artwork settings, State overrides and gameplay references. It prefers free order
slots and only renumbers a group when necessary. Public command batches stay
within 64 entries; grouped history makes the user operation one Undo/Redo step.
Failed partial batches are rolled back before publishing source to the editor.
Drag previews and Escape cancellation send no authoring requests. Drag listeners
are removed on unmount; thumbnails decode only frames used by this Scene.

Automated evidence:

- `node tests/run-browser-placement-layers-ui.cjs`: 22 fresh-project GUI checks.
  Filled/unfilled rectangle/circle/oval pixels, history, filled creation,
  overlapping stamps, selecting covered artwork, actual pointer reorder/cancel,
  flat-stack ordering, visibility, deletion, real runtime pixel comparison,
  Save/reopen and dark theme. Splitter pointer/keyboard resizing, Escape, preference
  persistence, collapse/reopen and independent pane scrolling are also exercised.
  New entry and inherited Scene/Logic selection stay clear of management controls;
  the divider matches the main panel colour. A public-worker legacy archive tests
  unchanged source on opening, moves across former bands, exact one-step Undo,
  real runtime order, movement to the back, visibility and Save/reopen. New text
  and shape creation also checks global front placement and creation history.
- `node tests/run-browser-theme-ui.cjs`: seven GUI checks cover legacy preference
  migration, separate light/dark colours, every primary divider at 6 px, floating
  emulator borders, reload/reopen, unchanged project files/history and zero
  authoring/build/preview work.
  Captures/report: `dist-test/browser/placement-layers/`.
- `node tests/run-browser-layers-worker.cjs`: 32 objects with State overrides;
  multiple legal command batches; logic and override preservation; exact undo/redo
  and fresh-worker archive reopening. `dist-test/browser/layers-worker.json`.

Author verification remains pending. No new hardware qualification is claimed.
