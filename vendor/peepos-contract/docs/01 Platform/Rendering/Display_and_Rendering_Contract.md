# Display and Rendering Contract

This document defines active HW6 display ownership, Sharp Memory LCD behavior, framebuffer semantics, flush behavior, DMA-safe buffer placement, low-power display behavior, and the LPBAM display-animation path. HW5 provides the validated LPBAM baseline; HW6 must revalidate that baseline before autonomous-display capabilities are granted in an HW6 target profile.

Display is Platform-owned. Engine and Reference Game code request scene/frame presentation or animation capabilities; they must not control SPI, DMA, LPBAM, level translation, EXTCOMIN, SRAM4 placement, or panel-native row payloads directly.

## Hardware Path

### Shared shell theme and Time loading (2026-11-24)

Time waiting visual follow-up: `ps_shell_time.inc` publishes two full-scene
phases from the renderer's immutable retained editor frame. Phase one clears
only the scale-three colon cell (72,48), 24x24; the digits, selection underline,
status and frame remain unchanged. Another page invalidates the source before
it can be borrowed again. The descriptor uses the landing colon cadence knob,
static candidate-row data in ROM, and the existing LPBAM packer. The complete
cycle admits in 2/18 payload slots and 1168 payload bytes. No framebuffer or
SRAM4 allocation is added. Native tests check colon-only damage, full-cycle
admission, source retirement, awake eligibility and paused-host sleep admission.
These are host/build results; physical blink and STOP2 acceptance are pending.

Legacy shell pages now share black background, white content and an eight-pixel
tiled frame derived from the existing shell artwork. The frame repeats the
outer stripe tiles without importing the grid's interior title/label panels.
Time, Sound, Install/browser, calibration, shell diagnostics, shell errors,
power/USB messages and activation presentation use this finish. The authored
landing/grid keep their existing layouts. Package presentation and boot-logo
rendering use their own existing composition paths.

`DisplayRenderer_ApplyShellTheme` finishes the frame in place before recording
the retained cursor base. It adds no framebuffer, heap, timer or wake request.
Shell text uses the interior bounds; Time uses integer scale 3 to fit HH:MM
inside the border. Theme state is retired when the cursor base is invalidated.
Themed list selection redraws bounded page content rather than modifying a
retained frame with the old polarity. Cursor phases preserve white outlines
and clear their interior to black; ordinary package cursor polarity is retained.

The reported opening flash of 00:00 came from publishing the initial midnight
draft while the Power read was pending. Loading and read-error states now draw
--:-- rather than unconfirmed digits. An explicitly unset editable draft remains
labelled NOT SET. Successful reads display the copied owner snapshot as before.

Native checks compare all Time focus/status glyphs, border pixels and interior
polarity, exercise both cursor polarities and inspect representative Time,
Volume, Install and shutdown list layouts. Complete landing/grid LPBAM cycles,
sleep admission and shell/Resume regressions pass. The Debug build passes;
RAM increases by eight bytes and SRAM4 remains unchanged. Physical page-layout,
loading-transition, sleep/wake and Resume revalidation remains pending.

### Firmware-owned landing / pause artwork (2026-11-23)

`tools/gen_shell_landing.py` retains the landing project in `assets/shell`,
flattens its two background layers once, and generates independent shell
bitmaps. The title is at (40,0), clock at (24,24), A at (56,72), B at (56,104),
System/Back labels at (92,84)/(92,116), and battery percent number at (20,96).
The fixed clock image is separated into its original seven-segment pixel
shapes and colon; runtime digits select generated cells. Missing values show
dashes. B and its label are omitted together when there is no Resume target.

UI supplies copied minute, battery and Resume values in a pointer-free
session-tagged message. The private bounded presentation-text clock resolver
produces five bytes, HH:mm or --:--; this does not add a package clock-token
encoding or advertise a Studio capability. Battery decimal formatting reuses
the existing bounded quantity resolver. Unchanged resolved content reuses the
admitted frame. Display never samples mutable bindings or RTC itself.

The landing uses the existing retained cursor-base framebuffer; another page
invalidates it. Its two-phase full-scene descriptor damages only the 11 native
rows crossing the colon and uses `shell_clock_colon_period_ms` (default 500 ms).
The production payload compiler admits the full cycle in 4/18 slots and 2336
payload bytes. No additional framebuffer or SRAM4 arena is allocated. Native
tests cover all 1440 minute strings, missing values, hidden B, retained-base
retirement and colon-only damage. Hardware acceptance, 2026-11-23: the user
confirmed landing entry with time/battery, System grid access, paused-game
Resume, return to STOP2 and visible minute increments, reporting all requested
checks pass. No measured current or optical timing trace is implied.

#### Intermittent landing Resume freeze (2026-11-24)

A subsequent B/Resume capture found Runtime handoff token 4 claimed but
incomplete at age 2595 ticks against its 1000-tick budget. UI had transferred
to the runtime page while Display still reported HOME. CFSR/HFSR were clear.
Display's deadline remained 41438 at tick 44014, with 348592 overdue passes,
zero queue wait and a pending LPBAM edge. Display priority 8 outranked runnable
UI/Runtime at 12/13; Runtime retained six queued messages and unfinished
presentation preparation. Those counters show repeated scheduling, not drawing.

The periodic service deferred for the protected handoff, but queue reception
still selected the expired deadline and never yielded. Both paths now use
`PS_HW6_RTOS_DisplayPeriodicDeferred`. During deferral, Display uses the existing
bounded queue wait; incoming owner messages can still wake it immediately.
The protected deadline/receipt are preserved. Releasing deferral restores normal
deadline scheduling; shell landing/grid animation is not suppressed merely
because a package remains retained. No priorities, RTC policy, owners, buffers
or SRAM4 allocations change. The native wait regression failed on the captured
state before this correction and passes afterward. Hardware follow-up,
2026-11-24: the user opened and closed the shell several times and reported
it seems okay, with no recurrence reported. This is a successful short
functional retest; it does not establish a long-duration failure rate.

### Firmware-owned shell grid (2026-11-23)

Shell artwork is retained in `assets/shell` and regenerated with
`tools/gen_shell_grid.py` (Pillow). The generated bitmap header is not edited
manually. The Studio project is an artwork source only; shell rendering does
not execute its map or runtime objects.

The reference Background/Details layers are flattened once with
`tools/import_shell_background.py` into `assets/shell/system-background.png`.
This standalone bitmap is the generator input for the striped outer frame and
rounded title/selected-label panels. Firmware draws it on initial menu composition;
no map loader or gameplay data is involved. Native-compositor preview checks cover the outer-frame pixels,
and all six complete cycles retain the same LPBAM slot counts. RAM/SRAM4 use
is unchanged. This background addition still needs on-device visual acceptance.

Shell animation composition reuses the renderer's existing retained cursor-base
framebuffer. While the grid remains visible, selection changes replace the old
and new icon and the label interior; static background/title/other icons remain
retained. Animation candidates copy that immutable base and replace only the
selected icon. Recording any other page into the shared base invalidates grid
reuse, so returning reconstructs once. No additional framebuffer or six prepacked
menu copies are allocated. Native tests compare every frame and all 36 selection
pairs with full reference composition, enforce selected-icon-only animation damage,
and exercise shared-buffer invalidation. Complete LPBAM cycle budgets are unchanged.
The build passes; hardware confirmation of the reported first-frame pause remains
pending.

The logical layout is title (40,0), 88x16; icon columns 16/64/112,
rows 24/72, each 40x40; selected label (32,124), 104x16. White artwork is
composed on black. Display owns a full-scene waiting descriptor for the selected
icon, with native panel candidate rows and the existing autonomous compiler.
Frame counts in row-major order are 8/6/3/7/7/6. Cadence is 150 ms except
Install at 250 ms, retained from the authored animation. These are content
timings, not Platform tuning knobs. Full-scene descriptors do not use the
legacy per-element four-phase limit or reduced-element fallback.

Production payload-compiler host checks admit every complete cycle. Allocated
slot counts are 16/11/6/12/14/12 of 18. SRAM4 remains 15480 bytes in the Debug
build. Existing admission failure probes and held-frame fallback remain in
effect; reduced animation is not accepted as the final shell design. Host
admission does not establish optical continuity or STOP2 current on hardware.

The package-only mid-frame failure branch is restricted to the runtime handoff
page. A retained package behind the shell does not own the shell waiting
program: shell compilation uses the ordinary display path and must not set the
package LPBAM fault flag. Existing package faults are preserved. Native regression
checks cover successful and failed shell compilation with retained package state,
and genuine runtime-presentation failures. The Debug build passes with unchanged
RAM/SRAM4 usage. Hardware follow-up is pending. The triggering capture showed a
successful 20760-byte install at generation 184, launch stopped before stage 13,
and recovery retained `lpbam_fault=1` for activation 2; this establishes the
latched fault but does not identify its original write site.

The periodic-render pending-handoff guard is likewise restricted to the runtime
handoff page. On shell entry, a retained package must not prevent shell
eligibility/deadline cleanup. The subsequent hardware stall capture showed HOME,
deadline 659, handoff pending, package animation enabled, no blink suppression,
1430977 deadline-due passes and a zero receive wait. The unscoped guard returned
before cleanup, leaving Display runnable and starving shell work. Native tests
now exercise that captured state, grid animation service, and unchanged runtime
pending/prearmed protection. The Debug build passes; hardware revalidation is
pending. These deadline counters establish repeated scheduling, not useful
drawing or STOP2 residency.

The next grid capture admitted all eight Joystick frames in 16 payload slots,
but recorded 966 preparations, 1704 edge runs, 1213 rearms and 501 aborts with
LPBAM not ready. The edge handoff still resolved the paused package's position
before prearm. That check now applies only on runtime presentation. Overdue shell
edges use shell scheduling; package early-start service requires a running
runtime page. Full-scene wake reconciliation uses the sampled hardware compare
edge even without a retained package, while package deadline/reduced-cycle repair
is confined to runtime presentation. Start/wake bookkeeping mutates the package
timeline only when the selected composer context is the package waiting program.

Host checks cover retained-shell payload reconstruction, edge rendering, prearm,
wake frame/residual restoration, unchanged package deadlines, and package-path
failure checks. Package STOP2 tests and all six icon admissions pass. Debug RAM
and SRAM4 remain 783816 and 15480 bytes. These changes still require hardware
verification of grid motion, STOP2 and Resume.

### Install-time action-clip graphics admission (2026-11-16)

Measured map Scene graphics budgets include the distinct frame union of admitted
object action clips, including held final frames. Different instances may occupy
different phases of the same clip; an earlier finished instance does not release
its held image merely because another instance starts. Frames shared across clip
definitions or already in the initial presentation are charged once. Existing
selector-alternative reserves remain conservative and separate; this is a bounded
metadata calculation, not a reachability solver or a new pixel allocation scheme.
All existing Scene memory and frame-entry limits still apply.

Launch-receipt compatibility 11 invalidates earlier proofs that omitted these
frames. Reinstallation persists the corrected budget. Runtime continues to dedup
frame IDs and use the same owner/borrower and cache-retirement rules. Native tests
cover sequential shots with a held fallen guard and an independently animating
guard, real installed loading and receipt reuse. On 2026-11-16 the user confirmed
the rebuilt firmware and reinstalled API147 ruins egg passed on HW6: all three
guards were hit, diagonal movement and menu worked, and STOP2 returned. Corner
blocking remains unchanged. This records functional acceptance, not new latency
or power measurements.

### Immutable asset reuse across Scene retirement (2026-11-03)

Restart and room replacement still retire presentation borrowers and rebuild
mutable Scene state. Decoded frame pointers, viewport entries and graphics
validity do not survive that boundary: Scene preparation may overwrite their
former storage while proving the new Scene.

Runtime may retain immutable map blocks, tile descriptors/pixels and sprite
planes in the package reader's separately owned byte cache. Its source and
continuously held package lease must still match. Hits copy bytes into the new
Scene's own destinations; normal descriptor, tile and sprite checks still apply.
Neither display receipts nor existing LPBAM programs are reused by this cache.
See the Storage contract for ownership, cancellation and eviction rules.

