"""Target-scoped authoring support for the public Studio service.

The source grammar is deliberately broader than one installed target.  This
module is the single public answer to a narrower question: what may Studio
create and run when the selected target is HW6 firmware 0?
"""

from __future__ import annotations

from collections import Counter
from copy import deepcopy
import hashlib
import json
from typing import Any

from .target_profile import TARGET_PROFILE_ID


CAPABILITY_VERSION = 3
ISSUE_CODE = "TARGET_AUTHORING_UNSUPPORTED"


def _support(*, author: bool, preview: bool, build: bool, installed: bool,
             hardware: str, projection: str | None = None) -> dict[str, Any]:
    result = {
        "author_save": author,
        "strict_preview": preview,
        "build_supported": build,
        "installed_runtime": installed,
        "hardware_qualification": hardware,
    }
    if projection is not None:
        result["build_projection"] = projection
    return result


INSTALLED = _support(author=True, preview=True, build=True, installed=True,
                     hardware="qualified_subset")
HOST_ONLY = _support(author=False, preview=False, build=False, installed=False,
                     hardware="not_applicable")


def capability() -> dict[str, Any]:
    """Return the versioned, machine-readable HW6 authoring surface."""
    installed = deepcopy(INSTALLED)
    host_only = deepcopy(HOST_ONLY)
    state_time_installed = deepcopy(installed)
    state_time_installed.update(
        hardware_qualification="native_and_browser_qualified_hardware_pending",
        build_projection="rsp1_v13_transaction_snapshot")
    result = {
        "version": CAPABILITY_VERSION,
        "target_profile_id": TARGET_PROFILE_ID,
        "reference_projects": {
            "current_canonical_pet": {
                "path": "examples/authoring/canonical_pet.peepproj",
                "authored_from_empty": True,
                "author_save": True,
                "strict_preview": True,
                "build_supported": True,
                "installed_runtime": True,
                "browser_qualification": "required_for_api161_release",
                "hardware_qualification": "pending",
            },
            "legacy_virtual_pet": {
                "path": "examples/authoring/virtual_pet.peepproj",
                "role": "preserved_regression_and_historical_hardware_reference",
            },
        },
        "policy": {
            "palette_rule": "offer_only_author_save_true",
            "strict_preview_rule": "all_reachable_semantics_require_strict_preview_true",
            "compatibility_read": True,
            "existing_unsupported_source": "load_save_inspect_remove_or_migrate",
            "new_unsupported_source": "transaction_rejected",
            "incomplete_supported_source": "saveable_but_run_and_build_blocked",
            "diagnostic_code": ISSUE_CODE,
            "diagnostic_field": "target_issues",
        },
        "contexts": {
            "ordinary_response": installed,
            "legacy_fixed_flowchart": installed,
            "shared_behavior": installed,
            "typed_callable_flow": _support(
                author=True, preview=True, build=True, installed=True,
                hardware="native_and_browser_qualified_hardware_pending",
                projection="expand_bounded_calls_to_terminal_response_program"),
            "actor_output_response": _support(
                author=True, preview=True, build=True, installed=True,
                hardware="reference_dungeon_tested",
                projection="lower_to_owned_ordinary_event_route"),
        },
        "actions": {
            "variables_objects_world_and_facing": {
                "ordinary_response": installed,
                "legacy_fixed_flowchart": installed,
                "shared_behavior": installed,
                "typed_callable_flow": _support(
                    author=True, preview=True, build=True, installed=True,
                    hardware="native_and_browser_qualified_hardware_pending",
                    projection="expand_bounded_calls_to_terminal_response_program"),
                "actor_output_response": _support(
                    author=True, preview=True, build=True, installed=True,
                    hardware="reference_dungeon_tested",
                    projection="lower_to_owned_ordinary_event_route"),
            },
            "play_sfx_play_clip_and_effects": {
                "ordinary_response": installed,
                "legacy_fixed_flowchart": installed,
                "shared_behavior": installed,
                "typed_callable_flow": _support(
                    author=True, preview=True, build=True, installed=True,
                    hardware="native_and_browser_qualified_hardware_pending",
                    projection="expand_bounded_calls_to_terminal_response_program"),
                "actor_output_response": _support(
                    author=True, preview=True, build=True, installed=True,
                    hardware="reference_dungeon_tested",
                    projection="lower_to_owned_ordinary_event_route"),
            },
            "send_and_typed_input": {
                "ordinary_response": installed,
                "shared_behavior": installed,
                "typed_callable_flow": host_only,
                "actor_output_response": host_only,
            },
            "animated_move": {
                "ordinary_response": installed,
                "shared_behavior": installed,
            },
            "projectile_launch": {
                "ordinary_response": installed,
                "shared_behavior": host_only,
            },
            "prefab_timers": {
                "shared_behavior": _support(
                    author=True, preview=True, build=True, installed=True,
                    hardware="trap_subset_confirmed_hw6_2026_11_29",
                    projection="instance_behaviors_v4_independent_deadlines"),
                "typed_callable_flow_inside_shared_behavior": _support(
                    author=True, preview=True, build=True, installed=True,
                    hardware="native_and_browser_qualified_hardware_pending",
                    projection="bounded_call_expands_into_prefab_timer_controls"),
                "periodic_or_random_delay": host_only,
            },
            "runtime_camera": {"all_contexts": host_only},
            "world_layer_group_visibility": {"all_contexts": host_only},
        },
        "conditions": {
            "variable_world_facing_collision_distance_destination": {
                "ordinary_response": installed,
                "legacy_fixed_flowchart": installed,
                "shared_behavior": installed,
            },
            "machine_state_and_local_time_in_ordinary_responses": state_time_installed,
            "inventory_compare": host_only,
            "probability": {
                "ordinary_response": installed,
                "shared_behavior": installed,
            },
            "group_aggregation": {
                "ordinary_response": installed,
                "installed_subset": "all_members_state_equals",
            },
        },
        "nodes": {
            "actions_decision_target_probability_group_and_terminal": installed,
            "typed_call_and_return": _support(
                author=True, preview=True, build=True, installed=True,
                hardware="native_and_browser_qualified_hardware_pending",
                projection="expand_bounded_calls_to_terminal_response_program"),
            "actor_output_response_graph": _support(
                author=True, preview=True, build=True, installed=True,
                hardware="reference_dungeon_tested",
                projection="lower_to_owned_ordinary_event_route"),
        },
        "source_reuse": {
            "actor_templates": _support(
                author=True, preview=True, build=True, installed=False,
                hardware="resolved_actor_qualified",
                projection="materialize_resolved_actor_before_encoding"),
            "project_behavior_links": _support(
                author=True, preview=True, build=True, installed=False,
                hardware="resolved_behavior_subset",
                projection="materialize_referenced_behavior_before_encoding"),
            "project_typed_flow_links": _support(
                author=True, preview=True, build=True, installed=False,
                hardware="native_and_browser_qualified_hardware_pending",
                projection="materialize_link_then_expand_bounded_calls"),
        },
        "presentation": {
            "graphical_inventory_quantity_text": installed,
            "list_inventory_quantity_text": host_only,
            "coordinated_presentation": _support(
                author=True, preview=True, build=True, installed=True,
                hardware="device_export_implemented_hardware_qualification_pending"),
        },
        "package_requirements": {
            "development_only": True,
            "all_scenes_map_bound": True,
            "minimum_visual_objects_per_scene": 0,
            "menu_components": "all_scenes_or_no_scenes",
            "inventory_requires_v2_menu_in_every_scene": True,
            "exact_installed_admission_required": True,
            "requirements_are_build_readiness_not_palette_support": True,
        },
    }
    # The old combined categories are retained for readers, but may not be
    # interpreted as support for every member action. Per-action rows win.
    actions = result['actions']
    feedback = deepcopy(actions['play_sfx_play_clip_and_effects'])
    for name in ('play_sfx', 'object.play_clip', 'object.cancel_clip', 'object.play_effect'):
        actions[name] = deepcopy(feedback)
    actions['object.set_visibility'] = {context:deepcopy(installed) for context in (
        'ordinary_response','legacy_fixed_flowchart','shared_behavior',
        'typed_callable_flow','actor_output_response')}
    for context in ('shared_behavior','typed_callable_flow'):
        actions['object.set_visibility'][context]['hardware_qualification']='visibility_fixture_confirmed_hw6_2026_12_02'
    actions['object.set_visibility']['semantics'] = 'visual_only; Self_or_owned_named_binding_in_prefabs; no_deactivation'
    for name in ('object.set_inversion','object.set_frame','object.clear_frame','object.select_visual'):
        actions[name] = {context:deepcopy(installed) for context in (
            'ordinary_response','shared_behavior','typed_callable_flow')}
        actions[name]['binding'] = 'Self_or_owned_named_visual; property_specific_write_authority'
        actions[name]['shared_behavior']['hardware_qualification'] = 'appearance_fixture_confirmed_hw6_2026_12_02'
        actions[name]['typed_callable_flow']['hardware_qualification'] = 'appearance_fixture_confirmed_hw6_2026_12_02'
        actions[name]['selector_compatible'] = name == 'object.set_inversion'
    actions['object.play_effect']['legacy_fixed_flowchart'] = deepcopy(host_only)
    actions['send_event'] = {context:deepcopy(installed) for context in (
        'ordinary_response','legacy_fixed_flowchart','shared_behavior',
        'typed_callable_flow','actor_output_response')}
    actions['typed_send_and_input_apply'] = {context:deepcopy(installed) for context in (
        'ordinary_response','shared_behavior','typed_callable_flow')}
    actions['typed_send_and_input_apply']['actor_output_response'] = deepcopy(host_only)
    actions['typed_send_and_input_apply']['limits'] = {
        'declared_receiver_and_payload_required':True,
        'dynamic_outgoing_payload_forwarding':False}
    actions['variables_objects_world_and_facing']['actor_output_response'] = deepcopy(host_only)
    actions['variables_objects_world_and_facing']['actor_output_exceptions'] = ['object.set_visibility']
    for category, names in (
        ('play_sfx_play_clip_and_effects',['play_sfx','object.play_clip','object.cancel_clip','object.play_effect']),
        ('send_and_typed_input',['send_event','typed_send_and_input_apply'])):
        actions[category]['deprecated_aggregate'] = True
        actions[category]['use_per_action_fields'] = names
    actions['play_sfx_play_clip_and_effects']['legacy_fixed_flowchart'] = dict(
        deepcopy(host_only), supported_subset=['play_sfx','object.play_clip','object.cancel_clip'])
    result['policy']['action_support_resolution'] = 'per_action_fields_override_deprecated_aggregates'
    return result


