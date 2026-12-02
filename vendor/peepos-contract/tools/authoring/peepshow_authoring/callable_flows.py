"""Typed, bounded calls expanded into the existing candidate response executor."""
from copy import deepcopy
from dataclasses import replace

MAX_DEPTH = 4
MAX_NODES = 32
CAPABILITY = dict(field='machine_logic.flowcharts', discriminator='parameters_and_outputs',
    schema='schemas/authoring/callable-flow-v1.schema.json',
    commands=['scene.flowcharts.set', 'scene.machines.set', 'scene.response.set'],
    invocation='response_call_node', call_node_kind='call', call_fields=['flowchart_ref','arguments','continuations'],
    types=['int32','boolean','direction','variable','object','visual','actor','property','facing','destination','event','selected_target','gameplay_group','checked_destination'],
    value_arguments=['literal','current_received_argument'], reference_access=['read','write'],
    actor_members=['x','y'], outputs='stable_identity_caller_continuation',
    maximum_depth=MAX_DEPTH, maximum_expanded_response_nodes=MAX_NODES,
    maximum_parameters=8, maximum_outputs=8, recursion=False, waits=False,
    graph_shape='bounded_acyclic_graph', branch_convergence=True,
    multiple_incoming_edges=True,
    converged_tail='executes_once_on_the_selected_path',
    writer_policy='caller_must_already_own_resolved_target',
    contexts=['ordinary_machine','shared_behavior'], project_definitions=True,
    legacy_fixed_reference_flows='unchanged', host_preview=True, runtime=True, export=True,
    runtime_encoded=False, build_projection='expand_bounded_calls_to_terminal_response_program', build_supported=True,
    received_value_parameters=['int32','boolean'], received_value_actions=['input.apply'],
    received_value_checks=['input.compare'], dynamic_event_payload_forwarding=False,
    visual_actions=['object.play_effect','object.play_clip','object.cancel_clip','object.set_visibility','object.set_inversion','object.set_frame','object.clear_frame','object.select_visual'],
    writable_bindings=dict(visual='ordinary object or reusable-behavior Self visual binding',
                           facing='ordinary named Facing reference or reusable-behavior Facing property'),
    trace_field='machine_execution.trace[].terminal_response.node_path',
    call_path_format='<call-node>/<flowchart-id>/<helper-node>', trace_action_completion=False)


class CallError(ValueError):
    def __init__(self, path, message):
        super().__init__(message)
        self.path = path


def prepare(bundle, *, debug_calls=None):
    from .project import ValidationIssue
    scenes = deepcopy(bundle.scenes)
    issues = list(bundle.issues)
    for scene in scenes:
        graphs = [(scene.get('machine_logic', {}), None, 'scenes['+scene['scene_id']+'].machine_logic')]
        for behavior in scene.get('machine_logic', {}).get('instance_behaviors', {}).get('behaviors', []):
            graphs.append((behavior['machine_logic'], behavior,
                graphs[0][2]+'.instance_behaviors.behaviors['+behavior['behavior_id']+'].machine_logic'))
        for graph, behavior, path in graphs:
            try:
                expand(graph, scene, behavior, bundle.project, path, debug_calls=debug_calls)
                from .checked_destination_lowering import lower as lower_checked
                lower_checked(graph, behavior)
            except (CallError, KeyError, TypeError, AttributeError) as exc:
                issues.append(ValidationIssue('FLOW_CALL_INVALID', getattr(exc,'path',path), str(exc)))
    return replace(bundle, scenes=tuple(scenes), issues=tuple(issues))


