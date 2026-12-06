# Scene placement inspector review — 28 November 2026

## Existing-icon consistency pass — 6 December 2026

Active Sprite, Text, Rectangle, Oval and Line tools now use the same 44px
InspectorIdentity headers as selected objects, through sceneArtworkIdentity.
Native, bound and imported-font bitmap text retain their Text identity.
Selected deletion uses the actual object type icon beside the existing Delete
artwork label. The Layers delete control uses the supplied delete artwork.

Shared fields use the existing supplied artwork: pixels_from_left/top for X/Y,
tile_width/height for pixel dimensions (the images are generic dimension arrows),
fonts, scale and horizontal_alignment for text formatting, filled/unfilled for
the keyboard-accessible Fill toggle, and base_colour beside Black/White swatches.
TextFormatFields is shared with preserved bound text; no vertical-alignment or
other new authoring capability is introduced. Existing validation, number
scrubbing, edit/history paths and bitmap regeneration remain in place.

Both Sprite inspector paths retain the actual current preview and full source
name. Sprite/Animation type labels, Animation/Spritesheet group headings and
Open Assets use the supplied icons. Disclosure/search/filter/sort remain view
state, and existing animation preview resource lifetimes are retained.

The needed existing PNGs are copied into browser/public/tool-icons. No source
artwork is generated or modified. Inspector icon sizes remain 44px; picker type
icons use 22px and preview badges use 20px, within the existing controls. Toolbars,
palettes, pane widths and viewport controls retain their existing presentation.

Qualification on the pinned API168 build:

- node tests/run-browser-placement-inspectors-ui.cjs: all 16 checks pass, covering
  tool/selection headers, source icons, field edits, static/animated source swaps,
  disclosure/search/filter isolation, framebuffer animation, history, Save/reopen,
  light/dark appearance and narrow-window overflow.
- node tests/run-browser-fonts-ui.cjs --inspectors-only: all 14 focused checks pass
  for system and imported text, actual glyph pixels, font import/rename, bitmap
  regeneration, size/alignment/box edits, history, Save/reopen and non-map Run.
- npm run browser:build and whitespace checks pass. All 10 copied browser icons
  match the existing source PNGs byte for byte. Light Rectangle, narrow dark Sprite
  and imported-font Text captures were visually inspected.

Save current work, then refresh the browser to load this frontend pass.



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
spacing and paired geometry. Fill uses the supplied filled/outline icon with an inline toggle value. Text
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
