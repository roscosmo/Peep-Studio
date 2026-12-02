# Movement integration audit — 2 December 2026

Historical findings before implementation. Current status and verification: CHECKED_MOVEMENT_PLAN.md and CHECKED_MOVEMENT_TESTING.md.

Scope: Studio source, pinned API168 contracts, existing regression coverage. This is a source audit and offline integrity verification, not fresh worker, UI, device or hardware qualification. No user project was changed.

## Confirmed findings

1. Runtime installation is not the missing component. Offline runtime verification passes at 241ebccbcfecda8f619ed4b5004edffac37967ab; all 500 contract files verify at that revision. This does not establish the revision of an already-open browser worker.
2. Checked destination execution exists in the pinned contract (Checked_Destination_Values_Plan.md, API165 execution section), but browser/src has no implementation references to destination.check, destination.move_checked, movement.start_checked, checked_destinations or checked_destination_ref. A runtime upgrade did not finish Studio integration.
3. flowAuthoring.ts gridCheckFlow still emits decision/destination.clear. visualAuthoring.ts emits destination.move. checkedCells.ts finds an old destination ID, not a captured checked value. It recognizes only the linear helper's successful path and first grid call; this is not general dataflow analysis.
4. AnimatedMoveFields.tsx and animatedMoveAuthoring.ts explicitly block any route containing a call. That restriction is broader than a specific unsafe movement dependency: even unrelated calls disable the workflow. Legacy direct-check coverage does not prove callable replacement.
5. flowGraph.ts omits when_clear/when_blocked and treats call continuations as strings. setFlowPort replaces the continuation outright. Public checked output continuations also carry bindings. Naively enabling new actions would lose those bindings during editing.
6. The same assumptions exist in model.ts, visualAuthoring.ts, ordinaryFlows.ts and flowWorkspace.ts. Branch insertion/removal, return mapping and reachability must be upgraded together. This is a persistence and shared-flow integrity concern as well as rendering.
7. debugVisual.ts's synthetic movement display handles destination.move, not captured movement. Debug stepping needs its own validation against authoritative receipts after integration.
8. tests/browser-action-order-audit.ts uses a literal Down destination. It does not prove Check using Facing -> change Facing -> consume captured endpoint. tests/browser-api165-integration.ts does not cover checked-value movement. The current animated movement fixture covers legacy direct checks, not the requested callable-flow swap.

## Meaning of the reported error

The supplied GAMEPLAY_GROUP_UNAVAILABLE diagnostic is consistent with the legacy clearance proof being invalidated by a write to Facing used by the query. It is not evidence that the new public checked-value capability is unavailable. The exact affected authored route was not loaded in this audit, so its dependency must still be verified during reproduction. Do not reorder actions, insert hidden checks or claim that arbitrary position/occupancy changes remain safe: captured endpoints retain their public validity rules.

## Required completion and regression gates

- Add native checked-query nodes and typed returned values; preserve shared flow identity and all caller bindings.
- Make graph traversal, layout, branch edits, output removal/restoration and publishing preserve object continuations and bindings.
- Use captured instant/animated actions; adapt inspector and step display together.
- Exercise fixed and Facing-relative checks with Facing before check, between check and move, and after move. Verify endpoint, action order and blocked paths.
- Exercise ordinary and reusable controllers; direct, linked, nested and multi-output calls; unrelated calls; multiple instances; single consumption and stale-position/occupancy rejection.
- Through the mounted inspector, replace Move with Animated Move and back. Verify arrival timing, completion exactly once, interruption, Pause Everything and Pause Next.
- Verify branch insertion/removal, layer/workspace switching, undo/redo, save/reopen and fresh-worker package build without altering shared definitions or existing wiring unexpectedly.

Do not mark movement ordering or general Move-to-Animated-Move replacement resolved until those tests pass using Studio-generated requests. Existing pass results remain scoped to their actual fixtures.
