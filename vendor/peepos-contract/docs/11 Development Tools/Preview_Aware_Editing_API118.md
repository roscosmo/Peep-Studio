# Preview-aware editing (API118)

Status: implemented metadata preservation. API119 adds the narrow visual subset
described in [Live screen-object editing](Live_Visual_Editing_API119.md).
The restrictions below describe the API118 baseline.

The service remains the execution authority. Studio must not infer whether an
edit is safe by command name, reset preview after every response, or compile an
egg to keep the editor document current.

## Public contract

`service.hello.preview_editing` advertises version 1. `project.apply_commands`,
`project.undo` and `project.redo` return `preview_update` and `preview_revision`
in the ordinary project document response:

- `preserved`: the existing executor and preview revision survive. Adopt the new
  project revision; continue sending preview operations with the unchanged
  preview revision and current focus generation. Do not reset clocks, replay
  inputs, stop audio or create a new preview in response to this outcome.
- `restart_required`: execution-affecting source changed and the previous
  preview was invalidated. Indicate that Run is required. Do not run or build
  automatically. Preview reset will apply existing readiness checks.
- `not_started`: no preview existed to preserve. Editing does not start one.

The field describes the last edit effect, not whether playback is currently
running, paused or ready. Save and document inspection may repeat that value;
they are not new requests to restart. Use actual preview responses for execution
state. Project revision checks continue to apply, including after safe edits.

Only differences in `project.editor` and top-level Scene `display_name` are
currently ignored when comparing complete before/after execution inputs. A
mixed batch containing any other change requires restart. Compiled frame/audio
content and the rest of the bundle participate in that comparison. Changing an
editor reference that also changes executable source therefore requires restart.
Scene labels are obtained from the current authoring document; the retained
preview package is not regenerated merely to update its descriptive labels.

## Audio and atomicity

Metadata edits can proceed while audio is active because they retain the same
executor and audio owner. Execution changes preserve the existing
`PREVIEW_AUDIO_STOP_REQUIRED` contract: suspend preview, process audio stop
commands and acknowledge completion before retrying. A rejected edit changes
neither source revision nor undo/redo stacks. Undo and redo make the same
before/after comparison before changing their stacks.

Load/create/reset/migration/shutdown retain their existing replacement rules.
There is no live transplant of gameplay, menu, timer or audio state between
compiled packages in this increment.

## Scope and remaining work

Name/layout edits do not call the explicit preview/package build entrypoints.
Readiness still runs under the existing dependency cache. This is not a partial
compiler: logic, binding, visual, map and asset edits conservatively require a
restart. Live visual refresh and per-Scene dependency invalidation remain later
work and discovery explicitly sets `live_visual_patch: false`.

Incomplete projects remain editable and saveable under the existing incremental
contracts; this work does not broaden Run/build eligibility or silently exclude
invalid connected logic. Build/export is an explicit author operation.

Regression coverage uses temporary pet and dungeon copies, running metadata
edits, undo/redo, save/reopen, stale revisions, audio-guard rejection and explicit
restart outcomes. Browser qualification exercises the same public contract.
No firmware or Studio repository changes are needed for this backend increment.
