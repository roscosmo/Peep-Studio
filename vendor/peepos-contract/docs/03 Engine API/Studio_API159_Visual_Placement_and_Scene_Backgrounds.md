# Studio API159: visual placement and Scene backgrounds

API159 makes two presentation choices explicit public authoring data. Neither
feature creates gameplay logic, hidden objects, States or relay handlers.

## Scene background

Every ordinary Scene has an effective background mode:

- `white`: clear the complete gameplay viewport white;
- `black`: clear the complete gameplay viewport black;
- `map`: render the attached map and use that map asset's `base_colour` for
  every pixel behind or outside its tile layers.

The persisted source is:

```json
{"background":{"mode":"black"}}
```

Studio changes it with:

```json
{"kind":"scene.background.set","scene_id":"main","mode":"black"}
```

The command is revision checked, atomic, undoable and redoable through the
ordinary `project.apply_commands` transaction. Save/reopen preserves it.

For compatibility, a Scene without the field behaves as `map` when it has a
map attachment and `white` otherwise. An explicit `map` mode without an
attachment, or an attached map combined with `white`/`black`, remains saveable
unfinished source but blocks strict preview and build with an authored-path
diagnostic. Studio should offer White and Black for non-map placement, and Map
when a map is attached; it must not synthesize a fill object.

Map base colour clears the complete camera viewport, including overscan and
camera pixels beyond a smaller map. This does not make off-map cells walkable:
terrain/collision continues to treat them as blocked. Menu and shell clear
policies remain independent.

OBJ2 revision 3 carries the resolved Scene background mode. Older OBJ2
revisions decode as white. Map packages continue to carry the map asset's
existing white/black base colour.

## Visual alignment inside a cell

Map entities retain their logical cell. Each primary or additional visual may
choose semantic placement relative to that cell:

```json
{
  "object_ref":"badge",
  "horizontal":"center",
  "vertical":"middle",
  "nudge_x":1,
  "nudge_y":-2
}
```

Horizontal values are `left`, `center`, `right`; vertical values are `top`,
`middle`, `bottom`. Nudges are optional signed pixels. The default is left/top
with zero nudge. A visual larger than the cell may resolve to a negative offset,
which is intentional.

The primary visual stores the four semantic fields in
`world.entities[].visual_alignment`. Additional visuals store them beside
`object_ref` in `world.entities[].visual_bindings[]`. A binding uses either the
semantic fields or the existing numeric `offset_x`/`offset_y` pair, never both.

Preview and export lower semantic placement to the existing signed world
position offsets:

```text
x = alignment(cell_width - visual_width) + nudge_x
y = alignment(cell_height - visual_height) + nudge_y
```

There is no new installed-runtime operation or per-frame cost. Duplicate actor
and actor-template capture/place preserve semantic source while producing
independent object identities. Undo/redo and save/reopen preserve that source.

Alignment is not an animation pivot. Alignment places the visual within the
entity cell; frame pivots register frames within one animation so differently
sized frames do not jump.

## Discovery and qualification boundary

`service.hello.authoring_foundation.scene_background` publishes the command,
field, modes, compatibility default and map-colour scope.
`service.hello.authoring_foundation.actor_editing.visual_alignment`
publishes the source fields, values, defaults and lowering rule.

Host tests cover transactions, history, save/reopen, strict preview, package
round-trip, duplication and linked actor templates. Native decoder/render tests
cover OBJ2 admission, full-frame black/white clears and cached dirty-region
restoration. Browser-worker qualification covers the public transaction and
save/preview/build boundaries. Physical HW6 appearance remains a separate
operator qualification result.
