# Asset tags — 5 December 2026

Approved behavior, implemented:

- Keep asset modes and artwork kinds separate from tags. Replace the single
  spritesheet category with multiple tags; migrate existing categories on load.
- Tag imported artwork, animations, imported fonts and audio. Individual frames
  inherit their import's tags. Derived animation artwork copies source tags.
- Use the Assets toolbar Tags panel for name/tag search, Any/All matching,
  Untagged, Clear filters and bulk selection. Selected assets also expose tags
  in the Inspector. Bulk add/remove is one layout Undo/Redo step.
- Reserve the canonical Terrain tag for the default Map artwork filter. All
  artwork remains one click away. With no Terrain-tagged artwork, show all and
  explain the fallback. Remember the filter; retain the current brush even when
  it falls outside that filter. Existing map compatibility checks still apply.
- Store namespaced artwork/animation/font/audio IDs in layout.assetTags only.
  Preserve tags in explicit ZIP Save/reopen; prune deleted asset metadata.
  Tagging does not author runtime data or restart the emulator.
- Persist asset search/tag filters and the Map filter as workspace preferences.

Validation: production build and tests/browser-workspace-control-details.cjs
cover migration, single/bulk history, archive roundtrip, pruning, namespaced
asset types, Any/All matching, Terrain default/fallback and remembered All artwork.
