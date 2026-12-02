# Peep Studio API152 capability audit

Status: historical API152 implementation audit, with later integration updates.

For current action ordering, flow contexts and movement-validation findings at
API164, read [[Studio_API164_Action_Placement_Audit]]. Its supported/restricted
matrix supersedes this document's older action-placement table where specified.

API153 now implements Phase 1 of the integration plan below. For current Studio
palette and compatibility-source behavior, read
[Studio API153 Target Authoring Contract](Studio_API153_Target_Authoring_Contract.md)
first, followed by the
[API154 Objectless Map Contract](Studio_API154_Objectless_Map_Contract.md).
API154 removes the former installed visual-object minimum. The detailed API152
inventory remains the evidence baseline.

Audited source: PeepOS API152 at repository revision
`8d7d775661e686019b92b19ed2de666a53cf3e4e`.

This document is the Studio-facing answer to a practical question: what may an
author save, preview, build and run on HW6 today, and where must Studio present
an unfinished state rather than pretending that the feature is complete?

It covers the public authoring service, browser worker, package lowering and
installed HW6 profiles. It does not grant access to private fixture builders or
firmware-only qualification hooks.

## Status vocabulary

| Status | Meaning |
| --- | --- |
| **Supported** | Public edit/save, strict preview, package build and installed execution exist. Hardware evidence is stated separately. |
| **Partial** | Public support exists, but a context, profile, lifecycle, browser test or hardware test is missing. |
| **Host only** | Public edit/save and preview exist; package build rejects the feature. |
| **Draft only** | Structurally valid source can be saved, but strict Run and build reject it until completed. |
| **Unsupported** | No public semantic exists. Studio must not synthesize one. |

The columns in the tables use:

- **Save**: accepted by public transactions and explicit Save.
- **Preview**: accepted by strict `project.preview_reset`, not merely displayed
  by an editor canvas.
- **Build**: accepted by `project.build_package` for the stated profile.
- **HW6**: installed firmware executes the result. `Pending` means native tests
  exist but the specific public workflow has not been operator-qualified.

### Integration policy decided after the audit

Peep Studio's HW6 authoring surface must not offer a semantic merely because the
host preview can execute it. A capability is eligible for the normal Studio
palette only when PeepOS owns a complete public author -> strict preview ->
package build -> installed-runtime path for the selected target profile.

This creates an important distinction:

- **incomplete but supported source** may be edited and saved while disconnected;
  strict Run and Build remain blocked until it is complete;
- **target-unsupported source** must not be newly authored or previewed for that
  target. Existing projects may load it for inspection, removal or explicit
  migration, but it does not belong in the HW6 palette.

The **Host only** rows below therefore describe API152's current implementation
and identify integration defects. They are not permission for Studio to expose
those features in an HW6 project. PeepOS must either complete each path or remove
it from target-scoped public authoring discovery and reject new target-incompatible
commands.

## The four validation results Studio must keep separate

Every editing result exposes distinct diagnostics. Studio should not collapse
them into one generic “invalid project” state.

| Field | Meaning | Studio behavior |
| --- | --- | --- |
| `issues` | Structural source is malformed or violates an identity/schema invariant. | Block Save/Run/build. Keep the previous successful transaction because `project.apply_commands` is atomic. |
| `execution_issues` | Source is a valid unfinished document but cannot execute yet. | Allow Save, undo/redo and continued editing. Block strict Run and highlight the exact authored path. |
| `build_issues` | Preview may be valid, but the selected device profile cannot encode or admit it. | Allow Save and Run. Disable Build with the returned reasons. |
| `map_colour_issues` | Legacy attachment colours require an explicit asset-level resolution. | Preserve appearance and request an explicit author choice. Do not silently choose or duplicate assets. |

`project.build_package` is explicit. Studio should not compile an egg after each
property edit. `project.validate` is the inexpensive readiness operation;
`project.build_package` is the user-requested artifact operation.

Public transactions require the current `project_revision`, are atomic, and
feed a 32-entry undo history. A stale revision fails without changing the
document. Save is explicit. Undo/redo changes the revision and must be followed
by the returned document/readiness state.

## Public service and browser boundary

API152 exposes these operation families:

- project lifecycle: create, load, normalize, validate, save, undo and redo;
- atomic editing: `project.apply_commands`;
- inspection: inventory, actor, actor-template, settings, thumbnails and
  compatibility report;
- preview: reset, state, framebuffer base, input, analog joystick sample,
  virtual-time advance, local time, suspend/resume and menu/audio ownership
  acknowledgements;
- debugging: `project.preview_debug`;
- output: audio audition and `project.build_package`.

The browser worker is transport and virtual-file handling around the same Python
service. It is not a second game engine. The qualified API152 candidate reports
protocol 1 and has exercised pet, dungeon and combat builds plus the empty
project/edit/undo/reopen/strict-preview workflow. Separate worker qualification
covers Animated Move, projectiles and ordered-group continuations. This does not
mean every row below has Android or HW6 evidence.

Studio owns browser folder/archive import, downloadable project ZIPs, downloaded
egg bytes, audio playback and framebuffer presentation. Those are not authoring
commands. Studio must not depend on private fixture builders.

## Project, Scene and map authoring

