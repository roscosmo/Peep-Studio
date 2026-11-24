"""Authored coordinated presentation; no generated events or gameplay."""
from functools import lru_cache

ACTION = 'presentation.start'
FIELD = 'presentation_groups'
CAPABILITY = {
    'version': 1, 'schema': 'schemas/authoring/coordinated-presentation-v1.schema.json',
    'source_field': 'machine_logic.presentation_groups',
    'commands': ['scene.machines.set'], 'action_kind': ACTION,
    'action_fields': ['group_ref'], 'owner': 'ordinary_machine', 'requires_map': True,
    'host_editing': True, 'host_preview': True, 'export': True, 'runtime': True,
    'status': 'development_restricted', 'hardware_validation': 'reference_fixture_tested',
    'hardware_test_date': '2026-11-16',
    'maximum_groups': 64, 'maximum_total_members': 64, 'maximum_clip_steps': 12,
    'directions': ['up', 'down', 'left', 'right', 'up_left', 'up_right', 'down_left', 'down_right'],
    'capture': 'actor_origin_and_named_facing_at_start',
    'position': 'presentation_only_grid_relative_attachment',
    'completion': 'receipt_backed_direct_named_input',
    'completion_order': 'members_in_declaration_order_then_group_when_all_received',
    'completion_arguments': False, 'overlapping_active_members': 'reject_transaction',
    'pause_menu_and_shell': 'preserve_remaining_duration', 'scene_exit': 'cancel_without_completion',
    'default_restoration': 'underlying_visual_after_member_receipt',
    'gameplay': 'authored_completion_responses', 'legacy_behavior': 'unchanged',
}



@lru_cache(maxsize=1)
def validator():
    from jsonschema import Draft202012Validator
    from pathlib import Path
    import json
    schema = Path(__file__).resolve().parents[3] / 'schemas/authoring/coordinated-presentation-v1.schema.json'
    return Draft202012Validator(json.loads(schema.read_text(encoding='utf-8')))


def configuration(scene):
    from .clip_group_source import lower, ClipGroupSourceError
    graph = scene.get('machine_logic', {})
    source = graph.get(FIELD)
    if source is None:
        return None
    if 'map_scene' not in graph:
        return source  # World projection already checked the authored identities.
    from .world_reference_project import declarations
    from .facing_source import DIRECTIONS
    machines = {m['machine_id']: i for i,m in enumerate(graph['machines'])}
    events = {e['event_id']: i for i,e in enumerate(graph['events'])}
    objects = {o['object_id']: i for i,o in enumerate(scene['objects'])}
    positions = {p['object_ref']: p['entity_ref'] for p in graph.get('world_positions', [])}
    refs = {r['reference_id']: r for r in graph.get('world_references', [])}
    semantic_refs = {name: ref for name,ref,kind in declarations(graph)}
    spec = graph.get('map_scene', {})
    entities = {a['entity_ref']: i for i,a in enumerate(spec.get('occupancy', []))}
    behavior = graph.get('instance_behaviors', {})
    definitions = {b['behavior_id']: b for b in behavior.get('behaviors', [])}
    instances = {v['instance_id']: (i, {e['event_id']:j for j,e in enumerate(
        definitions[v['behavior_ref']]['machine_logic']['events'])}) for i,v in enumerate(behavior.get('instances', []))}
    # Shape validation precedes interpreting any group fields.
    errors=list(validator().iter_errors(source))
    if errors: raise ClipGroupSourceError('presentation_groups: '+errors[0].message)
    clips={}
    for g in source['groups']:
        for m in g['members']:
            for name in ([m['animation_ref']] if 'animation_ref' in m else m['directional_clips'].values()):
                clips.setdefault(name,len(clips))
    lower(source, owners=machines, entities=entities, facings={k:i for i,k in enumerate(refs)},
          objects=objects, animations=clips, machines={k:(i,events) for k,i in machines.items()},instances=instances)
    for g in source['groups']:
        prefix='presentation_groups.groups['+g['group_id']+']'
        owner=next(m for m in graph['machines'] if m['machine_id']==g['owner_ref'])
        facing=refs[g['facing_ref']]
        ref=semantic_refs[g['facing_ref']]
        if facing.get('semantic')!='facing' or facing.get('writer')!={'kind':'machine','id':g['owner_ref']} or ref.owner_id!=g['entity_ref']:
            raise ClipGroupSourceError(prefix+': facing must belong to the actor and group owner')
        writes={w['object_ref']:set(w['properties']) for w in owner.get('object_writes',[])}
        for m in g['members']:
            required={'visual_ref'} | ({'visible'} if m.get('temporary_visible') else set())
            if positions.get(m['object_ref'])!=g['entity_ref'] or not required<=writes.get(m['object_ref'],set()):
                raise ClipGroupSourceError(prefix+': members require actor world binding and explicit visual/visibility ownership')
    return source


def clip_records(source):
    """Stable unique (object, owner, animation) table, shared by both encoders."""
    from .facing_source import DIRECTIONS
    result=[]
    for g in (source or {}).get('groups',[]):
        for m in g['members']:
            for animation in ([m['animation_ref']] if 'animation_ref' in m else [m['directional_clips'][d] for d in DIRECTIONS]):
                row=(m['object_ref'],g['owner_ref'],animation)
                if row not in result: result.append(row)
    return result


def check_action(graph, action, owner):
    from .clip_group_source import lower, ClipGroupSourceError
    if set(action)!={'kind','group_ref'}: raise ClipGroupSourceError('presentation.start requires group_ref')
    matches=[g for g in graph.get(FIELD,{}).get('groups',[]) if g['group_id']==action['group_ref']]
    if len(matches)!=1 or matches[0]['owner_ref']!=owner:
        raise ClipGroupSourceError('presentation.start requires its declared machine owner')


def validate_assets(scene,frames,animations):
    from .clip_group_source import lower, ClipGroupSourceError
    from .object_clips import ClipSpec
    if FIELD in scene.get('machine_logic',{}) and 'map_scene' not in scene['machine_logic']:
        raise ClipGroupSourceError('presentation_groups require a map Scene')
    objects={o['object_id']:o for o in scene.get('objects',[])}
    for obj,owner,animation in clip_records(scene.get('machine_logic',{}).get(FIELD)):
        target=objects[obj]; clip=animations.get(animation)
        if target['kind']!='sprite' or clip is None or not ClipSpec(tuple(zip(clip['frame_refs'],clip['frame_duration_ms']))).valid():
            raise ClipGroupSourceError('presentation_groups: member requires a valid bounded sprite clip')
        if any(f not in frames or (frames[f].width,frames[f].height)!=(target['width'],target['height']) for f in clip['frame_refs']):
            raise ClipGroupSourceError('presentation_groups: member frame dimensions must match object')
