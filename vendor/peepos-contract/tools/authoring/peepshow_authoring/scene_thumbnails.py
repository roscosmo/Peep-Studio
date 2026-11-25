"""Dependency-scoped Scene entry thumbnails for Studio authoring."""
from copy import deepcopy
from dataclasses import replace

from .processing_cache import fingerprint


CAPABILITY = {
    "version": 1,
    "operation": "project.scene_thumbnails",
    "scene_filter": {"field": "scene_id", "optional": True, "cardinality": "one"},
    "scope_host": {"field": "scope_host", "optional": True, "version": 1},
    "unfiltered_behavior": "all_scene_entries",
    "filtered_behavior": "selected_scene_plus_transitive_scene_destinations",
    "dependency_policy": "scene_entry_transitive_v1",
    "cache_identity": "dependency_identity",
    "live_preview": "preserved",
    "excluded_invalidators": ["editor_layout", "unreferenced_scenes", "running_preview_state"],
}


def _scene_targets(value):
    result = set()
    pending = [value]
    while pending:
        item = pending.pop()
        if isinstance(item, dict):
            target = item.get("target_scene")
            if isinstance(target, str):
                result.add(target)
            pending.extend(
                child for key, child in item.items()
                if key not in ("editor", "layout") and isinstance(child, (dict, list, tuple))
            )
        elif isinstance(item, (list, tuple)):
            pending.extend(item)
    return result


def dependency_scene_ids(bundle, scene_id):
    by_id = {str(scene["scene_id"]): scene for scene in bundle.scenes}
    if scene_id not in by_id:
        raise KeyError(scene_id)
    # Project-level reusable definitions can contribute a Scene destination to
    # a selected call site. Keeping their destinations is conservative; editor
    # layout and actor-placement bookkeeping are not runtime dependencies.
    project_runtime = {
        key: value for key, value in bundle.project.items()
        if key not in ("editor", "scene_sources", "actor_templates")
    }
    shared_targets = _scene_targets(project_runtime)
    selected = {scene_id}
    pending = [scene_id]
    while pending:
        current = pending.pop()
        for target in _scene_targets(by_id[current]) | shared_targets:
            if target in by_id and target not in selected:
                selected.add(target)
                pending.append(target)
    return tuple(str(scene["scene_id"]) for scene in bundle.scenes
                 if str(scene["scene_id"]) in selected)


def selected_bundle(bundle, scene_id):
    selected_ids = dependency_scene_ids(bundle, scene_id)
    selected_set = set(selected_ids)
    indexes = [index for index, scene in enumerate(bundle.scenes)
               if str(scene["scene_id"]) in selected_set]
    scenes = tuple(bundle.scenes[index] for index in indexes)
    sources = tuple(bundle.scene_sources[index] for index in indexes)
    project = deepcopy(bundle.project)
    project["entry_scene"] = scene_id
    project["scene_sources"] = list(sources)
    project.pop("editor", None)
    templates = project.get("actor_templates")
    if isinstance(templates, dict) and isinstance(templates.get("placements"), list):
        templates["placements"] = [placement for placement in templates["placements"]
                                   if placement.get("scene_id") in selected_set]

    map_ids = set()
    maps = {record["asset_id"] for catalog in bundle.asset_catalogs
            for record in catalog.get("map_assets", [])}
    pending = list(scenes)
    while pending:
        item = pending.pop()
        if isinstance(item, str) and item in maps:
            map_ids.add(item)
        elif isinstance(item, dict):
            pending.extend(child for key, child in item.items()
                           if key not in ("editor", "layout"))
        elif isinstance(item, (list, tuple)):
            pending.extend(item)
    catalogs = tuple({
        **catalog,
        **({"map_assets": [record for record in catalog["map_assets"]
                           if record.get("asset_id") in map_ids]}
           if "map_assets" in catalog else {}),
    } for catalog in bundle.asset_catalogs)
    return replace(bundle, project=project, scenes=scenes, scene_sources=sources,
                   asset_catalogs=catalogs), selected_ids


def dependency_report(bundle, scene_id, selected_ids=None, selected=None):
    from .preview_dependencies import identities
    if selected is None:
        selected, computed_ids = selected_bundle(bundle, scene_id)
    else:
        computed_ids = tuple(str(scene["scene_id"]) for scene in selected.scenes)
    if selected_ids is None:
        selected_ids = computed_ids
    rows = identities(selected)
    ordered = [(identity, rows.get(identity)) for identity in selected_ids]
    identity = None if any(value is None for _, value in ordered) else fingerprint((
        CAPABILITY["dependency_policy"], scene_id, ordered,
    )).hex()
    return {
        "policy": CAPABILITY["dependency_policy"],
        "identity": identity,
        "scene_ids": list(selected_ids),
        "invalidated_by": [
            "selected_scene_runtime_source",
            "transitive_scene_destination_runtime_source",
            "referenced_visual_animation_audio_assets",
            "referenced_map_assets_and_source_files",
            "project_execution_semantics_and_shared_definitions",
            "target_profile",
        ],
        "excluded": list(CAPABILITY["excluded_invalidators"]),
    }


def build(bundle, scene_id, *, scope_host=False):
    selected, selected_ids = selected_bundle(bundle, scene_id)
    from .compiler import build_preview_package
    package = build_preview_package(selected, scope_host=scope_host)
    return package, dependency_report(bundle, scene_id, selected_ids, selected)
