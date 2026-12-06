# Standalone action staging — 25 November 2026

Implemented and automated-tested. Author acceptance remains pending.

Choose Action, click blank Logic workspace, and configure the existing action inspector before choosing a transition. Placement inside a machine or expanded flowchart is also staging: overlap does not publish executable source or claim a writer. Explicit Save preserves the action configuration and position in Studio metadata. There is no autosave.

Drag the existing action diamond onto an actual transition or expanded flow path. The insertion preview shows the execution position before release. Attachment composes the existing public commands and claims the actual owner only then. Target-scoped discovery checks the destination context. Unsupported context or a failed edit preserves the draft and configuration. No parking response, fake caller, placeholder destination or generated machine is submitted.

Actions can move directly between transitions or return to blank workspace. Detachment rejoins the old execution path and preserves settings. A single action node can likewise leave an expanded flow, retaining its resolved object/variable targets and callable context. Escape, pointer cancellation and focus loss cancel a drag without changing history or the saved position. Delete, undo/redo and explicit Save/reopen cover both staged and attached actions. The inspector contains configuration, not position/ownership controls.

General registry-admitted actions reuse the callable value fields as an inspector adapter; that adapter is never submitted as gameplay source. Original transition actions retain their existing fields. Attached general actions use the same value fields and public writer operations. The context remains authoritative: this increment does not claim every action kind in every response/behaviour/callable context has been exercised.

## Flow ownership and stranded-action correction — 6 December 2026

Flow-created drafts now carry an explicit editor-only flowId. Moving a Flow
translates configured and unconfigured drafts with it, with live drag feedback
and one layout history entry. Moving a machine carries both once. Resizing from
the Flow's top/left edge also carries drafts with the changed origin.

An action's drawing scale follows its current placement: 40% inside a Flow,
normal State-action size in the outer workspace. Dragging between them preserves
the action centre and configuration; cancelling restores its starting position
and size. Insertion-ring scale follows the destination, not the action's origin.
GUI machine/layer ownership is retained on detachment and inherited from a new
Flow where available. These are authoring metadata, never runtime ownership.

Unconfigured, unknown and unavailable kinds keep the Delete action button. A
staged action's delete callback removes its metadata directly, without requiring
executable configuration or a valid runtime response. The earlier missing button
for kind unconfigured was an inspector regression and is corrected.

Legacy marker-only drafts contained by an existing Flow can recover its layout
parent on the next deliberate move. Already stranded drafts outside all Flows
render at normal State size and remain deletable; opening a project never invents
a parent, moves source or creates history. Save/reopen retains explicit ownership.

Qualification: tests/run-browser-condition-tests.cjs passes 101 checks, including
legacy recovery, centre-preserving size changes, Flow/machine translation and
metadata validation. tests/run-browser-staged-flow-actions-ui.cjs reproduces the
reported sequence in a fresh built-app project with five workflow checks: live
zoomed-out Flow movement, in/out sizing, cancellation, deletion/history and
Save/archive reopen. Counters remain unchanged for semantic/build/reset/thumbnail
requests during draft layout work. npm run browser:build passes.

Save current work, then refresh Studio to load the correction. Existing stranded
actions can then be selected and deleted without configuring them first.

## Evidence

- `npm run test:browser:staged-actions`: 11 actual GUI checks from New, with artwork and transitions created through the UI. Placement/configuration, insertion preview and cancellation, deletion/history, transition attachment and ordering, drag off, direct transfer, expanded-flow attachment/detachment, blank-flow placement, Save/fresh reopen and actual framebuffer results pass. Set X=20 followed by Move X=3 renders at X=23; transfer to B renders X=20 after A, then X=23 after B. Reports and inspected screenshots are in `dist-test/browser/staged-actions/`.
- `npm run test:browser` passes: 159 core model tests (including five action staging tests), the separate Scene/diagnostics/target/inspector checks and all packaged-worker regressions. Action tests include insertion order and a general variable action's real writer claim. Full log: `dist-test/browser/staged-actions-regression.log`.
- `npm run browser:build` passes with the pinned API157 bundle verified offline.
- The 25-check public-worker workspace suite includes configured variable assignment, actual runtime observation through a following callable condition and target package Build. Run separately with `npm run test:browser:logic-workspace-worker`.
- GUI counters assert zero semantic, Build, preview-reset or thumbnail requests during standalone placement/configuration, including placement inside an expanded flow. This is request-count evidence, not a long-session memory or frame-rate qualification.

Newly authored internal action nodes contain one action. Loaded legacy nodes containing several actions retain their source and refuse whole-node staging with a specific explanation; separating that composite is not part of this increment. Physical tablet/touch, hardware and long-session qualification remain pending. The existing API157 deleted-Scene export issue is unchanged.

Save/download current work before refreshing Studio. No backend restart or API update is needed.