| Capability | Save | Preview | Build/HW6 | Status and limits |
| --- | ---: | ---: | --- | --- |
| Incremental project | Yes | Yes when executable | Map subset | **Supported.** Use `authoring_mode=incremental_v1` and `execution_semantics=terminal_order_v1` for the current map workflow. |
| Empty/unfinished Scene | Yes | No | No | **Draft only.** Zero States, null entries and disconnected machines are deliberate editable states. |
| Starter Scene | Yes | Yes | Profile-dependent | **Supported.** The recommended new project contains Main, one machine and one State; the machine entry remains editable and nullable. |
| Egg entry Scene | Yes | Required | Required | **Supported.** This is separate from machine entry. |
| Per-machine entry State | Yes | Required for participation | Required | **Supported.** A null machine entry makes that machine inactive. There is no primary Scene-to-State choice in `machine_startup_v1`/`terminal_order_v1`. |
| Disconnect/delete entry or last State | Yes | Becomes unfinished | No until repaired | **Supported authoring.** No replacement is selected automatically; unrelated map/object content is preserved. |
| Standalone native map asset | Yes | Asset/editor preview | Yes once attached to a ready map Scene | **Supported.** Map identity, layer identities and metadata persist. |
| Native map resize/data update | Yes | Yes | Yes | **Supported.** Whole update is atomic; row-major coordinates are preserved. Tile pixel dimensions are not editable. Empty-margin shrink only. |
| Map base colour | Yes | Yes | Yes, hardware tested | **Supported.** Asset-owned `white`/`black`; new maps default white. Legacy attachment conflicts require explicit resolution. |
| Non-map Scene canvas colour | Yes | Yes | Native/device path implemented; physical check pending | **Supported by API159.** `scene.background.set` selects white/black without a map, Menu, fill object or startup logic. `scene.set_inversion` remains a separate dynamic effect applied after composition. |
| Base colour beyond map bounds | Yes | Yes | Native/device path implemented; physical check pending | **Supported by API159.** A map asset supplies the Scene canvas colour when attached; it clears the complete gameplay viewport, including camera overscan and maps smaller than the viewport. Off-map collision remains blocked; Menu, shell and hidden-world presentation keep their own clear policy. |
| Attach/detach map | Yes | Yes when all preview Scenes are map-bound | Device profile requires every Scene map-bound | **Partial.** Mixed map and non-map Scenes are preview-only/unavailable to map export. |
| Map with no visual objects | Yes | Yes | Yes, hardware tested | **Supported by API154.** Public authoring, strict preview, package export and installed HW6 accept a canonical zero-object Scene. Studio must not create a hidden anchor or gameplay object. |
| Map layers | Yes | Yes | Two artwork layers plus collision | **Supported subset.** Native layer IDs are background 1, details 2, collision 3; collision values are 0/1. |
| Map dimensions | Yes | Yes | Yes | 1..65535 per axis, at most 1,048,576 combined cells in the public edit transaction; device budgets remain stricter and exact. |
| Map base without entities | Yes | Yes | Yes | A map asset is independent of gameplay entities. Attaching a map does not fabricate gameplay logic. |
| Runtime map resizing/painting | No | No | No | **Unsupported.** These are desktop/browser authoring operations only. |

### Scene background authoring model (implemented in API159)

Studio should present one explicit **Background** choice for an ordinary
gameplay Scene:

- **White** — a full-viewport white canvas with no map background;
- **Black** — a full-viewport black canvas with no map background;
- **Map** — the selected map asset rendered through the Scene camera, with the
  map asset's white/black base colour clearing the complete viewport.

The Map choice shows the camera viewport in the placement editor. World-bound
visuals remain positioned through entity/map coordinates and move with the
camera. Unbound Scene objects are screen-space presentation and remain fixed in
the viewport, allowing HUD and other UI elements to be designed over the map.
Studio may toggle editing overlays, grid and camera guides without changing
runtime content. This background selection does not create a Menu component,
map entity, fill object, State or handler. Menu and shell presentation remain
separate system/component surfaces.

All Scenes in the installed map profile use continuous interaction policy. A map
package supports one to eight Scenes, but every Scene is checked, including
unreachable Scenes.

## Entities, visual objects, actors and reuse

The independent entity model deliberately separates world identity from visual
presentation:

- `world.entities[]` owns identity, grid position, gameplay properties and the
  position writer;
- Scene `objects[]` owns sprite/shape/text presentation;
- visual bindings connect one entity to one or more objects;
- actor assembly collects the entity, visuals, behavior instance, occupancy,
  references and optional interactions into one author-facing unit.

| Capability | Save | Preview | Build/HW6 | Status and limits |
| --- | ---: | ---: | --- | --- |
| Independent entity without actor assembly | Yes | Only if execution references are complete | Depends on use | **Draft capable.** Entity editing must not force behavior or artwork. |
| Visual object without entity | Yes | Yes | Yes | **Supported.** Useful for decoration, UI, projectiles and presentation attachments. |
| Per-binding visual pixel offset | Yes | Yes | Yes | **Supported.** `world.entities[].visual_bindings[]` carries signed `offset_x`/`offset_y`; ordinary projection and Animated Move use the same offsets. An 8x8 visual in a 16x16 cell can be centred with `(4,4)`. |
| Semantic visual alignment | Yes | Yes | Yes; lowers to existing offsets | **Supported by API159.** Horizontal left/centre/right and vertical top/middle/bottom are relative to the entity's logical cell, with an optional signed pixel nudge. Duplication and actor templates preserve the semantic source. Frame pivots continue to register animation frames and do not replace binding alignment. |
| Complete actor assembly | Yes | Yes | Yes in map subset | **Supported.** Inspection requires complete bindings; incomplete source stays editable and reports `ACTOR_ASSEMBLY_INCOMPLETE`. |
| Duplicate configured actor | Yes | Yes | Yes when its resolved components are supported | **Supported.** New instance state/properties are independent; assets and shared behavior definition remain shared. Shared typed-flow links are preserved. Runtime state is never copied. |
| Copy connections | Explicit flag | Yes | Subset | Incoming/outgoing connections copy only when requested; unsupported connection shapes reject rather than disappear. |
| Actor templates | Yes | Yes | Resolved map source can build | **Partial discovery.** Template linkage is authoring-time and is not encoded as a runtime object, so its capability says `runtime/export=false`. Map export supports the resolved actor/template result. Discovery needs a separate `build_projection` field. |
| Make template placement independent | Yes | Yes | Yes if result is supported | **Supported authoring.** This is an explicit copy, not silent detachment. |
| Runtime actor spawning | No | No | No | **Unsupported.** Actor templates are not runtime factories. |
| Project-level linked behavior definitions | Yes | Yes | Link relationship not device-encoded | **Host/source-level.** An explicit independent copy is available. Do not present the link itself as a firmware feature. |
| Project-level linked typed-flow definitions | Yes | Yes | Yes through materialize-then-expand projection | **Supported source relationship.** Explicit independent copies exist; the link identity remains outside the installed terminal response program. |
| Actor output responses | Yes | Yes | Yes through route projection | **Supported source projection.** The source relationship is lowered to an owned ordinary event route; it is not encoded as a distinct runtime object. |

