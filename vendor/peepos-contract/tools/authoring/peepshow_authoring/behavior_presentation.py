"""Direct shared-behavior presentation; no authored or generated relay events.

The shared graph records local effect ordinals. Each instance binds these to
ordinary Scene presentation effects, committed by the enclosing transaction.
"""
from copy import deepcopy

KINDS = ('play_sfx', 'object.play_effect', 'object.play_clip', 'object.cancel_clip',
         'object.set_visibility', 'object.set_inversion', 'object.set_frame', 'object.clear_frame', 'object.select_visual')

PERSISTENT = {'object.set_inversion': 'inverted', 'object.set_frame': 'visual_ref',
              'object.clear_frame': 'visual_ref', 'object.select_visual': 'visual_ref'}

CAPABILITY = dict(source_version=3, actions=list(KINDS),
    host_editing=True, host_preview=True, runtime=True, export=True,
    export_requires_project_readiness=True, device_profile='existing_map_profile',
    commands=['scene.machines.set', 'scene.response.set'],
    object_target='instance_visual_binding', implicit_self='one_own_world_visual',
    binding_field='instances[].visual_bindings', completion_inputs=False,
    visibility=dict(schema='schemas/authoring/instance-behaviors-v3.schema.json#/$defs/visibilityAction', action='object.set_visibility', value_field='visible',
        scope='instance_visual', installed_metadata='ISM1_v8', minimum_service_api=167, collision_unchanged=True, targeting_unchanged=True,
        timers_unchanged=True, deactivates_instance=False),
    persistent_visuals=dict(actions=list(PERSISTENT), minimum_service_api=168, installed_metadata='ISM1_v9',
        schema='schemas/authoring/instance-behaviors-v3.schema.json#/$defs/persistentVisualAction',
        frame_restore='clear_frame_restores_existing_base', runtime_animation_swap=True),
    transaction='whole_chain_rollback', audio_protocol='existing_scope_audio',
    clip_base='overlay_existing_loop', hardware_validation='visibility_and_persistent_appearance_fixture_confirmed_hw6_2026_12_02')

# Exact presentation action contracts; callable expansion never broadens authority.
CAPABILITY['action_bindings'] = {
    kind: dict(target='cue' if kind=='play_sfx' else 'owned_visual',
        property=('visible' if kind=='object.set_visibility' else
                  PERSISTENT.get(kind, 'effect' if kind=='object.play_effect' else
                                 'visual_ref' if kind.startswith('object.') else None)),
        direct_response=True, typed_callable=True, completion_input=False,
        selector_compatible=kind not in ('object.set_frame','object.clear_frame','object.select_visual'))
    for kind in KINDS}
CAPABILITY['binding_rules'] = dict(
    implicit_self='exactly_one_owned_world_visual', named='explicit_owned_visual_alias',
    target_write=False, read_only_parameter_write=False, ambiguous_self='execution_diagnostic',
    frame_dimensions='exact_sprite_bounds', direct_position_write=False,
    state_overrides=False, callable_context='inherits_caller_permissions')

def require(ok, message):
    from .machine_wire import require as check
    check(ok, message)


def project(graph):
    effects, routes = [], {}
    for route in graph['routes']:
        for position, action in enumerate(route['actions']):
            if action.get('kind') in KINDS:
                if action['kind'] == 'object.set_visibility':
                    require(set(action) == {'kind', 'object_ref', 'visible'} and
                            type(action['visible']) is bool,
                            'behavior visibility requires an owned visual binding and boolean visible')
                if action['kind'] == 'object.select_visual':
                    require(set(action) in ({'kind','object_ref','animation_ref'}, {'kind','object_ref','visual_ref'}),
                            'select_visual requires exactly one admitted visual')
                elif action['kind'] in PERSISTENT:
                    from .scene_objects import OBJECT_ACTION_FIELDS
                    required, optional = OBJECT_ACTION_FIELDS[action['kind']]
                    require(set(action) == {'kind', 'object_ref'} | set(required),
                            'behavior persistent visual action fields invalid')
                    if action['kind'] == 'object.set_inversion':
                        require(action['mode'] in ('normal','inverted','toggle'), 'invalid inversion mode')
                require('completion' not in action,
                    'behavior presentation completion inputs are not supported; use bounded clip/effect playback')
                effects.append(deepcopy(action))
                routes[(route['route_id'], position)] = deepcopy(action)
                route['actions'][position] = dict(kind='request_render')
            else:
                require(action.get('kind') != 'request_render', 'behavior request_render is not a presentation action')
    return tuple(effects), routes

