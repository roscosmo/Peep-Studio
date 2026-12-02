# Studio API161: current canonical virtual pet

API161 makes the current virtual pet a direct public-authoring example rather
than a conversion of the historical project.

## Sources and roles

- `examples/authoring/canonical_pet.peepproj` is the current reference.
- `tools/authoring/author_canonical_pet.py` recreates it from an empty project
  using public authoring operations and assets only.
- `examples/authoring/virtual_pet.peepproj` remains an unchanged legacy
  regression and historical hardware reference.

Studio should not import hidden legacy routes or run a conversion when
authoring the current pet. It should expose the ordinary machine, response,
timer, visual, audio and bounded-presentation operations reported by discovery.

## Installed package contract

An ordinary non-map `terminal_order_v1` Scene can now build with its response
program intact. The package uses:

- MGS1 version 2 for logic, presentation and response sections;
- RSB1 for response association;
- RSP1 revision 14 for diagram-order actions, decisions and compact terminal
  State destinations.

The installed executor preserves response order, queued-recipient settlement,
terminal State commit and whole-root rollback. Unsupported typed, target,
group, map-movement and projectile operands remain rejected by the plain
non-map path rather than being approximated.

## Discovery

Studio should read:

- `service.hello.scene_machines.event_responses.non_map_terminal_package`;
- `service.hello.target_authoring.reference_projects.current_canonical_pet`;
- `service.hello.package_export.machine_profile`.

The current pet is author/save, strict-preview and build supported. Native
installed-runtime qualification and packaged-browser qualification are release
requirements. A 2026-11-28 HW6 smoke run confirmed that the public generated
egg installs, launches and renders the corrected full-width Status screen with
visible foreground content. Overall physical qualification remains `pending`
until the long-duration hunger, hygiene and care timer cadence is observed on
target rather than inferred from native tests.

## Qualification boundary

The public recipe is checked against the committed source byte-for-byte. Tests
cover preview input, audio output, State changes, public package build and
native installed response dispatch. The API161 browser qualifier imports the
committed project archive, applies and undoes a public edit, saves/reopens it,
runs the feed response and compares browser-built egg bytes with native output.

This qualification does not claim optical appearance, timer cadence, STOP2 or
physical input behavior on HW6 beyond the dated smoke result above.