## Execution and response semantics

For `terminal_order_v1`:

1. the event selects one response;
2. nodes execute in diagram order;
3. checks observe effects staged by earlier nodes in that same response;
4. the State destination executes at the terminal;
5. queued recipients run after the sender response finishes;
6. the complete root event chain commits or rolls back as one transaction.

An explicit self-transition is not the same as Stay. It performs State-entry
lifecycle behavior, including State-entry timer rearming. Studio must preserve
the authored terminal.

State-specific handlers fully override a matching Any/selected-State handler.
If the specific handler's check fails, the shared handler is not tried next.
Overlapping shared handlers are an execution error rather than an implicit order.

| Logic facility | Save | Preview | Build/HW6 | Status |
| --- | ---: | ---: | --- | --- |
| Ordinary event response graph | Yes | Yes | Yes, terminal subset | **Supported.** Decision, actions, return, ordered group, aggregate and probability nodes are bounded and acyclic. |
| Shared behavior response graph | Yes | Yes | Yes, subset | **Supported.** Independent State/properties per instance; definition shared. |
| Actor-output response context | Yes | Yes | Yes through owned ordinary-route lowering | **Supported source projection.** |
| Actions before and after decisions | Yes | Yes | Yes | **Supported** under `terminal_order_v1`; legacy `api120_v1` retains destination-before-actions compatibility. |
| Actions after ordered group | Yes | Yes | Yes, API152/RSP1 v10 | **Supported.** Explicit State and self-State terminals are preserved. |
| Queued addressed events | Yes | Yes | Yes | **Supported.** No implicit broadcast. Event cycles are conservatively rejected. |
| Typed target input/send | Yes | Yes | Yes, terminal subset | **Supported subset.** Up to eight typed arguments, ownership checked, FIFO delivery and whole-chain rollback. |
| Shared trigger precedence | Yes | Yes | Yes for admitted terminal handlers | **Supported.** State-specific full override; overlapping shared handlers reject. |
| Weighted legacy outcomes | Yes | Yes | Machine profile | **Supported legacy facility.** Terminal-order authors should use explicit probability nodes. |
| Probability node | Yes | Yes | Yes | **Supported.** Literal integer 0..100; deterministic seeded streams; rollback restores RNG state. |
| Ordered gameplay group | Yes | Yes | Yes | **Supported.** Ordinary response only, max eight groups/eight members, no nesting/waits. Each member and descendants settle before the next member. |
| Group aggregate | Yes | Yes | Device subset | **Partial.** Device subset is ordinary response, `all`, member-State equality, all authored members including offscreen/ineligible. Host supports broader all/any/count and typed-flow use. |
| Lifecycle inside group member closure | No | No | No | **Unsupported.** Members cannot open/close menus, change/restart Scenes, enter shell or dispatch nested groups. |
| Typed callable flow | Yes | Yes | Yes through bounded terminal-program expansion | **Supported source projection.** Up to depth four, no recursion or waits, typed literals/references, named outputs and caller continuations. The flow definition is not encoded as a runtime object; its expanded actions and conditions must be supported by the destination response context. |
| Legacy fixed-reference inline flowchart | Yes | Yes | Yes in machine profile | **Supported.** No nested calls. Installed terminal responses admit a restricted non-nested CALL. |
| Project flow library link | Yes | Yes | Yes through materialize-then-expand projection | **Supported source relationship.** The link identity is not encoded in firmware. |
| Draft Run through gaps | No | No | No | **Unsupported.** Strict Run blocks before execution. Future Draft Run is documented but not implemented. |

## Action placement matrix

“Ordinary response” means an actions node or compatible ordinary route.
“Legacy flow” means a fixed-reference `run_flowchart`. Typed callable flows are
expanded into the caller's terminal response program, so their installed support
is the intersection of the expanded action/condition and caller context.

