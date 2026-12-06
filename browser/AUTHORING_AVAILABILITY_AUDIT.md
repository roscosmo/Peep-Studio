# Condition and action availability audit

6 December 2026. Condition filtering and action-menu consolidation implemented.
The inventory below records the pre-change audit; this status describes the
resulting behaviour.

## Implemented

- authoringAvailability.ts separates Scene/context relevance from resource
  readiness and public target capability. White/Black ordinary Scenes offer
  Variable and Probability; Map intent adds the other admitted first-pass checks.
- ActionKindSelect supplies the same labels, categories, eligibility and
  preserved selections across specialised and common action field editors.
  Empty categories disappear. Scene artwork movement is explicitly in pixels.
- Missing resources provide inline guidance without hiding relevant choices.
  A Map Scene without an attachment retains map tools and attachment guidance.
- Existing unavailable selections retain their fields, a disabled current option
  and an explanation. Filtering never edits source, creates references or wiring,
  saves implicitly, restarts preview or migrates existing work.
- Staged actions use GUI machine ownership for ordinary/behaviour permissions.
  The historical typed_callable_flow placement marker is not an execution scope.
  Inspector-only Flow adapters remain local and never become runtime ownership.
- Three existing transition composition tools retain their placement requirement:
  Animated Move configures a State continuation; group send and Use received value
  compose response nodes. They remain available on transitions/unfinished actions,
  rather than becoming unsupported action-array values inside an internal Flow.
  Ordinary local Flows retain ordinary response capabilities.
- Existing Machine State and ordinary relative-cell-offset qualification guards
  remain. Unsupported runtime camera/visibility actions stay inspectable when
  loaded and are omitted from new choices. No new runtime capability or artwork.

### Qualification

- tests/run-browser-condition-tests.cjs: 96 passing model/graph/markup checks,
  including White/Black/Map filtering, resource independence and preservation.
- tests/browser-authoring-availability-ui.cjs: mounted inspectors with fresh
  API168 discovery; condition preservation, missing-resource guidance and menu
  parity across transition/staged/common/specialised editors and owner contexts.
- tests/browser-inspector-housekeeping.cjs: Scene/condition icons, preserved
  loaded Machine State controls, map fields, checkbox geometry and both themes.
- tests/run-flow-facing.cjs: three ordinary/legacy callable Facing regressions.
- tests/browser-first-pass-conditions.cjs: 60 public-worker checks, including
  execution, validation, Save/archive reopen, Undo/Redo and package build.
- tests/run-browser-availability-workspace-ui.cjs: built-app fresh-project
  journeys verify 18 general White actions; no semantic/build/reset/thumbnail
  requests while configuring an unfinished sound; one-step history; Map
  attachment; preserved Facing after detach to Black; GUI ownership and
  Save/archive reopen.
- npm run browser:build and whitespace checks pass.
- The older tests/run-browser-staged-actions-ui.cjs journey stops before action
  editing on its removed .delete-button selector. It also contains older palette
  names/title selectors and needs a separate selector refresh.

Save current work, then refresh the browser to load the updated frontend menus.

## Agreed filtering rule

- Hide tools that do not belong to the current Scene or execution context.
  In particular, do not offer map checks in a White/Black non-map Scene.
- **Keep relevant tools available when resources are missing.** The author
  confirmed this during the audit. Explain the missing resource in the fields;
  allow the unfinished check/action to be authored and saved.
- Keep an existing selected check/action inspectable even if its context or
  references become unavailable. Filtering new choices must never delete,
  replace, reconfigure or silently omit existing work.
- Keep execution capability separate from reference completeness. Do not create
  maps, objects, variables, recipients, bindings or wiring to satisfy a filter.
- Ordinary local Flows inherit their containing response. Drawing a Flow box
  must not introduce reusable/callable restrictions.

## Evidence

Current worker: API168, revision
`241ebccbcfecda8f619ed4b5004edffac37967ab`. A fresh public worker `init`
was checked against browser/runtime-release.json. No project was opened or
authored by the audit script.

Reproduce with Electron running `tests/audit-authoring-availability.cjs`.
Evidence is generated inside `dist-test/authoring-availability/`:

