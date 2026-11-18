"""Incremental projectile definitions. Editing does not imply executable support."""
from copy import deepcopy
from functools import lru_cache
COMMANDS = ("scene.projectile.set", "scene.projectile.remove")
CAPABILITY = dict(version=1, status="implemented", source_field="machine_logic.projectiles",
    schema="schemas/authoring/projectile-v1.schema.json",
    commands=list(COMMANDS), command_schema="schemas/authoring/projectile-commands-v1.schema.json",
    draft_schema="schemas/authoring/incremental-projectile-v1.schema.json",
    action_kind="projectile.launch", host_editing=True, incomplete_save=True, undo_redo=True,
    host_preview=True, export=True, runtime=True, requires_authoring_mode="incremental_v1",
    requires_execution_semantics="terminal_order_v1", remove_policy="preserve_references_with_diagnostics",
    hardware_validation="reference_fixture_tested", hardware_test_date="2026-11-18",
    reusable_behaviors=False, callable_flows=False)

@lru_cache(maxsize=1)
def command_validator():
    import json
    from pathlib import Path
    from .authoring_foundation import schemas
    spec = json.loads((Path(__file__).resolve().parents[3] / CAPABILITY["command_schema"]).read_text(encoding="utf-8"))
    return schemas()[2].evolve(schema=spec)

def apply_command(scenes, command):
    from .project import _require_command_fields, _command_scene, ProjectCommandError
    from .authoring_foundation import graph
    setting = command["kind"] == COMMANDS[0]
    key = "projectile" if setting else "projectile_id"
    _require_command_fields(command, {"kind", "scene_id", key}, {"kind", "scene_id", key, "command_id"})
    errors = list(command_validator().iter_errors(command))
    if errors:
        raise ProjectCommandError("COMMAND_SHAPE_INVALID", errors[0].message)
    target = graph(_command_scene(scenes, command["scene_id"]))
    source = target.setdefault("projectiles", {"version": 1, "projectiles": []})
    rows = source["projectiles"]
    identity = command[key]["projectile_id"] if setting else command[key]
    index = next((i for i, row in enumerate(rows) if row["projectile_id"] == identity), None)
    if setting:
        if index is None: rows.append(deepcopy(command[key]))
        else: rows[index] = deepcopy(command[key])
    else:
        if index is None: raise ProjectCommandError("COMMAND_TARGET_UNKNOWN", "Unknown projectile")
        del rows[index]
        if not rows: target.pop("projectiles")
    return deepcopy(command)

