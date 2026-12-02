"""Conservative edit classification and staged live screen-object refresh."""
from dataclasses import fields
from copy import deepcopy
from .processing_cache import fingerprint

CAPABILITY = {
    'version': 5,
    'operations': ['project.apply_commands', 'project.undo', 'project.redo'],
    'preserves': ['project.editor', 'scene.display_name'],
    'response_field': 'preview_update',
    'outcomes': ['preserved', 'restart_required', 'not_started', 'visual_updated'],
    'execution_changes': 'explicit_restart',
    'scene_dependencies': {
        'response_field': 'preview_dependencies',
        'unrelated_scene_edits': 'preserve_active_preview',
        'stale_destination': 'PREVIEW_SCENE_RESTART_REQUIRED',
        'shared_assets': 'invalidate_referencing_scenes',
        'project_settings_and_templates': 'conservative_all_scenes',
        'partial_compilation': False,
    },
    'live_visual_patch': {
        'properties': ['x', 'y', 'visible', 'inverted', 'z_order'],
        'inversion_default': False,
        'inversion_runtime_writers': 'restart_required_even_if_value_matches_default',
        'temporary_effects': 'preserve_phase_and_composition',
        'source': 'object.defaults',
        'definition_properties': ['z_order'],
        'scope': 'active_scene_screen_objects',
        'snapshot_field': 'preview_snapshot',
        'reason_field': 'preview_update_reason',
        'restart_reasons': ['pending_modal', 'world_object', 'menu_object',
                            'inversion_writer', 'runtime_override', 'state_override'],
        'runtime_overrides': 'restart_required',
        'world_and_menu_objects': 'restart_required',
    },
    'audio_stop_required_before_execution_change': True,
    'automatic_build': False,
}


def execution_identity(bundle):
    if bundle is None:
        return None
    content = {f.name: getattr(bundle, f.name) for f in fields(bundle)}
    from .execution_semantics import execution_project
    content['project'] = {k: v for k, v in execution_project(bundle.project).items() if k != 'editor'}
    content['scenes'] = tuple({k: v for k, v in s.items() if k != 'display_name'} for s in bundle.scenes)
    return fingerprint(content)


def same_execution_except_scenes(before, after):
    """Compare unchanged resources without serializing/hashing their payloads.

    Shared records come only from backend-owned command results/history. Equality
    remains the fallback for general batches; source changes are never trusted
    merely because the caller named a visual command.
    """
    from .execution_semantics import execution_project
    for field in fields(before):
        if field.name in ('scenes', 'project'):
            continue
        left, right = getattr(before, field.name), getattr(after, field.name)
        if left is not right and left != right:
            return False
    def project(value):
        return {k: v for k, v in execution_project(value).items() if k != 'editor'}
    return project(before.project) == project(after.project)


def _inversion_writer(player, ref):
    """A declared writer can own even a value equal to the old default.

    Inspect executable sources (including expanded linked flows), not only the
    authored Scene. Legacy object actions have no machine ownership declaration.
    """
    pending = [getattr(player, '_machines', {}), getattr(player, '_graph', {})]
    while pending:
        item = pending.pop()
        if isinstance(item, dict):
            if item.get('object_ref') == ref:
                if 'inverted' in item.get('properties', []) or item.get('kind') == 'object.set_inversion':
                    return True
            pending.extend(item.values())
        elif isinstance(item, (list, tuple)):
            pending.extend(item)
    return False


