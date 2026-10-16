# Peep Studio

Peep Studio is the desktop shell for authoring PeepShow projects and exporting
`.egg` packages. The Electron application is intentionally a client of the
existing Python authoring service; it does not duplicate package validation,
preview execution, or compilation rules in TypeScript.

New agents: read [NEW_AGENT_ALIGNMENT.md](NEW_AGENT_ALIGNMENT.md) before planning
changes. It captures the agreed editor/runtime boundary and GUI design intent;
the sections below describe current implementation status.

## Current shell

- creates a valid writable `.peepproj` with one starter STATE scene, or opens a
  `.peepproj` directory or a writable temporary copy of the checked-in
  STATE example;
- adds blank STATE scenes from the Scene hierarchy, with Python-owned IDs and
  relative source files created on Save;
- lists authored scenes and starts a selected-scene preview directly;
- renders the exact 168x144 1bpp framebuffer returned by Python;
- injects logical A/B/L/R and joystick-cardinal input and advances deterministic preview time;
- shows a package scene-flow graph with Python-rendered scene thumbnails separately from each scene's local logic graph;
- provides placement editing with a fixed project-panel preview, object hierarchy, large editable-area preview, selectable overlays, selected-object inspector, exact X/Y fields, arrow-key nudging, and Python-backed pixel-snapped element movement;
- saves editor-only scene-flow node positions without changing package behavior;
- shows runtime state, variables, validation issues, and package facts;
- saves opened projects in place or copies them with Save As;
- supports bounded undo/redo for service-owned edit commands;
- edits STATE display names, transition targets, existing conditions, and
  existing ordered effects through Python service commands;
- adds actionless scene-flow exits by dragging an empty output slot, retargets existing exits by drag, and deletes selected exits from the keyboard;
- builds and exports the authoritative `.egg` bytes produced by Python.

Device installation, SEQUENCE, and PROGRAM authoring remain outside the current
shell.

## Current backend integration

### Machine-map first pass

The Logic workspace shows every machine as a group of State cards. Single-click
selects a State; double-click has no emulator action. Select a machine through
the hierarchy to focus it; **Return to map** restores the previous camera.
Pan/zoom are user-controlled, with **Fit visible** available explicitly. Zooming
out progressively fades controls and action details, retaining titles, transition
lines and backend-reported active State highlights. Cards keep their full-size
layout and sockets at every zoom; there is no compact-card switch. Fully faded
controls are not clickable or keyboard-focusable. Selection and runtime activity
have separate outlines. Zoom updates paint properties without rebuilding map
data or remeasuring sockets. Connection geometry is shared and cached, with
invalidation when positions or sockets change through editing.

**Arrange map** gives the current Scene a spatial starting layout: State
destinations determine left-to-right layers from each machine's entry State,
branches sit alongside one another, and machine groups are packed into a wider
map. Cycles terminate, disconnected States stay visible, and long chains wrap.
This is a layout heuristic, not a prescribed execution order or a change to logic.
The existing canonical layout stays unchanged until you press Arrange map.
Fresh maps with no saved machine/State positions start with this spatial layout.

Arrangement replaces all machine and State positions in the current Scene in
one backend command batch; one Undo restores the prior layout. Save persists it.
It requires the advertised layout commands and enough batch capacity for the
whole Scene. Return from machine focus before arranging. The camera stays put;
use **Fit visible** afterwards. Arrangement does not change authored handlers.
Like other layout edits, arranging ends the current backend preview.

Machine cards reuse the original `StateCardNode` renderer and its existing CSS,
controller glyphs, corner entries and measured physical-socket anchors. Basic
cards omit the input sections of that same component; there is no separate
machine-card controller layout to align or maintain.

States with existing physical-input handlers default to input cards; other States
start basic. Explicit presentation choices take precedence, so disabling **Inputs**
keeps the trigger-row alternative. Select any State and enable **Inputs** to expose
physical controls, including unused ones. Click a control or **Add trigger** to
author a handler; click an existing trigger or its blue transition to edit checks,
actions and destinations in the existing route inspector. New input ownership
requires explicit confirmation, and inputs owned by another machine are not
silently reassigned. Named events and addressed timers can also be added to a
State. This is generic authoring, not a canonical-pet-specific interface.

