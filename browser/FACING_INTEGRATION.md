# Facing integration — API140

Studio exposes Facing as an explicit object property with Up, Right, Down and Left choices. The numeric storage mapping comes from `service.hello.scene_machines.facing.storage_values` (Left 0, Right 1, Up 2, Down 3). It is not an arbitrary named-value enum.

Implemented controls:
- Map object inspector: Properties contains Facing and Collision. Facing is an optional checkbox. When enabled it exposes a collapsible section containing initial direction, directional artwork and its controller. When disabled those fields are absent. Disabling removes the property and its simple directional artwork rules in one undoable transaction; existing gameplay consumers remain authored for diagnostics. Default artwork and Position controller remain separate. Use this checkbox plus collapsible settings pattern for optional object properties.
- Behaviours access object Facing through Self. Configuring Set Facing binds that existing property; it does not create Facing on other objects. Every attached object must have the required property before the shared action can be configured. Bound objects retain independent initial values. No States, events, routes or movement actions are generated.
- Transition actions: Set Facing uses Object then Direction in both contexts. Both target pickers resolve author-visible objects through the same effective-controller model. A single-instance behaviour displays its object name; multiple instances display a bound-object reference. Ordinary actions cannot claim properties controlled by an attached behaviour merely because its backend writer_ref names that ordinary machine. The object inspector lists Position/Facing bindings together, using the actual machine or attached behaviour consistently; it does not expose writer_ref as a second controller. Storage still uses `reference_ref` for ordinary machines and `property_ref` for behaviours.
- Directional artwork: optional sprite/animation per direction, with base artwork as fallback. Public `scene.presentation_selectors.set` owns appearance. Other presentation rules and visual writers are not silently replaced.
- Map authoring canvas displays the initial directional appearance. Changing that initial value is an authored edit, not a runtime action.
- Normal revision-checked transactions, undo/redo and explicit Save. Routine edits remain serialized against the latest document without globally disabling the inspector or canvas; session operations retain their lock.

## Confirmed blocker for reusable Facing-check nodes

The packaged API140 worker supports direct Facing actions and presentation predicates. It does not currently execute the equivalent typed project-library checks needed by Studio's reusable flowchart nodes. The failed preset was removed; the UI does not offer it.

### Ordinary Scene flow

A project flow condition uses:

```json
{"kind":"facing.compare","reference_ref":{"parameter_ref":"facing"},"operator":"eq","direction":{"parameter_ref":"direction"}}
```

Parameters are `facing: property/read/int32` and `direction: direction`. The caller supplies an existing semantic-Facing world reference and a cardinal direction. The worker returns:

`FLOW_CALL_INVALID ... arguments[facing]: Behavior property type/reference mismatch`

The published `property` parameter accepts behaviour properties only. There is no declared typed world-reference parameter for an ordinary Scene flow. Studio must not mislabel it as an object/actor or manufacture routing variables to bypass this.

### Behaviour flow

Changing that condition to `property_ref: {parameter_ref: "facing"}` and passing an existing semantic-Facing Self property resolves the callable arguments, but preview readiness reports:

`TERMINAL_ORDER_UNAVAILABLE: behavior[behavior_1].routes[response_1].response: call/flow_1/check: unsupported condition`

Ask OS to support Facing comparisons after callable expansion in behaviour graphs and publish the supported ordinary Scene Facing-reference parameter contract. Both should preserve typed arguments and shared project definitions, with EQ/NE, cardinal directions, save/reopen and preview tests.

No local OS checkout, private source patches or generated relay logic are used. Updating the contract snapshot alone will not update the browser worker.

## Verification

`tests/browser-facing.test.cjs` checks property preservation, ownership, independent initial values, compatible artwork dimensions and preservation of unrelated selectors.

`tests/browser-facing-ui.cjs` uses an isolated browser partition and disposable public-API project. It verifies ordinary/behaviour Set Facing through preview, sprite selection, directional animation, actual inspector editing, undo/redo, save/reopen and unchanged source artwork. It also reproduces the two callable-check limitations so a new runtime can explicitly retest them. It does not access the author's project.
