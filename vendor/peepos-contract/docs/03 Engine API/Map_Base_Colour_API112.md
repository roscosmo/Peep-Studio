# Per-map base colour

API112, 2026-11-04. Each Scene's map binding may specify
`machine_logic.map_scene.base_colour` as `white` or `black`. Omission means white.
This is a content property, not a Platform tuning knob or a third map layer.
Two Scenes sharing map artwork may use different colours.

Studio exposes **Base colour: White / Black** in the map's presentation settings.
Use the existing public `scene.machines.set` operation with the updated map
binding. Normal validation, save/reopen and undo/redo apply. Discovery publishes
the field, enum, default and device qualification state under
`scene_machines.map_scene.base_colour`. No gameplay machine or fill tiles are
needed. Tiled's editor-only background colour is not an implicit override.

Composition clears the existing map framebuffer before drawing the two visual
layers and ordinary objects. Empty cells and transparent pixels reveal the base;
opaque white and black pixels overwrite it normally. The base covers the map
viewport, including uncovered map edges. Pixels outside a smaller viewport remain
white. Layer visibility does not change the base. Hidden-world presentation,
including a full-screen Pause Menu, clears white as before; restoring the world
restores its configured base. Collision, interaction and animation cadence are
unchanged. No extra framebuffer or asset reads are required.

Public export uses TMB1 revision 4 only when a binding is black. Its 84-byte records
retain revision-3 camera data and use the previously reserved word at record
offset 4 for `base_black` (0=white, 1=black). All other values are invalid. A table
may contain white and black bindings and bindings without a camera component.
Older firmware rejects revision 4; it must not silently render black maps white.
All-white output retains the previous revision-2/3 bytes, including when white is
explicitly selected. Firmware defaults revision-1/2/3 bindings to white.

The verified binding supplies the colour to initial preflight, ordinary movement,
restart/room transitions and menu restoration through the same map job. Buffer,
reader and Display borrower lifetimes are unchanged; Platform retains ownership
of presentation and sleep. Native/preview checks, the firmware build and operator
hardware checks have passed for the mixed-colour dungeon reference. This is
reference qualification, not automatic qualification of every edited map.

## Verification, 2026-11-04

Native composition compares exact pixels with an independent PNG reference for
black/white bases, transparency, opaque white, clipping, off-map pixels and small
viewports. Map-job tests cover movement, hidden-world output without extra reads,
and restoration. Public edit/save/reopen/undo/redo, preview, export and invalid
colour rejection are covered. Mixed black/white bindings pass complete package
inspection and actual Cortex-M33 Scene preparation in software. Both Scenes still
use 60,952 of 65,536 bytes; the colour occupies existing binding padding.

The unchanged white canonical egg remains 85,280 bytes with SHA-256
`bb594b74c7000db9984af0c0d4508989ac9a068833acf180ce0b910014e2e660`.
The HW6 Debug firmware builds. Software checks alone do not establish physical
display timing or STOP2.

The operator subsequently confirmed all requested hardware checks passed: room 1
renders black and room 2 white; menu, shell and STOP2 remain correct. The tested
85,008-byte fixture is `build/map_base_colour/map_base_colour.egg`, SHA-256
`cae9796922ba663674ba172f947830b456e2f364d2f13e2d6c7eccfe0bef3c7f`.
It was built through public edits from a copy of the dungeon with exposed base
cells; the canonical white source was not changed. The matching HW6 Debug ELF
SHA-256 is `c368a84d487931eae397cb5bbd69958f43b216a07d534b08e4d9a02f59f65841`.
See [[Authored_Dungeon_Hardware_Acceptance]] for the combined integration record.

Black-map packages still require the updated firmware; installing an egg does
not update firmware. Edited projects require their own admission and hardware
checks. No input/display latency target is established by this functional report.