def visual_candidate(before, after, player, *, reasons=None):
    """Stage a render on a private executor copy; never run entry or advance time.

    Return None when the complete edit is outside this narrow visual subset.
    The caller publishes the candidate only with the accepted source transaction.
    """
    def refuse(reason):
        if reasons is not None:
            reasons.append(reason)
        return None

    if player is None or not after.valid or player._object_source is None:
        return None
    if getattr(getattr(player, '_scope_menu', None), 'pending', None) is not None:
        return refuse('pending_modal')
    scene_id = player._scene['scene_id']
    old_scene = next((s for s in before.scenes if s['scene_id'] == scene_id), None)
    new_scene = next((s for s in after.scenes if s['scene_id'] == scene_id), None)
    if old_scene is None or new_scene is None:
        return None
    old_objects = {o['object_id']: o for o in old_scene.get('objects', [])}
    new_objects = {o['object_id']: o for o in new_scene.get('objects', [])}
    if old_objects.keys() != new_objects.keys():
        return None
    patches = {}
    for ref, old in old_objects.items():
        a, b = old['defaults'], new_objects[ref]['defaults']
        changed = {k for k in a.keys() | b.keys() if a.get(k) != b.get(k)}
        patch = {}
        if changed:
            if not changed <= {'x', 'y', 'visible', 'inverted'} or any(
                    k != 'inverted' and (k not in a or k not in b) for k in changed):
                return None
            patch['defaults'] = {k: b.get(k, False) for k in changed}
        if old.get('z_order') != new_objects[ref].get('z_order'):
            patch['z_order'] = new_objects[ref]['z_order']
        if patch:
            patches[ref] = patch
    if not patches:
        return None
    # Prove that there are no other executable changes, including assets,
    # bindings, other Scenes, object dimensions or State overrides.
    restored = deepcopy(after.scenes)
    for scene in restored:
        if scene['scene_id'] == scene_id:
            for obj in scene['objects']:
                if obj['object_id'] in patches:
                    patch = patches[obj['object_id']]
                    if 'defaults' in patch:
                        obj['defaults'] = deepcopy(old_objects[obj['object_id']]['defaults'])
                    if 'z_order' in patch:
                        obj['z_order'] = old_objects[obj['object_id']]['z_order']
    if not same_execution_except_scenes(before, after):
        return None
    if tuple({k: v for k, v in s.items() if k != 'display_name'} for s in before.scenes) != tuple(
            {k: v for k, v in s.items() if k != 'display_name'} for s in restored):
        return None
    active = set(player._machine_states.values()) if hasattr(player, '_machine_states') else {player._state()['state_id']}
    for ref, patch in patches.items():
        values = patch.get('defaults', {})
        if not values:
            continue
        world = getattr(player, '_world_context', None)
        if world is not None and world.position(ref) is not None:
            return refuse('world_object')
        scopes = getattr(player, '_scope_timing', None)
        if scopes is not None and scopes.scope('objects', ref) == 'menu':
            return refuse('menu_object')
        if 'inverted' in values and _inversion_writer(player, ref):
            return refuse('inversion_writer')
        if any(player._object_live.get(ref, {}).get(k, False) != old_objects[ref]['defaults'].get(k, False) for k in values):
            return refuse('runtime_override')
        for state in player._object_source['states']:
            if state['state_id'] in active:
                if any(o['object_ref'] == ref and values.keys() & o.keys() for o in state['object_overrides']):
                    return refuse('state_override')
    candidate = deepcopy(player)
    # Update all source copies used by later Scene activation as well as the
    # current live defaults. Existing State masks/effects retain precedence.
    sources = [candidate._object_source,
               candidate._scenes[scene_id].get('object_source'),
               candidate._scenes[scene_id].get('_scope_source'),
               candidate._scope_sources.get(scene_id)]
    for source in sources:
        if source is not None:
            for obj in source.get('objects', []):
                if obj['object_id'] in patches:
                    patch = patches[obj['object_id']]
                    if 'defaults' in patch:
                        obj['defaults'] = deepcopy(new_objects[obj['object_id']]['defaults'])
                    if 'z_order' in patch:
                        obj['z_order'] = new_objects[obj['object_id']]['z_order']
    for ref, patch in patches.items():
        values = patch.get('defaults', {})
        if 'defaults' in patch:
            candidate._object_definitions[ref]['defaults'] = deepcopy(new_objects[ref]['defaults'])
        if 'z_order' in patch:
            candidate._object_definitions[ref]['z_order'] = new_objects[ref]['z_order']
        for key, value in values.items():
            if key in new_objects[ref]['defaults']:
                candidate._object_live[ref][key] = value
            else:
                candidate._object_live[ref].pop(key, None)
    candidate._render_framebuffer()
    candidate.snapshot()  # Fail before publishing if snapshot resolution fails.
    return candidate
