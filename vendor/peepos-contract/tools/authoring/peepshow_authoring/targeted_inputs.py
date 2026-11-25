"""Typed, transaction-local targeting over the existing response/event executor."""
from copy import deepcopy
from dataclasses import dataclass, replace

from .directional_target import CAPABILITY as DIRECTIONAL_CAPABILITY

CAPABILITY = dict(version=6, schema='schemas/authoring/targeted-input-v1.schema.json',
    authoring_save=True, preview=True, device_export=True, browser_qualified=False,
    execution_semantics='terminal_order_v1', query_node='target', send_node='send_input',
    receiver_node='input.apply', input_declarations='behavior.interface.input_arguments', ordinary_input_declarations='machine.input_arguments',
    query_contexts=['ordinary_response','ordinary_callable_flow','shared_behavior_response','shared_callable_flow'], send_contexts=['ordinary_response','ordinary_callable_flow','shared_behavior_response','shared_callable_flow'],
    apply_contexts=['shared_behavior_response','ordinary_response','ordinary_callable_flow','shared_callable_flow'],
    compare_node='input.compare', compare_contexts=['ordinary_response','ordinary_callable_flow','shared_behavior_response','shared_callable_flow'],
    received_operand={'field':'received_argument_ref','lifetime':'current_receiver_response','other_operands':['literal','variable','self_property','world_reference']},
    types=['int32','boolean'], query='group_cell_ahead', ambiguity='reject_root_transaction',
    no_target='when_missing', selected_identity='response_local_captured_receiver',
    delivery='existing_fifo_after_sender_terminal', writes='receiver_owned_self_property_or_declared_variable',
    commands=['scene.response.set','scene.machines.set','scene.machine.set','scene.actor.set_bindings'], maximum_arguments=8,
    callable_target_parameters=True, ordinary_typed_receivers=True,
    received_comparisons=dict(operators=['eq','ne','lt','le','gt','ge'],
        operands=['literal','variable','self_property','world_reference'],
        boolean_operators=['eq','ne'],response_program_revision=12,
        bounded_variable_writes='saturate_to_declared_minimum_and_maximum'),
    callable_received_forwarding=True, dynamic_outgoing_payloads=False,
    shared_sender=True, shared_target_receiver='ordinary_machine', target_binding='instance.target_machine_ref', literal_arguments=True, directional_search=deepcopy(DIRECTIONAL_CAPABILITY))
KINDS = ('target','send_input','input.apply','input.compare')

@dataclass(frozen=True)
class InputDelivery:
    index: int
    arguments: tuple


@dataclass(frozen=True)
class MachineInputDelivery:
    machine_ref: str
    arguments: tuple


def valid_value(kind, value):
    return type(value) is bool if kind=='boolean' else type(value) is int and -2**31 <= value < 2**31


def _received_operand(value):
    return isinstance(value,dict) and set(value)=={'received_argument_ref'} and type(value['received_argument_ref']) is str and bool(value['received_argument_ref'])


def _compare(a, operator, b):
    return (a==b,a!=b,a<b,a<=b,a>b,a>=b)[('eq','ne','lt','le','gt','ge').index(operator)]


