"""Animated Move source editing and semantic diagnostics and public execution admission."""
from functools import lru_cache
import json
from pathlib import Path

COMMANDS = ("scene.animated_move.set", "scene.animated_move.remove")

CAPABILITY = {
    "version": 1,
    "status": "development_restricted",
    "schema": "schemas/authoring/animated-move-v1.schema.json",
    "source_field": "machine_logic.animated_moves",
    "action_kind": "movement.start",
    "busy_condition": "movement.busy",
    "commands": [*COMMANDS, "scene.machines.set", "scene.response.set", "scene.response.remove"],
    "command_schema": "schemas/authoring/animated-move-commands-v1.schema.json",
    "requires_authoring_mode": "incremental_v1",
    "draft_schema": "schemas/authoring/incremental-animated-move-v1.schema.json",
    "incomplete_save": True,
    "undo_redo": True,
    "locations": ["ordinary_machine_route", "ordinary_machine_response"],
    "callable_flows": False,
    "reusable_behaviors": True,
    "reusable_behavior_editing": {
        "schema": "schemas/authoring/behavior-animated-move-v1.schema.json",
        "draft_schema": "schemas/authoring/incremental-behavior-animated-move-v1.schema.json",
        "field": "instance_behaviors.behaviors[].animated_moves",
        "command_address": "behavior_ref",
        "actor": "self",
        "completion": "local_input",
        "host_editing": True, "host_preview": True, "export": True,
        "runtime": True, "hardware_validation": "reference_fixture_tested", "hardware_test_date": "2026-11-17",
        "status": "development_restricted",
    },
    "host_editing": True,
    "host_preview": True,
    "export": True,
    "runtime": True,
    "hardware_validation": "reference_fixture_tested", "hardware_test_date": "2026-11-17",
    "schema_validation": True,
    "semantic_diagnostics": "execution_issues",
    "execution_readiness": "explicit_terminal_responses_and_map_profile",
    "execution_locations": ["ordinary_machine_response", "reusable_behavior_response"],
    "requires_execution_semantics": "terminal_order_v1",
    "remove_policy": "preserve_references_with_diagnostics",
    "legacy_behavior": "unchanged",
    "logical_commit": "accepting_transaction",
    "completion": "final_display_receipt_queued_once",
    "camera_follow": "interpolated_visual_position",
    "busy_movement": "discard_and_require_neutral_rearm",
    "menu_shell": "freeze_remaining_duration",
    "scene_replacement": "cancel_without_arrival",
}

@lru_cache(maxsize=1)
def validator():
    from jsonschema import Draft202012Validator
    path = Path(__file__).resolve().parents[3] / CAPABILITY["schema"]
    return Draft202012Validator(json.loads(path.read_text(encoding="utf-8")))


def validate_contract(source):
    """Return structural diagnostics; this does not resolve or admit references.

    None represents existing source without the proposed field. Never insert
    defaults, migrate legacy movement, or mutate the caller's source.
    """
    if source is None:
        return []
    diagnostics = []
    for error in validator().iter_errors(source):
        suffix = "".join(f"[{part}]" if isinstance(part, int) else f".{part}"
                         for part in error.absolute_path)
        if error.validator == "required":
            missing = next((field for field in error.validator_value
                            if error.message == f"'{field}' is a required property"), None)
            if missing is not None:
                suffix += "." + missing
        diagnostics.append({"path": "machine_logic.animated_moves" + suffix,
                            "message": error.message})
    if not diagnostics:
        seen = set()
        for index, move in enumerate(source["moves"]):
            if move["move_id"] in seen:
                diagnostics.append({"path": f"machine_logic.animated_moves.moves[{index}].move_id",
                                    "message": "Duplicate move identity"})
            seen.add(move["move_id"])
    return diagnostics


def _walk(value, path):
    """Visit authored dictionaries without rewriting or resolving their identity."""
    pending = [(value, path)]
    while pending:
        row, where = pending.pop()
        if isinstance(row, dict):
            yield row, where
            pending.extend((v, where + "." + k) for k, v in row.items())
        elif isinstance(row, list):
            pending.extend((v, f"{where}[{i}]") for i, v in enumerate(row))


