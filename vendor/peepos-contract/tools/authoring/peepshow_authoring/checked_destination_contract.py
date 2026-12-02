"""Checked-value source contracts; public authoring, preview and installed encoding."""
from functools import lru_cache
import json
from pathlib import Path

SCHEMA = "schemas/authoring/checked-destination-v1.schema.json"
CAPABILITY = {
    "version": 1,
    "status": "implemented",
    "schema": SCHEMA,
    "source_field": "machine_logic.checked_destinations",
    "requires_execution_semantics": "terminal_order_v1",
    "authoring_save": True,
    "host_preview": True,
    "device_export": True,
    "installed_runtime": True,
    "minimum_service_api": 165,
    "response_program_revision": 15,
    "hardware_validation": "not_tested",
    "commands": ["scene.machines.set", "scene.flowcharts.set", "scene.response.set",
                 "scene.response.remove", "project.flowchart.set", "project.flowchart.remove",
                 "scene.flowchart.link", "scene.flowchart.unlink", "scene.flowchart.make_independent"],
    "draft_response_schema": "schemas/authoring/incremental-checked-response-v1.schema.json",
    "requires_authoring_mode": "incremental_v1",
    "incomplete_save": True,
    "undo_redo": True,
    "semantic_diagnostics": "execution_issues",
    "scope_report": "project.validate.checked_destination_analysis",
    "implicit_migration": False,
    "existing_destination_parameter": "definition_id_unchanged",
    "unknown_version_policy": "reject_without_fallback",
    "self_checking_move": "deferred",
    "contract": {
        "value_type": "checked_destination",
        "producer_node": "destination.check",
        "consumers": ["destination.move_checked", "movement.start_checked"],
        "action_outcome_edges": False,
        "endpoint_resolution": "capture_on_clear_branch",
        "facing_write_after_capture": "does_not_redirect_or_invalidate_endpoint",
        "lifetime": "same_synchronous_response_invocation",
        "consume": "once_including_aliases",
        "flow_transfer": "explicit_parameters_output_bindings_and_joins",
        "writer_policy": "caller_must_already_own_captured_actor",
        "stale_value": "diagnostic_or_runtime_transaction_rollback",
        "animated_arrival": "separate_event_after_final_display_receipt",
        "resource_limits": "eight_slots_per_expanded_response_including_aliases",
    },
}


@lru_cache(maxsize=1)
def _schema_and_registry():
    from referencing import Registry, Resource
    root = Path(__file__).resolve().parents[3]
    files = (SCHEMA, "schemas/authoring/animated-move-v1.schema.json",
             "schemas/authoring/behavior-animated-move-v1.schema.json")
    documents = [json.loads((root / name).read_text(encoding="utf-8")) for name in files]
    registry = Registry().with_resources(
        (doc["$id"], Resource.from_contents(doc)) for doc in documents)
    return documents[0], registry


def validator(fragment=None):
    """Resolve only bundled contract resources; never retrieve schemas online."""
    from jsonschema import Draft202012Validator
    schema, registry = _schema_and_registry()
    if fragment is None:
        return Draft202012Validator(schema, registry=registry)
    if fragment not in schema["$defs"]:
        raise ValueError("Unknown checked-destination contract fragment: " + str(fragment))
    return Draft202012Validator({"$ref": schema["$id"] + "#/$defs/" + fragment}, registry=registry)


def validate_contract(source, *, fragment=None, path="machine_logic.checked_destinations"):
    """Structural evidence only, not scope/ownership/freshness or execution proof.

    Missing opt-in preserves existing source. Fragment values must be explicit.
    Validation does not insert defaults, resolve runtime values or mutate source.
    """
    if source is None and fragment is None:
        return []
    diagnostics = []
    for error in validator(fragment).iter_errors(source):
        suffix = "".join(f"[{part}]" if isinstance(part, int) else "." + part
                         for part in error.absolute_path)
        diagnostics.append({"code": "CHECKED_DESTINATION_STRUCTURE_INVALID",
                            "path": path + suffix, "message": error.message})
    return diagnostics
