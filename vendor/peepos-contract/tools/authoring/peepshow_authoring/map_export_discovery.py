"""Conditional device capabilities, separate from the broader editing grammar."""
from copy import deepcopy
from .map_export import PROFILE_ID, public_profile
from .directional_target import CAPABILITY as DIRECTIONAL_CAPABILITY


def annotate(machine, menu, inventory):
    machine, menu, inventory = deepcopy((machine, menu, inventory))

    def device(row, **subset):
        row.update(runtime=True, export=True, device_export=True, status='development_restricted',
            export_profile_id=PROFILE_ID, export_requires_project_readiness=True,
            device_support='subset', device_subset=subset,
            hardware_validation='reference_dungeon_tested_edited_projects_require_testing')

    device(machine['map_scene'], all_scenes_map_bound=True, background_layers=2,
           base_colours=['white', 'black'])
    device(machine['instance_behaviors'], source_versions=[1, 2, 3, 4], independent_state=True,
           preferred_authoring_term='Prefab')
    device(machine['instance_behaviors']['timers'], source_version=4,
           fixed=True, one_shot=True, start_policy='action', per_instance=True,
           exact_storage=True, pause='menu_and_shell', scene_restart='reset')
    device(machine['event_responses'], ordinary=True, shared=True)
    device(machine['event_addressing'], queued=True)
    device(machine['facing'], cardinal=True, diagonal=True)
    device(machine['destinations'], cell_kinds=['adjacent', 'cell', 'actor_relative'],
           directions=['left', 'right', 'up', 'down', 'up_left', 'up_right', 'down_left', 'down_right'],
           corner_policy='destination_and_both_sides_clear', facing_relative=True)
    device(machine['instance_behaviors']['destinations'], cell_kinds=['adjacent', 'cell', 'actor_relative'],
           directions=['left', 'right', 'up', 'down', 'up_left', 'up_right', 'down_left', 'down_right'],
           corner_policy='destination_and_both_sides_clear', facing_relative=True)
    device(machine['instance_behaviors']['event_responses'], shared=True)
    device(machine['instance_behaviors']['event_addressing'], queued=True)
    device(machine['instance_behaviors']['interfaces'], named_outputs=True)
    device(machine['instance_behaviors']['facing'], cardinal=True, diagonal=True)
    device(machine['interactions'], approach_sides=True, no_target='no_op_or_queued_scene_machine_event')
    machine['interactions'].update(no_target_since_api=148, no_target_wire_revision=7,
        no_target_hardware_validation='reference_projectile_fixture_tested')
    device(machine['camera'], modes=['manual', 'follow'], action_kinds=[])
    machine['map_scene']['camera_component'] = deepcopy(machine['camera'])
    device(machine['world_properties'], existing_world_operands=True)
    device(machine['collision_queries'], terrain=True, bounds=True, occupancy=True,
           directions=['left', 'right', 'up', 'down', 'up_left', 'up_right', 'down_left', 'down_right'],
           corner_policy='destination_and_both_sides_clear', facing_relative=True, explicit_cell=True, actor_relative=True)
    machine['collision_queries']['diagonal_hardware_validation']='ordinary_fixture_tested'
    for row in (machine['destinations'], machine['instance_behaviors']['destinations'], machine['collision_queries']):
        row['spatial_hardware_validation']='reference_directional_target_fixture_tested'
        row['spatial_wire_revision']=8
        row['spatial_admission']='bounded_actor_reach_and_explicit_cell_anchors'
        row['device_subset']['offset_collision']='endpoint_only'
        row['device_subset']['facing_directions']=['left','right','up','down','up_left','up_right','down_left','down_right']
    for row in (machine['distance_queries'], machine['instance_behaviors']['distance_queries']):
        device(row, metrics=['cardinal_steps','eight_direction_steps','straight_line_radius'], inclusive=True)
        row.update(hardware_validation='reference_directional_target_fixture_tested', spatial_wire_revision=9)
    device(machine['actor_assembly'], expanded_source_admitted=True)
    device(menu, source_versions=[2], presentation=['scene_objects', 'list'], modes=['pause'],
           all_scenes_require_component=True, inventory=True)
    menu['hardware_validation']='object_dungeon_and_list_combat_hardware_tested'
    menu['device_subset']['list_quantity_text']=False
    menu['requires_for_execution'] = ['project_build_readiness', 'device_exact_admission']
    for key in ('navigation_wrapper', 'object_editing'):
        device(menu[key], source_versions=[2],
            presentation=['scene_objects', 'list'] if key=='navigation_wrapper' else ['scene_objects'])
        if key=='navigation_wrapper':menu[key]['hardware_validation']=menu['hardware_validation']
    device(inventory, requires='v2_menu_in_all_scenes', persistence='between_scenes',
           collection='accepted_position_change')
    machine['map_export_profile'] = public_profile()
    return machine, menu, inventory