def execution_issues(bundle):
    from .project import ValidationIssue
    issues = []
    for scene in bundle.scenes:
        graph = scene.get("machine_logic", {})
        path = "scenes[" + scene["scene_id"] + "].machine_logic"
        for i, row in enumerate(graph.get("projectiles", {}).get("projectiles", [])):
            base = path + f".projectiles.projectiles[{i}]"
            for key in ("owner_ref", "actor_ref", "object_ref", "group_ref", "search", "ms_per_step", "completion"):
                if not row.get(key):
                    issues.append(ValidationIssue("PROJECTILE_INCOMPLETE", base+"."+key, "Complete this projectile binding before execution"))
            machines = {m["machine_id"]: m for m in graph.get("machines", [])}
            entities = {e["entity_id"]: e for e in scene.get("world", {}).get("entities", [])}
            objects = {o["object_id"]: o for o in scene.get("objects", [])}
            groups = {g["group_id"] for g in scene.get("gameplay_groups", {}).get("groups", [])}
            events = {e["event_id"] for e in graph.get("events", [])}
            def invalid(suffix, message):
                issues.append(ValidationIssue("PROJECTILE_INVALID", base+suffix, message))
            for key,table in (("owner_ref",machines),("actor_ref",entities),("object_ref",objects),("group_ref",groups)):
                if row.get(key) and row[key] not in table: invalid("."+key,"Choose an existing reference")
            if not scene.get("world", {}).get("map"): invalid(".search","Projectile travel requires an attached map")
            owner=machines.get(row.get("owner_ref"),{})
            visual=objects.get(row.get("object_ref"),{})
            if visual and visual.get("kind")!="sprite":invalid(".object_ref","Choose a sprite for the projectile visual")
            if visual and owner:
                writes={w["object_ref"]:set(w["properties"]) for w in owner.get("object_writes",[])}
                if not {"x","y","visible","visual_ref"}.issubset(writes.get(row["object_ref"],set())):
                    invalid(".object_ref","Projectile owner needs explicit position, visibility and artwork write ownership")
            for entity in entities.values():
                bound={b["object_ref"] for b in entity.get("visual_bindings",[])}|{entity.get("visual_ref")}
                if row.get("object_ref") and row["object_ref"] in bound:
                    invalid(".object_ref","Use a separate non-occupying projectile sprite, not an entity's bound artwork")
            search=row.get("search") or {}
            for key in ("direction","range","stop_on_terrain"):
                if key not in search:invalid(".search."+key,"Complete the directional search")
            if search.get("direction")=="facing":
                refs={r["reference_id"]:r for r in graph.get("world_references",[])}
                facing=refs.get(row.get("facing_ref"),{})
                if facing.get("semantic")!="facing" or facing.get("target",{}).get("owner_id")!=row.get("actor_ref"):
                    invalid(".facing_ref","Choose the shooter's named facing reference")
            if search.get("blocker_group_ref") and search["blocker_group_ref"] not in groups:
                invalid(".search.blocker_group_ref","Choose an existing blocker group")
            for outcome in ("hit","miss","blocked"):
                destination=row.get("completion",{}).get(outcome,{})
                if destination.get("machine_ref") not in machines:invalid(".completion."+outcome+".machine_ref","Choose a completion machine")
                if destination.get("event_ref") not in events:invalid(".completion."+outcome+".event_ref","Choose a named completion event")
            if row.get("animation_ref") and row["animation_ref"] not in {a["animation_id"] for a in bundle.animations}:
                invalid(".animation_ref","Choose an existing projectile animation")
            impact=row.get('impact')
            if impact:
                behaviors={b['behavior_id']:b for b in graph.get('instance_behaviors',{}).get('behaviors',[])}
                instances={b['instance_id']:b for b in graph.get('instance_behaviors',{}).get('instances',[])}
                group=next((g for g in scene.get('gameplay_groups',{}).get('groups',[]) if g['group_id']==row.get('group_ref')), {})
                for member in group.get('members',[]):
                    behavior=behaviors.get(instances.get(member['instance_ref'],{}).get('behavior_ref'),{})
                    signature=behavior.get('interface',{}).get('input_arguments',{}).get(impact.get('input_ref'))
                    args=impact.get('arguments',{})
                    if signature is None or set(signature)!=set(args):
                        invalid('.impact','Every candidate must declare this typed input and its argument names')
                    elif any(not (type(args[k]) is bool if t=='boolean' else type(args[k]) is int and -2**31<=args[k]<2**31) for k,t in signature.items()):
                        invalid('.impact.arguments','Impact argument type or range differs from the receiver')
        rows=graph.get('projectiles',{}).get('projectiles',[])
        by_id={r['projectile_id']:r for r in rows}
        actors={};visuals={}
        for row in rows:
            actor=row.get('actor_ref');visual=row.get('object_ref');owner=row.get('owner_ref')
            if actor and actor in actors and actors[actor]!=(owner,visual) or visual and visual in visuals and visuals[visual]!=actor:
                issues.append(ValidationIssue('PROJECTILE_INVALID',path+'.projectiles','Each shooter needs consistent owner/artwork; independent shooters cannot share artwork'))
            actors[actor]=(owner,visual);visuals[visual]=actor
        for route in graph.get('routes',[]):
            for node in route.get('response',{}).get('nodes',[]):
                for action in node.get('actions',[]):
                    if action.get('kind')=='projectile.launch' and action.get('projectile_ref') in by_id and by_id[action['projectile_ref']].get('owner_ref')!=route['machine_ref']:
                        issues.append(ValidationIssue('PROJECTILE_INVALID',path+'.routes['+route['route_id']+'].response.nodes['+node['node_id']+']','Only the declared owner can launch this projectile'))
        pending = [(graph, path)]
        while pending:
            value, where = pending.pop()
            if isinstance(value, dict):
                if value.get("kind") == "projectile.launch":
                    rows=graph.get('projectiles',{}).get('projectiles',[])
                    if not any(r['projectile_id']==value.get('projectile_ref') for r in rows):
                        issues.append(ValidationIssue('PROJECTILE_INVALID',where+'.projectile_ref','Choose an existing projectile'))
                    if '.instance_behaviors.' in where or '.flowcharts' in where:
                        issues.append(ValidationIssue('PROJECTILE_CONTEXT_UNSUPPORTED',where,'Launch currently requires an ordinary machine response'))
                pending.extend((v, where+"."+k) for k,v in value.items())
            elif isinstance(value, list):
                pending.extend((v, where+f"[{i}]") for i,v in enumerate(value))
    return issues