def _fingerprint(value: Any) -> str:
    data = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


def _issue(feature: str, path: str, message: str, value: Any) -> dict[str, str]:
    return {
        "code": ISSUE_CODE,
        "feature": feature,
        "path": path,
        "message": message,
        "fingerprint": _fingerprint(value),
    }


def _walk(value: Any, path: str):
    yield value, path
    if isinstance(value, dict):
        for key, child in value.items():
            yield from _walk(child, path + "." + str(key))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from _walk(child, f"{path}[{index}]")


def _response_issues(response: Any, path: str) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    if not isinstance(response, dict):
        return result
    for index, node in enumerate(response.get("nodes", [])):
        if not isinstance(node, dict):
            continue
        node_id = node.get("node_id", index)
        node_path = f"{path}.nodes[{node_id}]"
        condition = node.get("condition")
        if isinstance(condition, dict):
            if condition.get("kind") == "inventory.compare":
                result.append(_issue(
                    "inventory_compare", node_path + ".condition",
                    "Inventory predicates are not available on the selected target.", condition))
        for value, value_path in _walk(node, node_path):
            if not isinstance(value, dict):
                continue
            kind = value.get("kind")
            if kind in ("camera.follow", "camera.look_at"):
                result.append(_issue(
                    "runtime_camera_action", value_path,
                    "Runtime camera actions are not available on the selected target.", value))
            elif kind in ("visibility.world", "visibility.layer", "visibility.group"):
                result.append(_issue(
                    "runtime_visibility_action", value_path,
                    "World, layer and group visibility actions are not available on the selected target.", value))
    return result


