# API156 targeted Scene entry thumbnails

Status: implemented in the public authoring service and browser worker. This is
an authoring-preview operation, not gameplay execution, package export or an
installed firmware feature.

## Request

The existing operation remains available for package-wide refresh:

```json
{
  "operation": "project.scene_thumbnails",
  "params": {"project_revision": 12}
}
```

API156 adds an optional single-Scene filter:

```json
{
  "operation": "project.scene_thumbnails",
  "params": {"project_revision": 12, "scene_id": "room_2"}
}
```

The filtered form returns exactly one entry framebuffer. It compiles the
selected Scene, its transitive Go to Scene destinations and their referenced
runtime assets. It does not compile unrelated Scenes merely because they belong
to the same project. Reusable project definitions are treated conservatively as
dependencies when they contain Scene destinations.

Projects using Menu, inventory or other scoped preview facilities pass the
existing `"scope_host": {"version": 1}` negotiation in the same request. The
option is available to filtered and package-wide thumbnail requests; it does not
create a second preview protocol.

Normal project revision checks apply. An unknown or malformed `scene_id` is an
error; PeepOS never falls back to the package entry.

## Response and caching

The response adds:

```json
{
  "project_revision": 12,
  "preview_revision": 4,
  "live_preview_preserved": true,
  "selection": {
    "mode": "single_scene_entry",
    "requested_scene_id": "room_2",
    "compiled_scene_ids": ["room_2"]
  },
  "thumbnails": [{
    "scene_id": "room_2",
    "framebuffer": {},
    "dependency": {
      "policy": "scene_entry_transitive_v1",
      "identity": "64-character SHA-256",
      "scene_ids": ["room_2"],
      "invalidated_by": [],
      "excluded": ["editor_layout", "unreferenced_scenes", "running_preview_state"]
    }
  }]
}
```

`dependency.identity` covers the selected runtime source, transitive Scene
destinations, referenced visual/animation/audio assets, referenced map assets
and external source files, project execution semantics and shared definitions,
and the target profile. Studio can retain its cached framebuffer while this
identity is unchanged.

Graph positions and other editor-only layout, unrelated Scenes and the current
running-preview state are excluded. Studio should request thumbnail refresh
explicitly after a relevant authored change; merely moving graph nodes must not
request rendering.

The unfiltered form retains `all_scene_entries` behavior and does not require
Studio to migrate immediately.

## Preview isolation

Thumbnail generation constructs a separate entry-preview package. It does not
replace, reset, advance or mutate the live preview and does not change
`preview_revision`. A running game can therefore continue after a thumbnail
request with its State, values and elapsed time intact.

Filtered readiness is scoped to the selected dependency closure. A structurally
valid unfinished Scene elsewhere in the project does not become a thumbnail
dependency merely by existing. Structural project errors still prevent safe
normalization and are rejected.

This does not relax strict Run or package Build: their existing whole-project
readiness policy remains authoritative.

## Discovery

`service.hello.scene_thumbnails` publishes the operation, optional filter,
dependency policy, cache identity field, preserved-preview behavior and excluded
invalidators. Studio must use discovery rather than infer support from API number.

## Acceptance

The qualified workflow verifies:

1. package-wide requests retain all entry thumbnails;
2. a filtered request returns one framebuffer;
3. an unreferenced Scene is absent from `compiled_scene_ids` and does not change
   the dependency identity;
4. transitive Scene destinations remain present;
5. editor-layout changes leave the identity unchanged;
6. malformed/unknown Scene IDs fail explicitly;
7. a running preview advances from its prior State/time after thumbnail work;
8. the actual browser worker performs the same public workflow without external
   network requests.
