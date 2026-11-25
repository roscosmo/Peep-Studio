# Logic workspace staging — 25 November 2026

This increment implements the author's distinction between a workspace experiment and machine logic. It uses the pinned API157 worker and public authoring operations. It changes no backend, vendored contract, desktop code or user project.

## Authoring behavior

Place States, embedded flowcharts and Go to Scene nodes on the background or inside a machine rectangle. Placement and rectangle overlap do not establish membership. Name/configure them in their existing inspectors and wire detached pieces together. The hierarchy lists detached material under Staged. Its configuration and wires travel in the Studio archive sidecar through explicit Save and reopen.

Connecting a State group to a machine's Start or an attached State response attaches the connected material. Structural connections determine membership; runtime branch results do not. A detached cycle remains staged. A second live machine connection keeps the group attached after the first is removed. Removing its last machine connection stages the group again, preserving internal routes, actions, flow definitions and Scene destination configuration. Different machine roots cannot be silently merged. A shared Scene exit is Scene-owned; multiple callers do not invent one owning machine or merge their States.

New Scene retains its expressly approved connected starter machine and Start State. Independent assets, objects and reusable definitions retain their own authoring lifecycle. Existing disconnected source is preserved when loading/editing an older project. Any State responses and already unresolved source references are not silently moved into staging. Standalone actions now follow the same staging model; see [STAGED_ACTIONS.md](STAGED_ACTIONS.md). This does not claim a standalone condition tool or unrestricted cross-context authoring. Reusable behavior/typed callable admission remains target-scoped.

Machine bounds include uniquely attached outside nodes and their rendered local paths. Moving the machine carries connected content, leaving overlapping staged material stationary. Existing State, flow, socket and connector components are reused. No boundary inspector controls, additional node styling or implicit Start wiring were introduced.

## Public source and history

`logicWorkspace.ts` overlays detached editor records for authoring and plans the actual public transaction. Attached State identity is retained. Routes get the real machine identity and input bindings only when attached. Last-link detachment removes their executable State/route/flow copies with the supported public operations; independent content is preserved. Public State deletion remains separate and retains the backend's unresolved-reference lifecycle policy.

`logicWorkspaceBindings.ts` composes the existing action binding operations when a staged route gains a real owner. Staged configuration does not author a dummy writer. Writer conflicts fail before publishing the attachment; the existing binding is preserved. Independent declarations and existing machine permissions are not indiscriminately deleted as cleanup.

Go to Scene destination configuration can remain entirely local. Attachment creates the public exit, then binds PeepOS's returned identity. Previously attached branch/action records are retained while staged and remapped to the returned exit on reattachment. Public exit IDs may be allocated again; Studio maps names, positions, ports, wires and selection instead of assuming an installed runtime identity. A multi-request attachment is one Studio history step. A failed intermediate request rolls back its successful preceding steps before publishing editor state. Public revision checks remain enabled.

Strict Run and Build inspect public executable source, while detached experiments remain saved separately. Attached supported-but-incomplete source still produces real readiness diagnostics; no successful no-op, invented destination, replacement State or relay is generated. If Start was disconnected and its State is now staged, the repair points back to connecting that staged State rather than telling the author to create a duplicate.

## Verification

Implemented and automated-tested; author verification remains pending.

- `npm run test:browser:logic-workspace`: ten actual fresh-project GUI checks. Place/name a State and flowchart, configure Go to Scene, wire the detached chain, Save/reopen, delete/history, attach, check frame containment, undo/redo, execute, remove one then both machine links, reopen, reattach and execute again. Create/paint/attach an objectless map in the same GUI session; Run, Build and fresh reopen succeed with spare State/Go to Scene drafts excluded from public source. Placing/configuring drafts inside the machine and moving it preserve running preview, with zero semantic, Build, reset or thumbnail requests. Captures/report: `dist-test/browser/logic-workspace/`.
- `npm run test:browser:logic-workspace-worker`: 25 public-worker checks, including detached cycles, atomic State-group attachment, actual input execution, public undo/redo, detachment, target Build, fresh-worker archive reopen, failed-transaction preservation, staged flow/action/Scene-exit reattachment, and an actual movement action whose writer is claimed only at attachment.
- Eight staged-graph model tests join the aggregate browser suite. They cover loaded disconnected source, competing machine roots, detached cycles, unreachable return placeholders, embedded flow staging, shared Scene-exit ownership, invalid sidecar identities, Any State, unresolved compatibility routes and simultaneous detached Scene endings.
- The existing 22-check Scene authoring GUI journey and 11-check Scene deletion GUI journey pass with connect-time publication. Their old placement-based carry/publication assertions were updated to the author's new model; navigation, diagnostics, source inspection, fractional zoom, deletion, history, Run, Build and reopen checks remain.

The aggregate worker harness now admits 240 seconds for its accumulated suites, replacing the 120-second aggregate timeout that expired after the newly added tests. This is a test-runner budget, not a runtime request timeout or a performance qualification. Individual workflows still assert actual request behavior.

No tablet, physical hardware, long-session memory or general frame-rate qualification is claimed here. The API157 deleted-Scene export retention issue remains separately documented in OS_REQUESTS.md. Broad palette parity and every older inspector's draft-first behavior remain work for their own slices.

Refresh Studio to load this frontend change. No backend restart or API update is required. Explicit Save is still required before refreshing existing unsaved work.