Shared non-input responses appear once beside their owning machine's States,
instead of being repeated on every State. Elapsed timers use countdown-style
cards; calendar schedules retain the original calendar card, and received named
events use compact receive markers. Each card labels its exact State scope. Physical
inputs remain on State cards, as do handlers restricted to one State in a
multi-State machine. Single-State machines also use this area for non-input events.
Click a card to edit its original checks, actions and destination in the existing
inspector. State inspectors retain links to all applicable responses.

State, timer and event paths reuse the original **StateTransitionEdge** renderer:
dashed blue connections, condition diamonds, ordered transition-action diamonds
and endpoint arrows. Map action diamonds retain their action-specific symbols
and add order numbers matching the selected transition's action list. Hover for
descriptions; click to select the original route. Calls, event sends and timer
start/restart/cancel operations are actions on these paths, not extra States.
Weighted outcomes keep separate paths, weights and ordered actions.

A path with no direct destination shows its actions and returns to its source
State. Shared paths show the actions once, then alternative return lines labelled
for the applicable active State. These lines are not simultaneous transitions to
every State. Actions can still cause indirect State changes through flowcharts
or events. Authored State and Scene destinations remain explicit. A visual return
does not add a target State, State re-entry or timer restart to the project.
This is a projection of existing routes, not changed runtime logic.

Countdown cards display the **configured duration** (or random delay range),
recurrence and start policy. They are not live remaining-time readouts. Their
green corners follow the existing entry visual language, but this pass does not
add timer-entry wiring, new timer triggers or timer-start simulation. Start,
restart and cancel operations remain explicit authored actions. Zooming out
fades action diamonds and card details without modifying the underlying paths.
Shared cards are positioned beside the States in a derived lane and move with the
machine; individual shared-card dragging is not yet supported by this view.
Saved State positions are not moved on opening. After this presentation update,
use **Arrange map**, then **Fit visible**, to reserve room between machine groups
for their lanes. Arrange/Undo/Save retain the same layout-only behavior described above.

Green corner sockets mark entries; red sockets mark configured triggers. Blue
paths show checks and transition actions leading to a State, continuation return
or authored Scene exit.
Selected-State/trigger references distinguish purple
flowchart calls from amber addressed event sends. Flowcharts open individually;
Scene schedules and presentation selectors remain available below the map.
Drag-to-wire, manual transition rails and animated event-trace playback are not
part of this first pass.

Drag a State card or a machine header, then Save. Positions use the backend's
existing `machine_logic.layout` and `project.editor.state_graph` storage; moving
a machine saves its State positions atomically. The backend currently invalidates
preview on **every project edit, including layout changes**. Studio stops and
clears that invalidated preview; it does not reset/replay the emulator automatically
after a layout edit. Start the emulator explicitly when ready. Pan, zoom, selection
and presentation choices do not edit the project or invalidate preview.

Card presentation and the overview camera are Studio-local preferences keyed by
project path. They survive reopening that path on this installation, but are not
embedded in `.peepproj`, carried to a different Save As path, or included in
project undo/redo. Project schema fields have not been added for them.

Manual checks (user verification, not automated GUI evidence):

1. Open a canonical working copy, use Fit visible, then focus a machine through
   the hierarchy and return. Confirm the overview camera is restored.
2. Select a State, enable Inputs, and inspect an unused control. Double-click a
   State and confirm it neither loads a State nor changes zoom.
3. Press Arrange map, then Fit visible. Check the spatial group layout and Undo
   it once to restore the previous arrangement. Move a State and a machine,
   Save/reopen and undo/redo. Check that other cards
   retain their layout. A layout edit ends any current backend preview.
4. Start the emulator and use its controls. Watch active-State highlights across
   machines without camera movement. Zoom out and back: controls and action
   details should fade progressively while card dimensions, sockets and paths
   stay put. Fully faded controls should not intercept clicks or keyboard focus.
5. Select a trigger, inspect its destination/actions, and open a flowchart call.
   Return to the map and confirm the overview has not been rearranged.
6. In the Input machine, confirm Check Time, morning and bedtime each appear
   once beside the States, not as repeated rows. Check Time is a named event;
   morning/bedtime show daily 08:00/20:00 schedules. Inspect Need Check in Hunger
   and Poop Due/Care Due in Hygiene for periodic/random timer details. Confirm
   cards select the existing route inspector, and focus/zoom retain them.
