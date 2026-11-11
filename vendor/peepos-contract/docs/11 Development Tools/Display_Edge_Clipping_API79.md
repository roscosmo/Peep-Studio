# Display Edge Clipping — API 79

Status: implemented and target accepted; host/native verification, visual checks
and reported STOP2 behavior are recorded below.

## Semantics and compatibility

- Scene objects retain the complete sprite pixels, mask, dimensions and source
  stride. Neither the asset nor its live geometry is cropped at the screen edge.
- The framebuffer stays 168x144. Only the intersection with the viewport and
  current damage region is rasterized. There is no offscreen framebuffer padding.
- Absolute X/Y are signed-16 top-left coordinates, positive right/down. Relative
  `dx` is right and `dy` is up. Existing signed-32 action operands use widened
  arithmetic and saturate to [-32768,32767] after each action. Defaults and state
  overrides outside that range are rejected, not silently adjusted.
- Positions outside the display are valid. Existing dimension limits remain
  1..168 by 1..144, with unchanged frame/mask/text-layout validation.
- Movement damages clipped old and new coverage. Overlapping objects are
  restored in normal layer/Z order; unrelated retained pixels are left alone.
- Fully offscreen looping visuals retain phase but do not add a presentation
  deadline or autonomous cycle steps. Logical timers and one-shot completion
  semantics are unchanged. Effect displacement is applied before pixel clipping.
- Runtime text and primitives share viewport clipping. Legacy bring-up text and
  special focus records retain their old in-canvas restrictions.
- Peripheral ownership, DMA payload lifetimes, STOP2 policy, clocks and storage
  access rules are unchanged. LPBAM admission still checks actual packed pixels.

Discovery: `scene_object_authoring.object_clipping`,
`package_export.v2_profile.object_clipping` and the machine export profile's
`object_clipping` describe the same capability. Service API is 79, V2 export
profile revision 9, machine export profile revision 17, render-model API 6 and
waiting-visual API 4. Capability status is `available` following target acceptance.

No new package fields or alternate asset encoding were introduced. Use matching
updated FW0 firmware. Existing eggs do not encode a minimum renderer revision:
old firmware can reject offscreen source placement or clamp movement differently.
Do not assume a successful install on older firmware proves this capability.
Content that intentionally relied on the old screen-edge action clamp needs
explicit authored bounds behavior; it is not preserved as an implicit exception.

Studio may expose signed placement and a clipped preview using this shared
backend. Do not crop stored assets or invent firmware-side collision/bounds rules.
The canonical pet and its working selection remain separate from this test egg.

## Verification

Native tests exercise production drawing and decoding, full/cached/frame-view
pixel parity, dirty restoration, masked and opaque non-byte-aligned sprites,
signed extremes, every edge/corner, inversion, displaced effects, text/primitive
preview parity, offscreen animation phase and exact LPBAM packer parity.
Sprite/effect/clear-region tests check surrounding buffer canaries.

2026-10-12 local result: 152 source/service/decoder/raster/animation/effect tests
and 18 display-preparation/dirty-row/STOP2 tests passed. The offscreen-loop test
also verifies Display accepts a completed held frame without an LPBAM deadline.
Several older native harnesses were linked against the existing machine-loader
sources and supplied the current reference-source field so these checks run
against present production functions, not obsolete stubs.

FW0 Debug links with 781848 bytes main RAM and 15480 bytes SRAM4: unchanged
allocation. Host results and target acceptance must not be interpreted as
optical completion timestamps or low-power current measurements.

Final Debug ELF SHA-256:
`ec3ff776545e3f3313f6e03a486884a8de345fc44fb3f67189b666326e6d84a3`.
ROM: 833304 bytes. `git diff --check` passed; no tracked FW0 `.vscode` files.
Canonical pet remains unchanged at SHA-256
`899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d`.

## Hardware acceptance — separate Edge Clipping egg

2026-10-12 target visual result: the user reports that the fixture works as
expected, with no issues at the display edges or when moving the sprite offscreen.
The user also confirms return to STOP2 with the sprite fully offscreen. The
canonical pet worked on this same firmware before installing the clipping egg;
it was not reinstalled afterward. These reports complete the scoped target
acceptance. No numerical current measurement or optical timing result is claimed.

Build reproducibly from the repository root:

```powershell
python tools/authoring/build_edge_clipping_fixture.py
```

Output: `build/edge_clipping/edge_clipping.egg`, plus a reopenable source project.
The generator reuses the established full 32x32 two-frame masked test pet asset.
It does not replace the canonical pet or embed a new firmware egg.
Fixture size: 1928 bytes; SHA-256:
`5c765aed08ee572b6fc19e85f4c4997a4ef490b7755e191e43d68056adb413a0`.

1. Flash the updated FW0 Debug build. Install and launch **Edge Clipping** using
   the existing egg installation workflow, outside the shell.
2. The pet begins centered. It should animate normally and return to normal
   low-current STOP2 operation.
3. Press **L**: the pet moves partly beyond the top-left corner. Press **R**:
   it moves partly beyond the bottom-right. Only the visible portion is drawn;
   no wrapped pixels, garbage or old sprite remnants should appear.
4. Use joystick presses to move eight pixels at a time across any edge and back.
   Up means visually up. Sprite shape/mask and underlying border/text must restore
   correctly as the pet crosses them. Animation must continue without restarting.
5. Press **B**: the entire pet moves just beyond the left edge. Wait, then press
   RIGHT to bring it back in eight-pixel steps, or **A** to center it. The full
   sprite must return. The still-visible border/text should be stable and STOP2
   should remain available while the animated sprite is fully offscreen.
6. Return to the canonical pet and check its existing animation, controls and
   sleep behavior for regressions.

No GDB script or timed pause is required. Observe current with the debugger
detached and physically removed as established; attached/debug-low-power current
is not comparable. Record visual results and sleep behavior separately.
