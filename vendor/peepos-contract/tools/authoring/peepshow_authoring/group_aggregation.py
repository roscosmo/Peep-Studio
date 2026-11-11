"""Bounded read-only group decisions on current tentative instance values."""
from copy import deepcopy

KIND = 'group.aggregate'
CAPABILITY = dict(version=1, schema='schemas/authoring/group-aggregate-v1.schema.json',
    node_kind=KIND, execution_semantics='terminal_order_v1',
    contexts=['ordinary_response','ordinary_typed_callable_flow'],
    modes=['any','all','count'], predicates=['property','state'],
    count_result='compare_to_literal_then_branch', maximum_members=8,
    members='all_authored_members_including_offscreen_and_turn_ineligible',
    sampling='current_tentative_values_at_node', short_circuit=False,
    empty=dict(any=False,all=True,count=0), read_only=True, sends_events=False,
    commands=['scene.response.set','scene.machines.set'],
    authoring_save=True, preview=True, browser_qualified=False, device_export=False)


def validate(node):
    from .authoring_foundation import schemas
    error=next(schemas()[0].evolve(schema={'$ref':'group-aggregate-v1.schema.json'}).iter_errors(node),None)
    if error:raise ValueError(error.message)
    predicate=node['predicate']
    if predicate['kind']=='property' and type(predicate['value']) is bool and predicate['operator'] not in ('eq','ne'):
        raise ValueError('Boolean predicates require eq or ne')


def has_nodes(scene):
    graph=scene.get('machine_logic',{})
    graphs=[graph]+[b['machine_logic'] for b in graph.get('instance_behaviors',{}).get('behaviors',[])]
    return any(n.get('kind')==KIND for g in graphs for r in g.get('routes',[]) for n in r.get('response',{}).get('nodes',[]))


def admit(scene, groups, problem):
    graph=scene.get('machine_logic',{})
    source=graph.get('instance_behaviors',{})
    instances={i['instance_id']:i for i in source.get('instances',[])}
    behaviors={b['behavior_id']:b for b in source.get('behaviors',[])}
    for bid,g in [(None,graph)]+[(b['behavior_id'],b['machine_logic']) for b in behaviors.values()]:
        for route in g.get('routes',[]):
            for node in route.get('response',{}).get('nodes',[]):
                if node.get('kind')!=KIND:continue
                path=('.machine_logic'+('.instance_behaviors.behaviors['+bid+'].machine_logic' if bid else '')+
                      '.routes['+route['route_id']+'].response.nodes['+node['node_id']+']')
                if bid is not None:problem(path,'Group aggregation currently requires an ordinary response or ordinary typed flow')
                try:validate(node)
                except ValueError as exc:problem(path,str(exc));continue
                group=groups.get(node['group_ref'])
                if group is None:problem(path+'.group_ref','Missing gameplay group');continue
                pred=node['predicate']
                for member in group['members']:
                    behavior=behaviors.get(instances.get(member['instance_ref'],{}).get('behavior_ref'),{})
                    at=path+'.predicate'
                    if pred['kind']=='state':
                        if pred['state_ref'] not in {s['state_id'] for s in behavior.get('states',[])}:
                            problem(at,'State is not declared by member '+member['instance_ref'])
                    else:
                        prop=next((p for p in behavior.get('properties',[]) if p['name']==pred['property_ref']),None)
                        expected='bool' if type(pred['value']) is bool else 'int32'
                        if prop is None or prop['value_type']!=expected:
                            problem(at,'Property is missing or has incompatible type on member '+member['instance_ref'])


def compare(left, operator, right):
    if operator=='eq':return left==right
    if operator=='ne':return left!=right
    if operator=='lt':return left<right
    if operator=='le':return left<=right
    if operator=='gt':return left>right
    if operator=='ge':return left>=right
    raise ValueError('Unknown aggregate comparison')


def iterate(player,node,trace):
    from .preview import PreviewError
    from .preview_steps import checkpoint
    from .flowcharts import charge
    mark=checkpoint(player,'decision',route_id=trace['route_id'],node_id=node['node_id'],
        operation=KIND,group_id=node['group_ref'],mode=node['mode'],predicate=deepcopy(node['predicate']))
    yield mark
    group=player._scene.get('_gameplay_groups',{}).get(node['group_ref'])
    if group is None:raise PreviewError('aggregate_group_missing')
    world=player._world_context
    snapshots={r['instance_id']:r for r in world.instance_snapshot()} if world is not None else {}
    rows=[];pred=node['predicate']
    for member in group['members']:
        charge(player)
        row=snapshots.get(member['instance_ref'])
        if row is None:raise PreviewError('aggregate_member_missing')
        value=row['state_id'] if pred['kind']=='state' else row['properties'].get(pred['property_ref'])
        expected=pred['state_ref'] if pred['kind']=='state' else pred['value']
        if type(value) is not type(expected):raise PreviewError('aggregate_operand_type')
        rows.append(dict(member,value=value,matched=compare(value,pred['operator'],expected)))
    count=sum(r['matched'] for r in rows)
    aggregate=count if node['mode']=='count' else (count>0 if node['mode']=='any' else count==len(rows))
    passed=compare(count,node['comparison']['operator'],node['comparison']['value']) if node['mode']=='count' else aggregate
    port='when_true' if passed else 'when_false'
    evidence=dict(node_id=node['node_id'],group_id=node['group_ref'],mode=node['mode'],
        predicate=deepcopy(pred),members=rows,count=count,value=aggregate,result=passed,selected_port=port)
    if 'comparison' in node:evidence['comparison']=deepcopy(node['comparison'])
    mark.update(deepcopy(evidence))
    trace.setdefault('aggregates',[]).append(evidence)
    trace['decisions'].append(dict(node_id=node['node_id'],port=port,result=passed))
    return node[port]['next']