| Action/facility | Ordinary response | Legacy flow | Typed flow | Shared behavior | Actor output | Installed notes |
| --- | --- | --- | --- | --- | --- | --- |
| `play_sfx` | Yes, anywhere in authored action order | Yes | Projected subset | Yes | Yes, projected route | **Supported.** It may precede or follow a flow call/action/check. Shared behavior uses direct presentation binding, not a relay event. |
| `set_variable` | Yes with declared ownership | Yes with flow ownership | Projected subset | Use local property operations | No | **Supported** in machine profile/terminal operands where admitted. |
| `send_event` | Yes | Yes | Host | Named self/outgoing/typed target subset | Yes, projected route | **Supported.** Delivery occurs after sender terminal, not at the textual action position. |
| `start_timer` / `restart_timer` / `cancel_timer` | Yes for authored Scene timer | Yes | Host | No per-instance timer | No | **Partial for reusable gameplay.** Ordinary machine/device timer support exists; reusable behavior-local timers do not. |
| Object position/move | Yes | Yes | Projected subset | Use checked behavior destination/Animated Move | No | Direct position changes are immediate, not Animated Move. |
| Object visibility/frame/inversion | Yes | Yes except effect-specific limits | Projected subset | Direct shared presentation supports clips/effects, not arbitrary generic writes | Visibility through projected route | Installed ordinary object writes are supported. |
| `object.play_clip` / cancel | Yes | Yes | Projected subset | Yes | Yes, projected route | **Supported.** Shared behavior completion inputs are not supported. |
| `object.play_effect` | Yes | No | No | Yes | Yes, projected route | **Supported** for invert/shake in ordinary/shared contexts. |
| `run_flowchart` | Yes | Nested call forbidden | Replaced by typed call node | Typed shared call expands into the caller | No | Installed legacy CALL is non-nested; typed calls use bounded build expansion. |
| `facing.set` | Yes | Through admitted spatial operands | Projected subset | Yes | No | Eight directions supported for map semantics. |
| `destination.move` | Yes after same-path clear proof | Through admitted spatial operands | Projected subset | Yes | No | Proof is invalidated by world/property/facing write, flow call, prior move or group dispatch. |
| `movement.start` | Yes, explicit response only | No | No | Yes | No | **Supported/hardware tested.** One adjacent cell only. |
| `projectile.launch` | Yes, explicit ordinary response only | No | No | No | No | **Supported/hardware tested.** |
| `presentation.start` | Yes, ordinary owner | No | No | No | No | **Supported, hardware pending.** Coordinated clips complete from Display receipts. |
| `menu.open` / close | Deterministic ordinary route only | No | No | No | No | Must be the sole route action with no State/Scene change. Installed V2 pause lifecycle only. |
| `exit_to_shell` | Host/system path | No | No | No | No | Authored machine export is not generally enabled. Installed menu/system shell lifecycle is supported. |
| `request_render` | Low-level admitted action | Yes | Host | Not a public shared presentation action | No | Studio should prefer semantic presentation actions rather than expose this raw adapter. |
| `scene.set_inversion` | Yes | No | No | No | No | Machine profile; hardware qualification remains pending. |

Action arrays are capped at eight per path/node in the machine/response subset.
The root chain also has bounded event, work, effect and SFX budgets. Exceeding a
budget rejects the transaction; it is not a partial success.

### Coalescing common response tails

Nodes in one response graph may have multiple incoming paths and execute once
for the selected path. Separate input handlers are separate response roots;
their node identities cannot be joined directly across route-local graphs.
Authors should extract an identical suffix into one explicitly named callable
flow and call it from each handler. For example, four successful movement
handlers may each perform their direction-specific Move and Set Facing actions,
then call `Finish player turn`, whose single definition plays the movement SFX
and sends the enemy-turn event before returning to the caller's terminal.

Studio may depict those calls as branches converging on a shared continuation
or offer an explicit **Extract shared continuation** refactor. It must not merely
draw four independent action copies as one node, or silently deduplicate them:
editing the shared definition intentionally changes every caller. The callable
flow remains inline in the same transaction; it is not a queued relay event.
Named sends still enter the existing FIFO after the sender terminal, and a later
failure rolls back the whole response chain.

## Conditions, spatial queries and movement

| Condition/query | Save | Preview | Build/HW6 | Status and semantics |
| --- | ---: | ---: | --- | --- |
| Variable comparison | Yes | Yes | Yes | **Supported.** Typed and ownership checked. |
| Machine-State comparison in ordinary response | Yes | Yes | No | **Host only.** `response_conditions` explicitly reports runtime/export false. |
| Local-time condition in ordinary response | Yes | Yes | No | **Host only.** |
| Local-time condition in legacy flowchart | Yes | Yes | Machine profile | **Partial/hardware pending.** Explicit call only; one time snapshot per external transaction. |
| Inventory comparison | Yes | Yes | No | **Host only.** Despite stale map-profile wording, current tests and capability reject device export. |
| Facing comparison/set | Yes | Yes | Yes | **Supported.** Cardinal and diagonal. |
| Explicit, adjacent, actor-relative or facing-relative cell | Yes | Yes | Yes | **Supported.** Eight directions. Arbitrary offsets use endpoint collision only. |
| Terrain/bounds/occupancy collision | Yes | Yes | Yes | **Supported.** Diagonal movement uses strict corner blocking: destination and both side cells must be clear. |
| Named distance | Yes | Yes | Yes | **Supported.** Cardinal steps, eight-direction steps and straight-line radius. Distance is geometric and does not account for walls. |
| Find target along direction | Yes | Yes | Yes | **Supported.** Eight directions/facing, first candidate before a terrain blocker, bounded range, optional group. Query/capture is separate from the interaction action. |
| Path distance / line-of-sight distance | No | No | No | **Unsupported.** Use directional target for a ray; no general wall-aware distance result exists. |
| Turn-based A* next step | No | No | No | **Unsupported/planned.** This should become an Engine facility rather than an authored A* graph. Collision policy must follow the moving actor. |
| Continuous/proportional movement | Sample only | No gameplay tick | No | **Unsupported.** Analog samples and eight-way input exist; input-active ticks and continuous-vector gameplay do not. |

### Animated Move

Animated Move is end-to-end and hardware-tested for ordinary actors and reusable
behavior instances.

