# Saved actor templates

API108 completes the host save/place/apply/override workflow for the existing
Chest, Door and Patrol assemblies. Current API112 public map export compiles their
expanded source within [[Studio_Authored_Map_Export]]; the canonical instances
have passed hardware checks. This does not grant export to every template edit.
[[Placed_Actor_Assembly_Contract]] remains the component and
ownership authority. Templates expand to the same ordinary Scene components;
there is no additional game executor or runtime object hierarchy.

## Author workflow

1. Build an actor with ordinary placement, behavior and output-response tools.
   Select **Save as reusable object**, choose its name, and capture that validated
   authored setup. Preview state is never saved as a default.
2. Select the saved object, choose a cell, and explicitly supply its named external
   bindings: gameplay writer, target, output receiver, or collision property.
   Own visuals/properties are supplied by the template. Assets remain shared.
3. Author incoming game inputs where the game policy belongs. Placing a Patrol
   does not invent a turn scheduler. A generic interaction query can discover a
   Chest without a new input wire; a Patrol still needs a Take turn send.
4. Edit a linked object's component as an explicit override. Inspect which groups
   inherit and which are overridden. **Reset override** restores that group's
   current template default. Position and external bindings are placement-local.
5. Select a validated edited actor and **Apply setup to template**. Every linked
   placement receives new inherited defaults; explicit overrides, positions,
   bindings and existing incoming connections remain. An invalid resulting Scene
   rejects the entire edit, including changes in earlier rooms.
6. **Make independent** removes the link and preserves the complete effective
   source. Later template changes do not affect it. This is different from Reset.
   Remove a placement using the existing complete-actor removal command. Removing
   a template still in use is refused; it does not detach actors silently.

Both rooms retain their original gameplay. The canonical recipe saves Chest,
Door and Patrol templates and explicitly links each existing Scene-local Patrol B
to Patrol. No positions, input handlers, collision rules or turn ordering change.
The public-operation tests place additional template Chest/Door pairs and Patrols.

## Public operations and source

Discover `scene_machines.actor_assembly.templates`,
`actor-template-command-v1.schema.json` and `actor-templates-v1.schema.json`.
Use the existing revisioned `project.apply_commands` transaction.

| Command | Fields in addition to `kind` |
| --- | --- |
| `project.actor_template.capture` | `scene_id`, `instance_ref`, `template_id`, `display_name` |
| `project.actor_template.update_from_actor` | `scene_id`, `instance_ref`, `template_id` |
| `project.actor_template.remove` | `template_ref` |
| `scene.actor_template.place` | `scene_id`, `template_ref`, `instance_id`, `position`, `bindings` |
| `scene.actor_template.link` | `scene_id`, `template_ref`, `instance_ref`, `bindings` |
| `scene.actor_template.set_bindings` | `scene_id`, `instance_ref`, `bindings` |
| `scene.actor_template.override` | `scene_id`, `instance_ref`, `group`, `value` |
| `scene.actor_template.reset_override` | `scene_id`, `instance_ref`, `group` |
| `scene.actor_template.make_independent` | `scene_id`, `instance_ref` |

Capture and Apply are standalone transactions so their source actor has already
passed complete project validation. Other operations may share an ordered edit
batch. Capture returns `suggested_bindings` from the selected actor; placement
still requires an explicit binding map. Retargeting changes only supplied names.
Missing, unknown or incompatible bindings reject the edit. The current binding
names are stable service IDs; labels and kinds give Studio the named selections.
Binding paths identify the relevant component fields, never compiler addresses.

The existing `scene.actor.set_bindings` target-only operation remains available
for linked actors: it edits the declared target slot and keeps that link intact.
Position edits also remain ordinary placement edits. Other component changes use
explicit override operations; they never become silent inherited-source drift.

`project.actor_template.inspect` takes `template_ref` (null lists the library) and
returns definitions and linked placements. `project.actor.inspect.template_link`
is null for independent actors; otherwise it identifies the template, local
bindings and explicit overrides. It is not runtime state or evidence of execution.

Optional `project.actor_templates` stores version 1, definitions and placements.
Definitions contain a grid, captured behavior definition, owned components and
typed external binding slots. Placements contain Scene/instance/template identity,
bindings and override groups. Ordinary expanded Scene source remains saved and
inspectable. Load/edit validation rejects drift between a link and its effective
components. It never silently detaches, overwrites source or reconstructs lost
overrides. Existing projects without this field retain their existing semantics.

Template-local roles (`@self`, `@entity`, `@map`, `@visualN`, `@refN`, `@selectorN`)
are serialization identities supplied by capture, not strings an author should
construct. Binding locations contain null until explicitly resolved for a
placement. Inspect the named actor/asset/property in Studio. Own member IDs are
stable through updates so existing game sends and reference paths keep working.

## Inheritance and ownership boundaries

Overrides are explicit **component groups** in this version: property defaults,
visual objects, occupancy, interactions, selectors, output responses, output
bindings and Scene-State appearance overrides. An overridden group is independent
as a whole, even if only one value differs. Studio must say so; it must not imply
per-field inheritance. Reset restores the whole group. The geometry, binding
interface, member roles and behavior choice are not instance override groups.

Apply keeps the existing owned-member and external-slot interface. Changing that
interface requires a separately captured template or explicitly independent
actors; the backend will not guess how old bindings/overrides should migrate.
Changing an output response must retain its declared external slot locations.
These limits are explicit diagnostics, not automatic repairs.

Source templates survive deletion of the actor used to capture them. A compatible
map Scene can receive a saved template with explicit new bindings. Grid dimensions
must match. If the referenced shared behavior is absent, its captured definition
is added. If it already exists, it must match; the template cannot overwrite a
different shared definition that may control other actors. Behavior sharing is
Scene-scoped as before; assets are project-shared. Editing a shared behavior is
an explicit ordinary definition edit, not an instance assembly override.

Writers and their existing component write declarations travel as named external
bindings and are admitted through the same single-writer checks. Capture cannot
grant authority that the original setup did not declare. Incoming turn/check/loss
actions remain ordinary authored connections, outside the template. All runtime
delivery, rollback and preview traces use the existing mechanisms.

Only Scene-local placements can be linked for inherited editing. Imported map
markers remain map-owned; capture one as a template and place a local instance,
or duplicate it before linking. Updating a template must not mutate an imported
map shared by other rooms. Linking an existing local actor validates exact
equivalence; it does not replace a different setup without an explicit edit.

## Validation and qualification

The library allows at most 32 templates and 128 linked placements, subject to all
existing Scene/object/graph limits. Capture uses validated public source. Stored
library shape, binding paths and referenced shared assets are checked on load;
placement and Apply also undergo full Scene and behavior validation. Missing
assets and linked-source drift are errors. Unknown references never become no-ops.

`test_actor_templates.py` constructs the game from empty, saves templates through
the service, places independent pairs, changes defaults and overrides, exercises
explicit removal/detachment, crosses rooms, saves/reopens, undoes/redoes and
rejects invalid source/updates. Canonical progression and prior actor/response
tests remain regression evidence. Studio usability and device qualification are
separate; this checkpoint authorizes neither a GUI rollout nor a firmware flash.

Nested templates, runtime spawning, multi-behavior/Pickup/menu-owned assemblies
and explicit scope-partition assemblies retain the earlier stated exclusions.
These are not silently captured as partial reusable objects. This contract covers
complete reuse of the current Chest, Door and Patrol assembly types.
