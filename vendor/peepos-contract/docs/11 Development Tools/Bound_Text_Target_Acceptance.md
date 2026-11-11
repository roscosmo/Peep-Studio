# Bounded variable text target acceptance

Status: initial fixture accepted on hardware by the user: behavior as described,
no problems observed, returns to STOP2. Scene replacement and effect restoration
remain pending the separate lifecycle fixture below.

This fixture exercises API 84 / machine profile 21 bound text through public
export. It does not replace the canonical pet or introduce new runtime behavior.
The number reads a package variable; the flag reads a Scene variable. The pet
animation remains active independently of both variables.

Generate with `python tools/authoring/build_bound_text_fixture.py` from PeepOS.
Output: `build/bound_text/bound_text.egg` (1760 bytes).
SHA-256: `0ec94ae7f9608ef5e738cdc9f61df01569e0d3f9fe79a052bbf02f03b9c818a4`.

## Device sequence

1. Flash the current FW0 Debug build, then install this new egg through the
   established installer. Launch **Bound Text**, not the canonical pet.
2. Initially expect `N=9 FLAG=1` and an animated pet.
3. Press A once: `N=10 FLAG=1`. Press B once: `N=9 FLAG=1`.
   No old digit should remain when the number shortens.
4. Press B ten more times, releasing between presses: `N=-1 FLAG=1`.
   Press A once: `N=0 FLAG=1`; the minus sign must disappear.
5. Press R once: `N=0 FLAG=0`; press R again: `N=0 FLAG=1`.
6. Enter the shell and Resume the package: expect `N=0 FLAG=1` with animation.
7. Press L: `N=9 FLAG=1`. Press L again: values stay unchanged.
8. Leave controls alone. Verify normal low-current STOP2 with animation, then
   press A and verify `N=10 FLAG=1` and subsequent return to STOP2.

Do not enable low-power debug to measure current. No debugger capture is required
for a passing test. Report the exact step and visible result if anything fails.

The host test repeats steps 2–7 using preview suspend/resume and validates public
export parsing and deterministic output. Preview suspend/resume is not proof of
physical shell Resume, DMA completion, or STOP2. This first target fixture also
does not validate bound text across Scene replacement or one-shot effects.

## Guided lifecycle fixture

Generate with `python tools/authoring/build_bound_text_lifecycle_fixture.py`.
Install `build/text_guided/text_guided.egg` and launch **Text Guided**.
This supersedes the manual Text Lifecycle fixture; do not use its old sequence.
The firmware, canonical pet and accepted initial Bound Text fixture are unchanged.

Press A only when the screen prompts for it. Wait when asked. No numbers or
button sequence need to be remembered. The fixture handles Scene replacement,
effect timing and value checks, ending with CHECKS PASS or a named failure.
At CHECKS PASS, observe text/pet appearance and confirm low-current STOP2.
Report the displayed message if it fails or remains stuck at a wait screen.

The authored checks cover initial values, package value retention, fresh local
flags in both Scenes, effect completion value, a missing-completion watchdog,
and a quiet interval after leaving an active effect. Unexpected effect completion
in the destination is a cancellation failure. Inputs while waiting cannot skip
checks. The live value text remains visible throughout and changes height between
Scenes; software checks cannot establish that the visible digits are correct.

PASS means the authored variable/event checks passed, not proof of pixels, DMA
completion, physical shell Resume or low-current STOP2. No new firmware behavior
is introduced. Host tests validate deterministic public export, the guided path,
preview suspend/resume, and deliberate wrong-value/missing-completion failures.
Guided hardware acceptance: the user reported "checks pass, looks and stop2
pass" for the 7476-byte `text_guided.egg`, SHA-256
`b7410a172760b973b50f169df9da14b146304a7e0bd317e29e72d8664c6095f4`.
This records the guided checks, visible behavior and return to STOP2. It is not
exhaustive qualification of every text layout, effect or package configuration.
