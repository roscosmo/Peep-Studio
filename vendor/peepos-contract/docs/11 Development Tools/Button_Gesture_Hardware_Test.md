# Short and long button hardware qualification

Status: hardware accepted by the user on 2026-12-01. The visible A/B/L/R
short/long fixture worked as expected; the one-second threshold is retained.
This is user acceptance, not a precision measurement of threshold timing.
Contract: [[Button_Gesture_Lifecycle_Contract]]. Canonical dungeon unchanged.

Built firmware: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`
SHA256: `99b84b980a853c19e0e5cb8fa7f607fde78dc972bf04becb4a6183020d2fe313`.

Public-authored egg: `build/button-gestures-hardware-ready/buttons.egg`
SHA256: `84e84c5cf5182f4fadc7dd6d247d1d16607a3e6bec68ea89017bae31708ab252`.
Source project and ZIP are alongside it as `buttons.peepproj` and
`buttons.peepproj.zip`. Recipe: `tools/authoring/author_button_gestures.py`.

The screen has one row per A/B/L/R, with S (short) and L (long) counters.
Use the buttons normally: a tap increments only S when released; a one-second
hold increments L while still held. Holding longer must not increment L again,
and releasing that hold must not increment S. Each button changes only its own
row. No exact pixel positions or debugger timing measurements are needed.

START opens/resumes the shell. Hold a gameplay button across that handoff:
release must not create an extra short action on resume. A fresh tap afterward
must work normally. Confirm STOP2 returns after release and the display settles.
Counters reset on restart. The fixture does not bind Repeat; its timing remains
covered by native regression tests, not this visible short/long acceptance.

Build limits were not increased. Static RAM has only 16 bytes of link headroom;
this is distinct from the Runtime stack check, which retains 2288 bytes of
headroom on its measured worst path including reserve. The feature adds one
four-byte pending mask and reuses existing button timing storage. Broader static
RAM reduction remains necessary before adding further retained allocations.

Local worker evidence: `build/browser-api166-buttons-acceptance.api166.json`.
This is an uncommitted qualification candidate, not a published release.