7. Use Arrange map and Fit visible to reserve room for action paths. Follow Need
   Check's two diamonds: hunger flowchart call, then Check Happiness event send.
   Follow the alternative returns to the applicable active State; there should
   be no dead-end X. Select the path and compare the ordered action list. Check
   a State input path uses the same diamonds and returns when it has no destination.
   Check Poop Due's configured random range and Care Due's periodic/action-start
   labels. No timer should appear to restart merely because its action path ends.

`npm test` includes headless map/card/helper tests. `npm run test:canonical` also
checks machine/State layout persistence, undo/redo, unchanged package bytes,
preview invalidation and new-input authoring on disposable canonical copies.

### Backend capabilities

Open **Canonical pet (working copy)** from the Open menu to copy the configured
PeepOS checkout's `examples/authoring/virtual_pet.peepproj` into a temporary
directory. Save edits there, or use Save As to keep a working project. The
PeepOS-owned example is never edited by this command. The older Example menu
entry remains available.

Machine Scenes use the shared object-editing and preview capabilities while
device export remains gated by the machine export profile and whole-project
readiness. Fields without a supported inspector are displayed as preserved,
read-only records; editing surrounding supported records keeps them.

The existing machine/flowchart inspectors now include capability-discovered
local-time availability/ranges, time reconciliation, random one-shot delay
maximums, finite sprite clips with restore/hold-last and addressed completion,
and persistent object/Scene inversion. Signed placement works through coordinate
entry, dragging and nudging when the backend advertises viewport clipping.
Scene destinations are offered for supported machine input, timer, named-event
and completion routes, not weighted outcomes or direct Scene schedule handlers.
Scene activation cannot immediately depart. The backend validates complete event
chains and conflicts; Studio does not reproduce transaction execution.

Ownership remains explicit. A clip requires the sprite's Appearance write;
object inversion requires its Inversion write; Scene inversion belongs to one
machine. Set these in Write ownership / Scene inversion ownership before adding
actions. State inversion overrides also require their machine to own that
property. No writer is silently assigned. A timed invert effect is separate
from persistent inversion. Host editing does not grant device export: both
advertised machine export profiles must admit the features in the project.

The reviewed backend is now service API85 / machine profile22. Availability is
still capability-discovered, not inferred from those version numbers. Generic
appearance predicates support explicitly scoped Boolean/integer variable
comparisons. Text objects support ordered literal/variable tokens alongside the
existing literal-text editor. PeepOS resolves and validates text, including
declared-range box fit and shared memory; Studio does not format variable values
or estimate token budgets. Unknown predicates/tokens remain read-only and are
preserved by surrounding edits. These are not pet-specific controls.

The canonical Status view is a State within the existing Scene, not another
Scene. Its visibility, heart selectors and decimal care-mistake text use those
generic capabilities; other machines and timers continue running.

The project inspector's **Backend resources / Check resources** requests the
shared compatibility report, including when device export is blocked. Build
failures retain structured issues and their report across IPC. Reports show
backend statuses, units, bounds, contributors, source checksums and target hash;
they are invalidated by edits, reloads, profile rediscovery and backend restart.
This is on-demand analysis, not filesystem monitoring or hardware qualification.
All Scenes are included. API85 animation-profile counts are diagnostics, not
combination-count limits. Live-only LPBAM resources retain their not-applicable
status even when a numeric bound exceeds an autonomous limit. Shared working-set
RAM and package bytes are reported separately; no local admission calculator or
percentage-based warning is added.

The reconnect button beside the API indicator restarts the backend, rediscovers
capabilities and reloads the last saved project. Save or undo project changes
first: reconnect is disabled while the backend project is dirty. A backend exit
invalidates preview, build and undo/redo state; unsaved backend edits cannot be
recovered after that process exits. Reconnect does not replay edits automatically.

Headless verification from the Studio root:

```powershell
npm run typecheck
npm test
npm run test:canonical
```

`npm test` runs every TypeScript unit-test file, including headless inspector
callback/rendering checks, plus audio, sidecar/preload lifecycle and
checkout-resolution tests. `test:canonical` uses disposable copies
of the PeepOS example for edits, undo/redo, save/reopen, preview and public export;
it verifies the reviewed canonical hash and confirms the source is unchanged.
Neither command launches or controls the desktop GUI.

