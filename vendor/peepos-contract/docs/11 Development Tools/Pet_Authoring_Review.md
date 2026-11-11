# Pet authoring review and public construction

Reviewed 2026-10-31 at backend API109. This is authoring work, not a Studio
handoff or a new device qualification. See [[Backend_Authoring_Completion_Status]]
for the remaining work shared with the dungeon.

## What the canonical pet uses

`examples/authoring/virtual_pet.peepproj` is still the exportable, hardware-tested
reference. It has seven ordinary machines: Input, Sleep, Activity, Light, Hunger,
Hygiene and Happiness. None is a compiler-generated instance-event bridge.
Physical controls address Input; its actions address the actual care owners.
Those ownership boundaries are useful and should remain visible.

The icon menu deliberately uses States. Its cursor and Status visibility are
ordinary object overrides. Status is a view, not Pause: care timers and clips
continue underneath it. Do not automatically replace this menu with the dungeon's
Pause component or freeze care while Status is open. The menu wrapper remains
an optional alternative, not a requirement for every menu.

Older representation remains in the reference: 47 guarded routes and 13 helper
flows, including three classification events for each of Hunger and Happiness.
These latter events only choose a State after a helper has made the decision.
That is executable and tested, but an unnecessary indirection for a designer.

## Reproduce it from an empty project

From the PeepOS root:

```powershell
python tools/authoring/author_pet.py build/pet_reference_rebuilt.peepproj
```

The output must be a new directory; an existing project is refused. The recipe
uses `project.create`, asset imports and public edit commands, then save/reopen,
undo/redo and preview. It reads only the asset catalog and its artwork/audio from
the reference, never its project, completed Scene or machine graph. An `--art`
argument can point to an assets-only directory. A `construction.json` journal
records each accepted edit stage for inspection.

The stages are: import artwork/clips/sounds; declare care values; place graphics;
create menu/care States; assign writers; bind the numeric care reading; connect
controls/schedules; declare interaction interests; author reusable checks and
presentation; connect handlers; bind menu/Status appearance and heart meters.
Bound text is connected after its machine/variable owner exists. Ownership and
referenced declarations must be valid at each published edit boundary.

The resulting source matches the reference except generated project identity and
an omitted optional empty `event_handlers` array. Under the reference package
identity, public export is byte-identical: 94,664 bytes, SHA-256
`b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7`.
The construction test verifies this; it does not assert that a new project with
its own identity has the same package digest. Existing hardware helpers continue
to refer to the unchanged canonical artifact.

## Explicit response representation

For an authoring comparison:

```powershell
python tools/authoring/author_pet.py build/pet_response_review.peepproj --responses
```

This builds the same rules, then explicitly applies one undoable command batch.
It is generated review output, not another hand-maintained canonical pet. Loading
an existing project does not migrate it. The example-specific conversion refuses
edited rule graphs rather than guessing their intended behavior.

All 43 resulting handlers use the common event-response format. Six
classification-only events/handlers and two helper flows become two named
classification inputs. Each has a labelled decision and direct State endings:

```text
Classify hunger -> Hunger at least 80?
                   Yes -> Very hungry
                   No  -> Hunger at least 40?
                          Yes -> Hungry
                          No  -> Full
```

Care value changes still precede classification. Each owner queues its own
Classify input after its write; this retains the existing transaction ordering.
The response reads the updated value when that input is delivered. It is not a
pre-write comparison against an adjusted threshold and does not introduce an
action-after-condition shortcut that changes saturation behavior.

API109 also replaces six helper flows with decisions inside their actual input
responses. Feed/Play ask whether Sleep is Awake before sending the activity
request. Need check and Check happiness choose the daytime/nighttime decay input
from Sleep's current State. Check time, Morning and Bedtime explicitly check
time availability, then the overnight range, then send Wake or Sleep. Poop due
and Check poop use the same decisions to retain the existing daytime policy.
Unknown time deliberately keeps the reference's daytime behavior; the Known and
Unknown branches make that choice visible. Decay and following recipient order
remain unchanged.

The review source now has 43 response handlers and five callable flows:
Care schedule, Poop schedule, Poop appearance, Choose pet appearance and Food
visibility. These helpers remain inspectable and reused. Presentation helpers
retain their visual write ownership. The goal is understandable decisions at the
point of use, not removing every helper or combining distinct owners.

Device export of response source stays refused with
`EVENT_RESPONSE_DEVICE_UNAVAILABLE`. No readiness exception, firmware change or
hardware claim is introduced. The canonical directory stays unchanged until an
explicit adoption decision. API109 discovery describes the new ordinary response
conditions; it does not advertise device execution of them.

## Verification

`test_pet_authoring.py` constructs with an assets-only input directory, compares
reference source and exact public export, checks whole-conversion undo/redo and
save/reopen, and compares both preview forms through care progression, feeding,
play, Status navigation, inversion, day/night changes and suspension. Checks
include variables, machine States/activations, clip progress, audio receipts and
framebuffer bytes. Threshold cases cover post-write classification and saturation;
selected response traces identify the authored decision and State ending.

API109 also exercises ordinary State/time decisions through public edits on empty
Scenes and the dungeon map path: opposite branches, queued State visibility,
timer inputs, midnight/end boundaries, unavailable time, one transaction time
snapshot, clock reconciliation after suspension, bounded-work rejection and
rollback after a later recipient failure. Invalid references retain the previous
saved graph. Shared/actor-output condition sets and device export remain gated.

These are deterministic host results, not display/audio hardware measurements,
real-time scheduling evidence or physical STOP2 residency.