Adjacent pixel/mask planes use one contiguous read stream, bounded by the
reader window; nonadjacent planes retain separate reads. The returned frame's
pixel and mask pointers and their lifetime are unchanged. A cancelled combined
read must retire before either plane's destination can be reused.

The scoped dungeon exporter shares byte-identical map, tileset and terrain banks.
A map can share only when its tileset binding also matches. Scene graphs,
properties, inventories and runtime state keep their established independent or
explicitly package-owned lifetimes. Shared artwork does not imply shared logic.
No new package format, display ownership or sleep policy is introduced.

### Effect cancellation during Scene restart (2026-10-25)

Deliberate cancellation of a loading effect retires only its frame-view borrower.
Runtime drains any queued/in-flight read, then parks the existing verified
package reader without releasing its source lease. Scratch and text borrows
remain reserved until that drain completes; a failed drain or park quarantines
them rather than permitting reuse. A READY view still requires explicit Display
retirement and Release. An already-failed load retains its terminal cleanup path;
cancellation does not convert an IO error or timeout into successful playback.

This preserves the source needed by Scene restart/transition. It changes no
audio, peripheral, clock or sleep policy. Native tests cover cancellation before
reads, queued/claimed reads, same-reader reuse and failed guard release for both
single-frame effects and waiting-program restoration. Hardware restart while
effects/audio are active remains pending for this fix.

### Signed object viewport clipping (2026-10-12)

Scene-owned objects retain signed-16 top-left positions and full source frames
and masks. The display-sized framebuffer is not extended. Composition clips to
the viewport and current damage region before calculating panel indices; moving
objects damage the clipped old and new coverage. Full asset validation still
applies to offscreen objects. Looping offscreen-only presentation does not create
display deadlines; logical animation time and gameplay completion remain owned
by Runtime. Effect displacement is applied before clipping.

Render-model API 6 and waiting-visual API 4 preserve signed positions without
increasing object storage. Legacy shell text/focus bounds remain in-canvas.
This changes no SPI/DMA ownership, LPBAM admission or STOP2 policy. See
[[Display_Edge_Clipping_API79]] for source semantics and recorded target acceptance.

### Machine Live Admission and Phase Alignment (2026-10-03)

Live transient dispatch validates a single sampled frame, not a complete
autonomous animation sequence. That candidate is released rather than published
over the live producer. Autonomous restoration still requires normal program
and payload admission.

The last live frame associated with a completion event is acknowledged without
closing the live display lease. Runtime consumes the completion and settles its
addressed handler chain before choosing an autonomous program. A handler that
starts another clip continues under the same lease; there is no intermediate
LPBAM publication. Multiple due completions are consumed before restoration.
Completion dispatch under that lease also uses single-frame admission even when
the handler leaves no transient work. Final-frame and publication receipts remain
mandatory before the lease is released.

Yield for shell pause or scene replacement publishes a held frame, not an
autonomous sequence for interrupted live content. Pause retains the logical
timelines and resumes their remaining duration. This handoff neither aligns
repeating clips nor consumes a completion early.

Machine waiting preparation first checks the existing phases. Phase offsets must
not subdivide the greatest common divisor of authored frame durations, even when
the resulting sequence fits the step limit. Two 250 ms clips offset by 125 ms,
for example, must retain a 250 ms cadence rather than generate a 125 ms schedule.
One bounded recompile aligns visible repeating clips to the first visible clip's
existing frame-edge grid. It preserves each currently selected frame by changing
only progress within one cadence interval; it does not reset clips to frame one.
Hidden, offscreen and selectively suspended clips keep their phases. Unequal
authored durations remain supported; their frame boundaries are multiples of the
common cadence. Intrinsically oversized schedules still fail admission.

Both checks precede pixel packing; only the selected program reaches display
admission. Candidate phases commit with successful admission, never on a rejected
transaction. Restoration applies the same rule before returning output ownership.
Logic states, variables, scene time, game timers, audio and one-shot completion
events are not restarted. The immediate-transfer path and fixed following-frame
preparation budget are unchanged; aligning a future edge does not grant a new
deadline or prove that packing finished within the budget.

Dispatch workspace counters distinguish live, preserved and aligned successful
transactions and schedule failures. Committed origins remain in the runtime bank;
unchanged checks must not repeatedly realign. Actual payload failure still follows
the existing terminal rejection/recovery path, not an unbounded retry loop.
Native compiler/transaction tests, completion-chain and one-shot pause/resume
tests, and a firmware build pass; poop-slice hardware validation remains pending.

Machine target profile revision 15 adds bounded analysis of decoded wire actions,
machine states, looping visual selections and active one-shot identities. A visual
combination is exempt from autonomous sequence/payload limits only when the
analysis proves it cannot survive into autonomous playback. Completion handlers
are included before that decision, matching the live-lease ordering above.
Variables, clock conditions, timer arming and probability are over-approximated;
uncertain branches remain possible. Analysis exhaustion retains the original
conservative rejection. Frame timing and other format limits are not exempted.
This is host admission analysis, not runtime metadata or a second gameplay engine.
It requires the completion-before-restoration firmware behavior described here.

| Item | HW6 Selection / Status |
|---|---|
| Display panel | Sharp `LS013B7DH05` Memory LCD |
| Native panel orientation | portrait |
| Native resolution | `144 x 168` |
| Logical project orientation | landscape |
| Logical resolution | `168 x 144` |
| Pixel format | 1-bit monochrome |
| Bus | `SPI3` TX-only master |
| DMA | `LPDMA1_CH0`, `LPDMA1_REQUEST_SPI3_TX` |
| Level translator | `TXU0104RUTR` |
| Translator enable | hardwired enabled on HW6; no MCU GPIO or software-disable state |
| EXTCOMIN / VCOM | `PC13` `LCD_1HZ`, RTC 1 Hz calibration output |

## Ownership

- `thDisplay` is the sole owner of SPI3, display LPDMA, NSS behavior, framebuffer flushes, and dirty tracking.
- `thPower` coordinates RTC and low-power policy needed for `LCD_1HZ`.
- Other threads submit display requests only through `qDisplayCmd`.
- No direct display HAL/LL calls are allowed outside `thDisplay`.
- Engine/Reference Game code renders into approved abstractions and requests presentation.
- Low-level panel code lives in `LS013B7DH05.c` and is limited to Sharp Memory LCD command framing, transfer preparation, DMA/polling flush mechanics, and panel-native clear/present operations.
- The Platform display renderer lives above the panel driver in `display_renderer.c`; it owns retained logical layers, composition into the committed native framebuffer, logical-to-native drawing helpers, dirty rows, basic text/shape composition, diagnostic patterns, framebuffer hash, and minimal FW0 UI page rendering.
- The canonical compositor order is `OVERLAY`, `UI`, `SCENE`, `BACKGROUND`. FW0 currently proves one committed framebuffer, retained element composition, and bounded dirty-row updates; retained per-layer pixel storage remains pending.

## System Font Foundation (2026-09-18)

### Shared Render Model API 7: Object Polarity

API 7 retains signed viewport clipping and adds element flag bit 1
(`PS_SCENE_RENDER_ELEMENT_FLAG_INVERTED`) for persistent object inversion.
Bit 0 remains LINE-only direction; unknown flags are rejected.
Sprites exchange black/white only within their existing opaque/masked coverage.
Shapes and runtime text draw white instead of black ink; holes, glyph background
and transparent sprite pixels remain transparent, not an inverted rectangle.
Source assets, dimensions and animation phase are unchanged.

Persistent object polarity XORs with temporary sprite-effect inversion before
composition; whole-scene inversion then applies to the composed frame.
Thus object plus scene inversion cancels on pixels contributed by that object.
Overlap still follows ordinary layer/Z ordering. This does not extend temporary
sprite effects to primitives or text.

Object polarity is part of render identity and dirty damage. A real change may
not take the unchanged-presentation shortcut; idempotent/net-zero changes may.
Cold, retained, clipped, effect and LPBAM candidate paths share these semantics.
Runtime owns the staged property; Display consumes immutable models. No new
framebuffer, allocation, peripheral access, power policy or FLASHING behavior.
See [[Studio_Object_Inversion_API80]] for the 2026-10-13 user-reported functional
acceptance, including return to STOP2 with animation and no observed issues.

### Shared Render Model API 5: Native Scene Polarity

The native render model adds boolean `inverted`, retaining API 4 line-direction
flags and the 64-element capacity. This is an in-memory model revision, not a
new public authoring-service or package-format capability.

Machine presentation supports ordered normal/inverted/toggle effects, with one
machine owning all declared polarity writes. The scene default is normal unless
explicitly configured in the native definition. Polarity belongs to the staged
object bank: rejected admission leaves it unchanged, pause/resume preserves it,
and fresh initialization applies the definition default.

Whole-scene polarity is applied after composition and transient object effects,
before output comparison and packing. Raster caches remain normal-polarity;
copied output is inverted without changing source assets or active DMA buffers.
Waiting-program snapshots carry polarity into every autonomous animation frame.
A changed polarity uses normal changed-display admission; an idempotent set or
net-zero sequence remains eligible for unchanged-display reuse. Shell screens
are not inverted, and OS interaction cues are composed after game inversion.

Native tests cover rollback, ownership, ordered actions, pause/resume, fresh
initialization, waiting frames, cache reuse and combined sprite/scene inversion.
API 71 connects public source/preview/export through MPR1 revision 8; hardware
validation remains pending. See `Studio_Scene_Inversion_API71.md` for the
single-machine ownership and source action contract. Existing packages remain
normal-polarity; legacy waiting descriptors reject
nonzero polarity rather than silently dropping it.

### Shared Render Model API 4 (2026-09-24)

API 4 established 64 retained elements. The former u16 reserved field
is `flags`; bit 0 (`PS_SCENE_RENDER_ELEMENT_FLAG_LINE_UP_RIGHT`) is permitted only
on `LINE` elements. Zero retains down-right drawing. Unknown bits or flags on any
other element type are rejected, including hidden elements. The existing
`LINE_UP_RIGHT` type remains supported with zero flags. Structure size is unchanged.

This is an in-memory renderer contract, not a package-format revision. The package
loader clears render flags and retains its existing encoded line-direction mapping
to the dedicated type. No new public export capability follows from this change.
Native tests compare both upward-right representations to host pixels over shallow,
steep, horizontal, vertical and point lines, and reject invalid flag combinations.
No new HW6 hardware validation or power measurement is claimed.

### Shell Waiting-Timeline Isolation (2026-09-19)

The shell waiting sequence uses its own frame index, phase and cadence even
while a V2 package remains suspended. Object waiting-position resolution is
restricted to the runtime handoff page. A held package has no animation quantum
and must not prevent shell cursor service.

Failed waiting-frame preparation resets the display deadline before returning;
it must not leave an expired deadline driving repeated zero-wait queue receives.
An observed SYSTEM lockup had deadline 70391, display tick 71900, 200821 due
passes and stalled lower-priority owners. The code path could return early on
failed object resolution without advancing that deadline. Native regression
coverage exercises shell isolation, runtime timing and early failure paths;
the user subsequently confirmed usable SYSTEM navigation and completion of the
paused-timer clock-edit test. HOME's static cursor remains a separate, deferred
shell visual inconsistency.

HW6 shell text now uses the HW4 `font8x8_basic` printable ASCII glyphs
(U+0020..U+007E), retained in `Core/Inc/ps_system_font.h`. Each glyph has eight
rows, bit zero on the left, and an eight-pixel character advance. Host parity
tests require byte equality with HW4 and the existing authoring font resource
`peepshow.system.8x8.basic.v1`. Unsupported shell bytes draw `?`.

Integer scaling replicates pixels without filtering. Shell titles and list rows
retain their existing requested 2x scale; labels too wide for the available
horizontal extent fall back to 1x before drawing. Complete glyphs are bounded
to the screen. Long centered titles are measured again after scale reduction.
Diagnostic button/joystick fields use separate rows to avoid overlap.

