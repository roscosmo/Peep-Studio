"""Bounded source-only checked-value analysis. Never authorizes execution."""
from copy import deepcopy

from .checked_destination_contract import validate_contract
from .destination_proof import dependencies, after_action
from .processing_cache import request_cached

KINDS = {'destination.check', 'destination.move_checked', 'movement.start_checked', 'value_join'}
SAFE = {'set_variable', 'request_render', 'play_sfx', 'send_event', 'emit_output',
        'object.play_clip', 'object.cancel_clip', 'object.play_effect', 'object.set_visibility',
        'object.set_frame', 'timer.start', 'timer.restart', 'timer.cancel',
        'start_timer', 'restart_timer', 'cancel_timer'}


def uses_values(value):
    pending = [value]
    while pending:
        row = pending.pop()
        if isinstance(row, dict):
            if ('checked_destinations' in row or 'checked_destination_ref' in row or
                    row.get('kind') in KINDS or row.get('type') == 'checked_destination'):
                return True
            pending.extend(v for k, v in row.items() if k not in ('layout', 'label', 'display_name'))
        elif isinstance(row, (list, tuple)):
            pending.extend(row)
    return False


class Analysis:
    def __init__(self, scene, graph, behavior, path, definitions, bundle):
        self.scene, self.graph, self.behavior, self.path = scene, graph, behavior, path
        self.bundle = bundle
        self.definitions = definitions
        self.flows = {f.get('flowchart_id'): f for f in graph.get('flowcharts', [])}
        self.links = {f.get('flowchart_id'): f.get('definition_ref') for f in graph.get('flowchart_links', [])}
        self.destinations = {d.get('destination_id'): d for d in (behavior or graph).get('destinations', [])}
        # Captured endpoints no longer depend on Facing, unless that same property
        # independently participates in occupancy. Do not strip reference aliases.
        holder = deepcopy(behavior or graph)
        for d in holder.get('destinations', []):
            if d.get('cell', {}).get('direction') == 'facing':
                d['cell']['direction'] = 'up'
        self.reads = dependencies(graph, holder if behavior else None, scene.get('world')) if behavior else dependencies(holder, world=scene.get('world'))
        self.issues, self.joins, self.uses, self.scopes = [], {}, {}, {}
        self.visits, self.serial = 0, 0

    def issue(self, code, path, message):
        row = dict(code='CHECKED_DESTINATION_' + code, path=path, message=message)
        if row not in self.issues:
            self.issues.append(row)

    def shape(self, value, fragment, path):
        issues = validate_contract(value, fragment=fragment, path=path)
        self.issues.extend(i for i in issues if i not in self.issues)
        return not issues

    def reference(self, expression, env, params, tokens, path, consume=False):
        if not self.shape(expression, 'reference', path):
            return None
        if 'parameter_ref' in expression:
            item = params.get(expression['parameter_ref'])
            ref = item[1] if item and item[0].get('type') == 'checked_destination' else None
        else:
            ref = env.get(expression['checked_destination_ref'])
        if ref is None or ref[0] not in tokens:
            self.issue('SCOPE', path, 'No checked value is available here on this executed branch')
            return None
        token = tokens[ref[0]]
        provenance = ref[2] if len(ref) > 2 else token['producer']
        identity = (path, tuple(expression.items()))
        previous = self.uses.get(identity)
        if previous is not None and previous != provenance:
            self.issue('JOIN', path, 'Different incoming producers require an explicit value_join or flow output binding')
            return None
        self.uses[identity] = provenance
        if token.get('invalid'):
            self.issue('STALE', path, f"Check at {token['producer']} was invalidated by {token['invalid']}; check again")
            return None
        if token.get('consumed'):
            self.issue('CONSUMED', path, f"Check at {token['producer']} was already consumed at {token['consumed']}")
            return None
        if consume and ref[1] != 'write':
            self.issue('ACCESS', path, 'A read-only checked binding cannot be consumed or upgraded')
            return None
        return ref

    def observe(self, path, env, params, tokens):
        candidates = [(dict(checked_destination_ref=name), ref) for name, ref in env.items()]
        candidates += [(dict(parameter_ref=name), item[1]) for name, item in params.items()
                       if item[0].get('type') == 'checked_destination']
        current = {}
        for expression, ref in candidates:
            token = tokens.get(ref[0], {})
            if not token or token.get('invalid') or token.get('consumed'):
                continue
            key = tuple(expression.items())
            current[key] = dict(reference=expression, actor=token['actor'], access=ref[1],
                                producers=[token['producer']])
        if path not in self.scopes:
            self.scopes[path] = current
        else:
            common = self.scopes[path]
            for key in list(common):
                other = current.get(key)
                if other is None or any(common[key][k] != other[k] for k in ('actor', 'access')):
                    del common[key]
                else:
                    common[key]['producers'] = sorted(set(common[key]['producers'] + other['producers']))

    def resolve(self, value, params, path):
        if isinstance(value, list):
            return [self.resolve(v, params, path) for v in value]
        if not isinstance(value, dict):
            return value
        if 'parameter_ref' in value:
            item = params.get(value['parameter_ref'])
            if not item or item[0].get('type') == 'checked_destination':
                self.issue('BINDING', path, 'Unknown or incompatible non-value parameter')
                return None
            if 'member' in value:
                if item[0].get('type') != 'actor' or value['member'] not in ('x', 'y') or not isinstance(item[1], str):
                    self.issue('BINDING', path, 'Invalid actor member')
                    return None
                return item[1] + '.' + value['member']
            return deepcopy(item[1])
        result = {k: self.resolve(v, params, path) for k, v in value.items() if k != 'binding'}
        binding = value.get('binding')
        if binding:
            actual = self.resolve(binding, params, path)
            if isinstance(actual, dict) and not set(actual) & set(result):
                result.update(actual)
            else:
                self.issue('BINDING', path, 'Binding must supply nonconflicting reference fields')
        if result.get('kind', '').startswith('facing.') and 'facing_ref' in result:
            result['property_ref' if self.behavior else 'reference_ref'] = result.pop('facing_ref')
        return result

    def owns(self, destination, owner, path):
        if self.behavior:
            axes = {p.get('field') for p in self.behavior.get('properties', [])
                    if p.get('owner') == 'self' and p.get('writable')}
            valid = {'entity_x', 'entity_y'} <= axes and owner == 'self'
        else:
            entity = next((e for e in self.scene.get('world', {}).get('entities', [])
                           if e.get('entity_id') == destination.get('entity_ref')), None)
            valid = entity is not None and entity.get('position_writer') == owner
        if not valid:
            self.issue('OWNERSHIP', path, 'Calling machine must own the captured actor position; a checked value grants no write rights')
        return valid

    def invalidate(self, tokens, action, path):
        kind = action.get('kind', '')
        for token in tokens.values():
            if token.get('invalid') or token.get('consumed'):
                continue
            if kind.startswith(('world.', 'property.', 'facing.')):
                retained = after_action({token['destination']}, action, self.reads)
            elif kind in SAFE:
                retained = True
            else:
                retained = False  # Groups, input.apply, old moves, unknown calls.
            if not retained:
                token['invalid'] = path

    def edge(self, edge, env, params, tokens, path):
        if isinstance(edge, str):
            return edge, env, {}
        if not isinstance(edge, dict):
            self.issue('GAP', path, 'Missing continuation')
            return None, env, {}
        if not self.shape({k: v for k, v in edge.items() if k not in ('value_id', 'bindings')}, 'edge', path):
            return None, env, {}
        supplied = {}
        for key, expression in edge.get('values', {}).items():
            ref = self.reference(expression, env, params, tokens, path + '.values[' + key + ']')
            if ref:
                supplied[key] = ref
        return edge.get('next'), env, supplied

    def animation(self, action, destination, owner, path):
        # Reuse existing descriptor/asset/owner validation on a private view.
        # No compiler or runtime is entered, and source is never rewritten.
        from dataclasses import replace
        from .animated_move_contract import execution_issues
        scene = deepcopy(self.scene)
        descriptor = {k: deepcopy(v) for k, v in action.items() if k in ('duration_ms', 'clip', 'completion')}
        descriptor.update(move_id='checked_capture', destination_ref=destination['destination_id'])
        graph = scene['machine_logic']
        graph['routes'] = []
        graph.pop('animated_moves', None)
        if self.behavior:
            holder = deepcopy(self.behavior)
            holder['machine_logic']['routes'] = []
            holder['animated_moves'] = dict(version=1, moves=[descriptor])
            graph['instance_behaviors']['behaviors'] = [holder]
        else:
            descriptor.update(owner_ref=owner, entity_ref=destination.get('entity_ref'))
            graph.pop('instance_behaviors', None)
            graph['animated_moves'] = dict(version=1, moves=[descriptor])
        for issue in execution_issues(replace(self.bundle, scenes=(scene,))):
            self.issue('ANIMATION', path, issue.path + ': ' + issue.message)

    def flow(self, ref, namespace):
        if namespace == 'project' or ref in self.links:
            name = ref if namespace == 'project' else self.links[ref]
            return self.definitions.get(name), 'project.flowchart_definitions[' + str(name) + ']', 'project'
        return self.flows.get(ref), self.path + '.flowcharts[' + str(ref) + ']', 'local'

    def walk(self, response, owner, path, env=None, tokens=None, params=None, stack=(), namespace='local', outputs=None):
        rows = response.get('nodes', [])
        if not isinstance(rows, list) or len(rows) > 32:
            self.issue('BOUND', path, 'Response exceeds 32 nodes')
            return []
        nodes = {n.get('node_id'): n for n in rows if isinstance(n, dict)}
        if len(nodes) != len(rows):
            self.issue('IDENTITY', path, 'Duplicate node identity')
        pending = [(response.get('root'), deepcopy(env or {}), deepcopy(tokens or {}), {}, ())]
        results, params = [], params or {}
        while pending:
            current, values, live, incoming, visited = pending.pop()
            self.visits += 1
            if self.visits > 1024 or len(pending) + len(results) > 32:
                self.issue('BOUND', path, 'Checked-value analysis exceeds bounded path work')
                break
            at = path + '.nodes[' + str(current) + ']'
            if current in visited or len(visited) >= 32:
                self.issue('CYCLE', at, 'Response must be bounded and acyclic')
                continue
            node = nodes.get(current)
            if node is None:
                self.issue('GAP', at, 'Continuation is unwired or node is missing')
                continue
            visited = visited + (current,)
            kind = node.get('kind')
            self.observe(at, values, params, live)
            def follow(edge, vals=values, state=live):
                nxt, scoped, bindings = self.edge(edge, vals, params, state, at)
                pending.append((nxt, deepcopy(scoped), deepcopy(state), bindings, visited))
            if incoming and kind != 'value_join':
                self.issue('BINDING', at, 'Edge value bindings require an explicit value_join')
            if kind == 'destination.check':
                if not self.shape(node, 'check_node', at):
                    continue
                ref = self.resolve(node['destination_ref'], params, at + '.destination_ref')
                destination = self.destinations.get(ref) if isinstance(ref, str) else None
                if destination is None:
                    self.issue('REFERENCE', at + '.destination_ref', 'Unknown destination definition')
                    continue
                follow(node['when_blocked'])
                name = node['when_clear']['value_id']
                if name in values:
                    self.issue('IDENTITY', at + '.when_clear.value_id', 'Checked value identity already exists in this scope')
                    continue
                self.serial += 1
                live[self.serial] = dict(producer=at, destination=ref,
                    actor=destination.get('entity_ref', 'self'), policy=destination.get('include_actors', False))
                values[name] = (self.serial, 'write', at + '.when_clear.value_id')
                follow(node['when_clear'])
            elif kind == 'actions':
                actions = node.get('actions', [])
                if not isinstance(actions, list) or len(actions) > 8:
                    self.issue('BOUND', at, 'At most eight actions per action node')
                    continue
                for i, action in enumerate(actions):
                    where = at + f'.actions[{i}]'
                    self.observe(where, values, params, live)
                    if not isinstance(action, dict):
                        self.issue('STRUCTURE_INVALID', where, 'Action must be an object')
                        continue
                    if action.get('kind') in ('destination.move_checked', 'movement.start_checked'):
                        animated = action['kind'] == 'movement.start_checked'
                        if animated and stack and isinstance(action.get('clip'), dict):
                            expr = action['clip'].get('object_ref')
                            parameter = params.get(expr.get('parameter_ref')) if isinstance(expr, dict) else None
                            if not parameter or parameter[0].get('type') != 'visual' or parameter[0].get('access') != 'write':
                                self.issue('ACCESS', where + '.clip.object_ref', 'A callable walk clip requires a writable visual parameter')
                        resolved = {k: (v if k == 'checked_destination' else self.resolve(v, params, where)) for k, v in action.items()}
                        if not self.shape(resolved, 'animated_move_action' if animated else 'move_action', where):
                            continue
                        binding = self.reference(action['checked_destination'], values, params, live, where, consume=True)
                        if binding:
                            token = live[binding[0]]
                            destination = self.destinations[token['destination']]
                            self.owns(destination, owner, where)
                            if animated and destination.get('cell', {}).get('kind') != 'adjacent':
                                self.issue('ANIMATION', where, 'Animated Move requires an admitted adjacent destination')
                            if animated:
                                completion = resolved['completion']
                                if self.behavior:
                                    valid = set(completion) == {'event_ref'} and completion['event_ref'] in self.behavior.get('interface', {}).get('inputs', [])
                                else:
                                    valid = completion.get('machine_ref') in {m.get('machine_id') for m in self.graph.get('machines', [])} and completion['event_ref'] in {e.get('event_id') for e in self.graph.get('events', [])}
                                if not valid:
                                    self.issue('ANIMATION', where + '.completion', 'Unknown or context-incompatible arrival recipient')
                                self.animation(resolved, destination, owner, where)
                            token['consumed'] = where
                            self.invalidate(live, {'kind': 'destination.move'}, where)
                    else:
                        if uses_values(action):
                            self.issue('ESCAPE', where, 'Checked values cannot be stored or forwarded through ordinary actions/events')
                        self.invalidate(live, self.resolve(action, params, where), where)
                follow(node.get('next'))
            elif kind == 'value_join':
                if not self.shape(node, 'join_node', at):
                    continue
                names = [d['value_id'] for d in node['inputs']]
                if len(set(names)) != len(names) or set(names) != set(incoming):
                    self.issue('JOIN', at, 'Every incoming path must supply exactly the declared join values')
                    continue
                for name, binding in incoming.items():
                    token = live[binding[0]]
                    identity = (token['actor'], token['policy'], binding[1])
                    key = (path, current, name)
                    if key in self.joins and self.joins[key] != identity:
                        self.issue('JOIN', at, 'Incoming values have incompatible actor, collision policy or access')
                    self.joins[key] = identity
                    if name in values:
                        self.issue('IDENTITY', at, 'Join input would overwrite an existing local value')
                    values[name] = (binding[0], binding[1], at + '.inputs[' + name + ']')
                follow(node['next'])
            elif kind == 'call':
                flow, location, child_namespace = self.flow(node.get('flowchart_ref'), namespace)
                call_path = at + ' -> ' + location
                if flow is None:
                    self.issue('REFERENCE', at + '.flowchart_ref', 'Unknown callable definition')
                    continue
                if location in stack or len(stack) >= 4:
                    self.issue('CALL_BOUND', call_path, 'Calls must be nonrecursive and at most four deep')
                    continue
                declarations = flow.get('parameters', [])
                arguments = node.get('arguments', {})
                if not isinstance(arguments, dict):
                    self.issue('BINDING', at + '.arguments', 'Call arguments must be named bindings')
                    continue
                names = [d.get('parameter_id') for d in declarations]
                if len(names) > 8 or len(set(names)) != len(names) or set(arguments) != set(names):
                    self.issue('BINDING', call_path, 'Call must bind every unique parameter exactly once')
                    continue
                bindings, valid = {}, True
                for declaration in declarations:
                    name = declaration['parameter_id']
                    if declaration.get('type') == 'checked_destination':
                        if not self.shape(declaration, 'parameter', call_path + '.parameters[' + name + ']'):
                            valid = False
                            continue
                        ref = self.reference(arguments[name], values, params, live, at + '.arguments[' + name + ']', consume=declaration['access'] == 'write')
                        if not ref:
                            valid = False
                            continue
                        actual = (ref[0], 'read' if declaration['access'] == 'read' else ref[1], ref[2])
                    else:
                        actual = self.resolve(arguments[name], params, at + '.arguments[' + name + ']')
                    bindings[name] = (declaration, actual)
                declared_outputs = flow.get('outputs', [])
                ids = [o.get('output_id') for o in declared_outputs]
                continuations = node.get('continuations', {})
                if not isinstance(continuations, dict):
                    self.issue('BINDING', at + '.continuations', 'Call continuations must be named outputs')
                    continue
                if len(ids) > 8 or len(set(ids)) != len(ids) or set(ids) != set(continuations):
                    self.issue('BINDING', at + '.continuations', 'Every unique flow output needs a continuation')
                    valid = False
                if not valid:
                    continue
                returned = self.walk(flow, owner, call_path, tokens=live, params=bindings,
                    stack=stack + (location,), namespace=child_namespace, outputs=declared_outputs)
                for output, exported, state in returned:
                    edge = continuations[output]
                    if not self.shape(edge, 'call_continuation', at + '.continuations[' + output + ']'):
                        continue
                    mapping = edge.get('bindings', {}) if isinstance(edge, dict) else {}
                    if set(mapping) != set(exported) or len(set(mapping.values())) != len(mapping):
                        self.issue('BINDING', at, 'Bind each returned value exactly once to a distinct caller identity')
                        continue
                    local = deepcopy(values)
                    for name, target in mapping.items():
                        if target in local:
                            self.issue('IDENTITY', at, 'Returned binding would overwrite an existing caller value')
                        ref = exported[name]
                        local[target] = (ref[0], ref[1], at + '.bindings[' + target + ']')
                    follow(edge, local, state)
            elif kind == 'return':
                if outputs is None:
                    if node.get('values'):
                        self.issue('ESCAPE', at, 'Checked values cannot escape the response through a State or event')
                    results.append((None, {}, live))
                    continue
                if not self.shape(node, 'return_node', at):
                    continue
                output = next((o for o in outputs if o.get('output_id') == node['output_ref']), None)
                if output is None or not self.shape(output, 'output', at + '.output_ref'):
                    self.issue('REFERENCE', at, 'Unknown or invalid declared output')
                    continue
                names = [v['value_id'] for v in output.get('values', [])]
                if len(set(names)) != len(names) or set(names) != set(node.get('values', {})):
                    self.issue('BINDING', at, 'Return must supply exactly the declared output values')
                    continue
                exported = {name: self.reference(expression, values, params, live, at + '.values[' + name + ']')
                            for name, expression in node.get('values', {}).items()}
                if all(exported.values()):
                    results.append((node['output_ref'], exported, live))
            elif kind in ('decision', 'input.compare', 'probability', 'target', 'group.aggregate'):
                operands = {k: v for k, v in node.items() if not k.startswith('when_') and k not in ('node_id', 'kind', 'label')}
                if uses_values(operands):
                    self.issue('ESCAPE', at, 'Checked values are not general condition or targeting operands')
                self.resolve(operands, params, at)
                edges = [node[k] for k in ('when_true', 'when_false', 'when_found', 'when_missing', 'when_pass', 'when_fail') if k in node]
                if not edges:
                    self.issue('GAP', at, 'Decision has no supported continuations')
                for edge in edges:
                    follow(edge)
            elif kind in ('send_input', 'input.apply', 'group', 'group.send'):
                operands = {k: v for k, v in node.items() if k not in ('next', 'node_id', 'kind', 'label')}
                if uses_values(operands):
                    self.issue('ESCAPE', at, 'Checked values cannot be sent, applied or stored as event values')
                self.resolve(operands, params, at)
                if kind != 'send_input':
                    self.invalidate(live, {'kind': kind}, at)
                follow(node.get('next'))
            else:
                self.issue('NODE', at, 'Unknown checked-value transfer node: ' + str(kind))
        return results

    def run(self):
        if self.graph.get('checked_destinations') != {'version': 1}:
            self.issue('OPT_IN', self.path + '.checked_destinations', 'Checked values require explicit version 1 on the owning graph')
            return self.issues
        if len(self.flows) != len(self.graph.get('flowcharts', [])):
            self.issue('IDENTITY', self.path + '.flowcharts', 'Duplicate callable identity')
        if len(self.links) != len(self.graph.get('flowchart_links', [])) or set(self.links) & set(self.flows):
            self.issue('IDENTITY', self.path + '.flowchart_links', 'Linked and local callable identities must be distinct')
        for route in self.graph.get('routes', []):
            if 'response' not in route:
                continue
            self.visits, self.joins, self.uses = 0, {}, {}
            self.walk(route['response'], route.get('machine_ref'),
                      self.path + '.routes[' + str(route.get('route_id')) + '].response')
        return self.issues


