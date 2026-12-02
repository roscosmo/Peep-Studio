# Action order audit — 29 November 2026

The author's intended semantics are **not fully supported by the current bundled
runtime**. Studio preserves the tested action order. The worker rejects some of
those orders before execution, including the reported fixed-Down/Facing example.

## Evidence

API159, protocol 1, source `06d9e76c4ad443f53ec41a0f9171406a65380c45`.
Target `hw6_fw0_development`, `terminal_order_v1`, no pause Menu. A fresh isolated
map fixture starts the player at cell (2,2); Down is clear, while cell (2,4) is
blocked. The destination explicitly says `direction: down`, not facing-relative.
The SFX fixture is silent, and Electron audio is muted.

84 cases cover direct ordinary responses and Studio-published response-local
flows: all 24 permutations of Move/Facing/SFX/Send after Clear Down, checks before
and after changes, repeated moves, no-op helper calls, and noncommuting variable
writes. All 84 authored graphs were retained. 48 ran, with their action sequence
preserved; 36 were refused by execution validation. Both contexts gave the same
accept/reject outcomes. Reusable flows were exercised as no-op callees; this is
not exhaustive coverage of all shared-behaviour, menu, or action combinations.

| Sequence | Result in both contexts |
| --- | --- |
| Clear Down → Move Down → Facing → SFX → Enemy Turn | Runs in that order |
| Clear Down → Facing → Move Down → SFX → Enemy Turn | Rejected |
| Facing → Clear Down → Move Down → SFX → Enemy Turn | Runs |
| Move Down → Facing → Clear Down | Rejected before execution |
| Facing → Move Down → Clear Down | Rejected before execution |
| Clear Down → Move Down → Move Down | Second move rejected |
| Clear Down → Move Down → Clear Down → Move Down | Second check observes the new position, returns blocked; second move is not reached |
| Clear Down → variable assignment → Move Down | Runs |
| Clear Down → world-position write → Move Down | Rejected |
| World-position write → Facing → Clear Down | Runs; check observes the new position and returns blocked |
| Clear Down → Facing → world-position write | Runs; check observes the earlier position |
| Clear Down → no-op helper → Move Down | Runs |
| Assign 1 → Add 2 / Add 2 → Assign 1 | Final values 3 / 1 |

The direct position-write cases use the existing `world.add` operation, **not**
`destination.move`. This demonstrates temporal check evaluation but is not an
automatic replacement for the author's Move action.

## Confirmed OS dependencies

1. **Fixed-direction Facing invalidation.** `destination.move` for explicit Down
   rejects an intervening `facing.set`, even when no position/occupancy write or
   flow call intervenes. Public `project.preview_reset` returns
   `PREVIEW_NOT_READY`, with `TERMINAL_ORDER_UNAVAILABLE` and the message:
   `move requires a clear check after the last world/property/facing write or flow call`.
   `project.audio_audition` reports the same underlying failure under
   `AUDIO_AUDITION_FAILED`.
2. **Movement before checks.** The current checked-cell operation requires a prior
   clear proof. Supporting the author's Move → Facing → Check semantics with
   that UI action needs an OS-owned movement-contract decision. Studio must not
   weaken validation, silently change it to a raw coordinate write, insert checks,
   or rearrange the authored actions.
3. **Send-event delivery is queued.** The send action executes in its authored
   position, but the receiving handler runs after the sender reaches its terminal.
   Send → Assign 1 produces sender Send, sender Assign, sender terminal, receiver
   Add 10, receiver terminal. This is another execution boundary to account for
   when assessing the requested semantics; it is not inline receiver execution.

The pinned `Authorable_Dungeon_Design.md` says facing does not invalidate a
fixed-cardinal destination, whereas `Actor_Groups_and_Behavior_Destinations.md`
names a facing used by the destination as invalidating. The fixed-Down rejection
therefore needs reconciliation by OS. Historical general statements that every
helper call invalidates a check were too broad: this bundle accepted the no-op
helper case. The concrete worker results above take precedence over that claim.

## Studio findings and correction

`setFlowAction` replaces an action at its authored index. `publishOrdinaryFlows`
remaps node identities/edges and resolves bindings; it does not move Facing ahead
of or behind Move. `reorderActionTo` applies the author's explicit requested move.
The emitted destination stayed fixed Down in this reproduction.

`PreviewHost.start` now checks the public document's `execution_issues` before
requesting audio cues, returning `PREVIEW_NOT_READY` with those original issues.
This lets Studio show the existing Problems view instead of masking a known logic
failure as an audio failure. No runtime or user-project source was changed.

## Reproduction

From Studio, in PowerShell:

```powershell
$env:PEEP_ACTION_ORDER_AUDIT='1'
npm run test:browser:debugger
```

The audit mode writes `dist-test/debugger/action-order-audit.json`, containing each
authored/published graph, apply request, validation errors, and accepted runtime
trace. `tests/browser-action-order-audit.ts` contains the matrix. The separately
extracted `dist-test/debugger/fixed-down-facing-rejection.json` isolates the
reported failure for OS. Clear the environment variable to run the ordinary full
debugger regression suite.
