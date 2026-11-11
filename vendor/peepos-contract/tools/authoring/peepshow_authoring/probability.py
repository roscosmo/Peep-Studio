"""Authored probability on the existing candidate-owned machine RNG."""
CAPABILITY = dict(version=1, schema='schemas/authoring/probability-v1.schema.json',
    node_kind='probability', execution_semantics='terminal_order_v1',
    contexts=['ordinary_response','shared_behavior_response','typed_callable_flow'],
    chance_field='chance_percent', minimum=0, maximum=100, integer_only=True,
    branch_fields=['when_true','when_false'], success='sample_less_than_chance',
    sample_range=[0,99], sampler='existing_xorshift32_sample_percent',
    draw_consumption='one_sample_per_visited_node_including_endpoints',
    maximum_rng_steps_per_sample=16, rollback='root_transaction',
    seed_scope='ordinary_scene_stream_and_independent_shared_instance_streams',
    reset='authored_seed_on_scene_entry', suspension='preserve_stream',
    commands=['scene.response.set','scene.machines.set'],
    authoring_save=True, preview=True, browser_qualified=False, device_export=False)


def validate(node):
    if set(node)!={'node_id','kind','label','chance_percent','when_true','when_false'}:
        raise ValueError('Probability requires identity, label, chance_percent and two branches')
    if type(node['chance_percent']) is not int or not 0<=node['chance_percent']<=100:
        raise ValueError('chance_percent must be an integer from 0 to 100')


def iterate(player,node,trace):
    from .scene_machines import sample_percent
    from .preview_steps import checkpoint
    mark=checkpoint(player,'decision',route_id=trace['route_id'],node_id=node['node_id'],
        operation='probability',chance_percent=node['chance_percent'],seed_before=player._machine_seed)
    yield mark
    player._machine_seed,sample=sample_percent(player._machine_seed)
    passed=sample<node['chance_percent'];port='when_true' if passed else 'when_false'
    evidence=dict(seed_before=mark['seed_before'],seed_after=player._machine_seed,
        sample=sample,chance_percent=node['chance_percent'],result=passed,selected_port=port)
    mark.update(evidence)
    trace['decisions'].append(dict(node_id=node['node_id'],port=port,**evidence))
    return node[port]['next']
