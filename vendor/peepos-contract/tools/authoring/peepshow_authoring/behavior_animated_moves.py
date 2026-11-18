"""Self-scoped Animated Move source admission; no implicit instance or relay."""
from functools import lru_cache
import json
from pathlib import Path


@lru_cache(maxsize=1)
def validator():
    from jsonschema import Draft202012Validator
    path = Path(__file__).resolve().parents[3] / 'schemas/authoring/behavior-animated-move-v1.schema.json'
    return Draft202012Validator(json.loads(path.read_text(encoding='utf-8')))


def issues(behavior):
    """Relative authored paths; incomplete definitions remain saveable."""
    from .animated_move_contract import _walk
    result = []
    def error(path, message):
        result.append((path, message))
    source = behavior.get('animated_moves')
    uses = [(row, path) for row, path in _walk(behavior.get('machine_logic', {}), '.machine_logic')
            if row.get('kind') in ('movement.start', 'movement.busy')]
    if source is None and not uses:
        return result
    if source is None:
        error('.animated_moves', 'Declare an Animated Move for Self')
        source = dict(version=1, moves=[])
    for item in validator().iter_errors(source):
        suffix = ''.join(f'[{part}]' if isinstance(part, int) else '.' + part for part in item.absolute_path)
        error('.animated_moves' + suffix, item.message)
    moves = {}
    destinations = {d.get('destination_id'): d for d in behavior.get('destinations', [])}
    graph = behavior.get('machine_logic', {})
    events = {e.get('event_id') for e in graph.get('events', [])}
    outputs = set(behavior.get('interface', {}).get('outputs', []))
    interface = behavior.get('interface')
    typed = (interface or {}).get('input_arguments', {})
    for i, move in enumerate(source.get('moves', [])):
        path = f'.animated_moves.moves[{i}]'
        identity = move.get('move_id')
        if identity in moves:
            error(path + '.move_id', 'Duplicate local move identity')
        moves[identity] = move
        dest = destinations.get(move.get('destination_ref'))
        if not dest or dest.get('cell', {}).get('kind') != 'adjacent' or dest.get('include_actors') is not True:
            error(path + '.destination_ref', 'Choose a checked adjacent Self destination including actor occupancy')
        event = move.get('completion', {}).get('event_ref')
        if event not in events or event in outputs or event in typed or (interface is not None and event not in interface.get('inputs', [])):
            error(path + '.completion.event_ref', 'Choose a local arrival input, not an output')
    for field in ('entity_x', 'entity_y'):
        props = [p for p in behavior.get('properties', []) if p.get('owner') == 'self' and p.get('field') == field]
        if len(props) != 1 or props[0].get('writable') is not True or props[0].get('value_type') != 'int32':
            error('.properties', 'Animated Move requires writable integer Self X and Y')
    for row, path in uses:
        definition = 'start_action' if row['kind'] == 'movement.start' else 'busy_condition'
        v = validator().evolve(schema={'$defs': validator().schema['$defs'], '$ref': '#/$defs/' + definition})
        for item in v.iter_errors(row):
            error(path, item.message)
        if definition == 'start_action' and row.get('move_ref') not in moves:
            error(path + '.move_ref', 'Choose an existing local Animated Move')
    # Check the exact response path; never reuse a clear result after a write.
    for ri, route in enumerate(graph.get('routes', [])):
        path = f'.machine_logic.routes[{ri}]'
        if not any(row.get('kind') == 'movement.start' for row, _ in _walk(route, path)):
            continue
        response = route.get('response')
        if not response:
            error(path, 'Animated Move requires an explicit response'); continue
        nodes = {n.get('node_id'): n for n in response.get('nodes', [])}
        pending = [(response.get('root'), frozenset(), frozenset())]
        work = 0
        while pending:
            identity, proven, visited = pending.pop(); work += 1
            if work > 2048:
                error(path + '.response', 'Movement path proof exceeds its bound'); break
            node = nodes.get(identity)
            if node is None or identity in visited:
                error(path + '.response', 'Movement path is incomplete or cyclic'); continue
            visited = visited | {identity}; proven = set(proven)
            kind = node.get('kind')
            if kind == 'decision':
                condition = node.get('condition', {})
                for port, passes in (('when_true', True), ('when_false', False)):
                    facts = set(proven)
                    if condition.get('kind') in ('destination.clear', 'destination.blocked') and passes == (condition['kind'] == 'destination.clear'):
                        facts.add(condition.get('destination_ref'))
                    pending.append((node.get(port, {}).get('next'), frozenset(facts), visited))
            elif kind == 'actions':
                for ai, action in enumerate(node.get('actions', [])):
                    if action.get('kind') == 'movement.start':
                        move = moves.get(action.get('move_ref'), {})
                        if move.get('destination_ref') not in proven:
                            error(path + f'.response.nodes[{identity}].actions[{ai}]', 'Check the destination clear on every path after the last write')
                        proven.clear()
                    elif action.get('kind') in ('property.set', 'property.add', 'facing.set', 'destination.move', 'run_flowchart', 'flow.call', 'call_flow'):
                        proven.clear()
                pending.append((node.get('next'), frozenset(proven), visited))
            elif kind == 'probability':
                for port in ('when_true','when_false'):
                    pending.append((node.get(port,{}).get('next'),frozenset(proven),visited))
            elif kind == 'target':
                for port in ('when_found','when_missing'):
                    pending.append((node.get(port,{}).get('next'),frozenset(proven),visited))
            elif kind in ('send_input','input.apply'):
                pending.append((node.get('next'),frozenset(),visited))
            elif kind != 'return':
                error(path + f'.response.nodes[{identity}]', 'Unsupported movement proof transfer')
    return result


def prepare(behavior, *, preview=False):
    """Private descriptor/operand lowering; does not grant preview or export.

    Only an instance binding may supply the final actor, writer and visual aliases.
    The source and shared-definition identity remain unchanged.
    """
    from copy import deepcopy
    from .installed_animated_moves import prepare_scene
    problems = issues(behavior)
    if problems:
        path, message = problems[0]
        raise ValueError(f"behavior[{behavior.get('behavior_id')}]{path}: {message}")
    result = deepcopy(behavior)
    local = result.pop('animated_moves', None)
    if local is None:
        return result, {}, None
    machines = result['machine_logic'].get('machines', [])
    if len(machines) != 1:
        raise ValueError('Animated Move requires one local behaviour machine')
    role = machines[0]['machine_id']
    descriptors = deepcopy(local)
    for move in descriptors['moves']:
        move['owner_ref'] = role
        move['entity_ref'] = 'self'
        move['completion']['machine_ref'] = role
    result['machine_logic']['animated_moves'] = descriptors
    # The helper consumes only the graph. A private Scene label supplies errors.
    shell = dict(scene_id=result['behavior_id'], machine_logic=result['machine_logic'])
    if preview:
        from .animated_move_preview import prepare as prepare_preview
        projected, metadata, _ = prepare_preview(shell)
    else:
        projected, metadata = prepare_scene(shell)
    result['machine_logic'] = projected['machine_logic']
    return result, metadata, local
