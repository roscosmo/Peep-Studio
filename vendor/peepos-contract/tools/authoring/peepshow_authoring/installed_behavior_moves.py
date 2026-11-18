"""Bind shared movement to admitted instance operands; no authored relay routes."""
from copy import deepcopy
from dataclasses import replace
from .machine_wire import require
from .world_operands_wire import decode_query_operands, decode_typed_operands, compile_query_operands
from .animated_move_wire import NONE


def bind(combined, world, scene, instances, positions):
    version=int.from_bytes(world.operands[4:8], 'little')
    tables=decode_query_operands(world.operands,len(world.machine_sources),len(world.flow_sources)) if version>=2 else decode_typed_operands(world.operands,len(world.machine_sources),len(world.flow_sources))
    bindings, guards, actions=tables[:3]
    queries=list(tables[3]) if len(tables)>3 else []
    kinds=list(tables[4]) if len(tables)>4 else [0]*len(queries)
    radii=list(tables[5]) if len(tables)>5 else [0]*len(queries)
    bound=[]
    from .behavior_presentation import bind as bind_visual
    for index, instance in enumerate(combined.instances.instances):
        source=combined.movement_sources[instance.behavior]
        if not source.animated_moves:continue
        behavior=combined.behaviors[instance.behavior]
        local=decode_query_operands(behavior.operands,1)
        for ordinal, move in enumerate(source.animated_moves['moves']):
            query_index=source.animated_move_queries[move['destination_ref']]
            x,y,w,h,dx,dy=local[3][query_index]
            kind=local[4][query_index] if len(local)>4 else 0
            require(kind in (1,4), 'Animated Move needs an occupied adjacent destination')
            query=(instance.bindings[x],instance.bindings[y],w,h,
                   instance.bindings[dx] if kind==4 else dx,dy)
            matches=[i for i,q in enumerate(queries) if tuple(q)==query and kinds[i]==kind and radii[i]==0]
            if matches:destination=matches[0]
            else:
                destination=len(queries);queries.append(query);kinds.append(kind);radii.append(0)
            require(bindings[query[0]][0]==3 and bindings[query[1]][0]==4 and
                    bindings[query[0]][1]==bindings[query[1]][1], 'Animated Move requires Self X/Y')
            row=deepcopy(move)
            row.update(instance=index,ordinal=ordinal,owner=instance.writer,
                       entity=bindings[query[0]][1],destination=destination,
                       event=behavior.logic.events.index(move['completion']['event_ref']),
                       owner_ref=combined.scene.machines[instance.writer])
            if 'clip' in row:
                visual=bind_visual(scene,instances[index],[dict(kind='object.play_clip',object_ref=row['clip']['object_ref'])],positions)[0]
                row['clip']['object_ref']=visual['object_ref']
            bound.append(row)
    if bound:
        world=replace(world,operands=compile_query_operands(bindings,guards,actions,queries,
            len(world.machine_sources),len(world.flow_sources),occupancy=kinds,radii=radii))
        combined=replace(combined,world=world)
    return combined,world,tuple(bound)


def records(bound, objects, clips):
    result=[]
    for row in bound:
        obj=clip=NONE;timing=repeat=repeats=0
        if 'clip' in row:
            spec=row['clip'];obj=objects[spec['object_ref']]
            clip=clips[spec['object_ref'],row['owner_ref'],spec['animation_ref']]
            timing={'preserve':1,'fit':2}[spec['timing']]
            repeat={'once':1,'count':2,'until_arrival':3}[spec['repeat']['mode']]
            repeats=1 if repeat==1 else spec['repeat'].get('count',0)
        result.append((row['owner'],row['entity'],row['destination'],row['duration_ms'],obj,clip,
            timing,repeat,repeats,row['owner'],row['event'],row['instance']+1,row['ordinal']+1,0,0,0))
    return result
