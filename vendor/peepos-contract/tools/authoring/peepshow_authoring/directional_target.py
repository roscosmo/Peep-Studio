"""General bounded ray selection. Selection never sends or mutates gameplay."""
from .scene_collision_source import DIRECTIONS
MAX_RANGE = 256  # Versioned execution bound, not a timing knob.

def configuration(node):
    if 'search' not in node:
        return None
    s = node['search']
    if type(s) is not dict or not {'direction','range','stop_on_terrain'} <= s.keys() or set(s) - {'direction','range','stop_on_terrain','origin_cell','blocker_group_ref'}:
        raise ValueError('search requires direction, range and stop_on_terrain')
    if s['direction'] not in (*DIRECTIONS, 'facing') or type(s['range']) is not int or not 1 <= s['range'] <= MAX_RANGE or type(s['stop_on_terrain']) is not bool:
        raise ValueError('invalid search direction, range or terrain policy')
    if 'origin_cell' in s:
        c=s['origin_cell']
        if type(c) is not dict or set(c) != {'x','y'} or any(type(c[a]) is not int or not 0 <= c[a] <= 0x7fffffff for a in ('x','y')):
            raise ValueError('origin_cell requires nonnegative integer map cells')
    if 'blocker_group_ref' in s and (type(s['blocker_group_ref']) is not str or not s['blocker_group_ref']):
        raise ValueError('blocker_group_ref requires a group identity')
    return s

def anchor_actor(scene,node):
    """Explicit origins use any admitted grid descriptor, not that actor's position."""
    if 'actor_ref' in node: return node['actor_ref']
    search=configuration(node)
    if not search or 'origin_cell' not in search or search['direction']=='facing':
        raise ValueError('actor_ref is required for actor origin or facing')
    occupants=scene.get('world',{}).get('map',{}).get('occupancy',[])
    if not occupants: raise ValueError('directional selection requires registered map actors')
    return occupants[0]['entity_ref']

def select(player, node, value):
    from .preview import PreviewError
    from .world_operands_wire import FACING_STEPS
    s=configuration(node); spec=player._scene['_targeted_inputs']; world=player._world_context; spatial=world.spatial
    if spatial is None: raise PreviewError('directional_target_missing_map')
    def cell(entity):
        x,y=value(entity,'entity_x'),value(entity,'entity_y')
        if x % spatial.cell_width or y % spatial.cell_height:
            raise PreviewError('directional_target_off_grid: '+entity)
        c=(x//spatial.cell_width,y//spatial.cell_height)
        if not inside(c): raise PreviewError('directional_target_outside: '+entity)
        return c
    def inside(c): return 0 <= c[0] < spatial.width and 0 <= c[1] < spatial.height
    origin=tuple(s['origin_cell'][a] for a in ('x','y')) if 'origin_cell' in s else cell(node['actor_ref'])
    if not inside(origin): raise PreviewError('directional_target_origin_outside')
    direction=s['direction']
    if direction == 'facing':
        f=spec['refs'][node['facing_ref']]['target']; v=value(f['owner_id'],'property',f['property_id'])
        if type(v) is not int or not 0 <= v < len(FACING_STEPS): raise PreviewError('target_facing_invalid')
        dx,dy=FACING_STEPS[v]
    else: dx,dy=DIRECTIONS[direction]
    snapshots={r['instance_id']:r for r in world.instance_snapshot()}
    def members(group_id):
        group=spec['groups'][group_id]; rows=[]
        for m in group['members']:
            eligible=group.get('eligible_when'); actual=None
            if eligible: actual=snapshots[m['instance_ref']]['properties'][eligible['property_ref']]
            rows.append(dict(m,cell=list(cell(m['entity_ref'])),eligible=eligible is None or actual==eligible['value'],eligibility_value=actual))
        return rows
    targets=members(node['group_ref']); blockers=members(s['blocker_group_ref']) if 'blocker_group_ref' in s else []
    visited=[]
    def blocked(c, actors=True):
        return (not inside(c) or (s['stop_on_terrain'] and bool(spatial.collision[c[1]*spatial.width+c[0]])) or
                (actors and any(r['eligible'] and tuple(r['cell'])==c for r in blockers)))
    previous=origin; matches=[]; reason='range'
    for step in range(1,s['range']+1):
        c=(origin[0]+dx*step,origin[1]+dy*step)
        if dx and dy and (blocked((previous[0]+dx,previous[1])) or blocked((previous[0],previous[1]+dy))):
            reason='corner'; break
        if blocked(c,False): reason='terrain_or_bounds'; break
        visited.append(list(c))
        matches=[{k:r[k] for k in ('entity_ref','instance_ref')} for r in targets if r['eligible'] and tuple(r['cell'])==c]
        if matches: reason='target'; break
        if blocked(c): reason='actor'; break
        previous=c
    return matches,dict(origin_cell=list(origin),direction=[dx,dy],visited_cells=visited,stop_reason=reason,members=targets,blockers=blockers,matches=matches)

CAPABILITY = dict(field='search', directions=[*DIRECTIONS,'facing'], range_min=1,
    range_max=MAX_RANGE, units='map_cells', origin='actor_or_explicit_cell',
    actor_ref='required_for_actor_origin_or_facing', origin_included=False,
    target_group='group_ref', blocker_group='search.blocker_group_ref',
    terrain_policy='search.stop_on_terrain', diagonal='both_side_cells_clear',
    selection='nearest_eligible_cell', ambiguity='reject_root_transaction',
    visibility='ignored', side_effects=False, captured_identity='response_local',
    contexts=['ordinary_response','ordinary_callable_flow','shared_behavior_response','shared_callable_flow'], authoring_save=True, preview=True,
    device_export=True, export_requires_project_readiness=True,
    hardware_validation='pending', wire='GQT1_v3', shared_actor_refs=['self','target','scene_entity'], callable_capture='invocation_local', shared_legacy_query=False)


def bind_instance(scene, behavior, instance, node):
    """Resolve Self/Target origins without changing the authored shared definition."""
    from copy import deepcopy
    result=deepcopy(node)
    owner=result.get('actor_ref')
    if owner in ('self','target'):
        binding=instance.get('entity' if owner=='self' else 'target')
        if not binding: raise ValueError('Query '+owner+' actor binding is missing')
        result['actor_ref']=binding['owner_id']
        if result.get('search',{}).get('direction')=='facing' or 'search' not in result:
            references=scene['machine_logic'].get('world_references',[])
            ref=next((r for r in references if r['reference_id']==result.get('facing_ref') and r.get('semantic')=='facing' and r['target'].get('owner_id')==binding['owner_id']),None)
            if ref is None:
                prop=next((p for p in behavior.get('properties',[]) if p['name']==result.get('facing_ref') and p.get('owner')==owner and p.get('semantic')=='facing'),None)
                if prop is None: raise ValueError('Query facing requires an admitted facing reference of '+owner)
                ref=next((r for r in references if r.get('semantic')=='facing' and r['target'].get('owner_id')==binding['owner_id'] and r['target'].get('property_id')==prop['name']),None)
            if ref is None: raise ValueError('Bound actor facing has no admitted world reference')
            result['facing_ref']=ref['reference_id']
    return result