V2 runtime text is hardware-validated for the restricted resident export subset;
service API 49 advertises it and enables public export (profile revision 4).
Existing system-font sprite assets remain compatible and unchanged.
Authored text never uses shell auto-fit: explicit newlines, integer scales 1..8,
top alignment and per-line left/center/right alignment must fit declared bounds.
Overflow and unsupported characters are rejected, including for hidden objects.
Studio may insert explicit newlines; neither preview nor firmware wraps them.
Text is transparent black ink. Position and visibility can change through normal
object overrides/actions; text content/font/style remain fixed during execution.
Strings borrow immutable package storage under the existing catalog lease; render
models remain pointer-free. Candidate strings are rebased with private package
copies and use the same raster/cache/LPBAM pipeline as other objects.
No display ownership, clocks, STOP2 or SRAM4 changes are introduced.
See [[V2_Runtime_Text_Validation]] for wire encoding and hardware fixture.

## Unchanged Machine Presentation Reuse (2026-09-23)

### Changed-output timeline preservation (2026-10-16)

#### Immediate map response before cycle packing (2026-10-24)

Installed, view-backed animated map presentation now admits its step-zero image
before full-cycle packing. This exception is implemented in the shared candidate
and Display-owner path; it is not a separate map renderer or gameplay engine.
Preflight/installation checks, resident output, static HOLD and transient-effect
validation retain their existing admission paths.

Runtime first completes ordinary gameplay/world/instance admission and commits
the transaction. Only the matching committed candidate may request a panel
transfer. After exclusive Display ownership and its transfer clock grant, Display
resolves the current step on the original sample timeline, composes that step if
it differs from the prepared step zero, and transfers it. The old waiting timeline
is cleared. This transfer alone does not grant autonomous readiness or STOP2.

While the panel holds those pixels, Display packs the complete cycle in private
candidate RAM. The existing publication receipt remains outstanding throughout;
views, background, scratch and source identity remain pinned. On success Display
installs the cycle and resolves one current step. It does not transfer the same
step twice. If a boundary was crossed, it presents the current step once, without
replaying intermediate frames or rebasing the authored timeline. Deadlines crossed
during that transfer remain due as before.

Packing/install failure after the immediate transfer is a post-commit output
failure handled by existing package recovery, never rollback of accepted gameplay.
Cancellation or identity/lifecycle changes prevent cycle attachment. A first-frame
receipt must never be interpreted as successful full-cycle admission. The clock
grant remains held until this bounded synchronous Display operation ends.

Trace stages 79/80 mark immediate transfer begin/status; 81/82 mark post-commit
packing begin/status. Stage 60 still means the entire publication completed.
These software receipts do not measure optical completion. Hardware validation
and latency comparison are pending.

Runtime maps a candidate's logical sample to the awake kernel clock before
preparation, accounting for queued logical-time lag. Loading, handoff and packing
must not refresh this reference. Scene suspension remains excluded from logical
elapsed time; STOP2 elapsed reconciliation is unchanged.

After successful exact-cycle admission and its clock grant, Display installs the
packed cycle with DMA stopped, resolves one current step on the original timeline,
and presents its pixels. Step zero uses the prepared image; later steps are
reconstructed using admitted payloads and existing stopped-owner scratch. No asset
reload, raster pass, repacking, or missed-frame replay is required. The private
packing image remains step zero, preserving its role as the cycle's base.

Publication records the actual presented step and its original next deadline.
If transfer crosses that deadline, it stays due; scheduler bookkeeping must not
claim an untransferred later frame was displayed. Publication does not wait for a
frame edge or loop chasing a moving deadline. Power consumes display readiness;
it does not select frames. This does not guarantee deadlines under arbitrary
overload, nor prove target cadence or STOP2 residency. Native delay/wraparound,
pixel reconstruction and receipt tests cover the implementation. On 2026-10-16,
the user accepted the updated FW0 after the requested normal LEFT/RIGHT cadence,
selection response, STOP2-return and unchanged-UP check ("looks good"). This is
qualitative target acceptance, not a measured latency bound or exhaustive phase
sweep. FW0 Debug builds; 35 focused tests pass. The broader regression run had
43 passes, three skips and one missing generated audio-effect fixture error.

Machine dispatch compares effective object geometry, visibility, frame/clip,
composition fields and animation phase/remaining time against its private staged
transaction. Explicit render requests always take normal admission. Logic-only
changes may retain the successfully published display, while still committing
timer/random/variable/event work and admitting all ordered audio cues. Failed
admission cannot commit that transaction. Initial publication, shell restoration
and changed visuals continue through normal candidate/panel publication.

The normal wake path stops autonomous DMA and reconciles presentation.
On rearm, Display may reuse the current object's packed payloads when no new
program has been published and their preparation generation still matches.
It rotates descriptor traversal to the required phase without rotating/repacking
pixel data. Any payload reset, including failed preparation, invalidates the
generation; generation exhaustion disables reuse. DMA is stopped before this
operation. Queue construction, transfer boundaries, owner barriers and Power's
clock/STOP2 decisions remain unchanged. This is not continuous-DMA wake service.

The opt-in retained machine-check path is the narrow exception: Power may keep
an already-running program across an exclusively scheduled machine RTC wake.
Runtime may commit unchanged silent work without Display preparation. Changed
output, explicit render or audio requires a bounded Power/Display handoff before
admission preparation. CPU rendering remains suppressed until ownership returns.
Re-entry acknowledges the running DMA program without restarting it; normal sleep
blockers remain mandatory. Input, shell, shutdown, faults and clock requests
leave this window. See [[HW6_Retained_Playback_Check_Design]] for the scope and
pending hardware evidence. This does not authorize arbitrary concurrent display
buffer writes or audio clock transitions.

Native tests cover unchanged timer/audio work, explicit redraw, normal changed
presentation, retained-payload replay from each phase and invalidation. Hardware
energy and latency validation remain pending; see [[HW6_Pet_Check_Power_Baseline]].

## Electrical / Low-Power Rules

- The HW6 `TXU0104RUTR` path is hardwired enabled. Firmware must not create a `VLT_LCD` GPIO, translator-disable state, or duty-cycling policy.
- SPI signals and `LCD_1HZ` / EXTCOMIN therefore have a continuously enabled translator path whenever the display rail is powered.
- `LCD_1HZ` is generated by RTC calibration output and maintains EXTCOMIN/VCOM.
- The display is intended to remain visible in low power.
- HW6 Phase 0 must verify the hardwired path and confirm EXTCOMIN reaches the panel in active and STOP contexts.

## Buffer Contract

| Field | Value |
|---|---|
| Logical width | `168` |
| Logical height | `144` |
| Native width | `144` |
| Native height | `168` |
| Pixel format | 1-bit monochrome |
| Readback | none; SPI TX only |
| Orientation mapping | logical landscape `168 x 144` to native portrait `144 x 168` |

The display contract must define before implementation:

- pixel polarity
- native row order
- native byte order
- command framing
- line address format
- framebuffer packing
- dirty granularity
- DMA alignment and buffer region

## HW6 FW0 Display Bring-Up Status

On HW6 unit 001, FW0 has proven the first owner-routed UI/bootstrap display
path through `thDisplay`:

- the display owner initializes and owns the first normal-boot panel action
- the current FW0 target clears the panel into static hold immediately when
  `thDisplay` starts, then lets UI render HOME after power boot completes
- `thDisplay` publishes `DISPLAY_TRANSFER_ACTIVE` through `thPower` around
  boot, UI, and scene display transactions and releases it after the transfer
  completes
- the current firmware maps the logical landscape UI to the native portrait
  panel with a 90 degree counter-clockwise rotation
- the user confirmed the corrected orientation visually on the physical display
- the renderer is intentionally minimal and now sits in `display_renderer.c`
  above the low-level `LS013B7DH05.c` panel driver
- FW0 renders shell pages as a compact three-row list and renders package STATE
  scenes from bounded retained elements; package scenes may have no focus
  element and may contain zero or more bounded animated elements
- FW0 has a target-proven LPBAM waiting-visual handoff that can arm SPI3,
  LPDMA1, LPTIM1, SRAM4 payloads/descriptors, enter STOP2, animate without CPU
  intervention, wake, and reclaim normal display ownership
- the renderer-owned waiting-animation compiler now combines multiple bounded
  element tracks, diffs their composed phases at panel-row granularity, and emits
  coherent multi-transaction logical frames without exposing transport details
  to authored content

The existing bring-up result proves basic orientation, owner-routed presentation, and boot clear-hold display-transfer clock request/release (`EV-HW6-20260813-P1-DISPLAYCLOCK-047`). Follow-up FW0 target evidence from probe API `36` validates that splitting the minimal renderer into `display_renderer.c` preserved normal UI render completion and held-frame STOP2 readiness: display UI request/render/page/status `2/1/1/0x0`, display complete/success `1/1`, backend request/selected/status/held `1/1/0x0/1`, and automatic STOP2 entry count `2`. HW6 evidence `EV-HW6-20260816-P1-BUTTONWAKE-LIST-069` visually validates the first list-style shell renderer and selected-row cursor; the same run kept display completion and held-frame readiness valid after repeated button wake/input cycles. HW6 evidence `EV-HW6-20260816-P1-LPBAMCURSOR-070` validates the first real HW6 LPBAM cursor-slice handoff: probe API `37/17` selected the LPBAM backend (`2/2/0x0/1`), prepared the cursor region at panel rows `153..160` and columns `73..88`, built four payload frames in four chunks for `732` bytes total, linked and started LPDMA successfully (`queue nodes = 24`), configured LPTIM1 for the `250 ms` frame cadence, entered STOP2 twice, visibly animated, woke, and aborted/reclaimed with all start/abort statuses `0x0`. HW6 evidence `EV-HW6-20260817-P1-DIRTYROWS-071` validates the first renderer-owned panel-native dirty-row source: RTOS probe API `37`, owner probe API `18`, display request/render/page/status `7/6/2/0x0`, display complete/success `1/1`, dirty rows count/first/last `168/1/168`, held-frame backend `1/1/0x0/1`, and automatic STOP2 entry count `3`. HW6 evidence `EV-HW6-20260817-P1-AWAKEBLINK-072` validates the retained-frame cursor-blink slice and held-frame STOP2 handoff: RTOS probe API `38`, owner probe API `20`, awake cursor blink was visually confirmed on HOME, blink renders only the native cursor band (`dirty rows count/first/last = 8/153/160`), and the STOP2 handoff suppresses awake blink, presents one cursor-visible frame through `thDisplay`, then enters STOP2 with handoff `count/status/send/wait/ack/owner = 1/0x0/0x0/0x0/0x108/0x0` and owner STOP2 `count/start/wake/end = 1/594/594/594`. This closes the retained-frame dirty-row plumbing for the current HOME cursor test unit and the held-frame sleep handoff.

HW6 evidence `EV-HW6-20260818-P1-LPBAMCURSOR32-073` validates the first visually correct complete-cursor LPBAM transfer and repeated STOP2 lifecycle. RTOS/owner probe APIs `42/24` selected backend `2`, compiled the `8` dirty panel rows at `153..160` into four `183`-byte frame payloads (`4/4/732`), and linked a circular `28`-node queue. Each payload uses an aligned `180`-byte 32-bit DMA body plus a `3`-byte byte-width tail, while SPI3 uses a four-data-frame FIFO threshold so each 32-bit DMA request can drain without starving in STOP2. The target reported FIFO threshold `4`, SPI3 kernel `4000000`, all fill/clock/link/start and abort/reclaim statuses `0x0`, owner STOP2 count `2`, no active diagnostic clock overrides, complete-cursor blinking in both awake and LPBAM operation, and successful repeated wake/re-entry. This closes cursor-slice row-unison correctness and the repeatable LPBAM ownership framework. It does not close phase-aligned awake-to-LPBAM timing, LPBAM active-current measurement, arbitrary waiting-animation compilation, final typography/layout, renderer polish, or display fault recovery.

