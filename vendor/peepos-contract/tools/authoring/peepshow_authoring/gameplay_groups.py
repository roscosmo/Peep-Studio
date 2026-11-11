"""Versioned ordered gameplay groups; separate from visual visibility groups."""
from copy import deepcopy
from dataclasses import replace

COMMANDS = ('scene.gameplay_group.set', 'scene.gameplay_group.remove')
CAPABILITY = dict(version=1, field='gameplay_groups',
    schema='schemas/authoring/gameplay-groups-v1.schema.json',
    command_schema='schemas/authoring/gameplay-group-command-v1.schema.json',
    commands=list(COMMANDS), execution_semantics='terminal_order_v1',
    authoring_mode='incremental_v1', authoring_save=True, preview=True, device_export=False,
    node_kind='group', completion_field='next', maximum_members=8,
    maximum_groups=8, nested_groups=False, waits=False,
    contexts=['ordinary_response'], shared_behaviors=False, callable_flows=False,
    membership='ordered_explicit_entity_and_instance_pairs', visibility_independent=True,
    copy_membership='same_scene_actor_duplicate_appends', template_membership='explicit_destination_group_edit',
    eligibility='boolean_behavior_property_rechecked_before_delivery',
    delivery='member_and_causal_fifo_consequences_then_next_member',
    ordinary_event_order='unchanged_fifo', rollback='whole_root_transaction',
    lifecycle_inside_group=False, incomplete_references_saveable=True,
    aggregation='service.hello.group_aggregation',
    browser_qualified=False, hardware_qualified=False)


def apply(project, scenes, command):
    from .project import ProjectCommandError, _command_scene
    from .authoring_foundation import schemas
    if project.get('execution_semantics') != 'terminal_order_v1':
        raise ProjectCommandError('GAMEPLAY_GROUP_CONTRACT_REQUIRED', 'Groups require terminal_order_v1; no automatic migration')
    validator = schemas()[0].evolve(schema={'$ref':'gameplay-group-command-v1.schema.json'})
    error = next(validator.iter_errors(command), None)
    if error:
        raise ProjectCommandError('COMMAND_SHAPE_INVALID', error.message)
    scene = _command_scene(scenes, command['scene_id'])
    groups = scene.setdefault('gameplay_groups', dict(version=1, groups=[]))['groups']
    identity = command.get('group', {}).get('group_id', command.get('group_id'))
    old = next((g for g in groups if g['group_id']==identity), None)
    if command['kind'].endswith('.remove'):
        if old is None:
            raise ProjectCommandError('COMMAND_TARGET_UNKNOWN', 'Unknown gameplay group')
        groups.remove(old)
    elif old is None:
        groups.append(deepcopy(command['group']))
    else:
        groups[groups.index(old)] = deepcopy(command['group'])
    return deepcopy(command)


def structural(scene, path, issues):
    from .project import ValidationIssue
    groups = scene.get('gameplay_groups', {}).get('groups', [])
    ids = [g['group_id'] for g in groups]
    if len(ids) != len(set(ids)):
        issues.append(ValidationIssue('GAMEPLAY_GROUP_DUPLICATE', path+'.gameplay_groups', 'Duplicate group identity'))
    for i,g in enumerate(groups):
        for field in ('entity_ref','instance_ref'):
            values=[m[field] for m in g['members']]
            if len(values)!=len(set(values)):
                issues.append(ValidationIssue('GAMEPLAY_GROUP_DUPLICATE', f'{path}.gameplay_groups.groups[{i}].members', 'Duplicate '+field))


def node_records(scene):
    for route in scene.get('machine_logic', {}).get('routes', []):
        for node in route.get('response', {}).get('nodes', []):
            if node.get('kind')=='group':
                yield route, node