def execution_issues(bundle):
    """Preserve incomplete source; report semantic errors and unsupported execution contexts.

    Ordinary descriptors are validated here; shared descriptors are validated by
    behavior_animated_moves. Callable-flow movement remains unsupported.
    """
    from .project import ValidationIssue
    from .object_clips import ClipSpec
    issues = []
    def issue(path, message, code="ANIMATED_MOVE_INVALID"):
        issues.append(ValidationIssue(code, path, message))

    animations = {a["animation_id"]: a for a in bundle.animations}
    frames = {f.frame_id: f for f in bundle.frames}
    for scene in bundle.scenes:
        base = f"scenes[{scene['scene_id']}].machine_logic"
        graph = scene.get("machine_logic", {})
        from .behavior_animated_moves import issues as behavior_move_issues
        for bi, behavior in enumerate(graph.get("instance_behaviors", {}).get("behaviors", [])):
            local_path = base + f".instance_behaviors.behaviors[{bi}]"
            for suffix, message in behavior_move_issues(behavior):
                issue(local_path + suffix, message)

        source = graph.get("animated_moves")
        uses = [(row, path) for row, path in _walk(graph, base)
                if row.get("kind") in ("movement.start", "movement.busy") and not path.startswith(base + ".instance_behaviors")]
        if source is None and not uses:
            continue
        if bundle.project.get("execution_semantics") != "terminal_order_v1":
            issue(base, "Animated Move execution requires terminal_order_v1")
        machines = {m["machine_id"]: m for m in graph.get("machines", [])}
        events = {e["event_id"] for e in graph.get("events", [])}
        world = scene.get("world", {})
        entities = {e["entity_id"]: e for e in world.get("entities", [])}
        spec = world.get("map") or {}
        occupancy = {e["entity_ref"] for e in spec.get("occupancy", [])}
        destinations = {d["destination_id"]: d for d in graph.get("destinations", [])}
        references = {r["reference_id"]: r for r in graph.get("world_references", [])}
        objects = {o["object_id"]: o for o in scene.get("objects", [])}
        moves = {m["move_id"]: m for m in (source or {}).get("moves", [])}
        for diagnostic in validate_contract(source):
            issue(f"scenes[{scene['scene_id']}]." + diagnostic["path"], diagnostic["message"])
        if not spec:
            issue(f"scenes[{scene['scene_id']}].world.map", "Animated Move requires an attached map")
        for index, move in enumerate((source or {}).get("moves", [])):
            path = base + f".animated_moves.moves[{index}]"
            owner = machines.get(move.get("owner_ref"))
            entity = entities.get(move.get("entity_ref"))
            dest = destinations.get(move.get("destination_ref"))
            if owner is None:
                issue(path + ".owner_ref", "Choose an existing ordinary machine owner")
            if entity is None:
                issue(path + ".entity_ref", "Choose an existing Scene entity")
            else:
                if entity.get("position_writer") != move.get("owner_ref") or owner is None:
                    issue(path + ".owner_ref", "Move owner must be the entity's position writer")
                if move.get("entity_ref") not in occupancy:
                    issue(path + ".entity_ref", "Moving entity must be registered for map occupancy")
                bound = {b["object_ref"] for b in entity.get("visual_bindings", [])}
                if entity.get("visual_ref"):
                    bound.add(entity["visual_ref"])
                if not bound or any(b not in objects for b in bound):
                    issue(path + ".entity_ref", "Bind existing world artwork to the moving entity")
            if dest is None:
                issue(path + ".destination_ref", "Choose an existing checked destination")
            else:
                if dest.get("entity_ref") != move.get("entity_ref"):
                    issue(path + ".destination_ref", "Destination must belong to the moving entity")
                cell = dest.get("cell", {})
                if cell.get("kind") != "adjacent":
                    issue(path + ".destination_ref", "Animated Move v1 requires one adjacent cell; multi-cell travel is unavailable")
                if not dest.get("include_actors"):
                    issue(path + ".destination_ref", "Animated Move must check actor occupancy as well as terrain and bounds")
                if cell.get("direction") == "facing":
                    facing = references.get(cell.get("facing_ref"), {})
                    if facing.get("semantic") != "facing" or facing.get("target", {}).get("owner_id") != move.get("entity_ref"):
                        issue(path + ".destination_ref", "Facing-relative destination must use the moving entity's named Facing")
            completion = move.get("completion") or {}
            if completion.get("machine_ref") not in machines:
                issue(path + ".completion.machine_ref", "Choose an existing completion receiver")
            if completion.get("event_ref") not in events:
                issue(path + ".completion.event_ref", "Choose an existing named arrival event")
            clip = move.get("clip")
            if isinstance(clip, dict):
                obj = objects.get(clip.get("object_ref"))
                animation = animations.get(clip.get("animation_ref"))
                bindings = ({b["object_ref"] for b in entity.get("visual_bindings", [])} |
                            {entity.get("visual_ref")}) if entity else set()
                writes = {w["object_ref"]: set(w["properties"]) for w in (owner or {}).get("object_writes", [])}
                if obj is None or obj.get("kind") != "sprite" or clip.get("object_ref") not in bindings:
                    issue(path + ".clip.object_ref", "Walk clip requires a sprite bound to the moving entity")
                if "visual_ref" not in writes.get(clip.get("object_ref"), set()):
                    issue(path + ".clip.object_ref", "Move owner needs explicit visual_ref ownership for the walk sprite")
                if animation is None:
                    issue(path + ".clip.animation_ref", "Choose an existing animation")
                elif not ClipSpec(tuple(zip(animation['frame_refs'], animation['frame_duration_ms']))).valid():
                    issue(path + ".clip.animation_ref", "Walk animation must be a valid bounded clip")
                elif obj and any(f not in frames or (frames[f].width, frames[f].height) != (obj['width'], obj['height']) for f in animation['frame_refs']):
                    issue(path + ".clip.animation_ref", "Walk frames must match the bound sprite dimensions")

        # Validate all uses, including disconnected nodes, with exact authored paths.
        handled = set()
        def use(row, path, owner):
            handled.add(path)
            kind = row.get("kind")
            if kind == "movement.start" and ".actions[" not in path:
                issue(path, "movement.start must be an action")
            if kind == "movement.busy" and not (path.endswith(".condition") or ".guards[" in path):
                issue(path, "movement.busy must be a condition or guard")
            definition = "start_action" if kind == "movement.start" else "busy_condition"
            errors = list(validator().evolve(schema={"$defs": validator().schema["$defs"],
                "$ref": "#/$defs/" + definition}).iter_errors(row))
            if errors:
                issue(path, errors[0].message)
                return
            if kind == "movement.busy":
                if row["entity_ref"] not in entities:
                    issue(path + ".entity_ref", "Busy requires an existing Scene entity")
            else:
                move = moves.get(row["move_ref"])
                if move is None:
                    issue(path + ".move_ref", "Choose an existing Animated Move descriptor")
                elif owner != move.get("owner_ref"):
                    issue(path + ".move_ref", "Only the descriptor's ordinary machine owner may start it")

        def clear(conditions, proven):
            result = set(proven)
            result.update(c.get("destination_ref") for c in conditions if c.get("kind") == "destination.clear")
            return result

        from .destination_proof import dependencies, after_action
        reads = dependencies(graph, world=world)
        def actions(rows, proven, path):
            result = set(proven)
            for index, action in enumerate(rows):
                kind = action.get("kind", "")
                if kind == "movement.start":
                    move = moves.get(action.get("move_ref"))
                    if move and move.get("destination_ref") not in result:
                        issue(path + f"[{index}]", "Animated Move requires a clear destination check on every path after the last position/occupancy/used-facing write, move or effect-unknown call")
                result = after_action(result, action, reads)
            return result

        for ri, route in enumerate(graph.get("routes", [])):
            rp = base + f".routes[{ri}]"
            if "response" not in route and any(row.get("kind") in ("movement.start","movement.busy") for row,_ in _walk(route,rp)):
                issue(rp,"Animated Move execution requires an explicit event response")
            for row, path in _walk(route, rp):
                if row.get("kind") in ("movement.start", "movement.busy"):
                    use(row, path, route.get("machine_ref"))
            proven = clear(route.get("guards", []), set())
            proven = actions(route.get("actions", []), proven, rp + ".actions")
            for oi, outcome in enumerate(route.get("outcomes", [])):
                actions(outcome.get("actions", []), proven, rp + f".outcomes[{oi}].actions")
            response = route.get("response")
            if not response:
                continue
            nodes = {n["node_id"]: (i, n) for i, n in enumerate(response["nodes"])}
            pending = [(response["root"], frozenset(proven), frozenset())]
            steps = 0
            while pending:
                node_id, proof, visited = pending.pop()
                steps += 1
                if steps > 2048:
                    issue(rp + ".response", "Animated Move path proof exceeds its bounded validation budget")
                    break
                if node_id in visited or node_id not in nodes:
                    issue(rp + ".response", "Repair the cyclic or missing response connection before execution")
                    continue
                index, node = nodes[node_id]
                np = rp + f".response.nodes[{index}]"
                seen = visited | {node_id}
                kind = node["kind"]
                if kind == "actions":
                    after = actions(node["actions"], proof, np + ".actions")
                    pending.append((node.get("next"), frozenset(after), seen))
                elif kind == "decision":
                    condition = node["condition"]
                    yes, no = set(proof), set(proof)
                    if condition.get("kind") == "destination.clear":
                        yes.add(condition.get("destination_ref"))
                    elif condition.get("kind") == "destination.blocked":
                        no.add(condition.get("destination_ref"))
                    for branch, facts in (("when_true", yes), ("when_false", no)):
                        pending.append((node[branch]["next"], frozenset(facts), seen))
                elif kind != "return":
                    # Calls/typed/group nodes need their own proof transfer. Do not
                    # claim a safety proof by skipping unfamiliar execution nodes.
                    if any(row.get("kind") == "movement.start" for row, _ in _walk(response, np)):
                        issue(np, "Animated Move path validation currently supports decisions, actions and State terminals; this node requires later integration")
        for row, path in uses:
            if path not in handled:
                issue(path, "Animated Move is currently authorable only in ordinary machine routes/responses")
    return issues


