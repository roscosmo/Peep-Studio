"""Explicit project reuse of shared Prefab behavior definitions."""
from copy import deepcopy
from dataclasses import replace

COMMANDS = ('project.behavior.set', 'project.behavior.remove', 'scene.behavior.link',
            'scene.behavior.unlink', 'scene.behavior.make_independent',
            'project.prefab.timer.set', 'project.prefab.timer.remove',
            'scene.prefab.timer.set', 'scene.prefab.timer.remove')
CAPABILITY = dict(project_field='behavior_definitions', graph_field='instance_behaviors.behavior_links',
    commands=list(COMMANDS), schema='schemas/authoring/behavior-library-v1.schema.json',
    command_schema='schemas/authoring/behavior-library-command-v1.schema.json',
    definition_schema='schemas/authoring/behavior-library-v1.schema.json#/$defs/definition',
    maximum_project_definitions=64, maximum_links_per_scene=16,
    definition_kind='prefab_behavior_v3_or_v4', arbitrary_machine_definitions=False,
    instance_state='independent', external_bindings='existing_instance_and_output_bindings',
    link_edits='propagate_on_next_preview_preparation', overrides=False,
    independent_copy='behavior_and_linked_flow_closures_with_same_local_alias',
    missing_definition='authored_execution_diagnostic', readiness_scope='instantiated_links',
    implicit_detach=False, persistence='explicit_save', undo_redo=True,
    author_save=True, strict_preview=True, build_supported=True, host_preview=True,
    runtime=False, export=False, runtime_encoded=False,
    export_semantics='materialize_referenced_prefab_before_installed_encoding',
    build_projection='materialize_referenced_behavior_before_encoding',
    authoring_terms=dict(prefab='complete reusable artwork, collision, properties, behavior, timers and bindings',
        placed_object='one independent placement with its own position, State, properties and timer state',
        behavior='the reusable logic inside a Prefab',
        group='separate targeting, messaging, aggregation and ordered-turn membership; never a Prefab owner'),
    timer_editing=dict(commands=['project.prefab.timer.set', 'project.prefab.timer.remove',
                                 'scene.prefab.timer.set', 'scene.prefab.timer.remove'],
        declaration='fixed one-shot action-started scene-time deadline',
        controls=['start_timer', 'restart_timer', 'cancel_timer'],
        state='independent_per_placed_object', linked_definition_edits='propagate_to_all_links',
        zero_storage_without_timers=True, callable_flows='may_control_but_never_wait',
        author_save=True, strict_preview=True, build_supported=True,
        installed_runtime=True, hardware_qualification='pending'))


class LibraryError(ValueError):
    def __init__(self, path, message):
        super().__init__(message)
        self.path = path


def resolve(envelope, project, link, path, *, independent=False):
    aliases = [row['behavior_id'] for row in envelope.get('behavior_links', [])]
    local = {row['behavior_id'] for row in envelope.get('behaviors', [])}
    if len(aliases) != len(set(aliases)) or local.intersection(aliases):
        raise LibraryError(path+'.behavior_links', 'Local behaviors and links must have distinct identities')
    ref = link['definition_ref']
    at = path+'.behavior_links['+link['behavior_id']+'] -> project.behavior_definitions['+ref+']'
    definitions = [row for row in project.get('behavior_definitions', []) if row['behavior_id'] == ref]
    if len(definitions) != 1:
        raise LibraryError(at, 'Missing or duplicate project behavior definition; instances are preserved')
    result = deepcopy(definitions[0])
    result['behavior_id'] = link['behavior_id']
    if envelope.get('version') == 4:
        result.setdefault('timers', [])
    elif 'timers' in result:
        raise LibraryError(at, 'A timed Prefab requires a version-4 Prefab envelope')
    if independent:
        from .flow_library import materialize
        graph = result['machine_logic']
        links = graph.get('flowchart_links', [])
        if links:
            copies = materialize(graph, {f['flowchart_id']: f for f in project.get('flowchart_definitions', [])},
                                 links, at+'.machine_logic', copy_mode=True)
            graph.setdefault('flowcharts', []).extend(copies)
            graph.pop('flowchart_links')
    return result


