# First-pass condition qualification: API owner dependencies

6 December 2026. Pinned API168 worker/contract revision:
`241ebccbcfecda8f619ed4b5004edffac37967ab`.
All development and qualification here used Studio and its bundled worker.
No backend checkout was inspected or changed.

## Machine State predicate returns the wrong branch

Fresh public project; ordinary Scene machines:

- Observer owns Quiet and Alert, starts in Quiet.
- Main starts in Start. Its A-press response contains a decision:
  `{"machine_ref":"observer","state_ref":"alert"}`.
- True ends in Main/Yes. False ends in Main/No.
- Preview reset confirms Main/Start and Observer/Quiet.
- A press nevertheless records `when_true`, result `true`, and enters Main/Yes.
  Observer remains in Quiet. Expected: False and Main/No.

This also reproduces when checking the receiving machine itself. Cross-machine
failure as the very first preview rules out self-reference and prior preview state.
The ordinary node is emitted without a callable function or parameters. The source
validates without execution or target issues. Discovery advertises this predicate
as supported in ordinary responses and sampled before destination/actions.

Reproduction: run Electron `tests/browser-first-pass-conditions.cjs
--probe-machine-state`. It intentionally fails until the public worker is corrected;
the source, actual State and trace are captured in
`dist-test/first-pass-conditions/machine-state-failure.txt`.

Studio leaves Machine State unavailable for new selection, preserves existing
checks with their inspector, and reports/blocks their preview at the exact source
node. Source/save are preserved. Device execution was not newly qualified by this
test; no unsupported rewriting or substitute execution was introduced.
Enable the choice and remove the qualification guard after this reproduction and
True/False tests pass against a corrected published worker.

## Incremental ordinary Cell offset rejected structurally

Discovery advertises `actor_relative` destinations. The pinned
`destination-v1.schema.json` and behaviour destination schema contain that form,
but `incremental-destination-v1.schema.json` does not. Public
`scene.machines.set` rejects:

`{"kind":"actor_relative","x":1,"y":0}`

at `machine_logic.destinations[0].cell` with `AUTHORING_STRUCTURE_INVALID`.
The same fresh-project fixture accepts adjacent, absolute-cell and facing-relative
adjacent forms. Ordinary authoring uses the incremental schema, so Studio cannot
publish this destination form merely because the broader discovery lists it.

Reproduction: Electron `tests/browser-first-pass-conditions.cjs --probe-cell-offset`.
It intentionally fails until the public schema admits this form; evidence is saved
as `dist-test/first-pass-conditions/cell-offset-failure.txt`.

Studio disables new ordinary offsets, retains existing source, and leaves the
schema-supported behaviour-local form intact. The API owner must reconcile the
incremental schema and executable public support; then Studio can enable and run
this existing authoring control. Do not hand-edit vendored contracts or bypass
validation to make this case pass.

## Passing first-pass execution

Without probe flags, the same fresh-project test exercises Probability 0/100,
Facing True/False, all three Distance metrics, adjacent/absolute/facing Cell
predicates, explicit Save/reopen, Undo/Redo and public package build. These are
ordinary response nodes compiled from one-off editor Flows.
