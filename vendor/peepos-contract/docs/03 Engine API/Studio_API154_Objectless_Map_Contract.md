# API154 objectless map Scene contract

Status: implemented across public authoring, strict preview, package export and
installed HW6 decoding. Browser qualification must use the matching API154
artifact. Physical HW6 qualification passed on 2026-11-25 with the public
zero-object map fixture: the package installed and launched, displayed its map,
and entered STOP2 without a generated anchor or sprite-frame payload.

## Authoring rule

A map Scene may contain zero visual objects. It remains a normal Scene, not a
special map-only document, and still requires the ordinary executable
foundation before Run or Build:

- an attached authored map asset;
- a participating machine;
- an entry State for that machine;
- a project entry Scene when the project is intended to launch.

Studio must not create a Player, hidden marker, visual anchor, actor assembly or
gameplay handler merely to satisfy package compilation. Authors may add and
delete ordinary objects independently of map attachment and logic.

## Public discovery

`service.hello.target_authoring.package_requirements` reports:

```json
{"minimum_visual_objects_per_scene": 0}
```

Map export profile revision 10 includes `objectless_map_scenes`. Existing
requirements remain independent: map-package Scenes must be map-bound, Menu
and inventory constraints still apply, and exact installed admission is still
required.

No new object command is introduced. Existing `object.add`, `object.delete`,
undo, redo and explicit Save handle the zero-to-one and one-to-zero boundaries.

## Preview, package and installed behavior

The map layers and authored white/black base colour render normally with a
transparent zero-element object overlay. The package carries canonical empty
OBJ2, ISM1 and TAC1 sections rather than generated content. Installed decoders,
terrain preparation and Display validation accept those canonical empty
sections. Scene machines, map attachment, camera and entry references are not
changed when the last object is deleted.

Older object-bearing projects and package sections retain their existing wire
format and behavior. API154 broadens admission; it does not rewrite source or
remove objects from existing projects. An objectless package requires matching
firmware support and must not be installed on firmware whose target discovery
still requires a visual object.

## Acceptance

The public acceptance workflow is:

1. create an empty incremental project;
2. add Main, one machine and one entry State;
3. create and paint a standalone native map, then attach it to Main;
4. validate, strict-preview and build with zero objects;
5. add one ordinary object, undo and redo the addition;
6. delete that last object and build again without changing machine logic;
7. Save, export/import, reopen and verify deterministic package bytes.

The actual browser-worker release gate performs that workflow through transport
version 1 and public service operations. Host/native tests additionally verify
zero-object object decoding and projection, zero-event instance metadata,
zero-actor terrain preparation and a zero-element Display model. Target
qualification used the same publicly authored `1936`-byte fixture with a white
base and one painted black map cell. It installed and launched on matching HW6
firmware and returned to STOP2. This proves objectless map launch and sleep for
that fixture; it does not qualify unrelated map logic or substitute for testing
an edited game package.
