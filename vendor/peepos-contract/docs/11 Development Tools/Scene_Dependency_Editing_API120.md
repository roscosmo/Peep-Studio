# Scene dependency-aware preview editing (API120)

Extends API118 metadata preservation and API119 live visual edits.
`service.hello.preview_editing.version` is 3; `scene_dependencies` describes
this capability. This is host/browser preview behavior, not a firmware change.

## Editing another Scene

An edit that leaves the active Scene's execution dependencies unchanged returns
`preview_update: "preserved"` and keeps its preview revision, gameplay state,
timers, focus and audio. No preview build is performed. The response includes:

- `preview_dependencies.active_scene`: the currently running Scene ID.
- `preview_dependencies.stale_scenes`: Scene IDs whose compiled preview content
  no longer matches the source (including added/deleted Scenes).
- `preview_dependencies.transition_policy`: `restart_before_entering_stale_scene`.

Compare against the source used by the running preview, not merely the previous
edit. Several edits therefore accumulate invalidations. Undoing them removes
invalidations when source matches again. Metadata changes still do not count.
A live visual update refreshes the active Scene's baseline only; it cannot make
an independently edited destination look current.

## Dependency scope

Each Scene identity includes its complete executable source, ordinary/shared
behavior definitions and bindings, referenced frames and animations, audio cues
and encoded audio, referenced map records and external atlas content. Asset
selection uses the existing compiler's authored-reference closure, including
State alternatives, flowcharts and selectors; observed gameplay activity never
prunes dependencies. Shared asset changes invalidate every referencing Scene.

Project-level settings, package variables, inventory declarations and template
libraries are conservatively shared dependencies. They can invalidate all
Scenes. Map reference scanning conservatively counts exact map-ID strings in
Scene source. Unknown/unreadable dependencies never authorize preservation.
This may over-invalidate; it must not silently run changed dependencies as current.

## Transition to changed source

The old destination is never entered silently. The public preview operation
returns `PREVIEW_SCENE_RESTART_REQUIRED`, with the destination Scene ID and current
project/preview revisions. The entire operation rolls back, including timer
advancement, queued events, variables and audio work before the attempted exit.
The previous Scene remains usable. Show a clear restart-required message; do not
retry the input automatically. Use the existing suspend/audio-stop handshake,
then explicit preview reset to rebuild. Fix incomplete source before Run.

The service stages operations on a private executor copy while any destinations
are stale. This adds transient memory/copy cost; it avoids sending partial audio
receipts or committing game changes before the host knows the operation succeeded.

## Drafts, persistence and limits

Unfinished unrelated Scenes in incremental projects remain editable/saveable
without stopping the existing preview. Normal Run/build readiness is unchanged;
this does not make the unfinished Scene executable. Save/reopen retains source,
not the running session. Load/reset establish fresh dependency baselines.

No partial compiler or lazy destination compilation is introduced. Source
readiness may still encode changed source using the existing asset caches.
Changes to the active Scene still follow live-visual eligibility or explicit
restart. GUI must consume these outcomes rather than guess from command names.

Tests cover two-Scene edits with ongoing audio, shared animation/map dependencies,
unreferenced assets, undo/redo, draft save/reopen, and atomic stale-transition
rejection from input/timer operations. The browser PoC covers destination edits
and undo while Room 1 remains running. Android performance remains unqualified.