def admission(scene, group, problem, path):
    """Reject nested dispatch and lifecycle effects in a member's causal closure."""
    graph=scene.get('machine_logic',{})
    source=graph.get('instance_behaviors',{})
    instances={i['instance_id']:i for i in source.get('instances',[])}
    behaviors={b['behavior_id']:b for b in source.get('behaviors',[])}
    pending=[('instance',m['instance_ref'],group['input_ref']) for m in group['members']]
    visited=set()
    while pending:
        address=pending.pop()
        if address in visited:continue
        visited.add(address)
        if len(visited)>64:
            problem(path,'Group causal receiver proof exceeds 64 addresses');return
        kind,identity,event=address
        if kind=='instance':
            inst=instances.get(identity,{})
            behavior=behaviors.get(inst.get('behavior_ref'),{})
            selected=behavior.get('machine_logic',{})
            output=next((o for o in inst.get('output_responses',[]) if o['event_ref']==event),None)
            outgoing=[o for o in source.get('outgoing',[]) if o['instance_ref']==identity and o['event_ref']==event]
            if output or outgoing:
                for o in outgoing:pending.append(('machine',o['machine_ref'],o['target_event_ref']))
                rows=[output] if output else []
                selected=graph; kind='machine'
            else:rows=[r for r in selected.get('routes',[]) if r['event_ref']==event]
        else:
            bridges=[b for b in source.get('bridges',[]) if b['machine_ref']==identity and b['event_ref']==event]
            if bridges:
                for bridge in bridges:
                    if 'instance_ref' not in bridge:
                        problem(path,'Dynamic bridge queries inside group consequences are not supported');return
                    pending.append(('instance',bridge['instance_ref'],bridge['target_event_ref']))
                continue
            selected=graph
            rows=[r for r in graph.get('routes',[]) if r['machine_ref']==identity and r['event_ref']==event]
        flows={f['flowchart_id']:f for f in selected.get('flowcharts',[])}
        todo=list(rows);seen_flows=set()
        while todo:
            value=todo.pop()
            if isinstance(value,list):todo.extend(value);continue
            if not isinstance(value,dict):continue
            action=value.get('kind')
            if action=='interact_ahead':
                problem(path,'Dynamic interaction queries inside group consequences are not supported');return
            if action=='group':
                problem(path,'Nested group dispatch is not supported, including through queued outputs');return
            if action in ('menu.open','menu.close','exit_to_shell') or 'target_scene' in value:
                problem(path,'Member consequences cannot open/close menus, restart/exit Scenes, or enter shell');return
            if action=='send_event':
                if 'instance_ref' in value:pending.append(('instance',value['instance_ref'],value['event_ref']))
                else:pending.append((kind,identity if kind=='instance' else value['machine_ref'],value['event_ref']))
            elif action=='emit_output':pending.append(('instance',identity,value['event_ref']))
            elif action in ('call','run_flowchart'):
                ref=value.get('flowchart_ref')
                if ref not in seen_flows:
                    seen_flows.add(ref);todo.append(flows.get(ref))
            todo.extend(v for v in value.values() if isinstance(v,(dict,list)))


def prepare(bundle, *, programs=None):
    """Private proof view uses ordinary sends; execution retains the authored group boundary."""
    from .project import ValidationIssue
    issues=list(bundle.issues);scenes=deepcopy(list(bundle.scenes))
    for scene in scenes:
        spec=scene.pop('gameplay_groups', None)
        records=list(node_records(scene))
        # Aggregates must also diagnose missing groups and unsupported callers.
        from .group_aggregation import admit as admit_aggregates, has_nodes
        if spec is None and not records and not has_nodes(scene):continue
        prefix=f"scenes[{scene['scene_id']}]"
        def problem(path,message):
            issues.append(ValidationIssue('GAMEPLAY_GROUP_UNAVAILABLE',prefix+path,message))
        if bundle.project.get('execution_semantics')!='terminal_order_v1':
            problem('.gameplay_groups','Requires terminal_order_v1; existing contracts do not change')
        from .terminal_order import validate_destinations
        try:
            validate_destinations(scene.get('machine_logic',{}))
        except (ValueError, KeyError) as exc:
            problem('.machine_logic',str(exc))
        groups={g['group_id']:g for g in (spec or {}).get('groups',[])}
        admit_aggregates(scene,groups,problem)
        entities={e['entity_id']:e for e in scene.get('world',{}).get('entities',[])}
        source=scene.get('machine_logic',{}).get('instance_behaviors',{})
        instances={i['instance_id']:i for i in source.get('instances',[])}
        behaviors={b['behavior_id']:b for b in source.get('behaviors',[])}
        for gi,g in enumerate((spec or {}).get('groups',[])):
            for mi,member in enumerate(g['members']):
                path=f'.gameplay_groups.groups[{gi}].members[{mi}]'
                entity=entities.get(member['entity_ref']);instance=instances.get(member['instance_ref'])
                if entity is None:problem(path+'.entity_ref','Missing Scene entity')
                if instance is None:
                    problem(path+'.instance_ref','Missing behavior instance');continue
                if instance['entity']['owner_id']!=member['entity_ref']:
                    problem(path+'.instance_ref','Instance is not attached to this entity')
                behavior=behaviors.get(instance['behavior_ref'],{})
                if g['input_ref'] not in behavior.get('interface',{}).get('inputs',[]):
                    problem(path+'.instance_ref','Receiver does not declare group input '+g['input_ref'])
                eligibility=g.get('eligible_when')
                if eligibility:
                    prop=next((p for p in behavior.get('properties',[]) if p['name']==eligibility['property_ref']),None)
                    if prop is None or prop['value_type']!='bool':
                        problem(path+'.instance_ref','Eligibility requires a declared boolean behavior property')
        if programs is not None:
            programs[scene['scene_id']] = dict(groups=deepcopy(groups), nodes=[(r['route_id'],deepcopy(n)) for r,n in records])
        for route,node in records:
            if node['group_ref'] in groups:
                admission(scene, groups[node['group_ref']], problem, f".machine_logic.routes[{route['route_id']}].response.nodes[{node['node_id']}]")
            path=f".machine_logic.routes[{route['route_id']}].response.nodes[{node['node_id']}]"
            group=groups.get(node['group_ref'])
            if group is None:problem(path+'.group_ref','Missing gameplay group')
            # No generated source is persisted. Existing mixed-event admission
            # still proves every receiver and worst-case member expansion.
            identity, continuation = node['node_id'], node['next']
            node.clear();node.update(node_id=identity,kind='actions',
                actions=[dict(kind='send_event',instance_ref=m['instance_ref'],event_ref=group['input_ref'])
                         for m in group['members']] if group else [], next=continuation)
        # Group dispatch is not yet allowed in shared responses or callable flows.
        def nested(value, allowed):
            if isinstance(value,dict):
                if value.get('kind')=='group' and id(value) not in allowed:
                    problem('.machine_logic','Groups require an ordinary response node, not a shared behavior or flow')
                for child in value.values():nested(child,allowed)
            elif isinstance(value,list):
                for child in value:nested(child,allowed)
        nested(scene,set())
    return replace(bundle,scenes=tuple(scenes),issues=tuple(issues))