def _upgrade_envelope(envelope):
    if envelope.get('version') == 3:
        envelope['version'] = 4
        for behavior in envelope.get('behaviors', []):
            behavior.setdefault('timers', [])


def _timer_edit(project, scenes, command):
    from .project import ProjectCommandError, _command_scene
    setting = command['kind'].endswith('.set')
    project_scope = command['kind'].startswith('project.')
    identity = command['definition_ref'] if project_scope else command['behavior_ref']
    if project_scope:
        rows = project.get('behavior_definitions', [])
        target = next((row for row in rows if row['behavior_id'] == identity), None)
        if target is None:
            raise ProjectCommandError('COMMAND_TARGET_UNKNOWN', 'Unknown project Prefab definition')
        if setting:
            for scene in scenes:
                envelope = scene.get('machine_logic', {}).get('instance_behaviors')
                if envelope is not None and any(link['definition_ref'] == identity
                                                for link in envelope.get('behavior_links', [])):
                    _upgrade_envelope(envelope)
    else:
        scene = _command_scene(scenes, command['scene_id'])
        envelope = scene.get('machine_logic', {}).get('instance_behaviors')
        if envelope is None or envelope.get('version') not in (3, 4):
            raise ProjectCommandError('PREFAB_TIMER_INVALID', 'Requires an existing v3/v4 Prefab source')
        target = next((row for row in envelope.get('behaviors', [])
                       if row['behavior_id'] == identity), None)
        if target is None:
            raise ProjectCommandError('COMMAND_TARGET_UNKNOWN',
                                      'Unknown local Prefab; edit a linked Prefab through project.prefab.timer.*')
        if setting:
            _upgrade_envelope(envelope)
    timers = target.setdefault('timers', []) if setting or 'timers' in target else []
    timer_id = command['timer']['binding_id'] if setting else command['timer_id']
    index = next((i for i, timer in enumerate(timers) if timer['binding_id'] == timer_id), None)
    if setting:
        if index is None:
            timers.append(deepcopy(command['timer']))
        else:
            timers[index] = deepcopy(command['timer'])
    elif index is None:
        raise ProjectCommandError('COMMAND_TARGET_UNKNOWN', 'Unknown Prefab timer')
    else:
        del timers[index]
    return deepcopy(command)


def prepare(bundle):
    from .project import ValidationIssue
    scenes = deepcopy(bundle.scenes)
    issues = list(bundle.issues)
    for scene in scenes:
        envelope = scene.get('machine_logic', {}).get('instance_behaviors')
        if envelope is None:
            continue
        path = 'scenes['+scene['scene_id']+'].machine_logic.instance_behaviors'
        links = envelope.get('behavior_links', [])
        try:
            if links and (bundle.project.get('execution_semantics') != 'terminal_order_v1' or envelope.get('version') not in (3, 4)):
                raise LibraryError(path, 'Project Prefab behavior links require terminal_order_v1 and source version 3 or 4')
            needed = {row['behavior_ref'] for row in envelope.get('instances', [])}
            imported = [resolve(envelope, bundle.project, link, path) for link in links if link['behavior_id'] in needed]
            envelope.setdefault('behaviors', []).extend(imported)
            envelope.pop('behavior_links', None)
        except (ValueError, KeyError, TypeError) as exc:
            issues.append(ValidationIssue('BEHAVIOR_LIBRARY_INVALID', getattr(exc, 'path', path), str(exc)))
    project = deepcopy(bundle.project)
    project.pop('behavior_definitions', None)
    return replace(bundle, project=project, scenes=tuple(scenes), issues=tuple(issues))


