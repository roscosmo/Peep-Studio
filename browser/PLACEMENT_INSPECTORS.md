# Scene placement inspector review — 28 November 2026

The Sprite tool and selected sprite properties use the same artwork picker:
search, sheet groups, thumbnails, Static/Animated filters and sorting. There are
no separate Sprite and Animation dropdowns. A dedicated current-artwork preview
and full source name sit above the browser controls, independently of the
object name. Click this row to expand/collapse the entire browser, including
search, filters, results and Open Assets. Placed objects start collapsed; the
Sprite tool starts expanded. Disclosure is UI state only, with pointer and
keyboard support. The hidden browser releases its library previews and retains
only the current selection. This selection remains visible when library scrolling, collapsed
groups, search or filters hide its tile. Choosing a static frame clears an
animation; choosing an animation binds its first frame and intrinsic dimensions.
These edits preserve the artwork's identity, name, position and stack order and
form one Undo step. Clicking the already selected content does nothing.

Painting tools and selected artwork share compact paint/fill controls, field
spacing and paired geometry. Filled is a small checkbox beside its label. Text
uses the same font/content fields before and after placement, with scale/size
and alignment paired. Line direction choices have readable labels. The empty
Select inspector stays clear; Layers owns visibility and ordering.

Artwork thumbnails are cached by their actual pixel/mask/dimension data in each
mounted consumer. Removed frames leave that cache. Property edits and animation
preview ticks reuse unchanged pixels; no polling or project edits are added.
The new `artwork.thumbnailRenders` diagnostic counts actual thumbnail encodes.

Automated evidence:

- `node tests/run-browser-placement-inspectors-ui.cjs`: 16 checks from New.
  Exercises every Scene palette tool, normal spritesheet import and animation
  creation, static/animated swaps including different dimensions, one-step
  history, runtime animation pixels, Save/reopen, delete/Undo and narrow/dark
  layout. Pointer/keyboard disclosure and collapsed defaults are checked without
  project/history side effects, including after reopening. A long library and long source name exercise persistent selection
  preview/name through library scrolling, unmatched search, opposite filters,
  static/animated swaps, Undo and reopen. Search, sorting and current selection make no authoring/build/preview
  requests; paint edits and animation ticks reuse existing thumbnails.
- Existing font and single-stack GUI regressions cover imported fonts, bitmap
  regeneration, text box size/history, shape pixels, visibility, ordering,
  compatibility source and Save/reopen.
- Captures and report: `dist-test/browser/placement-inspectors/`.

Author checks (not yet verified by the author):

- [ ] Sprite: use the grouped picker on both the tool and a placed sprite.
- [ ] Placed artwork starts collapsed. Click its current preview/name row to open or close all browser controls; the Sprite tool starts expanded.
- [ ] The current preview and full artwork name stay visible above the library while scrolling, searching or filtering, including when its tile is hidden.
- [ ] Swap a placed sprite to animation and back; check its name, position and size, then Undo/Redo.
- [ ] Search/filter/sort artwork without changing the project or its Undo history.
- [ ] Text: edit content, system/imported font, size, alignment and box dimensions.
- [ ] Rectangle and Oval: check the compact Filled control, Black/White and geometry.
- [ ] Line: check Black/White, geometry and both direction labels.
- [ ] Select: no properties until artwork is selected; visibility/order stay in Layers.
- [ ] Save/reopen, delete/Undo, dark mode and a narrower window remain comfortable.
