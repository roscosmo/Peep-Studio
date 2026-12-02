"""Dependency transfer for checked movement; never grants type/write authority.

Typed calls are expanded before proof. Legacy calls and synchronous groups have
no effect summary and remain barriers. Queued sends cannot mutate this response.
"""


def dependencies(graph, behavior=None, world=None):
    rows = (behavior or graph).get('destinations', [])
    result = {}
    if behavior is not None:
        properties = behavior.get('properties', [])
        coordinates = {p['name'] for p in properties
                       if p.get('field') in ('entity_x', 'entity_y')}
        occupancy = {p['name'] for p in properties if p.get('value_type') == 'bool'}
        for row in rows:
            used = coordinates | (occupancy if row.get('include_actors') else set())
            if row.get('cell', {}).get('direction') == 'facing':
                used = used | {row['cell'].get('facing_ref')}
            result[row['destination_id']] = used if coordinates else None
        return result

    source = graph.get('map_scene') or (world or {}).get('map') or {}
    occupants = source.get('occupancy', [])
    references = {r['reference_id']: r.get('target', {})
                  for r in graph.get('world_references', [])}
    def aliases(names):
        targets = [references[n] for n in names if n in references]
        return set(names) | {n for n, target in references.items() if target in targets}
    for row in rows:
        actor = row.get('entity_ref')
        selected = [o for o in occupants if o.get('entity_ref') == actor]
        if not selected:
            result[row['destination_id']] = None
            continue
        used = set()
        for occupant in (occupants if row.get('include_actors') else selected):
            used.update(occupant.get(axis + '_ref') for axis in ('x', 'y'))
            if world is not None:
                used.update(occupant['entity_ref'] + '.' + axis for axis in ('x', 'y'))
            # Before map projection, coordinate declarations can be supplied by
            # the entity model rather than explicit occupancy x/y references.
            used.update(n for n, target in references.items()
                        if target.get('owner_id') == occupant.get('entity_ref')
                        and target.get('field') in ('entity_x', 'entity_y')
                        and target.get('asset_id') == source.get('asset_ref'))
            if row.get('include_actors'):
                used.add(occupant.get('solid_when', {}).get('reference_ref'))
        if row.get('cell', {}).get('direction') == 'facing':
            used.add(row['cell'].get('facing_ref'))
        used.discard(None)
        result[row['destination_id']] = aliases(used)
    return result


def after_action(proven, action, reads):
    kind = action.get('kind', '')
    if not isinstance(kind, str):
        return set()  # Shape validation reports the malformed action.
    if kind in ('destination.move', 'movement.start', 'run_flowchart', 'flow.call', 'call_flow'):
        return set()
    if kind.startswith(('world.', 'property.', 'facing.')):
        reference = action.get('reference_ref', action.get('property_ref'))
        if not isinstance(reference, str):
            return set()
        return {name for name in proven if reads.get(name) is not None
                and reference is not None and reference not in reads[name]}
    return set(proven)
