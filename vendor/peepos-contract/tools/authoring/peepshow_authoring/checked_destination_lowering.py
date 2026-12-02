"""Private checked-value projection after bounded callable expansion."""
from copy import deepcopy
from .response_program_wire import ResponseEncodingError


def lower(graph, holder=None):
    if graph.pop('checked_destinations', None) is None:
        return
    holder = holder or graph
    definitions = {d['destination_id']: d for d in holder.get('destinations', [])}
    for route in graph.get('routes', []):
        response = route.get('response')
        if not response: continue
        slots, origins, aliases = {}, {}, []
        path = 'routes[' + route['route_id'] + '].response'
        def slot(name):
            if name not in slots:
                if len(slots) >= 8: raise ResponseEncodingError(path, 'expanded checked values exceed eight slots')
                slots[name] = len(slots)
            return slots[name]
        for n in response['nodes']:
            if n['kind']=='destination.check':
                name=n['when_clear']['value_id'];slot(name)
                origins.setdefault(name,set()).add(n['destination_ref'])
            for a in n.get('actions',[]):
                if a['kind']=='_checked.alias':
                    aliases.append((a['source']['checked_destination_ref'],a['target']))
                    slot(a['target'])
        for _ in range(8):
            for source,target in aliases: origins.setdefault(target,set()).update(origins.get(source,()))
        used={n['node_id'] for n in response['nodes']}
        def identity(base):
            i=0
            while base+'.checked.'+str(i) in used:i+=1
            name=base+'.checked.'+str(i);used.add(name);return name
        rows=[]
        for n in response['nodes']:
            if n['kind']=='destination.check':
                rows.append(dict(node_id=n['node_id'],kind='decision',label=n.get('label','Cell clear'),
                    condition=dict(kind='destination.clear',destination_ref=n['destination_ref']),
                    when_true=dict(label='Clear',next=n['when_clear']['next']),
                    when_false=dict(label='Blocked',next=n['when_blocked']['next']),
                    _checked=(19,n['destination_ref'],slot(n['when_clear']['value_id']))))
                continue
            if n['kind']!='actions' or not any(a['kind'] in ('_checked.alias','destination.move_checked','movement.start_checked') for a in n['actions']):
                rows.append(n);continue
            segments=[]
            for a in n['actions']:
                kind=a['kind']; metadata=None
                if kind=='_checked.alias':
                    metadata=(22,slot(a['source']['checked_destination_ref']),slot(a['target']))
                elif kind in ('destination.move_checked','movement.start_checked'):
                    name=a['checked_destination']['checked_destination_ref'];reference=0
                    if kind=='movement.start_checked':
                        destinations=origins.get(name,set())
                        if not destinations:raise ResponseEncodingError(path, 'Animated Move has no captured destination')
                        # The source analysis checks actor/policy compatibility on every
                        # incoming path. The descriptor supplies identity/presentation;
                        # native StartCaptured uses the token endpoint, not its direction.
                        dest=sorted(destinations)[0];definition=definitions[dest]
                        descriptors=holder.setdefault('animated_moves',dict(version=1,moves=[]))['moves']
                        reference=len(descriptors)
                        move_id='checked_move_'+str(reference)
                        while any(m['move_id']==move_id for m in descriptors):move_id+='x'
                        move=dict(move_id=move_id,destination_ref=dest,**{k:deepcopy(v) for k,v in a.items() if k in ('duration_ms','clip','completion')})
                        if holder is graph:move.update(entity_ref=definition['entity_ref'],owner_ref=route['machine_ref'])
                        descriptors.append(move)
                    metadata=(21 if kind=='movement.start_checked' else 20,reference,slot(name))
                segments.append(([] if metadata else [a],metadata))
            names=[n['node_id']]+[identity(n['node_id']) for _ in segments[1:]]
            for i,(actions,metadata) in enumerate(segments):
                row=dict(node_id=names[i],kind='actions',actions=actions,next=names[i+1] if i+1<len(names) else n['next'])
                if metadata:row['_checked']=metadata
                rows.append(row)
        if len(rows)>32:raise ResponseEncodingError(path,'expanded checked response exceeds 32 nodes')
        response['nodes']=rows


def attach(programs, query_indexes):
    for program in programs.values():
        for node, (kind,reference,slot) in list(program.get('_checked_destinations',{}).items()):
            if kind==19:
                program['_checked_destinations'][node]=(kind,query_indexes[reference],slot)
