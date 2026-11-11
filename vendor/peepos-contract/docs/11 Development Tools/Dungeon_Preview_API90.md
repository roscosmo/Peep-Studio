# Public dungeon preview: API90

The API89 canonical source now runs through public host preview. Device egg
export remains a separate, blocked milestone. No firmware changes or flash are
required for this update.

## GUI handoff

Restart the PeepOS backend and rediscover `service.hello` (API90). Open
`examples/authoring/dungeon.peepproj` through `project.load`, then use the existing
`project.preview_reset`, `project.preview_input`, `project.preview_advance`,
`project.preview_suspend` and `project.preview_resume` operations. Use returned
project/preview revisions as before. No alternate dungeon engine is needed in
Studio. Scene thumbnails and packaged audio audition use the same preview source.

Discovery advertises `host_preview: true` for map Scene bindings, world properties,
world positions/selectors and shared behaviors. The explicit first profile is
`layered_grid_instances_v1`; `preview_requires` is
`all_scenes_have_map_scene_bindings`. Arbitrary unbound imported maps, and packages
mixing bound map Scenes with unbound Scenes, are not supported by this profile.
They are refused, not rendered with missing gameplay. `MAP_PREVIEW_PROFILE`
identifies missing Scene bindings; `MAP_PREVIEW_UNSUPPORTED` identifies lowering
failure. Existing protocol operations wrap those messages in their established
failure codes, such as `PREVIEW_START_FAILED`.

## Executed semantics

- Two static background layers, sparse used-tile packing and shared monochrome/
  alpha conversion. Their explicit role order is preserved; collision is not
  rendered. Camera starts at the authored position, not the map origin.
- Painted grid collision and bounds; actor occupancy reads current positions
  and optional Boolean solidity conditions. Queries exclude their own actor.
  A blocked player move changes facing without consuming a turn.
- Shared behavior definitions with independent instance States and properties;
  local spatial slots alias the actual world coordinates. Scene/instance named
  events execute in the existing bounded, atomic machine transaction. Failure
  rolls back world changes and instance state together.
- Authored camera follow, selectors, facing interaction, turn-gated patrol,
  chest/key/door logic and loss detection. Nothing is inferred from object names.
- Existing Scene clips, invert/shake effects, audio cue events, bound text and
  animation advance remain on their ordinary preview implementations. Studio
  plays reported audio cues through its existing audio integration.
- Restart and room transitions construct fresh destination world/instance state
  from that Scene's source, while preserving the existing package-variable and
  opted-in Scene-machine retention rules. Departure clips/effects are discarded.
  Suspend/resume preserves the current Scene rather than constructing a new one.

Snapshots additionally include `world.camera: {x, y}` and `instances` with
`instance_id`, `behavior_id`, `state_id` and typed local `properties`. These are
observations, not mutable handles. Existing framebuffer, objects, machine trace,
audio events, clip and effect fields remain available.

## Verification and boundaries

Targeted tests cover the unmodified canonical project through public service
input calls from initial spawn to chest unlock and room transition, plus walls,
bounds, conditional occupancy, actor-aware versus terrain-only queries,
transparent layer composition, camera position, loss feedback, restart,
suspend/resume, source property overrides and transaction rollback. Existing
ordinary machine, world and instance-preview regressions are also exercised.

`build_issues` still includes map/instance export blockers. They are **device
export diagnostics**, not a reason for Studio to disable this supported host
preview. Runtime/export flags remain false. Do not strip source to make an egg
export succeed or substitute the private fixture builder.

Host preview does not prove STOP2 residency, LPBAM packing, device memory budgets,
input latency or the 250 ms deadline. The previously hardware-tested private egg
is still distinct from a future publicly exported artifact.
