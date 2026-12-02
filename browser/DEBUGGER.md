# Emulator logic debugger

29 November 2026 - corrected to the author's emulator-first interaction model.
The initial separate debugger console was rejected and removed.

Play, Pause and stepping share one live preview. Play starts or resumes normal
playback. Pause attaches inspection without reset and freezes time immediately,
even at an idle State. Pause next is a separate, visibly armed control: it runs
until a user input or due timer produces a logic checkpoint, then disarms and
freezes before that operation executes. Pressing Pause cancels an armed wait.
The header says Playing, Armed, Paused or Stopped explicitly; the Pause next
button stays selected while armed.

Both step controls are disabled without pending work. Logic Step from stopped
can start paused at Scene entry; otherwise it never polls or advances idle time.
An emulator input can queue work while globally paused. While Pause next is armed,
Studio admits actual elapsed time to the public scheduler and consumes empty time
checkpoints internally. Unhandled physical presses/releases do not leave it stuck.
Inspection time is excluded, and Stop cancels the pump. No fast-forward or search
horizon exists. Play settles paused work and retained actual releases before
returning to ordinary playback. Unanchored labels clear the Logic palette.

A press starts one OS debugger transaction. Other presses are disabled until it
settles. If the physical button is released while its response is paused, retain
only that admitted gesture's release for the next explicit Step/Play. Never
run a release handler automatically, queue additional presses, or retag an old
release to a new input-focus generation. Blur/cancellation clears physical held
state without synthesizing gameplay input. This preserves press/release semantics
while keeping the emulator as the only input surface.

The Logic canvas marks the **next** operation in amber, distinct from the green
committed active State. Ordinary actions resolve by route/node/action identity;
flowchart internals resolve from actual call paths or saved response-local
publication mappings. Debugging reveals the current flow's internals without
selecting, rearranging or changing source. Offscreen targets are brought into
view at the existing zoom. Scene entry and atomic lifecycle boundaries get a
small canvas label. The backend framebuffer stays at the last committed frame.
Studio temporarily repaints executed Move and Set Facing results over that frame:
world moves use recorded spatial before/after values, screen-space moves use
recorded object operands, and Facing selects authored directional artwork using
the recorded property value. Bound instances resolve through their actual identity.
Only affected artwork bounds are repainted, restoring map tiles and compositing
overlapping artwork. No source or committed snapshot is modified. Inspect cannot
accumulate movement; abort, Stop and failed transactions remove the audition;
commit restores the ordinary framebuffer. Normal Run is unchanged.

This is an authoring visualization: gameplay, camera and base animation clocks stay
frozen. Explicit clip/effect requests have a separate finite drawing clock. New
directional animations show their first frame; arbitrary custom presentation rules
are not evaluated. System text and shape drawing reuse Studio's authored forms;
variable text uses pending values. Baked custom-font artwork remains a sprite.

## Action-step audit (29 November 2026)

The audit checks the current action catalog against fresh target discovery. Five
catalog entries are not admitted by the installed target and remain absent from
the palette: runtime camera follow/look-at and world/layer/group visibility.
This is an existing authoring restriction, not a new debug restriction.

| Actions | Feedback after their executed checkpoint |
| --- | --- |
| Position/Move, all six world writes, Facing | Temporary position/artwork from recorded writes |
| Object visibility, set/restore sprite, object inversion | Temporary object appearance from recorded operands |
| Scene inversion | Temporary whole-frame inversion, including toggle |
| Play/cancel clip | Finite clip audition; cancellation restores underlying artwork |
| Shake/invert effect | Finite drawing-only audition with authored duration and cadence |
| Start coordinated presentation | Member clips and attachments captured at the action, restored at audition end |
| Play SFX | Existing immediate, duplicate-suppressed audio audition |
| Variables, properties, Receive Value | Applied result beside the Logic marker; pending variable text and Facing artwork update |
| Start/restart/cancel timer | Immediate applied status; gameplay time remains explicit |
| Send event/input, emit output, interact ahead | Immediate send/request status; actual recipient execution keeps its returned order |
| Redraw | Current temporary image is redrawn |
| Group dispatch and flow calls | Existing exact group/member/flow socket checkpoints |

The drawing clock never advances the worker, generates completion events, or
restarts on Inspect. Its sole animation-frame callback is cancelled on Stop,
abort, transaction completion, unmount and natural audition end. The ordinary
committed renderer takes over at commit. Sprite decode canvases use a weak cache;
map images are prepared at debug startup so short effects need not wait for I/O.

Validation adds 115 bundled-worker/action/clock assertions, shared property and
typed-input checks, plus mounted clip playback/cancellation/invert pixels. The
audit and results are recorded in `dist-test/debugger/report.json`. Visual auditions
are author feedback, not physical timing or exhaustive custom-renderer parity.

SFX is a deliberate Studio-only exception requested by the author: after an OS
checkpoint reports a successfully executed `play_sfx` action, audition its cached
cue immediately, even while the response is pending. Track each occurrence and
suppress its later committed audio event, including scoped audio delivery.
Inspection never auditions; repeated actions can each play the same cue. Abort,
rollback and Stop clear the tracking and stop any remaining audition voice. A
sound already heard cannot be undone. Normal Run, project source and the OS's
transaction rules remain unchanged. This is debugging feedback, not a claim
about physical device timing.