- logical occupancy commits when the transaction accepts;
- the visual slides one adjacent cell;
- optional walk clip overlays the normal loop;
- the following camera interpolates with the visual;
- arrival is delivered once after the final Display receipt;
- movement input while busy is discarded and requires neutral rearming;
- menu/shell pause freezes remaining duration;
- Scene replacement cancels without arrival;
- independent actors may have independent active moves.

Limits/gaps:

- one adjacent cell per descriptor; no multi-cell run descriptor;
- callable-flow use is unavailable;
- offscreen actors still lack the planned “same logic, immediate visual settle”
  optimization, so authors may wait for offscreen movement timelines;
- long durations and excessive intermediate frames are authoring-quality risks,
  not a different semantic.

### Projectiles

Projectile v1 is end-to-end and hardware-tested.

- launch is an ordinary response action;
- the shooter, separate non-occupying sprite, target group, direction/range,
  terrain stopping and hit/miss/blocked continuations are explicit;
- travel may use a bounded animation;
- impact can deliver a typed input to the captured target;
- target selection is completed before the interaction/impact action;
- reusable-behavior and callable-flow launch are not supported.

### Coordinated presentation

Coordinated presentation can play several actor-relative clips together, with
per-member and all-members completion driven by Display receipts. It is public
authoring/preview/export/runtime code, but the public edited workflow remains
hardware-pending. Overlapping use of the same active members rejects.

## Timers and schedules

| Facility | Save | Preview | Build/HW6 | Status |
| --- | ---: | ---: | --- | --- |
| State-entry elapsed timer | Yes | Yes | Yes | **Supported.** State entry arms it; explicit self-transition rearms it. |
| Scene elapsed one-shot | Yes | Yes | Yes | **Supported.** Start policy can be Scene entry or action. |
| Start/restart/cancel | Yes | Yes | Yes | **Supported** on ordinary Scene timers. |
| Periodic timer | Yes | Yes | Yes | **Supported**, with anchored deadline and one coalesced late delivery. Existing hardware evidence is recorded. |
| Random bounded delay | Yes | Yes | Yes | **Partial.** Installed support exists; public hardware qualification remains pending. |
| Local calendar schedule | Yes | Yes with explicit local time | Yes | **Partial.** One per Scene in current profile; hardware/public workflow pending. |
| Timer inside a reusable behavior instance | No | No | No | **Unsupported.** The shared behavior compiler excludes input/timer bindings. A reusable trap with a private timer needs an OS extension or an ordinary machine per trap. |
| Wait/delay node inside flow | No | No | No | **Unsupported by design.** Flows must settle synchronously. Use an event timer and a later handler. |

The proposed trap can be built now with an ordinary machine: accepted walk-on
event -> start/restart Scene timer -> timer receiver -> SFX/clip/state update.
It cannot yet be packaged as a reusable behavior with one independent timer per
placed trap. That is the important authoring gap Studio should expose honestly.

## Presentation, text and audio

| Facility | Save | Preview | Build/HW6 | Status |
| --- | ---: | ---: | --- | --- |
| Sprite and primitive objects | Yes | Yes | Yes | **Supported.** Lines, rectangles, circles/ellipses, filled variants and sprites. |
| Static text object | Yes | Yes | Yes | **Supported subset.** System 8x8 font, printable ASCII/newline, integer scale, explicit bounds/alignment. No automatic wrap or shrink. |
| Runtime-changing text content | No | No | No | **Unsupported.** Position/visibility/inversion may change; text content itself is static except bounded inventory quantity binding. |
| Looping object animation | Yes | Yes | Yes | **Supported.** Phase is preserved when identity is unchanged. |
| One-shot clip | Yes | Yes | Yes | **Supported.** Restore/hold-last, bounded completion for ordinary actions. |
| Invert/shake effect | Yes | Yes | Yes | **Supported.** Shared direct use exists; authored default inversion also updates live preview without resetting gameplay. |
| Sampled SFX | Yes | Yes | Yes | **Supported.** 16 kHz mono IMA ADPCM, 32 assets, 64 cues, up to five voices. |
| SFX inside ordinary/flow/shared logic | Yes | Yes | Context subset | See action matrix. Shared SFX does not require a relay machine. |
| Music/looping/fades/runtime volume | No | No | No | **Unsupported.** Cue volume/priority are authored; no gameplay volume API. |
| Audio import normalization setting | Yes | N/A | Not applied | **Persisted only.** Studio must not imply the backend performed normalization. |
| Runtime preferences setting | Yes | N/A | Not firmware-enforced | **Persisted only.** |

## Menu and inventory

The Menu component is a pause/navigation wrapper, not a text-only menu and not a
replacement for arbitrary State-based UI.