Existing Node/Python integration harnesses resolve PeepOS through
`PEEPSHOW_FIRMWARE_ROOT` with the sibling fallback. Browser fixture imports use
the same root through Vite's `@peepos` alias. Historical fixture tests still need
their named examples/generated benches; they are not canonical-pet acceptance.
Legacy fixture generators with `--create` now write under Studio's
`dist/fixtures`, never into PeepOS. Generated exports stay under Studio's `dist`.

Manual app checks (user verification):

1. Open the canonical working copy; select its Scene and inspect Placement and
   machine logic. Confirm the pet preview and input selection work.
2. Change one object property, undo/redo, save, then reopen the copied project.
   Newer clip/time/inversion fields should remain present and unchanged.
3. Build and export the unchanged pet: expect 94,664 bytes and SHA-256
   `b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7`.
4. Reconnect after saving. Confirm API discovery and project preview return,
   while Export stays disabled until a fresh build. Confirm reconnect is
   disabled while edits are unsaved.

These checks establish host/editor behavior, not hardware qualification.

Step-2 manual checks (use a canonical working copy and undo changes afterward):

1. Placement: set a sprite's X to -5, then move it across an edge with dragging
   or arrow keys. Check clipping and undo/redo. Toggle its default Inverted
   property; verify a State override only after declaring its machine writer.
2. Logic: inspect the Day/Night flowchart's nested Local time available/range
   conditions. Change a range, Apply flowcharts, then undo. Ranges may wrap
   midnight; the end is exclusive. Changing a range alone does not run it.
3. Select the Scene's machine inspector: inspect Local-time reconciliation and
   the random timer's maximum delay. Edit/apply/save/reopen on the working copy.
   Random delay is one-shot only; disable it before choosing periodic recurrence.
4. In the appearance flowchart, inspect finite clip end policies and completion
   machine/event fields. In the Light machine's transition, inspect persistent
   Scene inversion. Check Apply and undo without dropping surrounding fields.
5. For a working project with another machine Scene and a declared Scene exit,
   inspect a timer/named-event/completion transition's Scene destination. Weighted
   outcomes still select States. Export remains subject to shared backend checks.

The headless canonical checks cover placement, inversion, time, timer and clip
field edits, undo/redo, save/reopen and public export, while preserving the
original example and its exact export identity. Scene-exit eligibility is covered
by unit tests; the multi-Scene app check above remains manual. The tests do not
launch the app. API85 checks also cover variable-selector and token-text edits,
Status entry/return, continued timer work while Status is selected, inspector
server rendering and a real failed-export resource report on a disposable copy.
The unmodified PeepOS source is hashed before and after the checks.

For this increment, the short manual smoke check is: open a fresh canonical
working copy, press Down then A to view Status, then B to return. Inspect the
care-mistake text without a crash, and request Backend resources from the project
inspector. The broader frontend/logic-layout redesign remains separate work.
Animated icons, age/discipline mechanics and cosmetic pet changes remain deferred.

## Run

From the Peep Studio repository root:

```powershell
npm install
npm run dev
```

Peep Studio consumes the shared authoring service, schemas, examples, and
capability contracts from the PeepOS repository. When the repositories are
checked out as siblings under `C:\Peepshow`, no extra configuration is needed.
Otherwise set the firmware repository explicitly:

```powershell
$env:PEEPSHOW_FIRMWARE_ROOT = 'C:\path\to\PeepOS'
```

Use `PEEPSHOW_PYTHON` to select a Python executable when `python` is not the
correct command. The sidecar runs from the firmware repository:

```powershell
python -u "$env:PEEPSHOW_FIRMWARE_ROOT\tools\authoring\egg_tool.py" service
```

The Python process uses protocol version 1 and is owned by the Electron main
process. The React renderer has no Node.js access.

## Ownership

- `electron/main.ts`: desktop lifecycle, project/save dialogs, Python process,
  and filesystem export. Shared authoring paths resolve from
  `PEEPSHOW_FIRMWARE_ROOT`.
- `electron/preload.ts`: narrow context-isolated IPC bridge.
- `src/`: presentation and user interaction only.

The PeepOS repository is the authority for the editor-to-OS boundary. Studio
may expose only capabilities already published by PeepOS; it may combine
existing capabilities into friendlier UI abstractions, but it may not invent
new egg fields, package semantics, runtime behavior, or target capabilities.
If Studio needs a new capability, add and document it in PeepOS first, then
consume the resulting contract here.