def bind(scene, instance, actions, positions=()):
    graph = scene['machine_logic']
    own = {p['object_ref'] for p in (positions or graph.get('world_positions', []))
           if p['entity_ref'] == instance['entity']['owner_id']}
    own.update(e['visual_ref'] for e in scene.get('world', {}).get('entities', [])
               if e['entity_id'] == instance['entity']['owner_id'] and e.get('visual_ref'))
    bindings = instance.get('visual_bindings', [])
    require(type(bindings) is list, 'instance visual_bindings must be an array')
    resolved = {}
    for row in bindings:
        require(type(row) is dict and set(row) == {'binding_ref', 'object_ref'} and
                type(row['binding_ref']) is str and row['binding_ref'] and
                row['binding_ref'] not in resolved and row['object_ref'] in own,
                'instance visual binding must uniquely name an own world object')
        resolved[row['binding_ref']] = row['object_ref']
    if 'self' not in resolved and len(own) == 1:
        resolved['self'] = next(iter(own))
    result = []
    for action in actions:
        action = deepcopy(action)
        if action['kind'].startswith('object.'):
            require(action.get('object_ref') in resolved,
                    'behavior presentation requires a bound visual (self requires one own world object)')
            action['object_ref'] = resolved[action['object_ref']]
        result.append(action)
    return tuple(result)

def prepare(scene, sources, instances, positions=()):
    result = deepcopy(scene)
    graph = result['machine_logic']
    # Only privately introduced clip ownership may coexist with a selector.
    # Existing authored base-visual ownership remains an error.
    selected = {s['object_ref'] for s in graph.get('presentation_selectors', [])}
    # Coordinated clips are temporary overlays, validated against the same owner.
    selected -= {m['object_ref'] for g in graph.get('presentation_groups', {}).get('groups', [])
                 for m in g['members']}
    for owner in graph['machines']:
        require(not any(r['object_ref'] in selected and 'visual_ref' in r['properties']
                        for r in owner['object_writes']),
                'selector conflicts with authored machine visual writer')
    definitions = {s.bindings.behavior_id: s for s in sources}
    extras, mappings, bound = [], [], []
    for instance in instances:
        source = definitions[instance['behavior_ref']]
        actions = bind(scene, instance, source.presentation, positions)
        bound.append(actions)
        owner = next(m for m in graph['machines'] if m['machine_id'] == instance['writer_ref'])
        for move in (source.animated_moves or {}).get('moves', []):
            if 'clip' not in move:continue
            visual=bind(scene,instance,[dict(kind='object.play_clip',object_ref=move['clip']['object_ref'])],positions)[0]
            writes=owner['object_writes']
            row=next((r for r in writes if r['object_ref']==visual['object_ref']),None)
            if row is None:
                row=dict(object_ref=visual['object_ref'],properties=[]);writes.append(row)
            if 'visual_ref' not in row['properties']:row['properties'].append('visual_ref')
            # Retain the private clip declaration for selector/asset admission.
            # No response invokes this auxiliary effect; movement owns playback.
            clip_action=dict(kind='object.play_clip',object_ref=visual['object_ref'],
                             animation_ref=move['clip']['animation_ref'],end_policy='restore')
            pair=(owner['machine_id'],clip_action)
            if pair not in extras:extras.append(pair)
        mapping = []
        for action in actions:
            if action['kind'] == 'object.play_effect':
                if action['object_ref'] not in owner.setdefault('effect_writes', []):
                    owner['effect_writes'].append(action['object_ref'])
            elif action['kind'] in ('object.play_clip', 'object.cancel_clip', 'object.set_visibility', *PERSISTENT):
                writes = owner['object_writes']
                row = next((r for r in writes if r['object_ref'] == action['object_ref']), None)
                if row is None:
                    row = dict(object_ref=action['object_ref'], properties=[]); writes.append(row)
                prop = 'visible' if action['kind'] == 'object.set_visibility' else PERSISTENT.get(action['kind'], 'visual_ref')
                if prop not in row['properties']: row['properties'].append(prop)
            pair = (owner['machine_id'], action)
            if pair not in extras: extras.append(pair)
            mapping.append(extras.index(pair))
        mappings.append(tuple(mapping))
    return result, tuple(extras), tuple(mappings), tuple(bound)
