# API163 Native Scene Object Stacking

API163 adds one public authoring operation for changing the stacking order of
an existing native Scene object without recreating it:

```json
{
  "kind": "object.set_z_order",
  "scene_id": "main",
  "object_id": "player",
  "z_order": 5
}
```

`z_order` is an integer from 0 through 255. Lower values are composed first;
higher values appear above lower values within the existing layer model. The
operation changes only the selected object's authored definition. It does not
change its position, visibility, visual, animation phase, world/entity binding,
machine state or runtime properties.

The command is revision checked and atomic through `project.apply_commands`.
It participates in ordinary undo/redo and explicit Save, survives save/reopen,
and is encoded unchanged by preview and package export. Invalid values or an
unknown object reject the complete transaction without changing the project.

An active preview can apply a z-order-only edit as a live visual update. This
preserves elapsed Scene time, gameplay values, machine State, world position,
active effects/clips and audio/input ownership. No separate runtime z-order
mutation action is introduced: this operation edits the authored default
presentation only.

Discovery:

- `service_api_version: 163`
- `scene_object_authoring.commands` contains `object.set_z_order`
- `scene_object_authoring.stacking` publishes the field, command, schema,
  range and persistence/live-preview guarantees
- `preview_editing.live_visual_patch.properties` contains `z_order`
- schema: `schemas/authoring/object-z-order-command-v1.schema.json`

Existing projects retain their current z-order values and rendering. API163
does not reorder content automatically.