def expand(graph, scene, behavior, project, path, *, debug_calls=None):
    flows = {f['flowchart_id']: f for f in graph.get('flowcharts', []) if 'parameters' in f or 'outputs' in f}
    calls = any(n.get('kind') == 'call' for r in graph.get('routes', []) for n in r.get('response', {}).get('nodes', []))
    if not flows and not calls and not graph.get("checked_destinations"):
        return
    def fail(where, message):
        raise CallError(where, message)
    if project.get('execution_semantics') != 'terminal_order_v1':
        fail(path, 'Typed calls require terminal_order_v1; existing flows are not migrated')
    if len(flows) != sum('parameters' in f or 'outputs' in f for f in graph.get('flowcharts', [])):
        fail(path+'.flowcharts', 'Duplicate callable identity')
    if len(flows) > 16:
        fail(path+'.flowcharts', 'At most 16 callable definitions')

    def resolve(value, environment, where):
        if isinstance(value, list):
            return [resolve(v, environment, where) for v in value]
        if not isinstance(value, dict):
            return value
        if 'parameter_ref' in value:
            if set(value) - {'parameter_ref','member'}:
                fail(where, 'Invalid parameter expression')
            name = value['parameter_ref']
            if name not in environment:
                fail(where, 'Unknown parameter '+str(name))
            declaration, actual = environment[name]
            if declaration['type'] == 'actor':
                if 'member' not in value:
                    return actual
                if value.get('member') not in ('x','y'):
                    fail(where, 'Actor references require member x or y')
                return actual + '.' + value['member']
            if 'member' in value:
                fail(where, 'Only actor parameters have members')
            return deepcopy(actual)
        result = {}
        for key, child in value.items():
            if key in ('binding', 'facing_ref'):
                continue
            result[key] = resolve(child, environment, where)
        if 'facing_ref' in value:
            expression = value['facing_ref']
            if isinstance(expression, str):
                # Concrete query fields in the caller are not helper parameters.
                # Ordinary reference/ownership validation still applies later.
                result['facing_ref'] = expression
            elif (not isinstance(expression, dict) or set(expression) != {'parameter_ref'} or
                    expression['parameter_ref'] not in environment or
                    environment[expression['parameter_ref']][0]['type'] != 'facing'):
                fail(where, 'facing_ref requires a typed Facing parameter')
            else:
                actual = environment[expression['parameter_ref']][1]
                key = ('property_ref' if behavior is not None else 'reference_ref') if value.get('kind', '').startswith('facing.') else 'facing_ref'
                if key in result:
                    fail(where, 'Facing binding must not override a concrete reference')
                result[key] = deepcopy(actual)
        if 'binding' in value:
            binding = resolve(value['binding'], environment, where)
            if not isinstance(binding,dict) or set(binding) & set(result):
                fail(where, 'Binding must supply nonconflicting reference fields')
            result.update(binding)
        return result

    def parameter_refs(value):
        if isinstance(value,dict):
            if 'parameter_ref' in value:
                yield value['parameter_ref']
            for child in value.values():
                yield from parameter_refs(child)
        elif isinstance(value,list):
            for child in value:
                yield from parameter_refs(child)

    def bind(flow, arguments, parent, where):
        declarations = flow.get('parameters')
        if not isinstance(declarations,list) or len(declarations)>8:
            fail(where, 'Requires up to eight typed parameters')
        names = [d['parameter_id'] for d in declarations]
        if len(set(names)) != len(names) or set(arguments) != set(names):
            fail(where, 'Arguments must bind each declared parameter exactly once')
        env = {}
        variables = {('package',v['variable_id']):v for v in project.get('package_variables',[])}
        variables.update({('scene',v['variable_id']):v for v in scene.get('variables',[])})
        properties = {v['name']:v for v in (behavior or {}).get('properties',[])}
        references = {v['reference_id']:v for v in graph.get('world_references',[])}
        for declaration in declarations:
            name=declaration['parameter_id']; kind=declaration['type']; access=declaration.get('access','read')
            at=where+'.arguments['+name+']'; original=arguments[name]
            owner=next((m for m in graph.get('machines',[]) if m['machine_id']==route['machine_ref']),{})
            if kind not in CAPABILITY['types'] or access not in ('read','write'):
                fail(at, 'Unknown parameter type/access')
            if access=='write':
                for ref in parameter_refs(original):
                    if ref not in parent or parent[ref][0].get('access','read')!='write':
                        fail(at, 'A nested call cannot elevate a read-only parameter')
            if isinstance(original,dict) and set(original)=={'parameter_ref'}:
                forwarded=parent.get(original['parameter_ref'])
                if forwarded is None or forwarded[0]['type']!=kind or forwarded[0].get('value_type')!=declaration.get('value_type'):
                    fail(at, 'Nested parameter type mismatch')
            actual=resolve(original,parent,at)
            if kind in ('int32','boolean','direction'):
                received=(isinstance(actual,dict) and set(actual)=={'received_argument_ref'}
                          and type(actual['received_argument_ref']) is str and bool(actual['received_argument_ref']))
                valid = ((kind=='int32' and type(actual) is int and -2147483648<=actual<=2147483647) or
                         (kind=='boolean' and type(actual) is bool) or
                         (kind=='direction' and actual in ('up','down','left','right','up_left','up_right','down_left','down_right')) or
                         (kind in ('int32','boolean') and received))
                if not valid or access!='read':
                    fail(at, 'Value parameters require a typed read-only literal or current received argument')
            elif kind=='checked_destination':
                if not isinstance(actual,dict) or set(actual)!={'checked_destination_ref'}:
                    fail(at, 'Checked parameter requires a branch-local checked value')
            elif kind=='selected_target':
                if access!='read' or type(actual) is not str :
                    fail(at, 'Selected target is a read-only response reference')
            elif kind=='gameplay_group':
                if access!='read' or type(actual) is not str or actual not in {g['group_id'] for g in scene.get('gameplay_groups',{}).get('groups',[])}:
                    fail(at, 'Gameplay-group parameter requires a declared read-only group')
            elif kind=='variable':
                if not isinstance(actual,dict) or set(actual)!={'variable_scope','variable_ref'}:
                    fail(at, 'Variable binding requires variable_scope and variable_ref')
                target=variables.get((actual['variable_scope'],actual['variable_ref']))
                if target is None or target['value_type']!=declaration.get('value_type'):
                    fail(at, 'Variable type/reference mismatch')
                if access=='write' and dict(scope=actual['variable_scope'],variable_ref=actual['variable_ref']) not in owner.get('variable_writes',[]):
                    fail(at, 'Caller does not own writable variable '+str(actual))
            elif kind=='event':
                if access!='read' or not isinstance(actual,dict) or set(actual) not in ({'machine_ref','event_ref'},{'instance_ref','event_ref'}):
                    fail(at, 'Event binding requires an actual machine/instance and input event')
                if 'machine_ref' in actual:
                    if actual['machine_ref'] not in {m['machine_id'] for m in graph.get('machines',[])} or actual['event_ref'] not in {e['event_id'] for e in graph.get('events',[])}:
                        fail(at, 'Unknown event recipient or input')
                else:
                    instances=scene.get('machine_logic',{}).get('instance_behaviors',{})
                    instance=next((i for i in instances.get('instances',[]) if i['instance_id']==actual['instance_ref']),None)
                    receiver=next((b for b in instances.get('behaviors',[]) if instance and b['behavior_id']==instance['behavior_ref']),{})
                    if actual['event_ref'] not in receiver.get('interface',{}).get('inputs',[]):
                        fail(at, 'Unknown behavior instance input')
            elif kind=='visual':
                if type(actual) is not str or access!='write':
                    fail(at, 'Visual parameters require a writable visual identity')
                if behavior is not None:
                    # Instance visuals are materialized after callable expansion.
                    # The existing presentation binder validates Self/named bindings
                    # against every concrete instance before preview or export.
                    if not actual:
                        fail(at, 'Reusable visual binding requires a nonempty identity')
                else:
                    if actual not in {v['object_id'] for v in scene.get('objects',[])}:
                        fail(at, 'Unknown visual object')
                    owns_effect=actual in owner.get('effect_writes',[])
                    owns_clip=any(w['object_ref']==actual and any(p in w.get('properties',[]) for p in ('visual_ref','visible','inverted'))
                                  for w in owner.get('object_writes',[]))
                    if not (owns_effect or owns_clip):
                        fail(at, 'Caller does not own writable visual '+actual)
            elif kind=='facing':
                if type(actual) is not str:
                    fail(at, 'Facing binding requires a named Facing identity')
                if behavior is not None:
                    target=properties.get(actual)
                    if (target is None or target.get('semantic')!='facing' or
                            target.get('value_type')!='int32'):
                        fail(at, 'Behavior Facing binding requires a declared Facing property')
                    if access=='write' and not target.get('writable',False):
                        fail(at, 'Behavior Facing property is not writable: '+actual)
                else:
                    target=references.get(actual)
                    if target is None or target.get('semantic')!='facing':
                        fail(at, 'Ordinary Facing binding requires a declared Facing reference')
                    if access=='write' and target.get('writer')!={'kind':'machine','id':route['machine_ref']}:
                        fail(at, 'Caller does not own writable Facing reference '+actual)
            else:
                if type(actual) is not str:
                    fail(at, 'Reference binding must be an identity')
                if kind=='object' and access=='write' and not any(w['object_ref']==actual and w['properties'] for w in owner.get('object_writes',[])):
                    fail(at, 'Caller does not own writable object '+actual)
                if kind=='actor' and access=='write' and not any(e['entity_id']==actual and e.get('position_writer')==route['machine_ref'] for e in scene.get('world',{}).get('entities',[])):
                    fail(at, 'Caller does not own entity position '+actual)
                if kind=='property' and access=='write' and not properties.get(actual,{}).get('writable',False):
                    fail(at, 'Behavior property is not writable: '+actual)
                if kind=='object' and actual not in {v['object_id'] for v in scene.get('objects',[])}:
                    fail(at, 'Unknown object')
                if kind=='actor' and not (behavior is not None and actual in ('self','target')) and actual not in {v['entity_id'] for v in scene.get('world',{}).get('entities',[])}:
                    fail(at, 'Unknown independent entity')
                if kind=='property' and (actual not in properties or properties[actual]['value_type']!=declaration.get('value_type')):
                    fail(at, 'Behavior property type/reference mismatch')
                if kind=='destination' and actual not in {v['destination_id'] for v in (behavior or graph).get('destinations',[])}:
                    fail(at, 'Unknown checked destination')
            env[name]=(declaration,actual)
        return env

    def check_write(action, env, where):
        kind=action.get('kind','')
        field = ('binding' if kind in ('set_variable','input.apply') and 'binding' in action else
                 'property_ref' if kind=='input.apply' and 'property_ref' in action else
                 'object_ref' if kind.startswith('object.') else
                 'facing_ref' if kind.startswith('facing.') and 'facing_ref' in action else
                 ('property_ref' if 'property_ref' in action else 'reference_ref') if kind.startswith(('world.','facing.')) else
                 'property_ref' if kind.startswith('property.') else
                 'checked_destination' if kind in ('destination.move_checked','movement.start_checked') else
                 'destination_ref' if kind=='destination.move' else None)
        if field is None or (field=='checked_destination' and isinstance(action.get(field),dict) and 'checked_destination_ref' in action[field]):
            return
        refs=list(parameter_refs(action.get(field)))
        if not refs:
            fail(where, 'Typed flow writes must use an explicit writable parameter')
        if any(ref not in env or env[ref][0].get('access','read')!='write' for ref in refs):
            fail(where, 'Cannot write through a read-only parameter')
        if kind.startswith('object.'):
            if any(env[ref][0]['type']=='visual' for ref in refs) and kind not in (
                    'object.play_effect','object.play_clip','object.cancel_clip','object.set_visibility','object.set_inversion','object.set_frame','object.clear_frame','object.select_visual'):
                fail(where, 'Visual parameters allow admitted visibility, persistent appearance, effects and clip actions')

    for route in graph.get('routes',[]):
        response=route.get('response')
        if not response or not (graph.get('checked_destinations') or any(n.get('kind')=='call' for n in response['nodes'])):
            continue
        where=path+'.routes['+route['route_id']+'].response'
        expanded=[]
        used=set()
        aliases={}
        def append(node):
            if node['node_id'] in used or len(expanded)>=MAX_NODES:
                fail(where, 'Expanded response exceeds 32 unique nodes')
            used.add(node['node_id']);expanded.append(node)
        def instantiate(body, env, prefix, stack, exits=None):
            nodes=deepcopy(body['nodes'])
            # Value identities are local to this invocation, including values
            # returned into the caller and explicit join inputs.
            def rename(value):
                if isinstance(value,list): return [rename(v) for v in value]
                if not isinstance(value,dict): return value
                return {k:(prefix+v if k in ('checked_destination_ref','value_id') else rename(v))
                        for k,v in value.items()}
            nodes=rename(nodes)
            def edge_name(edge): return edge if isinstance(edge,str) else edge['next']
            def destination(edge):
                target=ids[edge_name(edge)]
                if isinstance(edge,dict) and edge.get('values'):
                    name=prefix+'checked.edge.'+str(len(expanded))
                    append(dict(node_id=name,kind='actions',actions=[dict(kind='_checked.alias',
                        source=resolve(expr,env,where),target=prefix+key) for key,expr in edge['values'].items()],next=target))
                    return name
                return target
            # Captures belong to the invocation, not the reusable definition.
            captures={n['target_id']:prefix+n['target_id'] for n in nodes if n['kind']=='target'}
            for n in nodes:
                if n['kind']=='target': n['target_id']=captures[n['target_id']]
                if n['kind']=='send_input' and isinstance(n.get('target_ref'),str):
                    if n['target_ref'] not in captures: fail(where,'Selected target must be local or passed through a typed parameter')
                    n['target_ref']=captures[n['target_ref']]
                if n['kind']=='call':
                    for declaration in flows.get(n['flowchart_ref'],{}).get('parameters',[]):
                        key=declaration['parameter_id']; value=n['arguments'].get(key)
                        if declaration['type']=='selected_target' and isinstance(value,str):
                            n['arguments'][key]=captures.get(value,value)
            local={n['node_id']:n for n in nodes}
            if len(local)!=len(nodes) or body['root'] not in local:
                fail(where, 'Duplicate node or missing root')
            ids={name:prefix+name for name in local}
            # Validate the authored graph before control-only returns disappear.
            reached=set()
            pending=[(body['root'],frozenset())]
            work=0
            while pending:
                current,visited=pending.pop();work+=1
                if current not in local or current in visited or work>1024:
                    fail(where, 'Missing edge, cycle or excessive path work in callable graph')
                reached.add(current);node=local[current];kind=node['kind']
                if kind=='group' and (behavior is not None or exits is not None):
                    fail(where, 'Group dispatch is supported only in ordinary response bodies')
                if kind in ('actions','group','send_input','input.apply','value_join'): edges=[node['next']]
                elif kind=='destination.check':edges=[node[p]['next'] for p in ('when_clear','when_blocked')]
                elif kind=='target':edges=[node[p]['next'] for p in ('when_found','when_missing')]
                elif kind in ('decision','probability','group.aggregate','input.compare'):edges=[node[p]['next'] for p in ('when_true','when_false')]
                elif kind=='call':edges=list(node['continuations'].values())
                elif kind=='return':edges=[]
                else:fail(where, 'Only actions, decisions, calls and returns are supported; no waits')
                pending.extend((edge_name(edge),visited|{current}) for edge in edges)
            if reached!=set(local):fail(where, 'All nodes in a called graph must be reachable')
            call_entries={}
            for node in nodes:
                if node['kind']!='call':
                    continue
                at=where+'.nodes['+ids[node['node_id']]+']'
                if set(node)!={'node_id','kind','flowchart_ref','arguments','continuations'}:
                    fail(at, 'Call requires flowchart_ref, arguments and continuations')
                ref=node['flowchart_ref']
                if ref not in flows or ref in stack or len(stack)>=MAX_DEPTH:
                    fail(at, 'Unknown callable, recursion or nesting exceeds four')
                flow=flows[ref]
                if set(flow) - {'flowchart_id','display_name','parameters','outputs','root','nodes','layout'}:
                    fail(at, 'Typed flows use caller ownership; legacy writer declarations are not accepted')
                outputs=[o['output_id'] for o in flow.get('outputs',[])]
                if not 1<=len(outputs)<=8 or len(set(outputs))!=len(outputs) or set(node['continuations'])!=set(outputs):
                    fail(at, 'Connect every declared output exactly once')
                targets={out:destination(target) for out,target in node['continuations'].items()}
                output_bindings={out:({k:prefix+v for k,v in target.get('bindings',{}).items()} if isinstance(target,dict) else {}) for out,target in node['continuations'].items()}
                if None in targets.values():
                    fail(at, 'Output continuation must name a caller node')
                actuals=bind(flow,node['arguments'],env,at)
                if debug_calls is not None:
                    debug_calls.append(dict(scene_id=scene['scene_id'],
                        behavior_id=None if behavior is None else behavior['behavior_id'],
                        route_id=route['route_id'], call_node_id=ids[node['node_id']],
                        flowchart_ref=ref, authored_path=at,
                        parameters=[dict(declaration=deepcopy(d), binding=deepcopy(a)) for d,a in actuals.values()],
                        continuations=deepcopy(targets),
                        returns={ids[node['node_id']]+'/'+ref+'/'+n['node_id']:n['output_ref']
                                 for n in flow['nodes'] if n['kind']=='return'}))
                call_entries[ids[node['node_id']]]=instantiate(flow,actuals,ids[node['node_id']]+'/'+ref+'/',stack+(ref,),(targets,output_bindings))
            for node in nodes:
                if node['kind']=='call':
                    continue
                nid=ids[node['node_id']]; at=where+'.nodes['+nid+']'
                if node['kind']=='return' and exits is not None:
                    targets,output_bindings=exits
                    if set(node)-{'node_id','kind','output_ref','values'} or node['output_ref'] not in targets:
                        fail(at, 'Callable return must select a declared output, never a caller State')
                    append(dict(node_id=nid,kind='actions',actions=[dict(kind='_checked.alias',source=resolve(expr,env,at),target=output_bindings[node['output_ref']][key]) for key,expr in node.get('values',{}).items()],next=targets[node['output_ref']]))
                    continue
                if exits is not None:
                    for action in node.get('actions',[]):
                        check_write(action,env,at)
                        if action.get('kind')=='run_flowchart':
                            fail(at, 'Use a typed call node for nested helpers')
                result=resolve(node,env,at);result['node_id']=nid
                if result.get('kind')=='input.compare':
                    for side in ('left','right'):
                        expression=result.get(side)
                        if isinstance(expression,dict) and set(expression)=={'received_argument_ref'}:
                            parameter=expression['received_argument_ref']
                            binding=env.get(parameter)
                            if binding and isinstance(binding[1],dict) and set(binding[1])=={'received_argument_ref'}:
                                expression['received_argument_ref']=binding[1]['received_argument_ref']
                if result.get('kind')=='input.apply' and isinstance(result.get('argument_ref'),dict):
                    expression=result['argument_ref']
                    if set(expression)!={'received_argument_ref'}:
                        fail(at, 'Input application requires a current received argument')
                    result['argument_ref']=expression['received_argument_ref']
                if result.get('kind')=='input.apply' and 'binding' in result:
                    binding=result.pop('binding')
                    if isinstance(binding,dict) and set(binding)=={'variable_scope','variable_ref'}:
                        result.update(binding)
                    elif isinstance(binding,str):
                        result['property_ref']=binding
                    else:
                        fail(at, 'Input application requires a writable variable or property binding')
                if node['kind']=='value_join':
                    result=dict(node_id=nid,kind='actions',actions=[],next=destination(node['next']))
                if node['kind'] in ('actions','group','send_input','input.apply'):result['next']=destination(node['next'])
                if node['kind']=='destination.check':
                    for port in ('when_clear','when_blocked'):result[port]['next']=destination(node[port])
                if node['kind'] in ('decision','target','probability','group.aggregate','input.compare'):
                    for port in (('when_found','when_missing') if node['kind']=='target' else ('when_true','when_false')):
                        result[port]['next']=destination(node[port])
                        result[port].pop('values',None)
                append(result)
            # Resolve control-only call and return nodes without introducing events.
            aliases.update(call_entries)
            return ids[body['root']]
        root=instantiate(response,{},'',())
        def target(value):
            seen=set()
            while value in aliases:
                if value in seen:fail(where, 'Call/return control cycle')
                seen.add(value);value=aliases[value]
            return value
        for node in expanded:
            if 'next' in node:node['next']=target(node['next'])
            for port in ('when_true','when_false','when_found','when_missing','when_clear','when_blocked'):
                if port in node:node[port]['next']=target(node[port]['next'])
        route['response']=dict(root=target(root),nodes=expanded)
    if 'flowcharts' in graph:
        graph['flowcharts']=[f for f in graph['flowcharts'] if f['flowchart_id'] not in flows]
        if not graph['flowcharts']:graph.pop('flowcharts')