- discovery.json: actual public discovery and runtime manifest.
- target-summary.json: separate target support dimensions.
- current-menus.json: current catalog policy evaluated for empty White and Map
  model Scenes, with ordinary, behaviour and legacy callable execution contexts.
  These are policy observations, not runtime qualification of synthetic Scenes.

References: pinned contracts/README.md; API153 target-authoring, API159 Scene
background and API160 State/time contracts; current public discovery; existing
CONDITIONS_FIRST_PASS.md and CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md.
Older broad capability descriptions do not override narrower schemas or the
confirmed API168 exceptions recorded in that handoff.

## Confirmed problems

1. **The condition picker does not inspect the Scene.**
   FlowConditionFields renders eight fixed entries. firstPassConditionAllowed
   checks execution/target support, but receives no Scene. Seven types are
   enabled in both an empty White Scene and an empty Map Scene; Machine State
   remains visible but disabled. This explains irrelevant map choices.
2. **The shared action policy has the same problem.**
   actionCatalog contains 38 kinds. availableFlowActions returns the same 30
   ordinary choices for White and Map Scenes, regardless of objects, resources,
   map attachment or declarations. Context filtering alone is insufficient.
3. **There are two action catalogs in practice.**
   FlowActionFields uses availableFlowActions. VisualInspector.ActionInspector
   combines a partial catalog with handwritten options. It adds Animated Move,
   Send event to group and, for behaviours, Use received value. These three IDs
   are absent from the shared catalog: 41 distinct current menu kinds overall.
   Conversely the shared catalog has a direct Send event option that the primary
   transition picker does not expose as the same distinct choice.
4. **A choice can change which menu is shown.**
   StagedActionInspector and ActionInspector switch between handwritten fields
   and the ActionValueFields/FlowActionFields adapter based on the selected kind.
   Eligibility must not change merely because an action uses another field editor.
5. **Handwritten options bypass some guards.**
   Facing, SFX, checked-cell movement and Scene artwork pixel movement have
   unconditional option paths. The artwork position/move options also appear in
   the behaviour picker despite their catalog scope being Scene-only. These
   paths must share the same context policy as the common picker.
6. **Broad families conceal narrower rules.**
   targetActionAllowed falls back to the variables/objects/world/Facing family
   for many kinds. It does not distinguish Scene timers from the separate
   prefab_timers contract. Family support cannot establish every binding or
   timer mode. Likewise the condition family alone does not prove a concrete
   Scene-variable binding is legal inside a behaviour.

## Scene/context resolution

Resolve availability from the selected Scene, not the workspace tab, project-wide
map assets, Terrain tags or whether the author has already placed an object.

- Normal map intent: Game background is Map or the Scene has a map binding.
- A Map Scene awaiting its attachment still shows map tools, with attachment
  guidance: its missing resource is normal unfinished authoring.
- A legacy background/binding mismatch retains the tools needed to repair it;
  it must not be silently rewritten as part of filtering.
- A normally detached map on a White/Black Scene does not make that Scene a map
  Scene merely because retained editor drafts mention old entities or queries.
- Determine ordinary response versus behaviour from its actual owner. A staged
  action's GUI machine/layer remains meaningful before runtime attachment.
- Temporary inspector Flow definitions and the historical `typed_callable_flow`
  placement marker must not determine gameplay permissions on their own. Audit
  the ActionValueFields/StagedActionInspector adapter context handoff explicitly.

## Conditions: first-pass availability

This table concerns the eight types Studio currently exposes, not every
predicate named by public discovery.

| Check | White/Black non-map Scene | Map Scene | Missing-resource guidance / context |
| --- | --- | --- | --- |
| Variable | Show | Show | Keep New variable; missing selected variables remain named. Use only a binding actually admitted by the owning context. |
| Probability | Show | Show | No resource prerequisite. Ordinary responses and existing behaviour support are qualified. |
| Property | Hide | Show | Current editor reads map/world object custom properties or Self properties. It is not a generic Scene-artwork X/Y inspector. Explain where to add a property. |
| Cell clear / blocked | Hide | Show | Choose the Map object / appropriate Self binding; retain collision/Facing readiness guidance. Preserve the ordinary offset restriction below. |
| Facing | Hide | Show | Existing map-object Facing / behaviour Self Facing. If absent, explain how to enable Facing. |
| Distance | Hide | Show in ordinary responses | Two different map-grid objects; measured in cells. Keep visible before both objects exist. Behaviour Target/passed-value semantics remain deferred. |
| Check group in range | Hide | Show where its existing query context is admitted | Requires a search origin and gameplay group. Keep available before they exist. Preserve direction/range, Found value and branch scope. |
| Machine State | Hide from new choices | Hide from new choices | Confirmed API168 false-predicate execution defect. Preserve existing checks and their diagnostic. This is a qualification restriction, not a map restriction. |

