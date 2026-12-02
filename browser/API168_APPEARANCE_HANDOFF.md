# API168 appearance integration and OS handoff

Studio imports revision `241ebccbcfecda8f619ed4b5004edffac37967ab` and runs the matching packaged API168/protocol-1 worker. ZIP checksum matches the published checksum. No local PeepOS checkout was accessed.

## Message for OS

Studio's API168 integration found one reproducible export gap:

- An animation referenced **only by `object.select_visual` inside a project-linked callable flow** runs successfully in preview, including animation advancement and instance isolation, but package build fails.
- The same animation selection as a direct action in the reusable behaviour builds successfully.
- Callable visibility, inversion, set frame, clear frame, and `select_visual` with a static `visual_ref` all build.
- A separate control fixture where the animation is also explicitly bound as an object's default builds even with the callable selection. This suggests a missing callable animation dependency during export, rather than unsupported runtime execution. This is an inference; Studio has not changed backend implementation or inserted this binding as a workaround.

Public failing request:

```json
{"operation":"project.build_package","params":{"project_revision":73}}
```

Revision 73 is the original fixture run; load/reopen and use the returned current revision for reproduction.

Error:

```text
PACKAGE_NOT_READY: SMG1: behavior select_visual references unknown animation
```

Issue record:

```json
{"code":"SMG1","path":"scenes","message":"SMG1: behavior select_visual references unknown animation"}
```

Relevant callable definition:

```json
{
  "flowchart_id": "appearance_flow",
  "parameters": [{"parameter_id":"action_action_0_object_ref","type":"visual","access":"write"}],
  "outputs": [{"output_id":"out"}],
  "root":"action",
  "nodes":[
    {"node_id":"action","kind":"actions","actions":[
      {"kind":"object.select_visual","object_ref":{"parameter_ref":"action_action_0_object_ref"},"animation_ref":"damaged_loop"}
    ],"next":"end"},
    {"node_id":"end","kind":"return","output_ref":"out"}
  ]
}
```

A behaviour-local flow link points to that project definition. The call binds `action_action_0_object_ref` to `body`, and each instance declares its own `{binding_ref:"body",object_ref:<owned sprite>}`. `damaged_loop` exists in the project and uses two admitted 16×16 frames with 100 ms frame durations. No completion callbacks or coordinated presentation are involved.

Artifacts inside Studio:

- `dist-test/browser/api168-appearance.peepproj.zip`: minimal failing project, saved before diagnostic variants.
- `dist-test/browser/api168-appearance.json`: full error details, preview snapshots, successful package hashes for control variants and selector conflict diagnostics.
- `dist-test/debugger/presentation-discovery.json`: fresh worker hello/discovery.
- `tests/browser-api168-appearance.cjs`: reproducible workflow using Studio helpers and public worker requests; audio muted.

Open the archive, run preview, press Right to invoke the callable animation; it plays. Build the unchanged project to reproduce the rejection. Other controls: A hide, B show, L toggle inversion, R static damaged frame, Left restore underlying artwork. Only the first of two shared-behaviour instances responds.

## Studio checks completed

- UI exposes new actions in reusable behaviours and writable callable flows.
- Named visual bindings are editable per object under Behaviour attachment.
- Inspector offers Self and binding aliases, not arbitrary foreign Scene objects.
- Animation vs static base selection emits exactly one reference.
- Unsupported reusable completion, projectile and coordinated-attack controls remain excluded.
- Visibility remains visual-only. No generated relay machines or gameplay changes.
- Two-instance isolation, preview, animation advancement, undo/redo and save/reopen pass.
- Direct appearance package builds pass; all tested callable static-appearance actions build.
- Successful persistent-frame package rebuilds identically after archive reopen.
- Selector/base-writer conflict is reported by the public worker as `INSTANCE_SOURCE_INVALID`; undo restores valid source.
- Original Dungeon attack regression passes on API168.
- 13 runtime/snapshot integrity tests and 2 capability-filter tests pass; production build passes.

The callable-only animation package case remains blocked on OS. Physical device and Android tests were not run by Studio. New visibility packages require ISM1 v8-capable firmware; persistent appearance requires v9.
