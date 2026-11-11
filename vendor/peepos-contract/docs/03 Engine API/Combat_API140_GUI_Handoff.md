# API140 combat: contract audit and Studio handoff

Audit date: 2026-11-11. Checkout: C:/Peepshow/PeepOS. Baseline HEAD at audit:
46cec78 (Chapter 1 plan), plus the pending public export and installed fallback
changes in this handoff. No canonical dungeon/combat source has been changed.
Chapter 1 controls and mechanics remain planned; see [[Dungeon_Quest_Chapter_1_Plan]].

## Result and evidence

The current combat example is constructible through public authoring operations,
previewable and publicly exportable in the admitted HW6 map subset. No additional
private fixture wiring is required to reproduce this source. Studio usability has
not been established by this audit: that is the next acceptance exercise.

Fresh service.hello reports service_api_version=140 and protocol_version=1.
Loaded main Scene reports host_editing=true, egg_export=true, export_ready=true.
All 28 distinct command kinds in the canonical construction journal are
advertised by fresh global discovery or the loaded Scene's supported_commands.
Every schema file referenced by fresh global discovery exists. Service validation
of actual construction is exercised by the from-empty tests, not just a list match.

Rerun: test_combat_public_export and test_combat_from_empty, 12 tests passed.
Construction uses disposable new projects, checkpoints unfinished stages, undo/redo,
explicit Save and a new service for reopening. Tests cover copied assemblies, target
and probability edits, damage/turn ordering, defeat, chest/door, pickup/menu drafts,
audio-stop acknowledgement, shell interruption, restart and seeded replay.

Public project.build_package agrees byte-for-byte with the admitted installed
encoder and normal compiler: 67,868 bytes; SHA256
9dda40921699da787f8d791ebda11811500a8fcaf83d059e507e9a23069fa1e5.
Build does not mutate the source. Unsupported group continuations and runtime camera
actions produce authored-path build refusals; undo restores readiness. A valid
preview does not imply a device-supported program.

Previous native installed qualification runs real loading, receipts, response and
menu lifecycle, with physical owners simulated. Separately, 54 focused fallback,
raster/packer, publication and wake tests passed. User hardware evidence: installed,
launched, hit packing overflow, then ran without crashing after the firmware fix.
Full combat correctness, revised-build STOP2/audio/menu checks and latency remain
unconfirmed. Keep terminal_combat_hardware=false; do not advertise full qualification.

The earlier browser qualification is API139 desktop Edge evidence. API140 service
contract/export tests here ran in native Python, not a fresh browser session.
Rebuild the browser worker bundle with this backend; verify the API number at runtime.
Android combat performance and the Studio construction workflow still need testing.

## Discovery rules Studio must follow

- Negotiate service.hello, then use loaded Scene capabilities and updated readiness
  after edits. Do not infer all-terminal support from a global export=true flag.
- execution_semantics.contracts.terminal_order_v1.device_export is
  map_profile_subset_and_readiness, not unconditional support. machine_startup_v1
  separately remains non-exportable; do not confuse these contracts.
- package_export.map_profile is hw6_authored_maps_v1, revision 3, development-only.
  Requires 1-8 map-bound Scenes; a package has v2 menus in every Scene or no menus.
  Exact Scene RAM and Display admission still occur on the device. The advertised
  package-size ceiling is not a promise arbitrary source fits RAM.
- project.validate.build_issues and scene_capabilities[scene_id].export_ready describe
  the actual project. Use project.build_package for the final public build.
- Editing grammar is broader than device grammar. Use device_subset and
  export_requires_project_readiness, not just a broad supported-feature label.
- In particular, inventory_conditions_and_quantity_text does NOT imply quantities
  in list menus: menu_component.device_subset.list_quantity_text=false. Object-menu
  quantity text is a separate supported path. Legacy list menu means the old source
  form; v2 list presentation is now in the admitted subset.
- Hardware-pending flags are intentionally conservative, not stale after a no-crash
  smoke test. No new executable capability is granted by the Chapter 1 plan.

## Build from nothing, not from an imported completed graph

Use project.create with execution_semantics=terminal_order_v1. The reference recipe
is tools/authoring/author_combat.py and author_combat_progression.py; its public
batches are recorded in examples/authoring/combat.peepproj/construction.json.
These are acceptance recipes, not code Studio should invoke to secretly generate
completed game logic. Do not require an author to hand-edit JSON or numeric IDs.

1. Import raw terrain, sprites, animations and audio. Create/paint a standalone map,
   including collision. Attach it to the Scene. Map entities and visual objects
   remain distinct but visibly linked; grid position and screen position differ.
2. Place Player, bind its visual and named cardinal Facing, configure Follow camera,
   declare owned Health and logical inputs. Use selectors for directional visuals.
3. Author one movement response per direction: face -> destination clear? -> move
   and Finish player turn, or Stay. No turn on blocked movement in this example.
4. Author reusable Enemy: named Self/Target bindings, Health/Alive/Facing, left/right
   states, Turn and typed Damage inputs. Use one event feeding readable decisions;
   show branch actions and destination states. Health is ordinary authored data.
5. Configure Alive-based occupancy and eligibility; place Enemy A in the ordered
   Enemies group. Duplicate the complete actor to B, then change placement/bindings.
   Independent state, visual/behavior bindings and intended membership must survive.
6. Author attack: target ahead -> hit probability -> Send Damage(amount=1), then
   queue Finish player turn. Miss also queues turn; missing target interacts ahead.
   Empty interaction currently does NOT spend a turn. This differs from planned Shion.