Property/Facing are map-related **in the current binding model**. If a future
non-map object-property facility is deliberately introduced, classify by its
actual binding rather than permanently hardcoding a restriction into the label.

Behaviour-specific conditions need their existing Self/property/query adapters,
not direct ordinary Scene bindings. In particular, the current broad permission
helper enables Variable in a behaviour while the narrower behaviour decision
schema does not enumerate the ordinary variable form. Public qualification of
that concrete binding is required before treating it as an admitted new choice;
this audit does not claim an OS defect or change existing behaviour source.
The same discipline applies to a group query's origin binding inside a behaviour.

Known exceptions remain in place:

- Ordinary Cell object-relative offsets: unavailable under the current narrower
  incremental schema. Adjacent and explicit Map-cell forms remain available.
- Machine State: unavailable until the previously documented runtime issue is
  corrected and qualified. A menu pass must not re-enable it from discovery alone.

### API predicates outside this menu pass

Discovery also names collision queries, received-input comparisons, movement-busy
and behaviour adjacency checks, machine/local-time conditions and group
aggregation. Inventory comparison is explicitly target-unsupported. These are
not automatically new picker entries: retain the previously agreed first-pass
scope. Received/completion/damage/passed-value authoring semantics remain deferred.
Do not advertise the broad any/all/count aggregation family as fully installed:
current target discovery names the narrower all-members-state-equals subset.

## Actions: complete current menu inventory

Every row remains subject to its specific execution-context/target admission.
"General" means not inherently map-dependent; it does not grant every behaviour
or callable context permission. Missing resources supply guidance, not hiding.

| Kind(s) | Scene relevance | Context / resource details |
| --- | --- | --- |
| set_variable | General | Existing Scene/package variables; keep available before variables exist. Behaviour-local property editing is a separate operation. |
| send_event | General | Named machine event, or an admitted instance event. In a non-map Scene retain ordinary machine recipients; filter only the inapplicable recipient kinds. |
| play_sfx | General | Imported sound cue; no sounds yet means import guidance. |
| object.set_position, object.move_by | General | Scene artwork, in pixels. Distinct from map entity movement. Do not offer direct Scene object IDs as behaviour Self targets. |
| object.set_visibility, object.set_inversion | General | An ordinary artwork target or an admitted owned behaviour visual. Visibility does not disable collision or behaviour. |
| object.set_frame, object.clear_frame, object.select_visual | General | Appropriate artwork/animation resources and target; preserve base/override distinctions and selector-compatibility rules. |
| object.play_effect, object.play_clip, object.cancel_clip | General | Appropriate artwork target and, for a clip, an animation. Keep one-shot/base animation distinction. Existing completion contexts remain separate. |
| scene.set_inversion | General, ordinary Scene | Whole Scene appearance, not a behaviour-owned visual. |
| start_timer, restart_timer, cancel_timer | General | Do not hide Scene timers in non-map Scenes. Require the actual timer declaration/mode and owning context; shared prefab timer support is a separate narrower contract. |
| request_render | General, where supported | Existing Redraw action; keep distinct from authoring view refresh. Can sit last in its current group without a new control. |
| facing.set | Map | Existing map Facing or admitted Self Facing. Missing Facing declaration remains repairable. |
| destination.move | Map | Existing checked-cell value available on the relevant path. An unfinished action can remain while its upstream check is authored; never invent a checked value. |
| movement.start | Map | Animated Move; same checked-cell/readiness requirements plus admitted owner, timing and visual configuration. Currently only in the handwritten picker. |
| world.set, world.add, world.copy, world.subtract, world.min, world.max | Map | Map entity/world coordinates, in cells. Copy/subtract need a compatible source. Keep distinct from Scene artwork pixel position. |
| send_input | Map/found-object query in current model | Typed send to the object captured by the relevant group query. Only valid captured values appear in binding choices. Do not broaden passed-value semantics. |
| studio.group | Map gameplay groups | Send to a gameplay group; current ordinary transition convenience composition, not a map visibility group. Missing groups give creation guidance. |
| interact_ahead | Map, ordinary Scene | Entity plus Facing / admitted interaction configuration. Respect existing directional restrictions. |
| presentation.start | Map, ordinary Scene | Existing object attack/presentation declaration. It is not ordinary animation playback. |
| projectile.launch | Map, ordinary Scene | Existing admitted projectile definition. Current registry does not admit shared-behaviour launch. |
| property.set, property.add | Existing behaviour/Self property context | Writable compatible custom property; Add requires an integer. Missing property/binding gets guidance. Ordinary world writes are separate. |
| emit_output | Behaviour | Declared behaviour output; irrelevant to an ordinary Scene response. |
| input.apply | Existing admitted received-value editor context | Current handwritten behaviour control. Do not expose new received-value semantics in other contexts merely because broad discovery admits them. |
| camera.follow, camera.look_at | Not newly creatable on current target | Public runtime_camera target support is false in all contexts. Preserve old occurrences; a map attachment alone does not enable these actions. Camera configuration is a separate capability. |
| visibility.world, visibility.layer, visibility.group | Not newly creatable on current target | Public world/layer/group visibility action support is false. Preserve old source. This is distinct from the supported object.set_visibility action. |

