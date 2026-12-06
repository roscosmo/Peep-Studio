# Peep Studio Agent Rules

## Model routing and delegation

Apply [STUDIO_AGENT_ROUTING.md](STUDIO_AGENT_ROUTING.md) automatically. The author
requests delegation without repeated model-selection prompts: Astra owns critical
authoring/runtime/persistence decisions; Sol handles bounded routine UI work;
Luna gathers facts and runs assigned checks. Classify the change briefly, not the
whole file. Delegate before doing the worker's full investigation; avoid repeating
its checks. Trivial direct operations need no worker. Use `.codex/agents/` profiles,
or their explicit model/effort and instructions when tools cannot select a named
profile. No agent may weaken the boundary below. Follow the routing document for
assignments, stable test snapshots, proportionate review and continuity.

Explicit user commit/push requests supersede historical blanket Git prohibitions;
ordinary implementation does not imply Git mutation permission.

## HARD BOUNDARY: STUDIO DEVELOPMENT; CODEX DIRECTORY ALLOWED

Studio development work stays inside `C:\Peepshow\Peep Studio`.
The author explicitly also permits use of `C:\Users\Rosco\.codex` for
Codex attachments, pasted text, skills, session support and supporting files.
Read user-supplied attachments there directly, including text automatically
converted into files by the Codex app. Do not ask the author to paste again,
relocate these files or reconfirm this standing permission. This exception
supersedes older repository-only wording for the Codex directory.

Outside these two directories, do not read, create, edit, delete, patch, or run
development work against files. This includes PeepOS, firmware, sibling repositories,
external project copies, and temporary directories. Running a command from
Studio does not authorize it to operate outside Studio; check its targets and
side effects, including test helpers and scripts.

An instruction to fix Studio, proceed, or complete a workflow NEVER authorizes
work in another repository. Tool access and filesystem approval are not user
authorization to cross this boundary. Do not escalate permissions or use another
tool, script, or agent to bypass it.

Studio may consume its existing public backend API; this is not permission to
inspect or change backend source. If a fix requires work outside Studio, STOP
that part and explain the specific dependency. Leave external implementation
to its owner. Only a direct, explicit change to this boundary by the user can
authorize otherwise.

Read [NEW_AGENT_ALIGNMENT.md](NEW_AGENT_ALIGNMENT.md) before planning or changing
Studio. It records agreed editor ownership, visual semantics and working rules.
For a new browser planning pass, read [BROWSER_RESTART_HANDOFF.md](BROWSER_RESTART_HANDOFF.md)
and [BROWSER_VISUAL_SYSTEM.md](BROWSER_VISUAL_SYSTEM.md) before adding graph controls.

For PeepOS contracts, start at
[vendor/peepos-contract/contracts/README.md](vendor/peepos-contract/contracts/README.md).
Use this pinned, offline snapshot instead of inspecting the local OS checkout.
Only the explicit Studio sync tool may refresh it from the remote at a supplied
full commit SHA. Never hand-edit vendored files. See
[PEEPOS_CONTRACT_SYNC.md](PEEPOS_CONTRACT_SYNC.md) for updating and verification.
The snapshot is reference material, not a browser backend distribution. Check
fresh service discovery against it; authoring/save, preview, device export and
hardware qualification are separate. Historical handoffs and plans grant no
capabilities.

The new browser application lives in `browser/`. Start at
[BROWSER_STUDIO.md](BROWSER_STUDIO.md) for its deliberately limited first slice,
runtime pin, tests and launch commands. It has its own Vite configuration and uses
only the bundled browser worker. Do not carry desktop filesystem/local-PeepOS
dependencies into it. Browser Save is explicit; do not add autosave or implicit
connections. Backend headless tests do not prove Studio's mouse/touch usability.

Incomplete/non-executable work is normal authoring state: preserve and save it.
Never invent wiring, Entry selections or execution order to satisfy validation.
Report unfinished work at build/export; never silently omit it or export stale logic.

Peep Studio is a client of the PeepOS firmware repository.

The emulator and debugger are Studio-owned authoring abstractions above PeepOS.
They run the same authored program, but Studio must adapt execution traces,
stepping, lookahead and visual feedback to make that program understandable.
Editor-only junctions are never runtime operations or debugger step points.
Do not treat an OS checkpoint or trace format as a limit on Studio presentation.

- PeepOS is authoritative for egg format, package schema, target capabilities,
  executable authoring semantics, and the runtime contract.
- Studio owns editor interaction and presentation. Diagram positions, connection
  bends and visual detail levels are editor metadata, not hardware capabilities.
  A missing persistence hook is not a hardware restriction; see the alignment
  document before proposing backend work for editor-only features.
- Studio must not introduce a runtime or package capability that PeepOS does not
  already expose. This does not restrict Studio-only editing interactions.
- Studio may provide abstractions or convenience tools that compose existing
  PeepOS capabilities. For example, one UI tool may author an oval by
  combining existing circle and line primitives when that remains within the
  published contract.
- When a new runtime or package capability is required, report the confirmed
  dependency to the user. The PeepOS owner implements it; this agent must not
  work in PeepOS. Add Studio support only after the public capability exists.
- Do not bypass capability validation, hardcode unsupported package fields, or
  make the GUI the source of runtime semantics.

The shared firmware repository is selected with `PEEPSHOW_FIRMWARE_ROOT`.
When the two repositories are sibling directories, Studio defaults to the
nearby `PeepOS` directory.