| Facility | Save | Preview | Build/HW6 | Status |
| --- | ---: | ---: | --- | --- |
| V2 hierarchical menu | Yes | Yes | Yes | **Supported.** Up to 32 pages, 256 entries, 64 per page, depth eight. |
| Graphical page | Yes | Yes | Yes | **Supported.** Uses Scene objects and bindings; labels are not required. |
| System-font list page | Yes | Yes | Yes | **Supported.** Existing hardware evidence lags discovery wording. |
| Explicit Open Menu action | Yes | Yes | Yes | **Supported.** Ordinary machine deterministic route; sole action; no simultaneous State/Scene change or flow/event indirection. |
| Choice drafts / confirm / cancel | Yes | Yes | Yes | **Supported.** Confirm applies owned values atomically; cancel retains originals. |
| Inventory-backed entry admission | Yes | Yes | Yes | **Supported subset.** Bounded installed catalog/count owner; not an arbitrary runtime collection. |
| Inventory quantity on graphical text object | Yes | Yes | Yes | **Supported object binding.** |
| Quantity text in system list rows | Yes source | Yes | No | **Host only.** Effective discovery explicitly says `list_quantity_text=false`. |
| Inventory comparisons in response/flow/menu conditions | Yes | Yes | No | **Host only** in current installed profile. |
| Walk-on pickup | Yes | Yes | Yes | **Supported.** Collection occurs on accepted position change; full inventory leaves pickup. |
| Inventory consumption/use action | No | No | No | **Unsupported.** Current inventory is collection/count/selection-oriented. |
| Arbitrary dynamic menu collection | No | No | No | **Unsupported.** Conditional bounded catalog entries are supported; runtime-generated rows are not. |
| Live overlay menu | No | No | No | **Unsupported.** Current component mode is pause. |
| Mixed menu and no-menu Scenes in one map package | Yes | Yes | No | **Build restriction.** If any installed map Scene has a menu, every Scene currently needs V2 menu source. |

The installed inventory path also requires V2 Menu in every Scene. This is a
current package-profile restriction, not a reason for Studio to hide inventory
authoring. Show it as build readiness and offer an explicit “add menu to all
Scenes” workflow if desired.

### Dialogue assessment

There is no first-class dialogue component yet.

A pause-style conversation can be approximated with a V2 graphical/list menu,
static text objects and event/choice entries, but that inherits the all-Scenes
menu restriction and cannot change arbitrary text content at runtime. A clean NPC
dialogue box with pages, speaker/text data, optional final choices, typewriter or
continuation semantics is therefore an **OS extension**, not merely missing GUI.
Studio should not present Menu as fully equivalent to dialogue.

## Camera, visibility and execution scopes

| Facility | Save | Preview | Build/HW6 | Status |
| --- | ---: | ---: | --- | --- |
| Initial manual camera | Yes | Yes | Yes | **Supported.** |
| Initial follow camera | Yes | Yes | Yes | **Supported.** Animated Move interpolates when following. |
| Runtime `camera.follow` / `camera.look_at` | Yes | Yes | No | **Host only.** |
| World/layer/group visibility configuration/actions | Yes | Yes | No | **Host only.** Menu world hiding is the installed exception. |
| Explicit legacy execution scopes | Yes | Opt-in host adapter | No | **Host only.** Installed pause uses the V2 Menu component. |
| Live authored object inversion edit | Yes | Live patch | N/A authoring edit | **Supported browser preview.** Preserves State/time and active runtime overrides; undo/redo do not rewind gameplay. |
| Live visibility authoring edit | Yes | Live patch | N/A authoring edit | **Supported browser preview.** Processing cache avoids unrelated asset reprocessing. |

## Input

| Facility | Save | Preview | Build/HW6 | Status |
| --- | ---: | ---: | --- | --- |
| Buttons A/B/L/R/START | Yes | Yes | Yes | **Supported.** |
| Four-way joystick gesture | Yes | Yes | Yes | **Supported/hardware tested.** Neutral rearming. |
| Eight-way joystick gesture | Yes | Yes | Yes | **Supported/hardware tested.** Angular selection and strict diagonal corner policy. |
| Analog vector sample | Yes | Yes | Adapter exists | **Partial.** Public preview sampling and deterministic adapter exist; current discovery says hardware-qualified false. |
| Continuous input-active game tick | No | No | No | **Unsupported/planned.** No proportional movement or active-only tick semantic yet. |
| Menu focus/held snapshot/audio stop protocol | Transport | Yes | Yes | **Supported.** Studio must supply focus generations, held-input snapshots and audio-stop acknowledgements. |

## Preview and debugging

| Facility | Status |
| --- | --- |
| Strict Run | **Supported.** Any `execution_issues` block before gameplay starts. |
| Live visual edit | **Supported subset.** Returns `visual_updated`, `preserved` or `restart_required`; Studio should obey the returned result. |
| Logic step | **Supported host only.** One decision/action boundary. |
| State step | **Supported host only.** Continue until the next steady State boundary. |
| Continue | **Supported host only.** Runs to breakpoint/steady completion. |
| Visual breakpoints | **Supported host only.** Graph node identities. |
| Timer/lifecycle stepping | **Supported host only.** Explicit virtual time and suspend/resume. |
| Inspection | **Supported host only.** States, variables, properties, object/spatial operands and trace evidence. |
| Draft Run/rollback at an unwired gap | **Unsupported.** Future design only. |

Debugger evidence shows what the host executor visited and committed. It is not
hardware timing evidence. Studio must not implement a second executor to animate
the graph.

## Package profiles and hard device restrictions

| Profile | Current role |
| --- | --- |
| `hw6_v2_resident_v1` | Legacy/state-scene object profile. Public SFX, timers, objects, text and multi-Scene connections under its own conservative subset. |
| `hw6_machines_resident_v1` revision 22 | Machine profile used by the canonical pet-style logic. Supports legacy fixed-reference flowcharts, timers, effects/clips and machine actions. |
| `hw6_authored_maps_v1` revision 8 | Current terminal-order map/dungeon profile. Adds map/entity/spatial/menu/combat facilities but has the package-wide restrictions listed below. |

Current common restrictions:

- development packages only; `shipping_build=false`;
- maximum package size 5 MiB; legacy resident prefix budget 64 KiB;
- exact Scene RAM, display and package admission still happens on device;
- host build is conservative and cannot prove every runtime presentation chain;
- all Scenes, including unreachable content, are validated/admitted;
- maximum eight Scenes;
- map profile cannot mix map and non-map Scenes;
- map profile cannot mix V2 menu and no-menu Scenes;
- installed inventory requires V2 Menu in all Scenes;
- installed map Scene required at least one visual object at API152; API154
  removes that requirement without generating an anchor object;