The shared ordinary catalog's 30 choices include 12 map-only kinds in the table
above. A scene-relevance pass leaves 18 general candidates for a non-map ordinary
Scene, before any narrower action/binding constraints. Empty resources do not
reduce that count under the author's chosen rule. The handwritten picker has a
different inventory; this count is not a claim that all current pickers match.

Do not conflate these three group concepts: gameplay event recipients,
attack/presentation declarations and map visibility groups.

## Proposed implementation sequence

1. Add a shared availability result which separates context/target eligibility
   from missing-resource guidance, and accepts the selected existing kind for
   preservation. Keep API capability checks in targetCapabilities; do not make
   it guess Scene relevance from a global registry.
2. Apply it to the current condition selector. In an ordinary non-map Scene the
   new-type menu should contain Variable and Probability. A selected preserved
   map check stays visible with its fields and a specific Map-context explanation.
   Retain normal icons, sizes, inline type field and branch wiring.
3. Audit/narrow the concrete behaviour bindings above while sharing that policy;
   do not introduce a blanket reusable-flow limitation on ordinary local Flows.
4. Consolidate action choice metadata/eligibility across FlowActionFields,
   ActionInspector, ActionValueFields and StagedActionInspector. Retain every
   existing admitted operation, its own field editor and semantic identity.
5. Apply Scene and owner-context filtering to actions. Reuse existing categories
   and icons, remove empty category headings, and distinguish pixel artwork
   movement from cell/world movement in labels. Assess search within the picker
   after filtering; no extra workspace toolbar or separate panel is required.

### Acceptance for implementation

- Fresh White, Black and Map Scenes; a map asset elsewhere must not alter choices.
- Map intent with no attachment, empty maps, missing objects/groups/Facing,
  no variables, no sounds and no animations: relevant tools still author/save.
- Ordinary/local Flow, staged GUI ownership, existing behaviour and legacy
  callable contexts; field-editor changes must not alter the menu policy.
- Map detach/reattach: existing checks/actions retain identity, references,
  branches, positions and configuration. Newly irrelevant kinds disappear only
  from the creation choices. Reattachment restores eligibility.
- Only values actually available on each branch appear in checked/captured/
  received binding pickers. No fabricated values or implicit wiring.
- Known Machine State/offset restrictions, unsupported camera/visibility and
  preserved imported/unknown kinds remain explicit and inspectable.
- Model policy coverage, mounted inspector menus/icons, actual public-worker
  authoring/Save checks, Undo/Redo and archive reopen. Filtering/selection alone
  creates no authoring commands, history entry, implicit Save or preview restart.

Audit outcome: no new artwork is required for these availability changes. Reuse
the existing condition/action/field icons. No backend or vendored files changed.