def prepare(bundle, programs=None, *, installed=False):
    from .project import ValidationIssue
    scenes=deepcopy(list(bundle.scenes));issues=list(bundle.issues)
    for scene in scenes:
        authored_scene=deepcopy(scene) if installed else None
        graph=scene.get('machine_logic',{})
        source=graph.get('instance_behaviors',{})
        behaviors={b['behavior_id']:b for b in source.get('behaviors',[])}
        instances={i['instance_id']:i for i in source.get('instances',[])}
        entities={e['entity_id']:e for e in scene.get('world',{}).get('entities',[])}
        groups={g['group_id']:g for g in scene.get('gameplay_groups',{}).get('groups',[])}
        signatures={b:deepcopy(v.get('interface',{}).get('input_arguments',{})) for b,v in behaviors.items()}
        original_graph=deepcopy(graph)
        authored_instances=deepcopy(instances)
        machines={m['machine_id']:m for m in graph.get('machines',[])}
        machine_signatures={mid:deepcopy(m.get('input_arguments',{})) for mid,m in machines.items()}
        variables={('scene',v['variable_id']):v for v in scene.get('variables',[])}
        variables.update({('package',v['variable_id']):v for v in bundle.project.get('package_variables',[])})
        records=[]
        path='scenes['+scene['scene_id']+'].machine_logic'
        def fail(where,message):issues.append(ValidationIssue('TARGETED_INPUT_INVALID',path+where,message))
        for mid,machine in machines.items():
            sig=machine_signatures[mid]
            if sig and bundle.project.get('execution_semantics')!='terminal_order_v1':fail('.machines['+mid+']','Typed inputs require terminal_order_v1')
            for event in sig:
                if event not in {e['event_id'] for e in graph.get('events',[])}:fail('.machines['+mid+'].input_arguments','Typed input must be a declared named event')
            machine.pop('input_arguments',None)
        for inst in instances.values():
            target_machine=inst.pop('target_machine_ref',None)
            if target_machine is not None:
                target=inst.get('target') or {}
                if target_machine not in machines:fail('.instance_behaviors.instances['+inst['instance_id']+'].target_machine_ref','Unknown Target machine')
                if target.get('owner_id') not in entities or target.get('asset_id')!=inst['entity']['asset_id']:
                    fail('.instance_behaviors.instances['+inst['instance_id']+'].target','Target must be an existing entity on the same map')
                # Event-only Target use does not need synthetic X/Y properties.
                if not any(p.get('owner')=='target' for p in behaviors.get(inst['behavior_ref'],{}).get('properties',[])):
                    inst['target']=None
        for bid,behavior in behaviors.items():
            interface=behavior.get('interface',{})
            if signatures[bid] and bundle.project.get('execution_semantics')!='terminal_order_v1':
                fail('.instance_behaviors.behaviors['+bid+'].interface.input_arguments','Typed inputs require terminal_order_v1')
            for event,signature in signatures[bid].items():
                if event not in interface.get('inputs',[]):fail('.instance_behaviors.behaviors['+bid+'].interface.input_arguments','Typed input must be a declared behavior input')
            interface.pop('input_arguments',None)
        refs={r['reference_id']:r for r in graph.get('world_references',[])}
        graphs=[(None,graph)]+[(bid,b['machine_logic']) for bid,b in behaviors.items()]
        for bid,g in graphs:
            for route in g.get('routes',[]):
                nodes=route.get('response',{}).get('nodes',[])
                specials=[n for n in nodes if n.get('kind') in KINDS]
                if not specials:continue
                where=('.instance_behaviors.behaviors['+bid+']' if bid else '')+'.routes['+route['route_id']+'].response'
                if bundle.project.get('execution_semantics')!='terminal_order_v1':fail(where,'Requires terminal_order_v1 without automatic conversion')
                targets={n['target_id']:deepcopy(n) for n in specials if n['kind']=='target'}
                if len(targets)!=sum(n['kind']=='target' for n in specials):fail(where,'Duplicate response target identity')
                # Prove selected references on every incoming path, never on No target.
                byid={n['node_id']:n for n in nodes};pending=[(route['response']['root'],frozenset(),frozenset())];work=0
                while pending:
                    nid,bound,visited=pending.pop();work+=1
                    if nid not in byid or nid in visited or work>1024:
                        fail(where,'Missing edge, cycle or excessive response path work');break
                    n=byid[nid];seen=visited|{nid};kind=n['kind']
                    if kind=='target':
                        pending.extend([(n['when_found']['next'],bound|{n['target_id']},seen),(n['when_missing']['next'],bound-{n['target_id']},seen)])
                    elif kind in ('decision','probability','group.aggregate','input.compare'):pending.extend((n[p]['next'],bound,seen) for p in ('when_true','when_false'))
                    elif 'next' in n:
                        if kind=='send_input' and 'target_ref' in n and n['target_ref'] not in bound:fail(where+'.nodes['+nid+']','Selected target requires a dominating Found branch')
                        pending.append((n['next'],bound,seen))
                for n in specials:
                    original=deepcopy(n);kind=n['kind'];at=where+'.nodes['+n['node_id']+']'
                    records.append((bid,route['route_id'],original))
                    if kind=='target':
                        from .directional_target import configuration, anchor_actor
                        try: search=configuration(n); actor_id=anchor_actor(scene,n) if search else n['actor_ref']
                        except ValueError as error: fail(at+'.search',str(error));search=None;actor_id=n.get('actor_ref')
                        actor=entities.get(actor_id);facing=refs.get(n.get('facing_ref'))
                        if search and search.get('blocker_group_ref') not in (None,*groups): fail(at+'.search.blocker_group_ref','Unknown blocker group')
                        if bid is not None:
                            if not search: fail(at,'Shared target queries require explicit directional search')
                            from .directional_target import bind_instance
                            bound=[]
                            for inst in authored_instances.values():
                                if inst['behavior_ref']!=bid: continue
                                try: bound.append(bind_instance(scene,behaviors[bid],inst,n))
                                except ValueError as error: fail(at,str(error))
                            if not bound: fail(at,'Query behavior requires a placed instance')
                            for resolved in bound:
                                aid=anchor_actor(scene,resolved) if search else resolved.get('actor_ref')
                                if aid not in entities: fail(at+'.actor_ref','Unknown bound actor')
                                if search and aid not in {r.get('entity_ref') for r in scene.get('world',{}).get('map',{}).get('occupancy',[])}: fail(at+'.actor_ref','Bound actor requires registered occupancy')
                            if bound:
                                actor_id=anchor_actor(scene,bound[0]) if search else bound[0]['actor_ref']
                                actor=entities.get(actor_id);facing=refs.get(bound[0].get('facing_ref'))
                        if n['group_ref'] not in groups:fail(at+'.group_ref','Unknown gameplay group')
                        if actor is None:fail(at+'.actor_ref','Unknown Scene entity')
                        if search and actor_id not in {r.get('entity_ref') for r in scene.get('world',{}).get('map',{}).get('occupancy',[])}: fail(at+'.actor_ref','Directional target requires registered map occupancy coordinates')
                        if (not search or search['direction']=='facing') and (facing is None or facing.get('semantic')!='facing' or facing.get('target',{}).get('owner_id')!=actor_id):
                            fail(at+'.facing_ref','Facing must be a named facing reference owned by the queried actor')
                        coordinate=next((r['reference_id'] for r in refs.values() if r.get('target',{}).get('owner_id')==actor_id and r['target'].get('field')=='entity_x'),str(actor_id)+'.x')
                        condition=dict(kind='world.compare',reference_ref=coordinate,operator='eq',value=0)
                        if bid is not None:
                            props=behaviors[bid].setdefault('properties',[])
                            query_owner='target' if original.get('actor_ref')=='target' else 'self'
                            prop=next((p for p in props if p.get('owner')==query_owner and p.get('field')=='entity_x'),None)
                            if prop is None:
                                names={p['name'] for p in props}; name='QueryOriginX'
                                while name in names: name+='x'
                                prop=dict(name=name,owner=query_owner,field='entity_x',value_type='int32',writable=False);props.append(prop)
                            if query_owner=='target' and not any(p.get('owner')=='target' and p.get('field')=='entity_y' for p in props):
                                names={p['name'] for p in props}; name='QueryOriginY'
                                while name in names: name+='y'
                                props.append(dict(name=name,owner='target',field='entity_y',value_type='int32',writable=False))
                            condition=dict(kind='property.compare',property_ref=prop['name'],operator='eq',value=0)
                        n.clear();n.update(node_id=original['node_id'],kind='decision',label='Target found',condition=condition,when_true=original['when_found'],when_false=original['when_missing'])
                    elif kind=='send_input':
                        actions=[]
                        if bid is not None and not n.get('target_ref'):
                            if not n.get('bound_target'):fail(at,'Shared sends require bound_target and an explicit instance Target machine binding')
                            # Private proof edges let the existing mixed-event admission
                            # see the real causal receiver. They never enter saved source.
                            event='typed.'+str(len(records))
                            used={e['event_id'] for e in g.get('events',[])}
                            while event in used:event+='x'
                            if not installed:
                                g.setdefault('events',[]).append(dict(event_id=event,display_name=event))
                                behaviors[bid].setdefault('interface',dict(inputs=[],outputs=[])).setdefault('outputs',[]).append(event)
                            for iid,inst in authored_instances.items():
                                if inst['behavior_ref']!=bid:continue
                                mid=inst.get('target_machine_ref')
                                if not inst.get('target') or mid not in machines:
                                    fail(at,'Instance '+iid+' requires its Target entity and target_machine_ref');continue
                                signature=machine_signatures[mid].get(n['event_ref'])
                                if signature is None or set(signature)!=set(n['arguments']) or any(not valid_value(t,n['arguments'].get(k)) for k,t in (signature or {}).items()):fail(at+'.arguments','Target receiver arguments must exactly match the declared names and primitive types')
                                if not installed:
                                    source.setdefault('outgoing',[]).append(dict(instance_ref=iid,event_ref=event,machine_ref=mid,target_event_ref=n['event_ref']))
                            actions=[dict(kind='emit_output',event_ref=event)]
                        elif 'machine_ref' in n:
                            mid=n['machine_ref'];signature=machine_signatures.get(mid,{}).get(n['event_ref'])
                            if signature is None or set(signature)!=set(n['arguments']) or any(not valid_value(t,n['arguments'].get(k)) for k,t in (signature or {}).items()):fail(at+'.arguments','Receiver arguments must exactly match the declared names and primitive types')
                            actions=[dict(kind='send_event',machine_ref=mid,event_ref=n['event_ref'])]
                        else:
                            if n.get('bound_target'):fail(at,'bound_target requires a shared behavior')
                            members=([dict(instance_ref=n['instance_ref'])] if 'instance_ref' in n else groups.get(targets.get(n.get('target_ref'),{}).get('group_ref'),{}).get('members',[]))
                            for member in members:
                                inst=instances.get(member['instance_ref']);signature=signatures.get((inst or {}).get('behavior_ref'),{}).get(n['event_ref'])
                                if signature is None:fail(at,'Receiver lacks a typed declaration for '+n['event_ref']);continue
                                if set(signature)!=set(n['arguments']) or any(not valid_value(t,n['arguments'].get(k)) for k,t in signature.items()):fail(at+'.arguments','Arguments must exactly match the declared names and primitive types')
                            actions=[dict(kind='send_event',instance_ref=m['instance_ref'],event_ref=original['event_ref']) for m in members]
                            if bid is not None and not installed:
                                # Admission-only causal proof. Actual execution restores the
                                # selected send node; these conservative edges never run.
                                mid=next(iter(machines)); event='typed.selected.'+str(len(records))
                                used={e['event_id'] for e in graph.get('events',[])}|{e['event_id'] for e in g.get('events',[])}
                                while event in used: event+='x'
                                graph.setdefault('events',[]).append(dict(event_id=event,display_name=event))
                                graph['routes'].append(dict(route_id=event,machine_ref=mid,event_ref=event,from_states=machines[mid]['states'],guards=[],actions=actions))
                                g.setdefault('events',[]).append(dict(event_id=event,display_name=event))
                                behaviors[bid]['interface'].setdefault('outputs',[]).append(event)
                                for iid,inst in authored_instances.items():
                                    if inst['behavior_ref']==bid: source.setdefault('outgoing',[]).append(dict(instance_ref=iid,event_ref=event,machine_ref=mid,target_event_ref=event))
                                actions=[dict(kind='emit_output',event_ref=event)]
                        n.clear();n.update(node_id=original['node_id'],kind='actions',actions=[] if installed else actions,next=original['next'])
                    elif kind=='input.compare':
                        if set(original)!={'node_id','kind','left','operator','right','when_true','when_false'} or original['operator'] not in ('eq','ne','lt','le','gt','ge'):
                            fail(at,'Compare requires left, operator, right and two labelled branches');continue
                        sides=[original['left'],original['right']]
                        received=[i for i,v in enumerate(sides) if _received_operand(v)]
                        if len(received)!=1:
                            fail(at,'Exactly one comparison operand must be a received argument');continue
                        received_side=received[0]; argument=sides[received_side]['received_argument_ref']; static=sides[1-received_side]
                        signature=(machine_signatures.get(route['machine_ref'],{}) if bid is None else signatures.get(bid,{})).get(route['event_ref'],{})
                        typ=signature.get(argument)
                        if typ not in ('int32','boolean'):
                            fail(at+'.'+('left' if received_side==0 else 'right'),'Received argument is not declared by this input');continue
                        condition=None; static_type=None
                        if isinstance(static,dict) and set(static)=={'value'}:
                            static_type='boolean' if type(static['value']) is bool else 'int32' if type(static['value']) is int and -2**31<=static['value']<2**31 else None
                            condition=dict(machine_ref=route['machine_ref'],state_ref=route['from_states'][0])
                        elif isinstance(static,dict) and set(static)=={'variable_scope','variable_ref'} and bid is None:
                            variable=variables.get((static['variable_scope'],static['variable_ref']))
                            static_type='boolean' if (variable or {}).get('value_type')=='bool' else 'int32' if variable else None
                            condition=dict(static,operator='eq',value=False if static_type=='boolean' else 0)
                        elif isinstance(static,dict) and set(static)=={'property_ref'} and bid is not None:
                            prop=next((p for p in behaviors[bid].get('properties',[]) if p['name']==static['property_ref']),None)
                            static_type='boolean' if (prop or {}).get('value_type')=='bool' else 'int32' if prop else None
                            condition=dict(kind='property.compare',property_ref=static['property_ref'],operator='eq',value=False if static_type=='boolean' else 0)
                        elif isinstance(static,dict) and set(static)=={'reference_ref'} and bid is None:
                            ref=refs.get(static['reference_ref'])
                            static_type='boolean' if (ref or {}).get('value_type')=='bool' else 'int32' if ref else None
                            condition=dict(kind='world.compare',reference_ref=static['reference_ref'],operator='eq',value=False if static_type=='boolean' else 0)
                        if condition is None or static_type!=typ or typ=='boolean' and original['operator'] not in ('eq','ne'):
                            fail(at,'Compare operands must exist, have the same type, and Boolean comparisons use eq/ne');continue
                        literal=isinstance(static,dict) and set(static)=={'value'}
                        n.clear();n.update(node_id=original['node_id'],kind='decision',label='Compare received value',condition=condition,when_true=original['when_true'],when_false=original['when_false'])
                        if literal and installed:n['_received_literal_compare']=True
                    elif bid is None:
                        key=(n.get('variable_scope'),n.get('variable_ref'));variable=variables.get(key)
                        machine=machines.get(route['machine_ref'],{})
                        typ=machine_signatures.get(route['machine_ref'],{}).get(route['event_ref'],{}).get(n['argument_ref'])
                        expected='boolean' if (variable or {}).get('value_type')=='bool' else 'int32'
                        owned=dict(scope=key[0],variable_ref=key[1]) in machine.get('variable_writes',[])
                        if variable is None or not owned:fail(at,'Typed application requires a variable declared writable by the receiving machine')
                        if typ!=expected or typ=='boolean' and n['operation']!='set':fail(at,'Input argument/variable type or arithmetic mismatch')
                        n.clear();n.update(node_id=original['node_id'],kind='actions',actions=[dict(kind='set_variable',variable_scope=key[0] or 'scene',variable_ref=key[1] or 'missing',operation='assign',value=(variable or {}).get('initial',0))],next=original['next'])
                    else:
                        prop=next((p for p in behaviors.get(bid,{}).get('properties',[]) if p['name']==n.get('property_ref')),None)
                        typ=signatures.get(bid,{}).get(route['event_ref'],{}).get(n['argument_ref'])
                        if prop is None or prop.get('owner')!='self' or not prop.get('writable') or prop.get('field')!='property' or prop.get('semantic'):
                            fail(at,'Typed application requires an ordinary writable Self property')
                        expected='boolean' if (prop or {}).get('value_type')=='bool' else 'int32'
                        if typ!=expected or typ=='boolean' and n['operation']!='set':fail(at,'Input argument/property type or arithmetic mismatch')
                        n.clear();n.update(node_id=original['node_id'],kind='actions',actions=[dict(kind='property.set' if installed or original['operation']=='set' else 'property.add',property_ref=original.get('property_ref','missing'),value=False if typ=='boolean' else 0)],next=original['next'])
        # Reject untyped delivery to required typed inputs. The generated proof sends
        # are excluded; they are not editable authoring source.
        original_graphs=[original_graph]+[b['machine_logic'] for b in original_graph.get('instance_behaviors',{}).get('behaviors',[])]
        for g in original_graphs:
            for route in g.get('routes',[]):
                stack=[route]
                while stack:
                    v=stack.pop()
                    if isinstance(v,list):stack.extend(v)
                    elif isinstance(v,dict):
                        if v.get('kind')=='send_event':
                            inst=instances.get(v.get('instance_ref'),{})
                            if v.get('event_ref') in signatures.get(inst.get('behavior_ref'),{}) or v.get('event_ref') in machine_signatures.get(v.get('machine_ref'),{}):fail('.routes['+route['route_id']+']','Typed inputs require send_input arguments')
                        stack.extend(v.values())
        for group in groups.values():
            for member in group['members']:
                inst=instances.get(member['instance_ref'],{})
                if group['input_ref'] in signatures.get(inst.get('behavior_ref'),{}):
                    fail('.gameplay_groups['+group['group_id']+']','Group turn inputs cannot require arguments')
        for bridge in source.get('bridges',[]):
            inst=instances.get(bridge.get('instance_ref'),{})
            if bridge.get('target_event_ref') in signatures.get(inst.get('behavior_ref'),{}):
                fail('.instance_behaviors.bridges','Use typed delivery instead of an untyped bridge')
        for outgoing in original_graph.get('instance_behaviors',{}).get('outgoing',[]):
            if outgoing['target_event_ref'] in machine_signatures.get(outgoing['machine_ref'],{}):fail('.instance_behaviors.outgoing','Typed inputs require send_input arguments')
        if programs is not None and (records or graph.get('projectiles') or any(signatures.values()) or any(machine_signatures.values())):
            programs[scene['scene_id']]=dict(records=records,signatures=signatures,instances=authored_instances,machine_signatures=machine_signatures,entities=deepcopy(entities),refs=deepcopy(refs),groups=deepcopy(groups))
            programs[scene['scene_id']].update(source_scene=dict(scene_id=scene['scene_id'],world=deepcopy(scene.get('world',{})),machine_logic=deepcopy(original_graph)),source_behaviors=deepcopy(original_graph.get('instance_behaviors',{}).get('behaviors',[])))
            if installed:programs[scene['scene_id']]['source']=authored_scene
    return replace(bundle,scenes=tuple(scenes),issues=tuple(issues))