- public standalone binary inspection is unavailable;
- edited projects still require hardware testing even when a reference fixture was qualified.

## Discovery defects and stale claims found by this audit

Studio should work around these only by using returned readiness diagnostics.
PeepOS should correct discovery rather than requiring permanent GUI exceptions.

1. **Objectless maps are not advertised clearly.** Authoring discovery says an
   imported object layer and runtime writer are not required, which is true, but
   it does not state that installed map preparation still requires one Scene
   visual object.
2. **Inventory claims conflict.** `map_export.public_profile().supported` lists
   inventory conditions and quantity text, while `inventory_conditions` reports
   runtime/export false, tests expect `INVENTORY_DEVICE_UNAVAILABLE`, and Menu
   device discovery says list quantity text is false. The accurate boundary is:
   pickups/counts and graphical quantity binding supported; response/flow/menu
   inventory predicates and list-row quantity text host-only.
3. **Map-profile qualification is stale.** It still describes Animated Move as
   hardware pending and combat as pending, while the individual Animated Move
   and Projectile capabilities record the user-qualified 2026-11-17/18 fixtures.
4. **Map-profile supported list omits implemented features.** Projectile,
   coordinated presentation and directional targeting are not represented
   consistently in the summary list even though their detailed capabilities and
   encoders exist.
5. **Source-level reuse uses ambiguous `export=false`.** Actor templates,
   project behavior links and project flow links use this to mean “the link is
   not a runtime record.” That does not distinguish a build-time materialized
   result from a genuinely build-rejected feature. Discovery needs separate
   `runtime_encoded`, `build_projection` and `build_supported` fields.
6. **Raw versus effective capabilities differ.** Several source modules start
   with runtime/export false and are conditionally promoted by
   `map_export_discovery`. Studio must consume `service.hello`, not import module
   constants or old contract prose.
7. **Historical documents remain discoverable.** API143 audits and earlier
   preview-only checkpoints are evidence/history, not the API152 effective
   contract. This document and live discovery should be read first.
8. **Hardware evidence strings are inconsistent.** `pending`, native-test
   evidence and user operator evidence are mixed into free-form strings. Studio
   should display them as notes, not infer a boolean from their wording.
9. **Three focused tests still assert superseded APIs.** The current audit run
   found a projectile discovery test pinned to API151, a combat export test that
   still expects ordered group continuations to fail (they became supported in
   API152), and a map diagnostic fixture that combines a terminal response with
   legacy route guards/actions/destination and therefore fails earlier than its
   expected interaction diagnostic. These are stale-test defects, not current
   capability limits, and should be corrected before treating the whole Python
   suite as a clean release gate.

## What Studio should enforce now

Studio should:

1. allow structurally valid unfinished work to Save;
2. block Run only from `issues` or `execution_issues`;
3. block Build from `issues`, `execution_issues` or `build_issues`;
4. show the exact authored path and backend message;
5. never silently create objects, machines, handlers, relay events or replacement
   destinations to make readiness green;
6. offer explicit convenience workflows whose generated components remain
   visible and editable, such as “Create playable map with Player actor”;
7. use `service.hello` and returned per-Scene capabilities, not version-number
   guesses;
8. preserve explicit Stay versus self-transition terminals;
9. expose action choices by the selected execution context, not one global
   action palette;
10. label host-only capabilities before the author invests in device-only work;
11. call `project.validate` as content changes and compile only on explicit Build;
12. retain the previous project snapshot if browser import/update fails.

Item 10 is transitional API152 behavior. Under the agreed integration policy,
API153+ should omit target-unsupported commands from the normal HW6 palette and
enforce that boundary in PeepOS as well as discovery. A read-only compatibility
view may still explain old source and offer Remove/Migrate operations.

## OS integration plan for target-complete authoring

### Phase 1: API153 target-scoped authoring contract

This phase changes public capability negotiation and validation, not gameplay or
firmware behavior.

1. Add a machine-readable context registry for every action, condition and node.
   Each context reports author/save, strict preview, package build, installed
   runtime and structured qualification independently.
2. Add a target-scoped authoring surface for `hw6_fw0_development`. Only contexts
   with public build and installed execution appear as creatable.
3. Reject a transaction that newly introduces target-unsupported semantics with
   an authored-path `TARGET_AUTHORING_UNSUPPORTED` diagnostic.
4. Permit existing unsupported source to load and save without silent rewriting,
   but expose it through compatibility inspection and Remove/Migrate workflows;
   strict HW6 preview remains blocked.
5. Advertise package-wide requirements directly: all map Scenes map-bound,
   installed object minimum, all-or-no V2 menus, inventory/menu dependency,
   development-only build and exact device admission.
6. Separate `runtime_encoded`, `build_projection` and `build_supported` for
   source-level reuse. Do not use one ambiguous `export` Boolean.
7. Correct inventory, quantity-text, projectile, targeting, coordinated
   presentation and hardware-evidence contradictions listed above.
8. Correct stale tests, qualify the actual browser worker and publish the matching
   contract snapshot. Existing supported source and egg bytes must remain stable.

### Phase 2: disposition every API152 Host-only semantic

Each row needs one explicit outcome before Studio can expose it:

