# Per-machine Logic layers — 5 December 2026

Status: implemented. The ownership correction below supersedes earlier Staged logic proposals.

## Interaction proposal

- Replace Scene layer tabs with All machines and the Scene's named machines.
- All machines displays each machine using its own remembered layer. Selecting
  a named machine focuses its content; returning to All preserves all layer choices.
- Multi-layer machine buttons disclose a fitted selection box immediately below.
  Single-layer machines have no redundant chooser. Keep shared toolbar sizes.
- Machine bounds show current layer plus layer count, with a subtle stacked edge
  when there is more than one layer. Clicking the indicator opens the same chooser
  without leaving the overview. Keep State positions stable when switching layers.
- Add, rename, reorder and remove layers are scoped to the owning machine.
  First-layer creation must remain available through machine properties even
  when there is no chooser. Removal moves contents to that machine's Main layer,
  explicitly explaining that effect; it does not delete authored logic.
- Keep the top controls fitted and floating. The chooser is transient, not a
  permanent extra toolbar row. Overflow must use disclosure without shrinking art.

## Semantics and migration

Current logicLayers.ts stores layers per Scene. App holds one active layer per
Scene; LogicCanvas filters routes, controls, placements and unused machines.
This requires coordinated ownership/filtering changes, not just replacement tabs.

Proposed ownership is Scene → machine → layers. States and machine positions
remain shared within their machine; triggers/routes and placed logic have local
layer membership. Same-named layers in different machines are independent.
Layers remain editor metadata and never execution order or runtime enablement.

Migration must derive ownership from actual machine/State membership, copy each
used legacy layer into the appropriate machines, and retain names and assignments.
Audit multi-owner routes/shared flowchart callers separately: one source definition
must not be duplicated or rewritten just to give callers independent presentation.
Unowned staged actions/flowcharts and empty legacy layers need a preserved Scene
staging area until assigned; do not invent machine ownership or discard them.
This staging treatment remains a design decision for review.

## Implementation sequence after review

1. Inventory ownership edge cases and fixture examples; finalize staging behavior.
2. Add validated versioned editor metadata and lossless legacy conversion.
3. Replace global active layer with per-machine view state and machine focus.
4. Update canvas filters, box indicators, layer editing and assignment UI together.
5. Adapt Follow execution to reveal only the executing machine's layer; manual
   browsing does not alter runtime state. Resolve hidden-machine reveal behavior.
6. Verify multi-machine isolation, single-layer simplicity, shared/staged content,
   deletion/duplication, Undo/Redo, explicit archive roundtrip, debug navigation,
   narrow layouts and pointer/keyboard operation. Preserve emulator execution.

Specimen demonstrates All machines, focused machines, independent layer selection
and machine-box indicators. It uses illustrative graph content, not a live project.

## Implementation record

- Machine catalogs are stored in logicLayers[scene].machineLayers, with stable
  IDs backed by the existing Scene layer registry. Names and ordering are local
  to each machine. This preserves existing route IDs and legacy data without
  runtime writes. Legacy catalogs are derived from owned routes and State input
  membership, then materialized together on the first machine-layer edit.
- Empty legacy layers and unassigned content remain available under Staged logic.
  Its selector is browse-only; machine layer editing cannot remove legacy staging.
  Newly placed unfinished actions/flowcharts record editor-only placementMachines
  ownership, so they remain visible in their selected machine context.
- All machines keeps every machine visible, including machines with no routes on
  the chosen layer. Each keeps its own layer choice. Shared flows remain visible
  when any visible caller needs them. States and positions are shared across layers.
- Multi-layer bounds have a stacked edge and clickable current-layer/count badge.
  The chooser stays attached to the matching machine in the top strip.
- Add is available after selecting even a single-layer machine. Local layer
  settings provide rename, earlier ordering and removal to Main. Mixed-machine
  trigger selection offers only layers common to all selected owners.
- Narrow spaces and long machine lists use a compact machine selector, keeping
  the palette clear without shrinking controls. Follow execution reveals All
  machines and updates the executing machine's choice only.
- tests/browser-machine-layers.cjs exercises ownership projection, isolated
  rename/removal, staging, cross-machine rejection, metadata/archive roundtrip,
  actual workspace controls, machine badge, All machines, Undo/Redo and layout.
  Screenshots are under dist-test/machine-layers. Production build passes.

Viewport correction: All machines, each individual machine, and Staged logic
have separate remembered pan/zoom. First opening a machine frames its bounds;
switching layers within it keeps its view. Switching back restores its previous
view without relocating authored nodes. Mounted tests cover first framing and
independent zoom restoration.

## Ownership correction — 5 December 2026

Remove the separate Staged logic view. Incomplete describes completion, not
location. New actions, standalone flowcharts and Go to Scene drafts require an
explicit machine and its chosen layer. State placement assigns that machine
without inventing an Entry connection. Placement inside a machine box uses that
machine; All machines without an owner asks the author to choose.

Detached actions retain the selected source context. Ambiguous shared-flow
detachment requires choosing a machine. No arbitrary first-machine fallback.
Ownership is editor metadata, including unfinished State ownership. Runtime
State membership is published only through the existing structural wiring path.

Legacy unassigned content remains visible in All machines, under Needs a machine
in the hierarchy until assigned. Actions and standalone flowcharts expose
Machine/Layer controls; unowned States expose Machine. Assigned unfinished
actions and flowcharts appear under their machine. Legacy layers are retained
in metadata without an unowned authoring workspace.

Layer disclosure refinement: All machines uses all_machines.png. Machine
selection does not open layers. A separate chevron expands/collapses the chooser;
choosing a layer keeps it open for rapid switching. Escape closes it.

Dropdown surface correction: use opaque light/dark panel and selected-row fills.
The disclosure is attached as the trailing segment of each machine selector.
Add layer uses add_machine_layer.png only inside the dropdown. Single-layer
machines retain disclosure so their second layer can be added there.

Layer selection now also focuses its owning machine without dismissing the
chooser. Edit layers uses edit_machine_layers.png. Machine labels shrink only
under available-width pressure, and the layer chooser grows with its contents
up to the viewport boundary instead of imposing a fixed 280 px width.

Runtime ownership correction: the initial State-placement implementation wrongly
sent machine membership alongside state.add. Removed that operation and replaced
it with logicLayers.stateOwners, saved in the same editor history transaction.
GUI-only projection supplies bounds, hierarchy and machine dragging. Command
planning continues to use the unprojected workspace view, so disconnected States
stay in logicWorkspaces rather than runtime source. No automatic repair of
pre-existing runtime membership is inferred. machine-state-ownership-check.cjs
verifies live preview, Build, archive metadata, and publication after connection.

Machine movement includes editor-owned unfinished actions in both live drag and
saved layout, and counts unfinished actions/uncalled owned flows in machine
bounds. Editor-owned States and flows retain their offsets; unrelated items stay
put. One Undo/Redo covers the whole move. Runtime membership is unchanged.

Machine header update: replace the Machine word with machine artwork and the
layer chooser badge with individual layer buttons, including Main. Header buttons
select the machine and layer while preserving the current view (including All
machines) and viewport. Top-bar layer selection still focuses its machine. Overflow
stays horizontal within the header. Palette creation uses new_machine artwork;
the Initial State inspector uses initial_state artwork.

Layer changes preserve selection, trigger multiselection, and inspector editing
context, even when the selected item is on a currently hidden layer.