def attach(scene, programs):
    """Restore admitted group boundaries after common call/trigger expansion."""
    if programs is None:return
    scene['_gameplay_groups']=deepcopy(programs['groups'])
    for route_id,node in programs['nodes']:
        program=scene['_terminal_programs'][route_id]
        nodes=program['response']['nodes']
        index=next(i for i,n in enumerate(nodes) if n['node_id']==node['node_id'])
        nodes[index]=deepcopy(node)


def copied(scene, original_instance, new_instance):
    """Same-Scene duplication copies membership even when event links are not copied."""
    instance=next(i for i in scene['machine_logic']['instance_behaviors']['instances'] if i['instance_id']==new_instance)
    for group in scene.get('gameplay_groups',{}).get('groups',[]):
        if any(m['instance_ref']==original_instance for m in group['members']):
            group['members'].append(dict(entity_ref=instance['entity']['owner_id'],instance_ref=new_instance))


def iterate(player, node, trace, machine_ref, audio):
    from .preview import PreviewError
    from .preview_steps import checkpoint, annotate
    from .instance_preview import _Instance
    if getattr(player,'_group_active',False):
        raise PreviewError('nested_gameplay_group_unavailable')
    group=deepcopy(player._scene['_gameplay_groups'][node['group_ref']])
    record=dict(group_id=group['group_id'],members=deepcopy(group['members']),deliveries=[],completed=False)
    trace.setdefault('groups',[]).append(record)
    location=dict(route_id=trace['route_id'],node_id=node['node_id'],group_id=group['group_id'])
    yield checkpoint(player,'group',**location,operation='begin',members=deepcopy(group['members']))
    player._group_active=True
    saved_arguments=deepcopy(getattr(player,'_input_arguments',{}))
    saved_trace=player._machine_trace
    saved_audio_scope=getattr(player,'_audio_scope_context',None)
    try:
        for member in group['members']:
            world=player._world_context
            if world is None or member['instance_ref'] not in getattr(world,'ids',()):
                raise PreviewError('gameplay_group_receiver_missing')
            index=world.ids.index(member['instance_ref'])
            eligible=group.get('eligible_when')
            value=None
            if eligible:
                value=world.instance_snapshot()[index]['properties'][eligible['property_ref']]
            selected=eligible is None or value==eligible['value']
            row=dict(member,eligible=selected,eligibility_value=value,result='pending' if selected else 'skipped')
            record['deliveries'].append(row)
            yield checkpoint(player,'group',**location,operation='member',**deepcopy(row))
            if not selected:continue
            result=yield from annotate(player._iterate_chain(None,'GROUP','named',group['input_ref'],receiver=_Instance(index)),
                                      group_id=group['group_id'],group_member=member['instance_ref'])
            row['trace']=deepcopy(player._machine_trace)
            if player._machine_rejection:
                row['result']='rejected'
                raise PreviewError(player._machine_rejection)
            if len(audio)+len(result.audio_events)>8:
                raise PreviewError('event_chain_audio_capacity')
            audio.extend(result.audio_events)
            row['result']='settled_tentative'
            yield checkpoint(player,'group',**location,operation='member_complete',**deepcopy(row))
        record['completed']=True
        yield checkpoint(player,'group',**location,operation='complete')
    finally:
        player._input_arguments=saved_arguments
        player._group_active=False
        player._machine_trace=saved_trace
        player._terminal_response_trace=trace
        player._audio_scope_context=saved_audio_scope
        player._state_index=player._machine_indexes[player._machine_states[machine_ref]]