def _graph_issues(graph: Any, path: str) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    if not isinstance(graph, dict):
        return result
    if graph.get("execution_scopes") is not None:
        result.append(_issue(
            "legacy_execution_scopes", path + ".execution_scopes",
            "Explicit legacy execution scopes are not available on the selected target; use the V2 Menu component.",
            graph["execution_scopes"]))
    for index, route in enumerate(graph.get("routes", [])):
        if not isinstance(route, dict):
            continue
        identity = route.get("route_id", index)
        result.extend(_response_issues(route.get("response"), f"{path}.routes[{identity}].response"))
    envelope = graph.get("instance_behaviors", {})
    if isinstance(envelope, dict):
        for behavior_index, behavior in enumerate(envelope.get("behaviors", [])):
            if not isinstance(behavior, dict):
                continue
            identity = behavior.get("behavior_id", behavior_index)
            result.extend(_graph_issues(
                behavior.get("machine_logic", {}),
                f"{path}.instance_behaviors.behaviors[{identity}].machine_logic"))
    return result


def issues(bundle) -> list[dict[str, str]]:
    """Return selected-target semantic issues without changing source validity."""
    if bundle.project.get("selected_target_profile") != TARGET_PROFILE_ID:
        return []
    result: list[dict[str, str]] = []
    for scene in bundle.scenes:
        scene_id = scene.get("scene_id", "unknown")
        scene_path = f"scenes[{scene_id}]"
        graph = scene.get("machine_logic", {})
        result.extend(_graph_issues(graph, scene_path + ".machine_logic"))
        map_source = scene.get("world", {}).get("map") or {}
        visibility = map_source.get("visibility")
        if visibility not in (None, {"world": True, "layers": []}):
            result.append(_issue(
                "world_visibility_configuration", scene_path + ".world.map.visibility",
                "Authored world/layer/group visibility configuration is not available on the selected target.",
                visibility))
    # Stable ordering is part of the public diagnostic contract.
    result.sort(key=lambda row: (row["path"], row["feature"], row["fingerprint"]))
    return result


def public_issues(bundle) -> list[dict[str, str]]:
    return [{key: value for key, value in row.items() if key != "fingerprint"}
            for row in issues(bundle)]


def introduced(before, after) -> list[dict[str, str]]:
    """Return unsupported authored occurrences introduced by one transaction.

    Fingerprints make edits to compatibility-only source count as new source,
    while stable authored identity paths allow unrelated edits and removals.
    """
    existing = Counter((row["feature"], row["path"], row["fingerprint"])
                       for row in issues(before))
    added: list[dict[str, str]] = []
    for row in issues(after):
        key = (row["feature"], row["path"], row["fingerprint"])
        if existing[key]:
            existing[key] -= 1
        else:
            added.append({key: value for key, value in row.items() if key != "fingerprint"})
    return added