TERMINAL_SUBSETS = {
    'gameplay_groups': dict(context='ordinary_response', continuation='response_graph', response_program_revision=10, explicit_state_destination=True, actions_after_group=True,
        member_order='authored', descendants_before_next_member=True, whole_root_rollback=True),
    'group_aggregation': dict(context='ordinary_response', modes=['all'],
        predicate='member_state_equals', includes_ineligible_members=True),
    'targeted_inputs': dict(query_context='ordinary_or_shared_response', query_contexts=deepcopy(DIRECTIONAL_CAPABILITY['contexts']), capture='response_or_invocation_local',
        directional_search=deepcopy(DIRECTIONAL_CAPABILITY),
        send_contexts=['ordinary_machine','shared_behavior'],
        recipients=['machine','instance','bound_target','captured_target'],
        receiver_operation='input.apply', ownership_checked=True,
        received_comparisons=['literal','variable','self_property','world_reference'],
        callable_received_forwarding=True,response_program_revision=12,
        bounded_variable_writes='saturate_to_declared_minimum_and_maximum',
        dynamic_outgoing_payloads=False),
    'probability': dict(contexts=['ordinary_machine','shared_behavior'],
        chance='literal_integer_percent_0_to_100', streams='ordinary_and_independent_instances',
        rollback=True),
}


def terminal_device(row, **subset):
    row.update(runtime=True, export=True, device_export=True, status='development_restricted',
        export_profile_id=PROFILE_ID, export_requires_project_readiness=True,
        device_support='subset', device_subset=subset,
        hardware_validation='native_installed_qualified_combat_hardware_pending')


def terminal_contract(contract):
    contract=deepcopy(contract)
    contract.update(status='installed_map_subset', device_export='map_profile_subset_and_readiness',
        export_profile_id=PROFILE_ID, export_requires_project_readiness=True,
        hardware_validation='native_installed_qualified_combat_hardware_pending')
    for name,subset in TERMINAL_SUBSETS.items():
        terminal_device(contract[name], **subset)
    return contract


def terminal_facilities(facilities, contract):
    # Start with the conservative terminal grammar. Restore only independently
    # admitted installed paths, leaving debugger/typed calls/visibility false.
    for key in ('map_scene','instance_behaviors','event_addressing','facing',
                'world_properties','collision_queries','actor_assembly','interactions','camera','destinations','distance_queries'):
        row=facilities[key]
        terminal_device(row, **row.get('device_subset', {}))
    for row in (facilities['event_responses'], facilities['instance_behaviors']['event_responses']):
        terminal_device(row, execution_semantics='terminal_order_v1', maximum_nodes_per_response=32,
            operation_order='authored_diagram_order', state_change='at_response_terminal',
            typed_flow_calls=True, nested_calls=True, maximum_call_depth=4,
            received_value_checks=True, received_value_actions=True)
    for name in TERMINAL_SUBSETS:
        facilities[name]=deepcopy(contract[name])
    facilities['flowcharts'].update(deepcopy(contract['callable_flows']))
    terminal_device(facilities['flowcharts'], typed_parameters=True, caller_connected_outputs=True,
        received_values=True, maximum_call_depth=4, recursion=False, waits=False)
    behavior=facilities['instance_behaviors']
    behavior['interfaces']['typed_inputs']=deepcopy(contract['targeted_inputs'])
    for key in ('event_addressing','interfaces','facing','destinations','distance_queries'):
        terminal_device(behavior[key], **behavior[key].get('device_subset', {}))
    from .behavior_presentation import CAPABILITY as presentation
    behavior['presentation']=deepcopy(presentation)
    behavior['presentation']['export_profile_id']=PROFILE_ID
    facilities['map_scene']['camera_component']=deepcopy(facilities['camera'])
    return facilities
