"""Checked endpoint execution inside the existing preview candidate transaction."""
from copy import deepcopy
from .preview import PreviewError
from .preview_steps import checkpoint


def step(player, program, node, binding, values, trace):
    kind, reference, slot = binding
    world=player._world_context
    if world is None:raise PreviewError('checked destination requires world context')
    mark=checkpoint(player,'decision' if kind==19 else 'action',route_id=trace['route_id'],
                    node_id=node['node_id'],checked_destination=dict(kind=kind,slot=slot))
    yield mark
    if kind==19:
        query=world.checked_queries[reference] if isinstance(reference,str) else reference
        record,policy=world.resolved_query(query)
        evidence={}
        clear=not world.spatial.blocked(world,record,policy,evidence=evidence)
        if clear:
            x,y,width,height,dx,dy=record
            origin=(world.read(x),world.read(y))
            if origin[0]%width or origin[1]%height:raise PreviewError('checked actor is off grid')
            endpoint=(dx*width,dy*height) if policy in (5,6) else (origin[0]+dx*width,origin[1]+dy*height)
            dependencies={tuple(world.bindings[x][:2]),tuple(world.bindings[y][:2])}
            if policy in (1,6,8):
                for xs,ys,solid in world.spatial.actors:
                    dependencies.update((tuple(xs),tuple(ys)))
                    if solid is not None:dependencies.add(tuple(solid[0]))
            values[slot]=dict(record=record,policy=policy,origin=origin,endpoint=endpoint,
                epochs={key:world.write_epochs.get(key,0) for key in dependencies},consumed=False)
        else:values.pop(slot,None)
        port='when_true' if clear else 'when_false'
        mark.update(result=clear,selected_port=port,world_operands=[evidence])
        trace['decisions'].append(dict(node_id=node['node_id'],port=port,result=clear))
        return node[port]['next']
    if kind==22:
        if reference not in values or values[reference]['consumed']:raise PreviewError('checked alias unavailable')
        values[slot]=values[reference]
        return node['next']
    value=values.get(slot)
    if not value or value['consumed']:raise PreviewError('checked destination unavailable or consumed')
    if any(world.write_epochs.get(key,0)!=epoch for key,epoch in value['epochs'].items()):
        raise PreviewError('checked destination invalidated by world write')
    record=value['record'];x,y=record[:2]
    if (world.read(x),world.read(y))!=value['origin'] or world.spatial.blocked(world,record,value['policy']):
        raise PreviewError('checked destination became stale')
    writer=world.machines.index(program['machine_ref'])
    if any(world.bindings[i][3]!=writer or writer==255 for i in (x,y)):
        raise PreviewError('checked destination writer mismatch')
    movement=None
    if kind==21:
        from .animated_move_preview import capture
        movement=program['_preview_move_source']['moves'][reference]
        capture(player,movement) # Existing per-actor busy and ownership context.
    keys=[tuple(world.bindings[i][:2]) for i in (x,y)]
    if len(world.written|set(keys))>world.capacity or any(not -2**31<=v<2**31 for v in value['endpoint']):
        raise PreviewError('checked destination world capacity or coordinate range')
    world.written.update(keys)
    for key,coordinate in zip(keys,value['endpoint']):
        world.values[key]=coordinate
        world.write_epochs[key]=world.write_epochs.get(key,0)+1
    for alias in values.values():alias['consumed']=True
    if movement is not None:
        from .animated_move_preview import start
        start(player,movement,value['origin'])
    mark.update(completed=True,origin=value['origin'],destination=value['endpoint'])
    trace.setdefault('checked_moves',[]).append(dict(node_id=node['node_id'],animated=kind==21,origin=value['origin'],destination=value['endpoint']))
    return node['next']