7. Finish player turn sends Turn to the ordered group. Damage queued earlier settles
   first. Each member's descendants settle before the next member. This explicit
   phase is gameplay policy, not a synthetic compiler relay. Do not inline the group
   after Send Damage and assume the queued receiver has already executed.
8. Add Chest/Key/Door with named behavior outputs and approach restriction, pickups,
   menu and equipment draft. Door use checks every Enemy state for Defeated; turn
   eligibility excludes dead enemies, but victory aggregation includes them.
9. Add visible win/loss feedback and explicit restart. Confirm through preview and
   exported firmware. Save/reopen incomplete stages throughout, not only the result.

Actual command kinds checked:

- `animation.upsert`
- `asset.upsert`
- `audio_asset.upsert`
- `audio_cue.upsert`
- `input_action.add`
- `map.create`
- `map.paint`
- `map.tilesets.set`
- `object.add`
- `package_variable.add`
- `project.inventory.configure`
- `project.inventory.item.upsert`
- `project.variables.enable`
- `scene.actor.duplicate`
- `scene.actor.output_response.set`
- `scene.entity.add`
- `scene.entity.set`
- `scene.gameplay_group.set`
- `scene.machines.set`
- `scene.map.attach`
- `scene.menu.entry.upsert`
- `scene.menu.page.upsert`
- `scene.menu.set`
- `scene.pickup.upsert`
- `scene.response.set`
- `scene.restart.add`
- `state.add`
- `variable.add`

scene.machines.set is a public graph transaction, not permission for Studio to hide
references. Expose typed actor/property/input/destination selectors and permissions;
use discovered granular operations where suitable. Send the authored transaction
through project.apply_commands with revision checks. Keep incomplete documents
saveable; surface strict Run/build issues at the relevant author location.

## Graph and menu presentation

- Render ordinary and shared responses consistently: input/event -> decision ->
  branch actions -> terminal. Conditions observe preceding candidate writes; state
  changes at the terminal. Show Stay plainly without unnecessary loop spaghetti.
- Events select the actual receiver and its named input, with typed arguments.
  Show send and receive relationships on selection; keep them separate from local
  control-flow arrows. Do not draw one receiving machine per conditional alternative.
- Group nodes expose ordered membership, input and eligibility; inspection should
  explain skipped members. Target nodes expose query, found/missing branches and
  response-local capture. Probability shows percentage and seeded stream ownership.
- menu.open is currently a sole action on an ordinary machine root input route,
  with menu_ref; no State/Scene change. It is not allowed inside a terminal response
  flow or queued-event handler. Render the opener visibly from Player/Playing/B to
  the Menu component. Do not manufacture relay events to work around that placement.
- Menus are navigation/pause components, not mandatory text-only UI. The combat
  reference uses v2 list presentation. A graphical page uses scene_objects discovery
  (serialized presentation.kind=objects), ordinary placed UI objects and explicit
  menu bindings. Expose page editing in a proper workspace and selection details
  in the inspector; do not replace all authored UI with a cramped form.
- Object-menu public editing includes scene.menu.scope.set and
  scene.menu.binding.upsert/remove. Binding identity is object_ref; removing the
  binding keeps the object. Respect discovered schemas and ownership rules.
- Make the inventory catalog, pickup collector, owned-count/availability condition,
  draft choice and confirmed owner write inspectable. Confirm applies drafts;
  Cancel preserves committed equipment. Dynamic inventory is not arbitrary script
  execution, and this example does not implement potion use or equipment bonuses.
- Keep normal gameplay input disabled while the menu owns focus. Honor scope-host
  version 1, focus generations, held-input snapshots and audio-stop acknowledgements.
  Shell Resume returns to the open submenu; stopped gameplay sound is not replayed.

## Exact supported subset and limitations

Installed terminal responses admit at most 32 nodes per response plus whole-chain
budget checks. Existing rules still control assets, owners and Scene admission.
- Ordered group dispatch: ordinary response, tail continuation to Stay.
- Aggregation: ordinary response, all members in a named State.
- Probability: literal integer 0-100 percent, ordinary/shared contexts and independent
  instance streams, with rollback.
- Target query/capture: ordinary response; typed sends from ordinary/shared responses
  to machine, instance, bound Target or captured Target; input.apply respects ownership.
- Configured Manual/Follow camera, cardinal adjacent destinations, terrain/occupancy,
  approach-side interaction, scoped v2 object/list menus and pickups are available
  within the profile. No-target interaction is a no-op on device.

Typed/nested callable flows, broader group continuations/aggregation, runtime camera
commands, facing-relative/explicit-cell checked destinations, world/layer/group
visibility, explicit legacy scopes and mixed map/non-map or menu/non-menu packages
remain outside this device profile. They may be editable/previewable where discovery
permits; Studio must not promise export. Strict Run remains distinct from Draft Run.

Current arena controls remain cardinal movement, A attack/interact, B menu (B restart
after loss/win). L menu, B inspect/held-facing, eight directions and no-target Wait
are Chapter 1 future work, not part of this handoff. The arena is one room; Potion
only collects, Shield selection stores a value, defeated art remains visible, and
there is no HP/hit/miss display. These are content gaps, not evidence that typed
combat effects are absent. Build visible combat feedback next through authored tools.

## GUI acceptance and completion

Recreate the current arena through visible Studio operations, checkpointing unfinished
source and using undo/redo. Duplicate a complete Enemy, change probability and target
bindings, configure one pickup and draft, and trace Damage before the ordered turn.
Test exported source as well as preview; report missing editors/actions with the
public command/schema and authored path. A service script succeeding is insufficient.
Do not implement Chapter 1 extensions speculatively. Send authoring failures back
before building the next milestone on the affected facility.