HW6 evidence `EV-HW6-20260820-P1-LPBAMREGEN-074` validates the regeneration-safe LPBAM display boundary. The proven queue builder, SRAM4 descriptors, and DMA tail packing now live in user-owned `ps_lpbam_display_queue.c`; CubeMX scenario build/config sources remain regeneratable scaffolding and are excluded from the runtime target. The three LPBAM node helpers that must restore `DMA_NodeConfTypeDef.Init.Mode = DMA_NORMAL` now live in user-owned `ps_lpbam_dma_node_compat.c`, while CubeMX's overwrite-prone copies are also excluded. A clean build after CubeMX regeneration preserved SRAM4 use at `15992` bytes and produced the same `28`-node queue. Target probe APIs `48/24` then reported prepare/commit/abort counts `5/5/5`, all fill/clock/link/start and abort/reclaim statuses `0x0`, owner STOP2 count `5`, unchanged visible behavior, and repeated wake/re-entry. This closes CubeMX regeneration survival for the current LPBAM runtime path; general waiting-animation compilation, final visual phase polish, and active-current measurement remain open.

HW6 evidence `EV-HW6-20260820-P1-REACTIVELPBAM-075` validates the first visually seamless awake-to-LPBAM cursor handoff and renderer-owned phase source. `display_renderer.c` authors phase `0` as outlined and phase `1` as solid, so both phases remain visible after a wake/move action; LPBAM consumes renderer-produced frames and only packs their dirty panel rows. Target probe APIs `49/10` reported display UI request/render `18/17`, blink request/render `52/52`, dirty rows `8/153/160`, three successful automatic and owner STOP2 entries, and final input admission `check/veto/status = 3/0/0x0`. The user could no longer perceive the STOP2 transition. This closes visual phase continuity for the current two-phase cursor test unit. It does not impose a two-frame limit, and general authored animation compilation, arbitrary dirty regions, LPBAM active-current measurement, final layout, and display fault recovery remain open.

HW6 evidence `EV-HW6-20260820-P1-LPBAMCURRENT-076` validates the first autonomous-display current baseline. With debug-in-low-power disabled and SWD detached, the target averaged approximately `56 uA` over five minutes while the `250 ms` LPBAM cursor animation remained active. Against the earlier accepted held-frame STOP2 mean of `51.39 uA`, this is an approximate `4.61 uA` or `9%` average increase. At four frame transfers per second, that difference corresponds to roughly `1.15 uC` per transfer if the two captures are otherwise comparable. This closes average-current measurement for the current eight-row cursor slice. It does not establish the individual transfer-pulse shape or current scaling for other cadences, dirty-row counts, chunk counts, or production animations.

HW6 evidence `EV-HW6-20260820-P1-WAITANIM-077` validates the first bounded renderer-owned waiting-animation program without changing the proven display hardware path. `display_renderer.c` now owns the phase count, sequence length and phase indices, cadence, current phase, next presentation deadline, sequence start, candidate native rows, and phase-pixel authoring. The LPBAM buffer compiler consumes only the prepared frames and candidate rows, diffs consecutive sequence frames, and packs the resulting dirty rows without cursor-specific knowledge. The current cursor program reports `2` phases, sequence `0/1/0/1`, `4` sequence frames, `250 ms` cadence, and `8` candidate rows. Because outlined and solid cursor phases share their two black border rows, each transition correctly packs only rows `154..159`: target evidence reported `4/4/572` frames/chunks/bytes, four `143`-byte chunks, the unchanged `28`-node queue, and all fill/clock/link/start and reclaim statuses `0x0`. The renderer retains the bounded descriptor in static storage; this reduced the display-owner prepare stack frame from `96` to `40` bytes after target evidence identified a Cortex-M33 `STKOF` HardFault. The final stress run reported RTOS/owner APIs `50/25`, handoff request/run `7/7`, six completed STOP2 cycles, responsive repeated input at varied timings, and no HardFault or lost handoff. This validates the cursor program as the first generic renderer-to-LPBAM contract. Arbitrary authored phase programs, non-contiguous/multi-chunk coverage, and the explicit cancellation-rearm fallback still require separate target evidence.

HW6 evidence `EV-HW6-20260821-P1-LPBAMCOMPOSITE-080` validates coherent full-panel transport and multi-element waiting-animation compilation. The compiler first produced a two-phase full-black/full-white program covering all `168` panel rows. Each logical phase was packed as four complete Sharp transactions of `983/983/983/503` bytes, for `8` chunks and `6904` wire bytes; the `56`-node circular queue applied the `250 ms` LPTIM trigger only to transactions `0` and `4`. With SPI autonomous trigger gating disabled (`AUTOCR/TRIGEN = 0x60000/0`), the three continuation transactions in each phase ran immediately and the user observed the whole panel change coherently without a row or chunk sweep. A second target run combined an independent two-phase cursor track (`0/1/0/1`) with a four-phase bar track (`0/1/2/3`). Admission API `3` reported `4/12` sequence steps, `8/12` chunks, and `7144/7151/9216` wire/used/capacity bytes; every composed step used two valid Sharp transactions of `983` and `803` bytes, queue construction/start succeeded with `56/0x0`, and both elements animated together correctly. This validates arbitrary bounded phase-track composition, panel-native dirty-row compilation, non-contiguous multi-chunk packing, coherent full-frame playback, and the rule that one timer edge gates a logical frame rather than every transport chunk. Production authoring serialization, fallback selection, current scaling for large payloads, and display fault recovery remain open.

HW6 evidence `EV-HW6-20260821-P1-LPBAMHANDOFF-081` validates the production cursor program, deterministic compile-ahead handoff, and seamless `REACTIVE -> STOP2` phase continuity. RTOS/owner probe APIs `52/26` compile the renderer-owned payload and construct its LPDMA queue in `thDisplay` before the selected `1 -> 0` presentation edge; UI/page changes invalidate that software-prepared program, while ordinary cursor phases do not. At the edge, `thDisplay` renders phase `0`, configures and links the already-built queue, commits LPBAM, and allows `thPower` to enter STOP2. The final target run retained the `2`-phase, `0/1/0/1`, `250 ms` cursor program, `4/4/572` payload, four `143`-byte transactions, and `28` queue nodes; owner STOP2 count reached `2`. LPTIM1 `/128` used `ARR/CMP=7813/7812`, placing the first next-phase transaction at the end of the initial `250 ms` interval while preserving the same recurring cadence. The user reported that the awake-to-LPBAM transition again felt seamless. A dump taken during the following pending prepare legitimately showed readiness/hardware fields reset to `NOT_RUN`; it does not invalidate the completed entries.

HW6 evidence `EV-HW6-20260821-P1-LPBAMFALLBACK-082` validates deterministic held-frame fallback when a renderer-owned waiting animation exceeds the fixed autonomous-display budget. A diagnostic four-step full-panel program reached admission API `3` with status/reason `0x1/4` (`PAYLOAD`), sequence `2/12`, chunks `10/12`, and payload use `8879/9216` bytes before rejection. The explicit compiler result survives cosmetic cursor-blink renders but remains invalidated by real UI/page changes. Probe APIs `52/27` reported requested/selected backend `2/1`, backend status/held readiness `0x0/1`, LPBAM ready/active `0/0`, no blocker, pending owner quiesce only, and owner STOP2 count/status `2/0x0`. The target visibly held a solid non-blinking cursor instead of running a partial or malformed autonomous program. This validates fail-closed admission plus deterministic held-frame sleep fallback; reduced authored-animation selection and authoring-tool budget presentation remain future work.

HW6 evidence `EV-HW6-20260821-P1-LPBAMRESUME-083` validates the reverse `STOP2/LPBAM -> REACTIVE` animation handoff. Before reclaiming LPTIM1, LPDMA1, and SPI3, `thDisplay` maps the live circular-DMA node back to the renderer sequence frame and snapshots the LPTIM counter. It then restores the awake SPI/GPDMA path, presents that same renderer-authored phase, and returns the remaining fraction of the existing `250 ms` interval to the awake scheduler instead of restarting the animation. Probe APIs `53/28` reported snapshot state `WAITING`, sequence/frame/phase `0/1/1`, LPTIM count/period `6589/7814`, successful wake render and abort status `0x0/0x0`, and a resumed deadline four ThreadX ticks later. Three STOP2 cycles completed successfully; input enqueue/dequeue/drop remained `46/46/0` and logical/policy counts remained `23/23`. The user reported correct device behavior. This capture validates recovery while LPDMA is parked between logical frames; the bounded mid-transaction mapping path remains implemented but is not separately claimed as target-proven.

HW6 evidence `EV-HW6-20260821-P1-LPBAMLAYOUT-084` validates the permanent SRAM4 payload layout and event-safe automatic admission policy. The autonomous payload arena is now `10512` bytes divided into `18` equal, four-byte-aligned slots. Each slot carries one complete `28`-panel-row, `583`-byte Sharp transaction, giving six fixed spatial bands per display state and a guaranteed worst-case budget of three independent full-panel states. A three-state full-panel black/white/checker diagnostic consumed sequence/chunks/payload `3/12`, `18/18`, and `10356/10512` bytes, built `126` queue nodes, and visibly changed each whole panel state coherently. Normal cursor transitions occupy only their intersecting band, and identical band payloads may share a stored slot; authored tools remain responsible only for visual states and receive the resulting target budget rather than transport details. With automatic STOP2 checking at `100 ms` and the optional idle window set to zero, a separate stress run processed `262/262` raw edges with zero drops, delivered `131/131` logical presses exactly once, completed `15` STOP2 entries, and found no final input veto failures. This closes the fixed three-full-state target budget and proves that input correctness comes from ordered queues plus the final atomic pre-WFI check, not an arbitrary quiet delay.

HW6 evidence `EV-HW6-20260822-P1-LPBAMPHASE-085` validates repeated mixed-phase animation continuity across awake and STOP2 operation. A renderer diagnostic combined a two-phase cursor and a three-phase marker into the preferred six-step timeline; RTOS/owner probe APIs `54/30` reported preferred compile mode `1`, element IDs/phases `1,4 / 2,3`, sequence/chunks/payload `6/12`, `12/18`, and `2920/10512`, with no guaranteed fallback attempt. After repeated STOP2 cycles, the wake snapshot and preferred mapping both identified frame `0`, awake resumed frame/count `0/6` with mapping/resume status `0x0/0x0`, and owner STOP2 count reached `8`. The user confirmed that the three-phase element visibly played `1,2,3` correctly every time the device stopped. The renderer now keeps the canonical non-animated scene framebuffer distinct from the last physically presented frame: incremental focus changes rebuild from the canonical scene, while the committed frame remains only the dirty-row comparison target. This prevents temporary animation pixels from accumulating into later phases while preserving exact combined-sequence position and the remaining `250 ms` interval across wake.

HW6 evidence `EV-HW6-20260822-P1-LPBAMGUARANTEED-086` validates the deterministic three-global-state fallback and return to a richer preferred timeline. A diagnostic scene combined a four-phase full-panel element with the normal two-phase cursor. The preferred compile reached the fixed `18/18` transaction and `10512/10512` payload limits after three states and rejected with `CHUNKS`; `thDisplay` then performed its single guaranteed retry, compiled phases `0/1/2` as `3/12` sequence steps and `18/18` transactions, and played coherent black/white/checker states in STOP2. Wake mapping restored the corresponding preferred frame in the four-step descriptor with mapping/resume status `0x0/0x0`. A temporary one-shot target probe physically presented omitted preferred phase `3` after wake twice, confirming that guaranteed mode truncates autonomous presentation without truncating the preferred renderer timeline. That timing override was removed, the cleaned firmware returned to RTOS/owner APIs `54/31`, built with SRAM4 use `15480/16384`, and passed a normal cursor/input/repeated-STOP2 baseline on target. This closes the guaranteed three-state compile and preferred-timeline restoration policy; authored package serialization and authoring-tool budget presentation remain above this boundary.

HW6 evidence `EV-HW6-20260822-P1-LPBAMCURRENTFULL-087` measures the maximum guaranteed LPBAM presentation. With debug-in-low-power disabled and SWD detached, the three-full-panel-state black/white/checker program averaged `85 uA` over five minutes at the validated `250 ms` cadence. This is `29 uA` above the `56 uA` cursor-only LPBAM average and approximately `33.61 uA` above the `51.39 uA` held-frame STOP2 mean. The absolute increase remains bounded while exercising all `18` payload slots and six spatial transactions per state. Together with the cursor measurement, this establishes representative sparse and guaranteed-full-coverage average-current endpoints for the current cadence; individual pulse shape, intermediate coverage, and alternate cadence scaling remain open.