def attach(scene, spec):
    if spec is None:return
    world=scene.get('_world_template')
    if world is None and any(bid is not None for bid,_,_ in spec['records']):raise ValueError('Shared targeted inputs require a map context')
    scene['_targeted_inputs']=deepcopy(spec)
    if world is not None:
        world.typed_signatures=spec['signatures']
        world.typed_instances=spec['instances']
        for iid,player in zip(getattr(world,'ids',[]),getattr(world,'players',[])):
            player._scene['_terminal_programs']=deepcopy(player._scene.get('_terminal_programs',{}))
            player._world_context.target_context=world
            player._scene['_typed_target_machine']=spec['instances'][iid].get('target_machine_ref')
            player._scene['_targeted_inputs']=deepcopy(spec)
    for bid,route,node in spec['records']:
        players=[scene] if bid is None else [p._scene for i,p in zip(world.ids,world.players) if spec['instances'][i]['behavior_ref']==bid]
        for target in players:
            program=target['_terminal_programs'][route]
            rows=program['response']['nodes'];index=next(i for i,n in enumerate(rows) if n['node_id']==node['node_id'])
            resolved=deepcopy(node)
            if bid is not None and node['kind']=='target':
                from .directional_target import bind_instance
                iid=next(i for i,p in zip(world.ids,world.players) if p._scene is target)
                behavior=next(b for b in spec['source_behaviors'] if b['behavior_id']==bid)
                resolved=bind_instance(spec['source_scene'],behavior,spec['instances'][iid],node)
            rows[index]=resolved


