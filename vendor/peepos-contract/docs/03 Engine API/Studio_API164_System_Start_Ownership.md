# API164 System START Ownership

API164 reserves the physical START button to PeepOS. It is a system lifecycle
control, not an authorable game input.

## Runtime behavior

- A release-qualified short START while a package is active requests the
  existing retained shell handoff.
- A short START at the resumable shell root requests the existing Runtime
  resume handoff.
- The package Scene, State, variables, timers, animations and owned media use
  the existing suspend/resume policy; START does not create an authored event.
- While package interaction is `INACTIVE`, START retains its Platform-owned
  focus-restoration behavior and still does not create a package event.
- The existing system-menu hold threshold remains a fallback entry gesture.
- Installer, flashing, shutdown and other operation locks continue to reject or
  defer resume through the existing admission path.

`thInput` classifies the physical gesture, `thUI` selects enter or resume, and
`thRuntime` owns bounded suspension/resumption. The implementation does not add
a second shell lifecycle path.

Short START is firmware policy for every successfully launched compatible egg,
including eggs built before API164. It does not require rebuilding their source.
After a firmware storage/validation compatibility change, reinstall the existing
source egg when `REINSTALL REQUIRED` is displayed; this is separate from START
ownership. On 2026-11-29 the user confirmed short START works with an older egg
after reinstalling it. The subsequent revision-26 firmware test confirmed the
reinstall-required message, successful reinstall and launch, short START, shell
resume and return to STOP2.

## Public authoring contract

`service.hello.state_scene_presentation.logical_inputs` no longer contains
`BUTTON_START`. Discovery publishes the reserved source under
`system_reserved_inputs.BUTTON_START` with:

- `owner: "PeepOS"`
- `firmware_owned: true`, `requires_newly_authored_package: false`
- `package_events: []`
- `legacy_wire_id: 5`
- `diagnostic_code: "INPUT_SOURCE_SYSTEM_RESERVED"`

Public commands that try to create or update a binding to `BUTTON_START` fail
atomically with `INPUT_SOURCE_SYSTEM_RESERVED`.

Existing source containing a START binding is compatibility material:

- it loads, saves and reopens without silent deletion or remapping;
- its original authored identity is preserved;
- strict preview and package build are blocked;
- readiness reports `INPUT_SOURCE_SYSTEM_RESERVED` at the exact
  `scenes[...].input_actions[...].logical_source` path.

Wire identity 5 remains decodable so old source and package diagnostics are not
misinterpreted. Firmware no longer publishes that identity to active package
input.

## `exit_to_shell`

The legacy authored `exit_to_shell` action remains readable for compatibility,
but discovery marks it `deprecated_for_pause`. A pausing Menu component is the
authoring mechanism for an in-game pause screen. Installed machine export still
does not claim support for an authored shell action adapter.

Discovery also publishes `offer_for_new_authoring: false`,
`hardware_shell_control: "BUTTON_START"`, `requires_authored_shell_action: false`
and `preview_shell_simulation_required: false`. Studio should hide this legacy
action from new-action choices, preserve existing authored uses with their
readiness diagnostics, and offer pausing Menus for game UI. OS shell entry needs
no generated action or START handler. Browser debugging uses its own Pause All
and Pause Next controls; a simulated OS shell is not required.

## Qualification

Host qualification covers:

1. short START selecting shell enter on an active Runtime page;
2. short START selecting Runtime resume at a resumable shell root;
3. no action at an eggless/non-resumable shell root;
4. inactive package focus restoration remaining system-owned;
5. public command rejection, exact readiness diagnostics, Save/reopen and strict
   Run/build refusal for legacy START source;
6. actual browser-worker discovery and compatibility behavior.

HW6 hardware qualification on 2026-11-29 confirmed that short START enters the
shell, freezes an armed Prefab timer for the full shell residency, and resumes
the package with the timer continuing on exit. The retained shell lifecycle's
animation continuation and return-to-STOP2 behavior were already qualified by
the same trap fixture; API164 changes only how that lifecycle is requested.

Local requalification after the receipt-policy correction passed on 2026-11-29:
API164 browser worker START discovery, atomic rejection of authored START,
legacy source Save/reopen and readiness, repair undo/redo and native/browser egg
equality. Target-authoring and timer-debug worker qualification also passed.
Candidate archive SHA-256:
`24ec7e9bb7fc22e28a9426e08a5ec7662fcdaeb15f5d90f1ff1fd29a05fd187f`.
This is an uncommitted qualification candidate, not a remotely published release.