HW6 evidence `EV-HW6-20260822-P1-SCENEWAIT-088` validates the first production scene-waiting descriptor across awake rendering and STOP2 autonomous playback. A pointer-free API v2 descriptor published one two-phase cursor element and one three-phase marker element on a shared six-step `250 ms` timeline. Renderer/owner probes reported presentation `4`, steps/elements `6/2`, successful publish/resolve and snapshot statuses, and preferred LPBAM compilation `6/12` sequence steps, `12/18` transactions, and `2920/10512` payload bytes with no guaranteed fallback attempt. Repeated same-presentation focus updates preserved the current step and absolute deadline (`preserve count/status = 5/0x0`) rather than rebasing to the settled step; the awake scheduler subsequently reached frame `3/6`. The user confirmed that both local phase tracks remained visually correct in awake and STOP2 operation and that the sleep-entry transition remained seamless. This establishes the production boundary required by `STATE_SCENE`: the scene runtime publishes bounded logical elements and one combined presentation timeline, while `thDisplay` owns composition, target admission, autonomous compilation, and backend handoff.

HW6 evidence `EV-HW6-20260822-P1-SCENEELEMENTS-093` validates the first general retained-element scene model. A pointer-free API v2 model carries at most `12` elements total; each element declares one of four composition layers (`BACKGROUND`, `SCENE`, `UI`, or `OVERLAY`) plus bounded geometry, type, asset/style IDs, visibility, and animation binding. The target scene resolved `8` elements containing text, outline/line primitives, one focus primitive, and one static 1bpp diamond sprite. Probe API `7` reported element/focus-element/sprite counts `8/8/1`, render-model status `0x0`, display primitive `5`, six waiting steps/two waiting elements, timeline preservation status `0x0`, and five completed STOP2 entries. The user confirmed the diamond was visible and the existing scene behavior remained correct. This validates layer-ordered element composition into the committed framebuffer; it does not claim twelve layers or retained per-layer pixel buffers. Asset catalogs, package serialization, additional sprite formats, and authoring-tool output remain open.

HW6 target proof on 2026-08-27 validates authored `RND2` presentation records end to end. The deterministic `3492`-byte embedded package loaded through loader API `9` with status/reason `0/0`, decoded two scenes and `3/16` render models/elements for the source scene, and activated runtime API `13` with status `0`. The active center model resolved seven elements: one masked 1bpp focus sprite, one animated marker sprite, and package-authored filled rectangle, diagonal line, outline rectangle, circle, and ellipse records. Two STATE scene replacements completed with zero failures, and eleven STOP2 entries completed. The user confirmed the shapes rendered correctly, scene replacement was visible, static primitives remained composed in STOP2, and both sprite animations continued there. This closes the initial package serialization, exact-preview, loader, retained-compositor, and STOP2 proof for black-ink static primitives on package layers `BACKGROUND`, `SCENE`, and `UI`; `OVERLAY` remains system-owned.

HW6 target proof on 2026-08-28 validates atomic bounded waiting-animation
selection for retained STATE sprites through service API `17`, egg loader API
`11`, and runtime API `15`. The deterministic `3780`-byte package decoded two
waiting visuals and three waiting elements with loader status/reason `0/0`.
The active source descriptor contained sixteen actions and two compact waiting
templates. Repeated route traversal produced eight waiting-animation commits,
including four explicit rebases, with zero action errors. The user confirmed
that `preserve` changed the right-edge marker from one position per `250 ms`
tick to two ticks per position without disturbing the cursor cadence, while
`rebase` restored the original track with an intentional timeline restart.
Both forms remained correct in STOP2; two direct scene replacements completed
with zero failures and the run reached twenty-one STOP2 entries. The runtime
thread retained `1276` bytes of lower stack margin. This proves that
`thRuntime` can select one structurally compatible element track atomically
while `thDisplay` remains the sole compositor and LPBAM owner.

HW6 evidence `EV-HW6-20260903-P1-STATEWAITGENERAL-097` validates that the
production waiting path has no cursor or focus dependency. A package-authored
STATE scene published one focusless four-phase sprite on a four-step `250 ms`
timeline. The awake renderer advanced the four-frame timeline. The preferred LPBAM
compile admitted four logical frames covering `78` candidate rows as `13`
transactions, using `7579` wire bytes and `7592/10512` payload bytes. Queue
construction produced `91` nodes; fill, clock, link, start, DMA, and reclaim
statuses were all `0x0`. The selected authored handoff advanced frame `1 -> 2`;
edge request/run reached `2/2` with zero misses or deferrals; DMA completed with
`CBR1=0`; and two real STOP2 entries completed. The operator confirmed the
scene animated both awake and autonomously in STOP2. A focusless scene with no
animated elements remains valid and uses held-frame fallback.

### Retained Shape Extension (2026-09-09)

Package line records preserve their authored diagonal through validation,
decoding, and composition. `down_right` is the legacy default; `up_right` joins
the bounding box's bottom-left to top-right. Both use the existing inclusive
integer line rasterizer, including horizontal and vertical lines.

`filled_circle` and `filled_ellipse` use horizontal spans from the existing
integer ellipse boundary. Filled and outline variants therefore agree at their
edges. Both retain odd positive bounds of at least three pixels, with equal
width/height for circles. Ink remains black; package `OVERLAY` is forbidden.

The model's layout/API and existing enum values remain unchanged. New internal
element types are appended; no framebuffer allocation, transport ownership,
LPBAM payload format, or STOP2 admission rule changes. Primitives compose into
the same committed framebuffer used by awake drawing and STOP2 presentation.
Native tests cover package preflight/decoding, both runtime/display validators,
and pixel parity between exact host preview and production C rasterization.
Hardware acceptance of the new line direction and fills remains pending.
See [[Peep_Studio_Shape_Primitives_Handoff]].

## Private Candidate Raster Regions (2026-09-17)

The V2 candidate frame cache recomposes changed old/new object rectangles without
expanding them to the full bounds of unchanged overlapping objects. Contained
and duplicate rectangles are discarded; the retained region count is bounded by
twice the existing render-element limit. Each region is independently cleared
and recomposed in existing layer/z order. Intersections may be processed twice,
but writes cannot escape the current region. Large borders or backgrounds must
not turn a small animation change into a full-scene redraw.

Package sprites clip source iteration while preserving masked transparency and
opaque white pixels. Primitive drawing clips writes without changing diagonal
or ellipse rasterization. Legacy text retains full-frame fallback because its
declared bounds do not constrain all glyph writes. Full model/asset validation,
including hidden assets, remains required before cache reuse.

The clip is a synchronous display-owner scope over the existing private raster,
not the live framebuffer or SRAM4. No additional framebuffer, heap, clock claim,
power policy or package capability is introduced. The cache's `elements_drawn`
counts element draw calls per region, not changed pixels or unique objects;
an intersecting outline can legitimately produce no pixels in an interior clip.
Raster CLEAR/DRAW trace pairs can repeat within a reused frame, with VALIDATE
nested in DRAW. Native checks require parity with full frames and LPBAM payloads;
hardware timing and visual acceptance remain separate evidence.

## DMA-Safe Buffer Placement

HW6 display DMA/LPDMA source data must live in the SRAM4 display-DMA/autonomous arena. This allocation model is validated on HW5 and target-proven on HW6. At the current `250 ms` cadence, the eight-row cursor program averages `56 uA` over five minutes and the guaranteed three-full-panel-state program averages `85 uA`. These establish sparse and maximum-guaranteed-coverage average-current endpoints; pulse shape, intermediate coverage, and alternate cadence scaling remain provisional.

| Buffer | Purpose | Placement |
|---|---|---|
| committed panel framebuffer | retained `144 x 168` 1bpp recovery/seed truth | retained non-SRAM4 runtime RAM |
| retained logical compositor layers | `OVERLAY`, `UI`, `SCENE`, `BACKGROUND` pixels plus required ownership masks | retained non-SRAM4 runtime RAM |
| display transmit scratch | Sharp LCD command/row payload stream, approximately 3,364 B including alignment | normal SRAM; GPDMA-accessible awake-transfer staging |
| compiled waiting-visual payload | `18` fixed slots of `584` bytes; each carries one `28`-row/`583`-byte autonomous transaction | fixed `10512`-byte SRAM4 payload arena |
| LPBAM/LPDMA descriptors and metadata | autonomous linked-list execution | fixed SRAM4 display-owner reservations |

The display owner exclusively sequences the SRAM4 overlay. Once an autonomous slice is armed, normal awake presentation cannot reuse the transmit scratch until the slice is stopped/unlinked or rebuilt afterward.

Packages and normal authoring tools do not name SRAM4, buffer addresses, row payload formats, dirty rows, transfer chunks, or LPBAM descriptors. They provide settled visual states and waiting-visual intent through [[Rendering_API_Contract]] and [[Asset_Pipeline_and_Package_Tooling_Contract]].

Measured allocation and admission limits are defined in [[Memory_and_Budgeting_Contract]], published through [[Target_Profile_Schema_Contract]], and evidenced in [[Brought_Up_Tracker]].

## Update Classes

Display requests must declare an update class:

| Class | Meaning |
|---|---|
| `DISP_UPDATE_STATIC` | one-shot static screen update |
| `DISP_UPDATE_LP_PARTIAL` | low-power partial update |
| `DISP_UPDATE_LP_FULL` | low-power full-frame update |
| `DISP_UPDATE_RT_PARTIAL` | realtime/game partial update |
| `DISP_UPDATE_RT_FULL` | realtime/game full-frame update |
| `DISP_UPDATE_INSTALLER_STATIC` | installer/flashing status screen |
| `DISP_UPDATE_LPBAM_SEQUENCE` | prevalidated low-power autonomous animation |

The previous model of monitoring framebuffer changes and flushing dirty regions remains valid. Update classes give power policy and scheduling clearer intent.

## Display Owner FSM

| State | Meaning |
|---|---|
| `DISP_OFF` | display path inactive; no SPI/LPDMA/LPBAM ownership active |
| `DISP_INIT` | panel setup, clear, and first-frame path |
| `DISP_STATIC_HOLD` | panel holding image, `LCD_1HZ` maintained, no active flush |
| `DISP_LP_DIRTY` | low-power mode has pending changed rows/regions |
| `DISP_LP_FLUSH` | bounded low-power partial/full flush active |
| `DISP_RT_ACTIVE` | realtime/game mode accepting dirty/full updates |
| `DISP_RT_FLUSH` | realtime flush active |
| `DISP_LPBAM_ARM` | preparing low-power autonomous SPI animation scenario |
| `DISP_LPBAM_RUNNING` | LPBAM linked-list animation running if proven |
| `DISP_LPBAM_EXIT` | stopping LPBAM and reclaiming normal display ownership |
| `DISP_SUSPENDING` | draining/aborting active transfers before mode change |
| `DISP_SUSPENDED` | display owner quiesced, panel hold policy active |
| `DISP_RECOVERING` | bounded recovery after SPI/DMA/LPBAM/display fault |
| `DISP_ERROR` | fatal display fault for normal operation |

## Display Events

| Event | Source | Meaning |
|---|---|---|
| `EV_DISP_ENABLE_REQ` | Platform/display policy | enable display path |
| `EV_DISP_INIT_OK` | `thDisplay` | first-frame/init path complete |
| `EV_DISP_INVALIDATE` | UI/Engine/runtime | region became dirty |
| `EV_DISP_PRESENT` | UI/Engine/runtime | present request submitted |
| `EV_DISP_FLUSH_DONE` | LPDMA/SPI completion signal | active flush complete |
| `EV_DISP_STATIC_HOLD_REQ` | power/display policy | enter static hold |
| `EV_DISP_RT_ENTER` | runtime/power policy | enter realtime update mode |
| `EV_DISP_LP_ENTER` | runtime/power policy | enter low-power update mode |
| `EV_DISP_LPBAM_REQ` | display/power policy | arm prevalidated LPBAM sequence |
| `EV_DISP_LPBAM_RUNNING` | LPBAM/display signal | autonomous scenario active |
| `EV_DISP_LPBAM_WAKE_REQ` | input/power/runtime event | stop autonomous scenario |
| `EV_QUIESCE` | `thPower` | prepare for sleep/mode transition |
| `EV_RESUME` | `thPower` | resume from sleep/mode transition |
| `EV_DISP_FAULT` | `thDisplay` | SPI/DMA/LPBAM/display fault |
| `EV_RECOVER_OK` | `thDisplay` | recovery completed |