No separate inputs, raw trace/value dump, breakpoint list or host receipt console
appears beneath the emulator. Public inspection/breakpoint/abort capabilities
remain available in the controller, but this UI does not expose another console.
Scoped input synchronization, committed audio delivery, real audio-stop receipts
and menu completion are handled by the preview host after gameplay settlement.
No host work displaces a pending gameplay candidate. Receipt cursors advance
normally while the actual gameplay evidence is retained for presentation.

The pinned API159 `project.preview_debug` remains authoritative. There is no
JavaScript evaluator, replay, project migration or OS change. Source edits stop
debugging first; local diagram layout and explicit Save remain independent.
Legacy handlers, Draft Run and firmware instruction debugging remain outside
the admitted backend profile. Designated initialization/lifecycle operations
remain atomic. Deeper nested calls without a visible inner canvas fall back to
the owning flowchart; they are never assigned a fabricated node.

## Verification

`npm run test:browser:debugger` uses the real packaged worker and a separate
mounted Studio build, test profile and output under `dist-test/debugger*`.
It never opens author projects or overwrites the other chat's `dist-browser`.

- 27 worker checks cover discovery, startup, individual decisions/actions,
  State stepping, breakpoint/abort, pending/committed isolation, normal/stepped
  parity, explicit time, stale cursors, Stop/restart, edit/Undo, unchanged source,
  press/release parity and blocking additional presses.
- Nine simulated transport checks cover real audio-stop receipt ordering,
  failed-Stop recovery, automatic host ownership work and focus-safe releases.
  These are protocol checks, not audible qualification of a full Menu game.
- Ten real-worker audio checks instrument Web Audio starts: immediate SFX during
  a pending response, repeated-cue counts, inspection without replay, no duplicate
  at commit, abort/retry, normal Run and unchanged source.
- Mounted UI checks use real emulator pointer down/up; verify the exact second
  action marker and a response-local flow condition, visible flow internals,
  compact floating controls, repeated input, Stop cleanup and ordinary Run.
- Browser TypeScript and isolated production builds pass. Screenshots are
  inspected in `dist-test/debugger/paused.png` and `flow-condition.png`.

Full scoped Menu/audio, shared-instance/deep nested-call GUI journeys, Android
touch and hardware qualification remain separate.

Save/download, refresh the browser, and reopen the saved project to load the
updated page-owned preview controller. No backend/dev-server restart is needed.
# Group execution markers

Handler checkpoints highlight the owning State's route output socket. Callable
flow returns highlight the boundary socket named by the worker's `output_id`,
including when multiple outputs share the same continuation. Mounted regressions
verify exact socket bounds for both cases rather than whole-card highlighting.

Audio cancellation: Stop silences the local output before waiting on queued work
or backend Stop, and failed Stop retains the debugger cursor while keeping audio
disabled. Page teardown also silences locally. Late action/start/resume responses
cannot reopen audio after cancellation; an explicit new Run can. Hidden debugger
tests mute their Electron audio output. Regression coverage includes idle time and
inspection after SFX, long pending voices, failed Stop, and delayed startup.
The reported periodic project SFX surviving a full refresh has not been reproduced;
these checks establish the corrected cancellation paths, not that incident's cause.

Group checkpoints resolve to the existing group action diamond, including member
eligibility and completion boundaries. Nested behaviour checkpoints keep their
instance identity and show the object's name, so two members sharing one behaviour
remain distinguishable. An ineligible member is labelled Skip. Logic Step may
consume bookkeeping checkpoints; the marker always describes the returned next
checkpoint, not a fabricated pause.

The two-member bundled-worker regression verifies authored member order and that
both members finish before the sender's terminal. Mounted Studio checks the exact
group diamond bounds and both member labels. This changes Studio presentation only;
ordinary queued event sends and transactional frame commit timing are unchanged.


RTC verification limitation: the bundled target currently rejects
`time.local_schedule` in `event_binding.add` (allowed types are
`time.state_entry_elapsed` and `time.scene_elapsed`). The waiting pump uses the
public scheduler; it does not synthesize unsupported RTC bindings or callbacks.

## Runtime inspection and dock controls

The emulator dock contains playback/stepping and Float/Dock only. Live map lives
with Map workspace display controls and reuses the existing view-only overlay.
The old Active States dropdown is removed. Logic's inspector has Properties and
Debug views. Debug reads the active preview Scene, every published machine and
behaviour instance, scoped variables, and instance properties. Committed values
remain visible beside changed step values. Instance property changes come from
completed recorded spatial writes, not local evaluation. Stop clears runtime data.
Switching views, reading values and toggling Live map never edits project source.

Objects inspection includes every authored map entity, including objects controlled
by ordinary machines without a behaviour attachment. Behaviour positions use the
actual runtime Self coordinate values and the map's cell width/height; Facing is
formatted only from declared facing semantics, using the established direction
mapping. Fractions are preserved and tooltips retain raw pixels/storage values.
Machine-controlled object artwork uses camera-corrected displayed map positions
(labelled as such), and recorded named spatial writes provide property evidence
where available. Unpublished values remain Not reported, never authored defaults
or guessed interpretations of anonymous world slots. Each object is shown once,
with its controller/state and committed versus pending values.
