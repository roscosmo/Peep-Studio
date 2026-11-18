"""Named, inclusive actor distance predicates in map-cell units."""
from .imported_properties import ImportedPropertyError
METRICS = ('cardinal_steps', 'eight_direction_steps', 'straight_line_radius')

def parameters(row):
    metric, radius = row.get('metric'), row.get('radius')
    if metric not in METRICS or type(radius) is not int or not 0 <= radius <= 0xffffffff:
        raise ImportedPropertyError('distance requires a named metric and unsigned cell radius')
    return 9 + METRICS.index(metric), radius

def declarations(scene, refs):
    from .project import STABLE_ID
    graph = scene.get('machine_logic', {})
    rows = graph.get('distance_queries', [])
    if type(rows) is not list:
        raise ImportedPropertyError('distance_queries must be an array')
    if not rows:
        return []
    source = graph.get('map_scene', {})
    width, height = source.get('cell_width'), source.get('cell_height')
    if any(type(v) is not int or not 1 <= v <= 0xffffffff for v in (width, height)):
        raise ImportedPropertyError('distance queries require a valid map grid')
    result, seen = [], {q['query_id'] for q in graph.get('collision_queries', [])}
    for row in rows:
        if type(row) is not dict or set(row) != {'query_id','entity_ref','target_ref','metric','radius'}:
            raise ImportedPropertyError('invalid distance query fields')
        name = row['query_id']
        if type(name) is not str or not STABLE_ID.fullmatch(name) or name in seen:
            raise ImportedPropertyError('invalid or duplicate distance query_id')
        if row['entity_ref'] == row['target_ref']:
            raise ImportedPropertyError('distance query requires two distinct actors')
        coordinates = []
        for entity in (row['entity_ref'], row['target_ref']):
            actors = [a for a in source.get('occupancy', []) if a.get('entity_ref') == entity]
            if len(actors) != 1:
                raise ImportedPropertyError('distance actor requires exactly one occupancy declaration')
            for axis in ('x', 'y'):
                ref_kind = refs.get(actors[0].get(axis + '_ref'))
                if ref_kind is None:
                    raise ImportedPropertyError('distance actor coordinates must be declared')
                ref, kind = ref_kind
                if kind != 'int32' or ref.asset_id != source.get('asset_ref') or ref.owner_id != entity or ref.field != 'entity_' + axis:
                    raise ImportedPropertyError('distance coordinates must belong to their actor and map')
                coordinates.append(ref)
        kind, radius = parameters(row)
        result.append((name, *coordinates[:2], width, height, *coordinates[2:], kind, radius))
        seen.add(name)
    return result

CAPABILITY = dict(field='machine_logic.distance_queries', guard_kind='distance.compare',
    schema='schemas/authoring/distance-queries-v1.schema.json',
    metrics=list(METRICS), radius_min=0, radius_max=0xffffffff, units='map_cells',
    inclusive=True, result_type='bool', true_means='within', comparisons=['eq','ne'],
    commands=['scene.machines.set','scene.flowcharts.set'], host_editing=True,
    persisted=True, undo_redo=True, host_preview=True, read_only=True,
    reads='current_transaction', requires='two_distinct_admitted_actors_same_map_grid',
    walls='ignored', visibility='ignored', path_distance=False,
    failed_query='reject_transaction', hardware_validation='pending')