def select(player,node):
    from .preview import PreviewError
    from .world_operands_wire import FACING_STEPS
    spec=player._scene['_targeted_inputs'];world=player._world_context
    if hasattr(world,'target_context'):
        from copy import copy
        from types import SimpleNamespace
        current=world;world=copy(current.target_context);world.values=current.values;world.written=current.written
        player=SimpleNamespace(_scene=player._scene,_world_context=world)
    def value(entity,field,prop=''):
        owner='object:'+str(spec['entities'][entity]['local_id'])
        slot=next((i for i,r in enumerate(world.sources) if r.owner_id==owner and r.field==field and r.property_id==prop),None)
        if slot is None:raise PreviewError('target_operand_missing: '+entity+'.'+field)
        return world.read(slot)
    if 'search' in node:
        from .directional_target import select as select_directional
        return select_directional(player,node,value)
    facing=spec['refs'][node['facing_ref']]['target']['property_id']
    direction=value(node['actor_ref'],'property',facing)
    if type(direction) is not int or not 0<=direction<4:raise PreviewError('target_facing_invalid')
    dx,dy=FACING_STEPS[direction];spatial=world.spatial
    x=value(node['actor_ref'],'entity_x')+dx*spatial.cell_width
    y=value(node['actor_ref'],'entity_y')+dy*spatial.cell_height
    if not all(-2**31<=v<2**31 for v in (x,y)):raise PreviewError('target_coordinate_overflow')
    group=spec['groups'][node['group_ref']];matches=[];rows=[]
    snapshots={r['instance_id']:r for r in world.instance_snapshot()}
    for member in group['members']:
        entity=member['entity_ref'];eligible=group.get('eligible_when');actual=None
        if eligible:actual=snapshots[member['instance_ref']]['properties'][eligible['property_ref']]
        allowed=eligible is None or actual==eligible['value']
        pos=(value(entity,'entity_x'),value(entity,'entity_y'))
        hit=allowed and pos==(x,y)
        rows.append(dict(member,position=list(pos),eligible=allowed,eligibility_value=actual,matched=hit))
        if hit:matches.append(deepcopy(member))
    evidence=dict(cell_position=[x,y],members=rows,matches=matches)
    return matches,evidence