## Display Transition Rules

| Current | Event | Next | Required Action |
|---|---|---|---|
| `DISP_OFF` | `EV_DISP_ENABLE_REQ` | `DISP_INIT` | establish RTC/SPI owner state, then initialize panel and first framebuffer |
| `DISP_INIT` | `EV_DISP_INIT_OK` | `DISP_STATIC_HOLD` | maintain `LCD_1HZ`, publish ready |
| `DISP_STATIC_HOLD` | `EV_DISP_INVALIDATE` | `DISP_LP_DIRTY` | mark dirty region |
| `DISP_LP_DIRTY` | `EV_DISP_PRESENT` | `DISP_LP_FLUSH` | build bounded partial/full flush |
| `DISP_LP_FLUSH` | `EV_DISP_FLUSH_DONE` | `DISP_STATIC_HOLD` | commit dirty state |
| `DISP_STATIC_HOLD` | `EV_DISP_RT_ENTER` | `DISP_RT_ACTIVE` | accept realtime update cadence |
| `DISP_RT_ACTIVE` | `EV_DISP_PRESENT` | `DISP_RT_FLUSH` | build realtime flush |
| `DISP_RT_FLUSH` | `EV_DISP_FLUSH_DONE` | `DISP_RT_ACTIVE` | commit dirty state |
| `DISP_STATIC_HOLD` | `EV_DISP_LPBAM_REQ` | `DISP_LPBAM_ARM` | validate LPBAM sequence and resources |
| `DISP_LPBAM_ARM` | `EV_DISP_LPBAM_RUNNING` | `DISP_LPBAM_RUNNING` | hand autonomous sequence to LPBAM |
| `DISP_LPBAM_RUNNING` | `EV_DISP_LPBAM_WAKE_REQ` | `DISP_LPBAM_EXIT` | stop/reclaim LPBAM and SPI resources |
| `DISP_LPBAM_EXIT` | `EV_DISP_FLUSH_DONE` | `DISP_STATIC_HOLD` | restore normal owner state |
| any active state | `EV_QUIESCE` | `DISP_SUSPENDING` | drain/abort active transfer safely |
| `DISP_SUSPENDING` | `EV_DISP_FLUSH_DONE` | `DISP_SUSPENDED` | acknowledge quiesce |
| `DISP_SUSPENDED` | `EV_RESUME` | `DISP_STATIC_HOLD` | revalidate RTC, SPI, LPDMA, and display state |
| any state | `EV_DISP_FAULT` | `DISP_ERROR` | publish fatal display fault |
| `DISP_ERROR` | `EV_RECOVER_OK` | `DISP_INIT` | recover through full initialization path |

Invalid transitions must be rejected and logged.

## Flush Engine FSM

Flush behavior is separate from display mode.

| State | Meaning |
|---|---|
| `FLUSH_IDLE` | no active transfer |
| `FLUSH_BUILD_CMD` | command/line payload being prepared |
| `FLUSH_TRANSFER_ACTIVE` | SPI/LPDMA transfer active |
| `FLUSH_WAIT_COMPLETE` | waiting for completion signal |
| `FLUSH_COMMIT` | dirty map and framebuffer state committed |
| `FLUSH_ABORT` | bounded abort path |
| `FLUSH_ERROR` | transfer/command fault |

Flush rules:

- no overlapping transfers
- partial row/region updates supported
- full-frame fallback supported
- dirty threshold must be deterministic
- all transfers are bounded
- ISR only signals completion/fault
- `thDisplay` owns commit and recovery

## Reactive Waiting-Visual Integration

A reactive Engine transaction may leave either a held frame or bounded waiting-visual intent. The display owner derives the backend; packages do not select LPBAM.

Required handoff:

```text
reactive transaction settles
  -> dirty logical layers composed into committed framebuffer
  -> seed frame presented through SRAM4 TX scratch
  -> waiting visual compiled against the committed seed and presentation timeline
  -> SRAM4 scratch overlaid by compiled payload
  -> autonomous slice validated and armed when admitted
  -> display owner acknowledges ready to power owner
  -> CPU enters the selected STOP-class state
```

The first autonomous transition begins from the seeded physical frame. Autonomous playback changes only presentation; it does not mutate committed package state. On wake or abort, the display owner reclaims SPI3/LPDMA/LPBAM and restores a known normal-display state before accepting new presents.

The presentation epoch, current phase, and next deadline are Engine/renderer
state, not LPBAM state. Awake rendering and autonomous playback consume the same
timeline. Backend prepare, commit, wake, and abort must not restart the
animation. On wake, the display owner and Engine reconcile elapsed time and
resume the correct phase with the remaining interval.

A retained `STATE_SCENE` does not require a focus element or an animated waiting
element. When the selected state has no waiting elements, `thDisplay` keeps the
committed static framebuffer and publishes no LPBAM waiting program. This is a
valid held-frame STOP2 case, not a render or package-admission failure.

FW0 now has a backend selector for display waiting. `HELD_FRAME` is the default baseline STOP2 backend: a completed successful current-page render may be held through STOP2 without arming LPBAM. If an awake renderer animation is active, `thPower` must suppress that animation and request a bounded cursor-visible handoff from `thDisplay` before STOP2 entry so the held panel image is deterministic. `LPBAM` is the autonomous backend: normal display actions clear `display_lpbam_ready`, and `thPower` asks `thDisplay` for an LPBAM prepare handoff before automatic STOP2 admission may treat LPBAM as ready. `thDisplay` may satisfy STOP2 LPBAM validation only when it later reports a ready page, ready render count, and `HAL_OK` LPBAM status that still match the current UI state. The first real HW6 path now prepares and starts a debug/test cursor-slice LPBAM payload; `UNAVAILABLE` remains the correct result when no validated LPBAM slice exists for the current renderer state or target profile. If entry is abandoned after a successful prepare, `thPower` must send the display abort handoff so normal display ownership is reclaimed. FW0 target evidence validates both the older forced-ready abort shape and the real cursor-slice start/STOP2/wake/abort path.

If the preferred waiting visual does not fit the measured target budget, the display owner/compiler uses the package-declared reduced visual or hold fallback. Compilation failure must not silently convert a reactive wait into an awake polling loop.

---

## LPBAM Display Scenario FSM

LPBAM display animation is a hardware-validated HW5 Platform baseline for eligible reactive waiting visuals. On HW6 the owner handoff, SRAM4 placement, linked-list start, STOP2 residency, complete-cursor row-unison behavior, phase-aligned cursor handoff, wake, abort/reclaim path, general bounded composition, deterministic three-state resource fallback, and sparse/full-coverage average-current endpoints are now validated. Shipping use remains target-profile gated until authored package serialization, authoring-tool budget presentation, intermediate/pulse/cadence current scaling, and display electrical behavior are evidenced for production waiting visuals.

It is allowed and designed-for, but not required for the normal display renderer to function.

| State | Meaning |
|---|---|
| `LPBAM_DISP_UNAVAILABLE` | no validated LPBAM display scenario available |
| `LPBAM_DISP_PREPARE` | static frame/row sequence and resources being prepared |
| `LPBAM_DISP_VALIDATE_LIST` | linked-list scenario bounds and ownership validated |
| `LPBAM_DISP_ARMED` | scenario ready but not yet running |
| `LPBAM_DISP_RUNNING` | autonomous low-power display animation active |
| `LPBAM_DISP_WAKE_REQUESTED` | input/power/runtime event requests CPU/display owner wake |
| `LPBAM_DISP_STOPPING` | stopping LPBAM and reclaiming SPI/display resources |
| `LPBAM_DISP_FAULT` | LPBAM scenario fault |

LPBAM rules:

The V2 development-only object adapter is tracked in
[[Scene_Object_Awake_Development_Test]]. It composes complete immutable object
snapshots through the existing bounded payload/list path, without a cursor or
focus requirement. Its exact development checks remain exact. Installed object/map
playback first attempts the complete preferred cycle; on sequence/chunk/payload
capacity rejection only, Display may admit one complete three-step cycle through
`PS_ObjectDisplay_RetryWaitingFallback`. This is separate from the legacy
per-element fallback below. The first step is the already-presented preferred
step (zero before publication), followed by its next two composed steps, with a
new closing transition back to that first step. The preferred program is never
truncated or mutated. All preferred source frames are validated before accepting
the fallback; missing assets, bad projections, transfer failures and cancellation
remain failures rather than becoming successful capacity fallbacks.

The reduced cycle uses the existing 18 chunk entries/payload slots. Its explicit
sequence-to-source phase mapping is retained with the display descriptor;
`preferred_reason` and `fallback_first` in the candidate display result record
why and where reduction occurred. Reuse and wake reconstruction require the
matching payload generation, activation and selected descriptor. On wake, Display
repairs the DMA-reported selected frame from retained pixels and reconciles its
private presentation clock to the captured compare residual before acknowledging.
It does not alter gameplay time, timers, RNG, or the preferred program. A reduced
cycle remains available during awake recovery/rearm until the next normal frame
preparation re-evaluates the complete preferred cycle: omitted frames cannot be
read from released candidate sprite buffers. No extra wake or busy-loop retry is
introduced. Three complete frames fit the physical band/slot bound; installed
playback does not mask malformed data or hardware failures with a held-frame
success. Native real-raster/packer qualification is distinct from target STOP2
and optical qualification.

Its opt-in timed commit preserves the first partial interval using the LPTIM
compare offset; wake residual is measured to that compare edge. Production V2
admission and exact timing/quantified power validation remain pending. The
structured development fixture has observed low-power animation, corrected A/B
placement continuity and successful timer/wake reconciliation recorded in the
test document. Existing V1
hand-off behavior is unchanged.

- LPBAM may run only Platform-validated compiled waiting-visual slices.
- LPBAM cannot own arbitrary game rendering.
- LPBAM is the preferred backend on targets that grant the autonomous-display capability for eligible display motion while reactive runtime logic waits for its next admitted event.
- Source visual states must resolve to final bounded 1bpp content before the Platform compiler packs them into the SRAM4 display-DMA/autonomous arena.
- CPU wakes when animation class changes, input arrives, storage/power event occurs, or LPBAM faults.
- Normal display owner must reclaim SPI3/LPDMA/LPBAM resources cleanly after exit.
- LPBAM does not run the renderer or package logic. It executes a compiled display program derived from the settled reactive state and its waiting-visual intent.
- Display stability and LPBAM readiness are separate states: a successful normal render may satisfy the held-frame backend, but the LPBAM backend must remain pending until `thDisplay` explicitly reports the LPBAM handoff as ready.
- `thPower` must not infer LPBAM readiness from a stable frame alone. If the selected backend is LPBAM, it must receive the display-owner prepare ACK and `HAL_OK` ready result; `UNAVAILABLE` is a valid blocked state when no validated LPBAM slice exists for the current renderer state, target profile, or visual budget.
- After a successful prepare, `thPower` must re-check hard blockers before entering STOP2. If input, UI, display, storage, queue, or other hard state changes are observed, `thPower` must send the LPBAM abort handoff and refuse sleep.

Current FW0 LPBAM cursor-slice structure:

- `thPower` selects the display wait backend. When `LPBAM` is selected, it sends a bounded prepare command to `thDisplay` before STOP2 entry and consumes the owner ACK/status instead of assuming readiness from a stable frame.
- `thDisplay` accepts the prepare only when the normal renderer has completed the current UI page successfully and the ready page/render count still match the UI router.
- Awake panel presentation and autonomous presentation use separate DMA/memory paths under the same `thDisplay` ownership. Awake row/full-frame streams are packed into a normal-SRAM staging buffer and transmitted by SPI3 through GPDMA1 channel 0. Compiled autonomous payloads, queue descriptors, and metadata remain in SRAM4 and execute through LPDMA1 channel 0. The awake staging buffer must not consume SRAM4 capacity.
- `display_renderer.c` is the sole author of cursor appearance. It copies the selected cursor's native panel region into each requested phase frame, using outlined phase `0` and solid phase `1`; both are visible. The LPBAM compiler repeats those renderer-produced phases across its four-frame bring-up sequence, compares consecutive frames within the bounded region, and packs only dirty panel rows.
- SRAM4 payload storage is a permanent target layout of `18` equal, four-byte-aligned slots. Each slot can hold one complete `28`-row, `583`-byte Sharp Memory LCD transaction; six spatial bands cover the `168` panel rows, so the target guarantees three independent full-panel states (`18 / 6`) before payload deduplication. A transition writes every row in each intersected band, even when only a smaller visual region changed. This trades some wire bytes for fixed addresses, deterministic admission, and a simple authored-animation budget.
- Payload slots are allocated deterministically and may be reused when the same spatial band has byte-identical content in another sequence step. A logical animation step references only the bands it changes. Only its first transaction waits for the LPTIM cadence edge; continuation transactions execute immediately so a multi-band logical frame remains visually coherent.
- The current renderer-owned cursor descriptor has `8` candidate rows crossing one fixed band. Each transition therefore emits one `583`-byte transaction covering panel rows `141..168`, while awake GPDMA rendering remains native-row dirty and is not expanded to the fixed LPBAM band.
- SPI3 remains at the target-proven `1 MHz` wire rate from the `4 MHz` MSIK kernel and `/4` prescaler. Its FIFO threshold is four 8-bit frames, matching each 32-bit DMA body write; reverting to a one-frame threshold recreates FIFO starvation in STOP2.
- The LPBAM scenario applies the LPTIM1 channel 1 trigger to the first transaction of each logical animation step, masks that trigger on continuation transactions, sets the queue circular, enables SPI3/LPTIM1/LPDMA1/SRAM4 autonomous clocks plus MSIK STOP support, starts LPDMA, then starts LPTIM1 at the `250 ms` frame cadence. SPI `AUTOCR.TRIGEN` remains clear because LPDMA owns cadence gating; enabling the separate SPI trigger would incorrectly pace continuation transactions as additional animation frames.
- While LPBAM is active or ready, STOP2 GPIO parking must not park the display-SPI group. On wake or abort, `thDisplay` stops LPTIM1, aborts/unlinks LPDMA, aborts SPI, restores normal SPI/LPTIM ownership, and explicitly relinks `hspi3.hdmatx` to GPDMA1 channel 0 after `HAL_SPI_Init()` reruns CubeMX MSP setup. It then clears LPBAM readiness and returns to normal display ownership. CubeMX currently initializes both SPI3 TX DMA channels and links LPDMA last, so omitting this wake-time relink routes normal-SRAM awake transfers through LPDMA and fails the first post-STOP2 render.
- The current general compiler accepts a bounded renderer-owned program containing multiple element tracks, independent phase counts, a shared sequence timeline, and panel-native candidate rows. It composes each sequence step in normal SRAM, diffs consecutive states by panel row, then packs admitted dirty rows into SRAM4 without moving visual authorship into the transport layer. Target evidence covers concurrent two-phase and four-phase elements, non-contiguous two-chunk updates, and coherent full-panel two-phase playback. Package serialization and authoring-tool budget presentation remain future layers above this contract.
- The HW6 preferred program permits `1..4` authored phases per element and at most `12` combined timeline steps. `thDisplay` first attempts that exact program once. If it exceeds autonomous resources, it performs exactly one deterministic guaranteed-mode compile with three global steps: one-phase elements map `1/1/1`, two-phase elements map `1/2/1`, three-phase elements map `1/2/3`, and four-phase elements map `1/2/3`. Three composed whole-panel states fit the fixed `18`-slot payload layout by construction. The compiler must not partially pack a program, iteratively remove elements, or choose behavior from allocation order.
- If the guaranteed three-step compile fails because the source descriptor is invalid or queue construction fails, the backend resolves to the validated held-frame STOP2 fallback. Resource rejection must not keep the CPU awake. The preferred and guaranteed compile results are explicit and observable so normal authoring tools can report which presentation will run without exposing panel bands or SRAM4 slots.
- Runtime queue construction must remain in user-owned `ps_lpbam_display_queue.c`; CubeMX's `lpbam_lpbamap1_scenario_build.c` and `lpbam_lpbamap1_scenario_config.c` are non-runtime scaffolding and must remain excluded from the firmware target.
- The user-owned `ps_lpbam_dma_node_compat.c` replacements must remain authoritative for `LPBAM_SetDMATransferConfig()`, `LPBAM_SetDMATriggerConfig()`, and `LPBAM_SPI_FillNodeConfig()`. Each rebuilt node explicitly sets `Init.Mode = DMA_NORMAL`; otherwise debug builds may assert in `HAL_DMAEx_List_BuildNode()` and release builds may consume undefined mode state after regeneration.

Current phase-alignment status:

- Awake and LPBAM phase intervals are both nominally `250 ms`: ThreadX runs at `100 Hz` with a `250 ms` blink knob, while the validated LPBAM setup reports LPTIM1 `ARR/CMP=7813/7812` with `/128` at its configured kernel clock. The compare point intentionally places the first autonomous next-phase transaction at the end of the handoff interval instead of halfway through it.
- Probe API `52` preserves the idle window across cursor display-clock work, requests software compilation and queue construction ahead of the selected edge, and schedules a direct power-owner recheck after edge prearm. Payload compilation must remain in `thDisplay`; normal UI/page renders invalidate it before use.
- Evidence `EV-HW6-20260821-P1-LPBAMHANDOFF-081` closes the visible entry hitch for the current cursor unit after the general animation compiler and coherent multi-chunk transport changes: awake and LPBAM use the same renderer-authored phase identity and timeline, and the user could not perceive the STOP2 transition.
- Automatic admission is single-flight: while an LPBAM edge request is pending or in the requested state, the periodic `thPower` check may schedule its next check but must not restart or replace that handoff. This permits a zero configured quiet window without creating repeated prepare/abort churn. The selected source-to-target phase edge can still add up to approximately two `250 ms` intervals before STOP2; this is animation continuity, not input masking.
- This is a bounded two-phase validation payload, not a two-frame architectural limit. The target architecture still requires the general shared presentation timeline in [[Scene_Runtime_and_Interaction_Model]] for arbitrary authored animations and elapsed-time reconciliation. Future work must preserve the validated SPI/LPTIM clock configuration and queue packing.
- Reverse handoff from guaranteed mode restores the preferred timeline without restarting it. The current guaranteed step is presented unchanged after wake, the remainder of its `250 ms` interval is preserved, and the next awake step advances on the preferred schedule; for example, a four-phase element sleeping as `1/2/3` resumes from phase `3` into phase `4`.

LPBAM bring-up timing:

- The LPBAM experiment should be attempted after baseline full-frame update, partial update, EXTCOMIN, and static hold are proven.
- It should be attempted before final sleep/wake power integration is closed, so the power architecture can use it if it works.
- It must not block normal display bring-up or normal renderer implementation if it fails.

LPBAM acceptance criteria:

1. prevalidated frame/row sequence renders correctly
2. autonomous transfer runs without CPU intervention for the intended window
3. current draw is measured against normal RTC wake/update strategy
4. input, RTC, PMIC, storage, and fault events can wake/stop the scenario cleanly
5. `thDisplay` reclaims SPI3/LPDMA/LPBAM ownership without stale state
6. image correctness and EXTCOMIN behavior remain valid
7. failure routes to normal display owner recovery or disables LPBAM without breaking normal rendering

HW6 evidence `EV-HW6-20260820-P1-DMASRAMSPLIT-078` validates the split after repeated LPBAM STOP2 entry and wake. The build placed the `3362`-byte awake `txBuf` at `0x2000019c`, the `9216`-byte LPBAM arena at `0x28000040`, and the LPBAM queue at `0x28003140`; SRAM4 use fell from `15992` to `12632` bytes. After wake, `hspi3.hdmatx` and GPDMA1 channel 0 both resolved to `0x20016060`, while LPDMA1 channel 0 remained separate at `0x200160d8`. Awake DMA state/error were `READY/0x0`, and display completion/success/status were `1/1/0x0`. A first test without the wake-time relink reproduced the expected failure by leaving `hspi3.hdmatx` on LPDMA with display status `HAL_ERROR`; the corrected restore path passed on target.

HW6 evidence `EV-HW6-20260821-P1-LPBAMPOOL-079` validates shared resource admission for compiled waiting animations without changing the proven cursor output. The compiler now allocates from one fixed pool of `12` payload chunks instead of reserving three chunks independently for each of four sequence steps. Each sequence entry records its first chunk, chunk count, dirty native-row span, and ordering; the queue builder applies the cadence trigger only to the first chunk of each step so additional chunks complete the same visual transition. The target cursor program passed admission API/status/reason `1/0x0/0`, used sequence entries `4/4`, chunks `4/12`, and payload wire/used/capacity bytes `572/575/9216`. Its four entries remained `0/1`, `1/1`, `2/1`, and `3/1`, each covered rows `154..159`, and each payload remained `143` bytes. SRAM4 build use is `12568/16384` bytes. The remaining `3816` bytes are linker headroom for LPBAM descriptors, queue state, metadata, alignment, and future deliberate arena growth; they are not part of the published `9216`-byte authored-animation payload capacity.

## Dirty-Region Policy

Dirty update policy must define:

- dirty granularity is panel-native rows, because a Sharp Memory LCD row is the minimum update unit
- row lists are 1-based native panel rows, sorted, deduplicated, and owned by `display_renderer.c`
- threshold for full-frame fallback
- maximum low-power update budget per cycle
- orientation transform cost and ownership
- static hold behavior after a flush

Current FW0 dirty-row state:

- `display_renderer.c` owns the framebuffer-dirty source of truth and exposes a bounded dirty-row list to `thDisplay`.
- `thDisplay` presents the row list through `LCD_PresentRows_DMA()`; low-level LS013 code remains responsible only for panel packet transfer and chunking.
- Full page redraws may still mark all `168` panel rows dirty, but the renderer now keeps a committed framebuffer and computes dirty rows by diffing the newly prepared frame against the last successfully presented frame.
- HOME/list cursor movement and awake cursor blink are the current incremental test unit: both update only the cursor band and report `8/153/160` dirty rows in the validated orientation.
- Incremental page primitives must continue to erase/update only their affected rows so normal partial updates and future LPBAM payload compilation consume the same framebuffer-dirty source of truth.

Policy must be deterministic and bounded.

## Low-Power Behavior

- The display is an always-visible status surface.
- `LCD_1HZ` / EXTCOMIN must be maintained while the panel is holding an image.
- The hardwired translator remains enabled during hold, update, and STOP; software cannot duty-cycle it.
- Static installer/flashing screens should be presented once and then held with minimal activity.
- LPBAM scenarios may run only after validation and must be recoverable.

## Failure Policy

Display failure is fatal for normal operation.

On display failure:

- normal shell/game operation must not continue as if display is usable
- fault/safe path must be entered
- diagnostics should be exposed through debug/USB if available
- recovery may be attempted through the full display reinitialization path

## Machine Output Versus Autonomous Prearm

Machine input/output handoff must cover ordinary LPBAM prearm as well as the
retained timer-wake path. Runtime claims display scheduling before requesting
the bounded Power-to-Display stop acknowledgement. Display serializes this
request after any in-flight work. Runtime does not directly touch peripherals.

While claimed, ordinary display cadence/prearm and machine sleep admission are
blocked. The claim remains through output completion;
Runtime releases it when publishing a settled idle/deadline/paused wait, or after
successful fault retirement. Failed or stale acknowledgements remain failures;
the candidate busy guard must not be bypassed or retried invisibly.

### Nonblocking Runtime handoff (2026-10-28)

`PS_HW6_DisplayHandoff_Begin/Result/Remaining` expose that same barrier without
blocking Runtime. Begin claims scheduling before posting the existing Power
command. Power performs the existing Display stop/reconciliation rendezvous,
records the matching completion time, then acknowledges and wakes Runtime.
No new queue, peripheral access path, clock policy or implicit redraw is added.

