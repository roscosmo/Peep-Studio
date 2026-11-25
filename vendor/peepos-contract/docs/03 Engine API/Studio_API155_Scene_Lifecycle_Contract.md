# API155 Scene lifecycle contract

Status: implemented for public incremental authoring and browser transport.
This is an authoring-data operation. It does not add a firmware command or
change installed Scene execution.

## Public command

`project.apply_commands` accepts:

```json
{
  "kind": "scene.delete",
  "scene_id": "scene-id",
  "command_id": "optional-stable-id"
}
```

The command uses the ordinary `project_revision` check and transaction. It is
atomic with every other command in the batch, participates in undo/redo, remains
unsaved until explicit `project.save`, and persists through save/reopen.

Deletion removes the selected Scene source and all content owned by that Scene,
including its machines, States, objects, map attachment, menus and Scene-local
editor layout. It does not delete independently catalogued maps, artwork, audio,
actor templates or project-level reusable definitions.

The last remaining Scene may be deleted. If the deleted Scene is the package
entry, `project.entry_scene` becomes `null`. PeepOS never creates a replacement
Scene and never selects another entry automatically. An empty incremental
project is therefore a supported saved authoring state.

## Reference policy

Incoming references from content outside the deleted Scene are preserved. This
includes Go to Scene destinations and project-level editor references. They are
not silently retargeted, deleted or repaired.

After deletion, validation reports each missing target at its authored path with
`AUTHORING_REFERENCE_UNRESOLVED`. The structurally valid unfinished project can
still be edited and saved. Strict Run and package Build remain blocked until the
author repairs the references and supplies an executable entry Scene.

Undo restores the original Scene identity, source path, owned content, package
entry and incoming references exactly. Redo reapplies the same deletion.

## Discovery

`service.hello.authoring_foundation.scene_lifecycle` publishes:

```json
{
  "commands": ["scene.delete"],
  "delete_last_scene": true,
  "delete_entry_scene": true,
  "entry_after_delete": null,
  "replacement_policy": "none",
  "owned_content": "removed_with_scene",
  "independent_assets": "preserved",
  "incoming_references": "preserved_with_authored_path_execution_issues",
  "save_incomplete": true,
  "strict_run_and_build": "blocked_until_repaired",
  "undo_redo": true
}
```

`service.hello.state_scene_graph.scene_commands` also includes
`scene.delete`. The command schema is published in
`schemas/authoring/incremental-commands-v1.schema.json`.

## Studio workflow

Studio should expose Delete Scene as a normal reversible project edit. It may
warn before deletion, but it must not invent an anchor Scene, replacement entry
or reference rewrite. After the transaction, Studio should display the returned
authored-path diagnostics and let the author repair each missing destination.

Create, rename, choose/clear package entry and delete remain independent public
operations. Graph-node movement is editor metadata and must not trigger preview
rendering or lifecycle changes.

## Acceptance

The qualified workflow is:

1. create an empty incremental project and add Main;
2. add another Scene and delete it;
3. undo and redo the deletion;
4. delete the package-entry Scene and verify entry becomes `null`;
5. delete the last Scene and verify no replacement is generated;
6. save/export, import/reopen and retain the empty project;
7. delete a referenced Scene and retain the exact incoming references with
   authored-path execution diagnostics;
8. verify invalid targets, stale revisions and a failed multi-command batch do
   not alter the project;
9. verify independent map assets survive deletion.

These checks qualify authoring and persistence. A project with no executable
entry remains intentionally unavailable to strict preview and package export.