def iterate(player,node,trace,selected,sends):
    from .preview import PreviewError
    from .preview_steps import checkpoint
    location=dict(route_id=trace['route_id'],node_id=node['node_id'])
    if node['kind']=='input.compare':
        args=getattr(player,'_input_arguments',{})
        def operand(value):
            if _received_operand(value):
                name=value['received_argument_ref']
                if name not in args:raise PreviewError('typed_input_argument_missing')
                return args[name]
            if set(value)=={'value'}:return value['value']
            if set(value)=={'variable_scope','variable_ref'}:
                found=next(((i,player._scoped_variables[v['variable_id']]) for i,v in enumerate(player._graph['variables']) if player._scoped_variables.get(v['variable_id'],{}).get('variable_id')==value['variable_ref'] and player._scoped_variables[v['variable_id']]['scope']==value['variable_scope']),None)
                if found is None:raise PreviewError('typed_input_variable_missing')
                return player._variables[found[0]]
            world=player._world_context
            if set(value)=={'property_ref'}:
                if world is None or value['property_ref'] not in world.debug_properties:raise PreviewError('typed_input_property_missing')
                return world.read(world.debug_properties[value['property_ref']])
            if set(value)=={'reference_ref'}:
                spec=player._scene.get('_targeted_inputs',{});ref=spec.get('refs',{}).get(value['reference_ref'])
                if world is None or ref is None:raise PreviewError('typed_input_reference_missing')
                target=ref['target'];owner='object:'+str(spec['entities'][target['owner_id']]['local_id'])
                slot=next((i for i,r in enumerate(world.sources) if r.owner_id==owner and r.field==target['field'] and r.property_id==target.get('property_id','')),None)
                if slot is None:raise PreviewError('typed_input_reference_missing')
                return world.read(slot)
            raise PreviewError('typed_input_compare_operand_invalid')
        left,right=operand(node['left']),operand(node['right'])
        if type(left) is not type(right) or type(left) not in (int,bool) or type(left) is bool and node['operator'] not in ('eq','ne'):
            raise PreviewError('typed_input_compare_type_mismatch')
        passed=_compare(left,node['operator'],right);port='when_true' if passed else 'when_false'
        yield checkpoint(player,'decision',**location,condition=deepcopy(node),left=left,right=right,result=passed,selected_port=port)
        return node[port]['next']
    if node['kind']=='target':
        mark=checkpoint(player,'target',**location,operation='query',group_id=node['group_ref'])
        yield mark
        matches,evidence=select(player,node);mark.update(evidence)
        trace.setdefault('targets',[]).append(deepcopy(evidence))
        if len(matches)>1:raise PreviewError('target_ambiguous: '+','.join(m['entity_ref'] for m in matches))
        selected.pop(node['target_id'],None)
        if matches:selected[node['target_id']]=matches[0]
        port='when_found' if matches else 'when_missing';mark['selected_port']=port
        return node[port]['next']
    if node['kind']=='send_input' and ('machine_ref' in node or node.get('bound_target')):
        identity=node.get('machine_ref') or player._scene.get('_typed_target_machine')
        args=node['arguments'];signature=player._scene['_targeted_inputs']['machine_signatures'].get(identity,{}).get(node['event_ref'])
        if signature is None or set(args)!=set(signature) or any(not valid_value(t,args[k]) for k,t in signature.items()):raise PreviewError('typed_input_arguments_invalid')
        yield checkpoint(player,'target',**location,operation='enqueue',machine_id=identity,event_id=node['event_ref'],arguments=deepcopy(args))
        sends.append((MachineInputDelivery(identity,tuple(args.items())),node['event_ref']))
        return node['next']
    if node['kind']=='send_input':
        world=getattr(player._world_context,'target_context',player._world_context)
        member=selected.get(node.get('target_ref'))
        identity=node.get('instance_ref') or (member or {}).get('instance_ref')
        if identity is None or identity not in world.ids:raise PreviewError('target_reference_unbound')
        index=world.ids.index(identity)
        signature=world.typed_signatures[world.typed_instances[identity]['behavior_ref']].get(node['event_ref'])
        args=node['arguments']
        if signature is None or set(args)!=set(signature) or any(not valid_value(t,args[k]) for k,t in signature.items()):raise PreviewError('typed_input_arguments_invalid')
        yield checkpoint(player,'target',**location,operation='enqueue',instance_id=identity,event_id=node['event_ref'],arguments=deepcopy(args))
        sends.append((InputDelivery(index,tuple(args.items())),node['event_ref']))
        return node['next']
    world=player._world_context
    args=getattr(player,'_input_arguments',{})
    if node['argument_ref'] not in args:raise PreviewError('typed_input_argument_missing')
    if 'variable_ref' in node:
        index,definition=next(((i,player._scoped_variables[v['variable_id']]) for i,v in enumerate(player._graph['variables']) if player._scoped_variables.get(v['variable_id'],{}).get('variable_id')==node['variable_ref'] and player._scoped_variables[v['variable_id']]['scope']==node['variable_scope']), (None,None))
        if index is None:raise PreviewError('typed_input_variable_missing')
        value=args[node['argument_ref']]
        if node['operation']!='set':value=player._variables[index]+(value if node['operation']=='add' else -value)
        value=max(definition.get('minimum',0),min(definition.get('maximum',1),value))
        mark=checkpoint(player,'target',**location,operation='apply',argument_ref=node['argument_ref'],value=args[node['argument_ref']],variable_ref=node['variable_ref'],variable_scope=node['variable_scope'],before=player._variables[index])
        yield mark
        player._variables[index]=int(value)
        if node['variable_scope']=='package':player._package_variables[node['variable_ref']]=int(value)
        mark['after']=int(value)
        return node['next']
    value=args[node['argument_ref']];slot=world.debug_properties[node['property_ref']]
    operation=node['operation'];amount=-value if operation=='subtract' else value
    if operation!='set' and type(value) is not int:raise PreviewError('typed_input_arithmetic_type')
    detail={};mark=checkpoint(player,'target',**location,operation='apply',argument_ref=node['argument_ref'],value=value,property_ref=node['property_ref'],spatial_write=detail)
    yield mark
    old=world.actions
    try:
        world.actions=[*old,(slot,1 if operation=='set' else 2,amount)]
        world.write(len(old),0,evidence=detail)
    finally:world.actions=old
    return node['next']