Only one request can be outstanding. Duplicate Power commands cannot repeat
the stop or replace its first completion time. Result requires the exact token
and a still-held Runtime claim; timely completion remains valid if consumed
later. Timeout, failed submission or failed owner stop retains the existing
fault and claim. Late retirement does not turn failure into success. An old
token cannot consume or cancel a newer request. Claim release invalidates a
successful receipt as proof of current ownership.

Existing synchronous admission callers retain one bounded wait. They join an
outstanding asynchronous request with its remaining budget rather than posting
a second stop or restarting the deadline. A completed, still-held claim can be
reused. Neither wrapper nor asynchronous API releases it automatically.

The future modal coordinator must hold dispatch/input, merge Remaining into
Runtime's existing wait and service completion/deadline. It must not publish a
settled wait (which releases the claim) until replacement output is coherent.
The handoff alone does not suspend logical clocks, retire candidate borrows,
stop Audio, transfer input focus, or prove that a menu has been drawn. Existing
fault recovery remains required on failure; unsafe normal rendering is not a
fallback. This is Platform integration, not a package-exposed power control.

### Private preparation before takeover (2026-10-16)

Installed, silent waiting-output candidates defer that claim until Display has
completed private RAM-view composition and packing. Runtime obtains the bounded
handoff acknowledgement before returning successful admission to dispatch, so a
handoff failure still rejects the turn before logical commit. Pending, rejected
or cancelled private candidates do not themselves reclaim the old animation.
Resident compatibility, audio cues and effect-owned output retain their earlier
takeover rules.

Borrowed verified-package frame sessions hold the existing sleep-admission guard
without requesting Runtime clocks (`ps_machine_media.guard=2`; the existing
clock-backed launch hold remains `1`). The source lease remains pinned. Actual
flash reads still obtain Storage's clock grant, and Power still reclaims LPBAM
before applying those clock requests. Thus this change preserves animation
through **warm RAM-only** preparation; it does not claim uninterrupted cold-read
preparation or authorize clock changes under running LPBAM.

Display's borrowed-view candidate modes 7/8 require no transfer clock grant or
release. They may run while LPBAM is active/prearmed because they write only
candidate scratch. A synchronous Display-owner reference may reconstruct from
the old immutable base and payload generation while DMA reads those same bytes.
No live payload, queue descriptor or peripheral is modified; installation and
publication still require takeover. Other candidate paths retain their guards.

Candidate rejection bits remain incomplete transfer=1, autonomous playback
active=2, prearmed=4. The latter two do not block private borrowed-view packing.
Clock status `0` on that path means no grant was needed, not that a hardware
clock operation occurred. These are software observations, not optical or
sleep-residency measurements.

This is the preparation/takeover separation step, **not completion of the fixed
following-frame handoff plan**. Selecting and retaining the edge-after-next
target, entering autonomous operation early, and bounded missed-target handling
remain the next implementation step. No cadence, clock rate or sleep policy is
changed here. On 2026-10-17 the user reported the requested animation/input and
STOP2-return checks passed with no anomalous behavior on the combined build.
This is behavioral validation, not a measured latency or phase-error bound.

Local verification: FW0 Debug builds with RAM `782192` bytes and SRAM4 `15480`
bytes (unchanged). The focused regression run passed 40 tests; one Studio
source-snapshot integration test was skipped because its fixture was absent.
Tests exercise production candidate packing with active/prearmed LPBAM and
failing clock stubs (no requests occur), immutable live framebuffers, read-only
payload reconstruction, and cancellation/handoff-failure cleanup before commit.
Native tests do not establish electrical or optical timing on HW6.

### Autonomous start separated from sleep admission (2026-10-17 checkpoint)

For a settled machine presentation with flash already parked and no active clock
requirement, Power may authorize Display to start a prepared object animation
before the other owners enter the sleep barrier. Input/gesture activity still
blocks STOP2; it need not block preparation or autonomous display playback.
Clock-changing work and cold-flash quiescence retain their existing ordered path.

Power uses a bounded Display command/ACK rendezvous and reserves retained-display
ownership before dispatch. Display checks activation, publication, render identity,
the selected authored phase/deadline, and the committed pixel receipt. The first
transition is still the immediately due transition, never an edge-after-next
substitute. The `display_lpbam_start_margin_ms` knob defaults to 20 ms, rounded up
to ThreadX ticks; the margin is rechecked after pixel receipt verification. This
is an admission guard, not a measured bound on physical timer/DMA startup.

A refused start that never ran DMA uses cancellation without a DMA-progress
snapshot. A partial or uncertain start uses the existing abort/reconciliation
barrier. Failure to release ownership latches the existing display fault. A
cancelled late start command cannot start without an active Power barrier and
matching request identity. Clock requests still reclaim retained display ownership
before applying a new profile. Actual STOP2 still requires normal owner quiescence
and the final input check; the Display sleep ACK leaves valid retained playback
running instead of starting it a second time.

This implements the early autonomous-start part of the following-frame plan.
It does **not** yet add a wake-scoped fixed following-frame target or replace the
existing edge fallback/rearm policy with a bounded missed-target policy. In
particular, late-start refusal is not proof that repeated deadline chasing has
been eliminated. Those remain separate work; do not describe this as completion
of the full handoff plan.

Native verification covers every tick offset of a four-frame 250 ms cycle,
intervening-edge mismatch, deadline expiry during receipt checking, tick wrap,
stale identities, send failure, ACK timeout/late command, partial start and abort
failure. These tests execute the production start functions, not the physical
timer or display. Use `__fw0_lpbam_early_start_snapshot.gdb` for live start counters;
these are not frozen TraceX events and do not measure optical cadence or current.
HW6 target observation: the user reported smoother animation without the previous
cadence changes on entering/exiting STOP, and confirmed correct STOP2 return after
joystick release. The live snapshot recorded 9 requests/completions, 8 acknowledged
starts, 1 failure, pending=0 and latest status=0; retained-display failed=0. The
single earlier failure's cause was not preserved, so it is not classified as a
deadline refusal. These observations support the early-start behavioral milestone,
not a measured phase-error or input-latency bound, nor exhaustive validation.

Local verification: FW0 Debug build passed; 26 focused tests passed and 1 was
skipped. Main RAM is 782464 bytes (+40); SRAM4 remains 15480 bytes. The fixed-target
and bounded missed-target policy described above remained outstanding at that
checkpoint. The following section supersedes its late-start refusal/margin policy.

### Fixed following-frame budget and late autonomous start (2026-10-17)

At an actual STOP2 return, after sleep-clock reconciliation and before Runtime
is released, Power records one presentation budget: the next transition plus one
authored period. For a 250 ms cadence this is approximately 250–500 ms from wake,
subject to the 10 ms software clock resolution. It is not moved forward during
preparation. An unchanged wake can retain the existing autonomous playback without
needing a new start. A scene activation change cannot inherit the old budget.
Starts without a matching wake budget use the prepared frame's following edge;
the diagnostic record distinguishes these from wake-scoped targets.

The budget is not a reason to wait awake, skip the intervening frame, or withhold
an input-driven update. Display prepares the queue from the confirmed displayed
frame and its original next-transition deadline. A queued object preparation or
prearmed queue cannot be replaced by the legacy periodic edge-render path.
Preparation checks the committed pixel receipt and retains the existing identity,
ownership and peripheral guards. A deadline crossing alone neither recompiles the
queue nor enters the legacy edge retry path. A valid new request after cancellation
can prepare the same publication again; cancellation is not a deadline retry.

If the original first transition is already overdue at timer configuration, its
compare is zero (first timer count); ARR still specifies a full authored period.
Thus the held frame extends, the successor is transmitted as soon as the prepared
hardware can start, and subsequent transitions remain one full period apart.
There is no catch-up burst, abandoned intermediate transition, overload sleep/freeze
fallback, or new awake-animation fallback. A near-edge register/start delay is
accepted and recorded rather than restarting preparation. The obsolete
`display_lpbam_start_margin_ms` rejection knob is removed.

Only after successful autonomous hardware start does Display advance its private
presentation anchor by the delay. The waiting program's base snapshot and elapsed
time, Runtime variables, authored timers, and RTC sleep accounting are unchanged.
The current autonomous sequence follows this adjusted presentation anchor; a new
authored publication still supplies its own visual program and timing. DMA/start
failures retain the existing abort/reconciliation behavior. Stale cancelled work
cannot authorize a start; a failed current object preparation remains an explicit
display failure, not permission to loop through edge preparation.

`g_ps_lpbam_handoff_probe` records the fixed target, whether it came from the wake,
the planned/actual first-transition anchors, the software start tick, late-start
and target-overrun counts, and their last durations in ThreadX ticks. The selected
descriptor retains the original planned deadline; owner timeline/probe fields
carry the adjusted anchor. A start overrun and a delayed first transition are
different measurements. Neither proves optical completion. CCR=0 starts at the
first timer count, so a zero-tick first interval is not literally zero hardware
time. Register setup and start observations retain software tick granularity.

Use the existing `__fw0_lpbam_early_start_snapshot.gdb` for these read-only fields.
Target snapshots on 2026-10-17 recorded 28, then 38 successful autonomous starts,
3 late starts, and zero fixed-target overruns. The later snapshot showed LPBAM
active/ready, start status 0, and no retained-display failure. These are software
start observations, not optical cadence measurements or exhaustive validation.

The user also observed one burst of repeated current dips/returns after an UP
input with no expected visual change. It could not subsequently be reproduced.
The later read-only snapshot was partway through another sleep attempt; all 163
queued joystick IRQ messages were consumed, none were dropped, and two cumulative
final-input vetoes had no preserved cause. These observations do not establish
the cause of the earlier burst or prove it fixed. The user explicitly deferred
further investigation and instrumentation unless it recurs. Retain this as an
unresolved observation when assessing the checkpoint, not a clean-sleep pass.

Local verification: FW0 Debug builds with RAM 782520 bytes (+56), SRAM4 15480
bytes (unchanged). The focused run passed 36 tests, with one unavailable Studio
fixture skipped. Production-function tests cover all tick offsets in a four-frame
250 ms cycle, preparation crossing multiple edges without recompilation, overdue
first-compare programming, tick wrap, unchanged subsequent periods, presentation
re-anchoring without Runtime-time mutation, fixed wake budget/activation checks,
and DMA/PWM failure without falsely recording a successful start. Existing input,
battery, candidate/publication and sleep-admission regressions also passed.

## Validation Cases

1. first-frame bring-up correctness on LS013B7DH05
2. logical landscape `168 x 144` maps correctly to native portrait `144 x 168`
3. pixel polarity, row order, line address, and byte ordering are verified
4. partial row/region update correctness
5. full-frame fallback correctness
6. no overlapping SPI/GPDMA/LPDMA transfers, and the active SPI DMA handle matches the current awake or autonomous transport
7. `LCD_1HZ` / EXTCOMIN remains correct during static hold
8. the hardwired translator passes SPI and EXTCOMIN correctly in active and STOP contexts
9. no firmware path assumes or emits a `VLT_LCD` GPIO control
10. suspend/resume leaves no stale transfer state
11. installer/flashing static screen can hold with minimal activity
12. LPBAM idle animation experiment is attempted after baseline display validation and before sleep/wake integration closure
13. LPBAM exit cleanly returns ownership to `thDisplay`
14. display fault routes to fatal normal-operation fault path
15. renderer/panel-driver boundary remains clean: `LS013B7DH05.c` stays low-level, and diagnostic/UI composition stays in `display_renderer.c`

Related:

- [[Map_Base_Colour_API112]]: per-map white/black clear behind both visual layers;
  hidden-world menus retain a white clear. No extra framebuffer, asset reads or
  Display ownership change.

- [[Rendering_Index]]
- [[Subsystem_State_Machines]]
- [[HW6_Pin_Ownership_Matrix]]
- [[HW6_DMA_Map]]
- [[HW6_Power_Rails]]
- [[HW6_Revalidation_Matrix]]
- [[Power_and_Sleep_Policy]]