def apply(project, scenes, command):
    from .authoring_foundation import schemas
    from .project import ProjectCommandError, _command_scene
    validator = schemas()[2].evolve(schema={'$ref': 'https://peepshow.dev/schema/authoring/behavior-library-command-v1.schema.json'})
    errors = list(validator.iter_errors(command))
    if errors:
        raise ProjectCommandError('BEHAVIOR_LIBRARY_COMMAND_INVALID', errors[0].message)
    if project.get('execution_semantics') != 'terminal_order_v1':
        raise ProjectCommandError('EXECUTION_SEMANTICS_MIGRATION_REQUIRED', 'Behavior library editing requires terminal_order_v1; no implicit conversion')
    kind = command['kind']
    if '.prefab.timer.' in kind:
        return _timer_edit(project, scenes, command)
    rows = project.get('behavior_definitions', [])
    if kind.startswith('project.'):
        ref = command['definition']['behavior_id'] if kind.endswith('.set') else command['definition_ref']
        index = next((i for i, row in enumerate(rows) if row['behavior_id'] == ref), None)
        if kind.endswith('.set'):
            rows = deepcopy(rows)
            if index is None:
                rows.append(deepcopy(command['definition']))
            else:
                rows[index] = deepcopy(command['definition'])
            project['behavior_definitions'] = rows
        else:
            if index is None:
                raise ProjectCommandError('COMMAND_TARGET_UNKNOWN', 'Unknown project behavior')
            project['behavior_definitions'] = [row for row in rows if row['behavior_id'] != ref]
        return deepcopy(command)
    scene = _command_scene(scenes, command['scene_id'])
    graph = scene.get('machine_logic')
    if graph is None:
        raise ProjectCommandError('COMMAND_TARGET_UNKNOWN', 'Scene has no machine graph')
    envelope = graph.get('instance_behaviors')
    if envelope is None and kind == 'scene.behavior.link':
        definition = next((row for row in project.get('behavior_definitions', [])
                           if row['behavior_id'] == command['definition_ref']), None)
        version = 4 if definition is not None and 'timers' in definition else 3
        envelope = dict(version=version, behaviors=[], instances=[], bridges=[])
        graph['instance_behaviors'] = envelope
    if envelope is None or envelope.get('version') not in (3, 4):
        raise ProjectCommandError('BEHAVIOR_LIBRARY_VERSION', 'Prefab links require a v3/v4 Prefab envelope')
    ref = command['behavior_id']
    links = envelope.get('behavior_links', [])
    index = next((i for i, row in enumerate(links) if row['behavior_id'] == ref), None)
    if kind == 'scene.behavior.link':
        definition = next((row for row in project.get('behavior_definitions', [])
                           if row['behavior_id'] == command['definition_ref']), None)
        if definition is None:
            raise ProjectCommandError('COMMAND_TARGET_UNKNOWN', 'Unknown project Prefab definition')
        if 'timers' in definition:
            _upgrade_envelope(envelope)
        if any(row['behavior_id'] == ref for row in envelope['behaviors']):
            raise ProjectCommandError('BEHAVIOR_LIBRARY_COLLISION', 'Local behavior already owns this identity')
        links = deepcopy(links)
        link = dict(behavior_id=ref, definition_ref=command['definition_ref'])
        if index is None:
            links.append(link)
        else:
            links[index] = link
        envelope['behavior_links'] = links
    else:
        if index is None:
            raise ProjectCommandError('COMMAND_TARGET_UNKNOWN', 'Unknown behavior link')
        if kind == 'scene.behavior.make_independent':
            path = 'scenes['+scene['scene_id']+'].machine_logic.instance_behaviors'
            try:
                copied = resolve(envelope, project, links[index], path, independent=True)
            except (ValueError, KeyError, TypeError) as exc:
                raise ProjectCommandError('BEHAVIOR_LIBRARY_COPY_INVALID', getattr(exc, 'path', path)+': '+str(exc)) from exc
            envelope['behaviors'].append(copied)
        envelope['behavior_links'] = [row for row in links if row['behavior_id'] != ref]
        if not envelope['behavior_links']:
            envelope.pop('behavior_links')
    return deepcopy(command)
