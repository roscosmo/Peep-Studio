# Shared Backend Reconciliation: API 57

OS reconciles Studio's animation labels (`2a5af779`), same-family shape edits
(`6c87bf3`), and relative timer source-node layout (`841b940`). These are
selective shared-backend changes, not firmware or package-format changes.

## Discovery

- `service.hello.asset_metadata.animation_display_names`: supported,
  commands `[animation.upsert]`, length 1-64, optional, runtime_encoded=false,
  update_mode=replace_record, omission_clears=true.
- `service.hello.timer_source_layout` and each scene's `timer_source_layout`:
  editor_only=true, runtime_encoded=false, command
  `editor.state_graph.set_node_position`, node_id_format=`timer-{binding_id}`,
  event_types=`time.scene_elapsed` and `time.state_entry_elapsed`,
  delete_with_binding=true. This does not advertise calendar-node positioning.
- `object.set_kind` is in the V2 command catalog and per-scene commands.
  `render_element.set_kind` is in `state_scene_presentation.element_commands`.

## Source And Runtime Boundaries

Animation names and timer layout survive transaction history and save/reopen.
They do not change runtime egg bytes. Animation names are not trimmed or used
as IDs. Existing whole-record upsert semantics apply; omission clears the label.
Egg-to-project conversion is reference-only, not recovery of the editable project.

Shape commands accept `object_kind` or `element_kind` respectively. They only
switch within outline_rect/filled_rect, circle/filled_circle, or
ellipse/filled_ellipse. All other fields and references remain unchanged.
Wrong-family edits fail atomically. Unlike names/layout, shape changes are
runtime-visible and may change egg bytes.

OS API 46 remains timer-handler layout. Studio's historical API 46 shape-edit
claim is not shared authority; these shape commands are reconciled in API 57.
Studio should consume the explicit descriptors and command catalogs.

Public machine runtime/export capability remains false. This reconciliation
does not admit the pet fixture for normal public export or claim new hardware
validation. Further shared-schema changes require a coordinated contract and
capability increment, not an independent frontend validator/encoder.

## Verification

`test_shared_reconciliation` exercises metadata history, persistence, byte-identical
normal export, name validation, timer cleanup, and shape identity/rejection.
The unchanged Studio pet source must load without stripping labels; its expected
machine-export blocker remains in place.