@request_cached
def report(bundle):
    """Source diagnostics and common incoming value scopes, cached per request."""
    if not uses_values(bundle.scenes) and not uses_values(bundle.project):
        return dict(version=1, graphs=[], issues=[])
    from .behavior_library import prepare
    prepared = prepare(bundle)
    rows, graphs = [], []
    definitions = {f.get('flowchart_id'): f for f in bundle.project.get('flowchart_definitions', [])}
    if len(definitions) != len(bundle.project.get('flowchart_definitions', [])):
        rows.append(dict(code='CHECKED_DESTINATION_IDENTITY', path='project.flowchart_definitions', message='Duplicate project callable identity'))
    for scene in prepared.scenes:
        main = scene.get('machine_logic', {})
        base = f"scenes[{scene['scene_id']}].machine_logic"
        contexts = [(main, None, base)] + [(b.get('machine_logic', {}), b, base + '.instance_behaviors.behaviors[' + b['behavior_id'] + '].machine_logic')
                                      for b in main.get('instance_behaviors', {}).get('behaviors', [])]
        for graph, behavior, path in contexts:
            own = {k: v for k, v in graph.items() if k != 'instance_behaviors'}
            linked = any(uses_values(definitions.get(l.get('definition_ref'), {})) for l in graph.get('flowchart_links', []))
            if not uses_values(own) and not linked:
                continue
            analysis = Analysis(scene, graph, behavior, path, definitions, prepared)
            if bundle.project.get('execution_semantics') != 'terminal_order_v1':
                analysis.issue('EXECUTION_MODEL', path, 'Checked destinations require terminal_order_v1')
            try:
                analysis.run()
            except (TypeError, KeyError, AttributeError, ValueError) as exc:
                analysis.issue('INCOMPLETE', path, 'Repair incomplete checked-value source: ' + str(exc))
            rows.extend(analysis.issues)
            graphs.append(dict(path=path, complete=not analysis.issues,
                scopes=[dict(path=where, available_values=list(values.values()))
                        for where, values in analysis.scopes.items()]))
    rows = [dict(code=i.code, path=i.path, message=i.message) for i in prepared.issues] + rows
    return dict(version=1, graphs=graphs, issues=rows)


def execution_issues(bundle):
    from .project import ValidationIssue
    return [ValidationIssue(**row) for row in report(bundle)['issues']]