| Existing Host-only semantic | Integration disposition |
| --- | --- |
| Typed callable flows and project flow links | API153 classifies their existing bounded materialize/expand lowering as build-supported. Retain per-expanded-action admission and complete physical hardware qualification; do not imply that source link identity exists at runtime. |
| Ordinary-response machine-State and local-time conditions | Add response-program operands and installed tests, or keep them out of the HW6 condition palette. |
| Inventory predicates | Add installed count reads in response/flow/menu contexts, or keep them out of the HW6 palette. |
| List-row quantity text | Add installed list rendering support or expose graphical quantity binding only. |
| Runtime camera follow/look-at | Add installed camera action encoding/execution or offer initial camera configuration only. |
| World/layer/group visibility | Add installed visibility storage/actions or keep authoring limited to Menu world hiding. |
| Explicit legacy execution scopes | Keep internal/compatibility-only; V2 Menu remains the public installed pause semantic. |

Completing a general action such as SFX does not make every containing execution
context supported. Admission is the intersection of the action and its context.

### Phase 3: usability extensions, delivered end to end

Implement one bounded vertical slice at a time and hand each to Studio only after
public editing, save/reopen, strict preview, package build, installed execution
and browser-worker qualification exist.

1. target-complete semantic visual alignment over existing visual-binding offsets — delivered in API159;
2. general white/black gameplay Scene canvas, with map colour inheritance and
   full-viewport camera overscan coverage — delivered in API159;
3. reusable behavior-local timers;
4. first-class dialogue/page/choice component;
5. objectless installed map Scene support — delivered and hardware-qualified in API154;
6. installed inventory predicates and remaining menu bindings;
7. turn-based collision-aware pathfinding next-step query;
8. offscreen Animated Move visual elision;
9. input-active/continuous movement and active-only gameplay ticks;
10. Draft Run for incomplete graphs using only target-supported semantics;
11. shipping-profile qualification.

The map composition workflow is not an OS extension in this plan. Studio can
create a Scene, attach a standalone map and place Scene-owned objects/entities in
one visible atomic command batch. A future linked Room/Scene Template is justified
only if map plus object/logic composition itself must become a reusable canonical
asset.

## PeepOS extension priorities exposed by the audit

These are genuine backend gaps, in suggested order for authoring value. The
target-scoped contract above is the prerequisite integration correction:

1. correct API152 discovery contradictions and add explicit build-projection
   fields;
2. objectless installed map Scenes — delivered and hardware-qualified in API154;
3. semantic visual alignment and pixel nudge over the existing target-complete
   per-binding offsets — delivered in API159;
4. general gameplay Scene canvas colour so non-map Scenes can be white-on-black
   without a fill object, and map overscan/small maps do not expose the
   Platform's default white clear — delivered in API159;
5. reusable behavior-local timers, needed for independently placed traps and
   similar actors;
6. first-class dialogue/page/choice component with graphical presentation and
   static/dynamic text policy;
7. physical hardware qualification and clearer diagnostics for bounded typed-flow expansion;
8. installed inventory predicates and system-list quantity text;
9. installed runtime camera and world/layer/group visibility actions;
10. offscreen Animated Move visual elision while preserving identical logical
   ordering;
11. turn-based collision-aware pathfinding next-step query;
12. input-active/continuous movement and active-only gameplay ticks;
13. Draft Run with root-transaction rollback and exact gap highlighting;
14. shipping-profile qualification and machine-readable hardware evidence.

## Recommended GUI acceptance slices

Do not test only finished examples. Each slice must save/reopen unfinished work,
then complete and build it.

1. **Project foundation:** create Main/machine/Start; disconnect/reconnect entry;
   delete/undo/redo last State; save/reopen.
2. **Standalone map:** create, paint, resize, set base colour, save/reopen; attach
   with no object and verify preview succeeds but build explains the visual-object
   restriction.
3. **Playable actor:** add entity, visual, ownership, occupancy and four/eight-way
   checked movement; duplicate; save/reopen; preview/build.
4. **Response ordering:** SFX -> decision -> flow call -> action -> ordered group
   -> action -> explicit self-transition; verify preview and package build.
5. **Reusable enemy:** shared State/properties, direct SFX/effect/clip, Animated
   Move and typed target input; duplicate with independent runtime state.
6. **Menu/inventory:** graphical and list pages, explicit Open Menu, pickup,
   staged choice, confirm/cancel, shell resume and quantity object binding; verify
   host-only list quantity/predicates are labelled.
7. **Projectile:** eight-direction/facing query, first target before wall, flight,
   impact and hit/miss/blocked continuations.
8. **Timer trap:** ordinary-machine timer version now; preserve a separate failed
   acceptance case showing that reusable behavior-local timer is not yet offered.
9. **Debugger:** logic step, State step, breakpoint, timer advance, menu/shell
   lifecycle and exact committed trace.

## Evidence locations

The effective conclusions above were cross-checked against:

- `tools/authoring/peepshow_authoring/service.py` (API152 discovery/operations);
- `authoring_foundation.py` and `execution_semantics.py`;
- `map_export.py`, `map_export_discovery.py`, `v2_export.py` and
  `installed_terminal.py`;
- `scene_machines.py`, `machine_export.py`, `response_program_wire.py` and
  `terminal_order.py`;
- action/context-specific source modules for menus, inventory, behaviors,
  flowcharts, spatial queries, Animated Move, projectiles and coordinated
  presentation;
- API152 browser acceptance reports under `build/` (local qualification
  evidence, not contract distribution);
- existing focused authoring/native tests. Tests show exercised paths; they do
  not upgrade pending hardware evidence.

When this audit conflicts with an older API checkpoint document, live API152
discovery plus the active validator/encoder behavior is the current implemented
truth. Any remaining contradiction is a PeepOS discovery defect and should be
fixed at the source rather than encoded as permanent Studio folklore.