def apply_command(scenes, command):
    """Edit one move without reconstructing machines or deleting references."""
    from copy import deepcopy
    from .project import _require_command_fields, _command_scene, ProjectCommandError
    from .authoring_foundation import graph
    setting = command["kind"] == COMMANDS[0]
    required = {"kind", "scene_id", "move" if setting else "move_id"}
    _require_command_fields(command, required, required | {"command_id", "behavior_ref"})
    scene = _command_scene(scenes, command["scene_id"])
    target = graph(scene)
    if "behavior_ref" in command:
        instances = target.get("instance_behaviors", {})
        target = next((b for b in instances.get("behaviors", [])
                       if b.get("behavior_id") == command["behavior_ref"]), None)
        if instances.get("version") != 3 or target is None:
            raise ProjectCommandError("COMMAND_TARGET_UNKNOWN", "Choose an existing local version-3 behaviour; linked definitions must be edited at their source")
    if setting:
        move = command["move"]
        if not isinstance(move, dict) or not isinstance(move.get("move_id"), str):
            raise ProjectCommandError("COMMAND_SHAPE_INVALID", "move requires move_id")
        source = target.setdefault("animated_moves", {"version": 1, "moves": []})
        rows = source["moves"]
        index = next((i for i, row in enumerate(rows) if row["move_id"] == move["move_id"]), None)
        if index is None:
            rows.append(deepcopy(move))
        else:
            rows[index] = deepcopy(move)
    else:
        source = target.get("animated_moves", {})
        rows = source.get("moves", [])
        index = next((i for i, row in enumerate(rows) if row["move_id"] == command["move_id"]), None)
        if index is None:
            raise ProjectCommandError("COMMAND_TARGET_UNKNOWN", "Unknown Animated Move")
        del rows[index]
        if not rows:
            target.pop("animated_moves")
    return deepcopy(command)
