"""PeepOS accepted-edge lifecycle; Studio supplies edges, never classification."""
from .preview import PreviewError

SOURCES = ('BUTTON_A', 'BUTTON_B', 'BUTTON_L', 'BUTTON_R')
POLICY = dict(version=1, sources=list(SOURCES), long_press_ms=1000,
              repeat_start_ms=500, repeat_period_ms=150, repeat_requires_hold=True,
              edge_boundary='accepted_down_up_no_electrical_debounce',
              short_press_event='short_press', long_press_event='hold',
              short_before_release=True, threshold_equality='long',
              preview_operation='project.preview_button_edge')


def generation(p):
    return p._scope_input.generation if p._scope_input else p._joystick_generation


def records(p):
    if not hasattr(p, '_button_gestures'):
        p._button_gestures = {}
    current = generation(p)
    # Keep an invalidated held gesture until up; never rearm it through handoff.
    for record in p._button_gestures.values():
        if record['generation'] != current or p._suspended:
            record['cancelled'] = True
    return p._button_gestures


def deadline(p):
    candidates = []
    for source, r in records(p).items():
        if not r['cancelled']:
            at = r['repeat_at'] if r['long'] else r['down_at'] + POLICY['long_press_ms']
            candidates.append((max(0, at-p._elapsed_ms), SOURCES.index(source), source))
    return min(candidates) if candidates else None


def due(p, source, advance_end):
    r = records(p).get(source)
    if r is None or r['cancelled']:
        return ()
    kind = 'repeat' if r['long'] else 'hold'
    r['long'] = True
    # Hold gates Repeat. One bounded first repeat may be immediately due.
    r['repeat_at'] = (advance_end + POLICY['repeat_period_ms'] if kind == 'repeat'
                      else max(p._elapsed_ms, r['down_at'] + POLICY['repeat_start_ms']))
    result = yield from p.iterate_input(source, kind, _focus_generation=r['generation'])
    return (result,)


def edge(p, logical_source, edge, focus_generation):
    if logical_source not in SOURCES or edge not in ('down', 'up'):
        raise PreviewError('button edge requires A/B/L/R and down/up')
    if type(focus_generation) is not int or focus_generation != generation(p):
        raise PreviewError('button edge requires current focus generation')
    state = records(p)
    focus = p._scope_input
    if p._suspended or (focus and focus.needs_snapshot):
        raise PreviewError('button edge requires active input focus and held-input snapshot')
    if edge == 'down':
        if logical_source in state:
            return ()
        blocked = bool(focus and logical_source in focus.suppressed)
        state[logical_source] = dict(down_at=p._elapsed_ms, generation=focus_generation,
            cancelled=blocked, long=False, repeat_at=0)
        result = yield from p.iterate_input(logical_source, 'press', _focus_generation=focus_generation)
        return (result,)
    r = state.pop(logical_source, None)
    results = []
    if r is not None and not r['cancelled']:
        if not r['long']:
            kind = 'hold' if p._elapsed_ms-r['down_at'] >= POLICY['long_press_ms'] else 'short_press'
            results.append((yield from p.iterate_input(logical_source, kind,
                                                      _focus_generation=r['generation'])))
    # A stale/cancelled up still rearms the new focus, without a short gesture.
    results.append((yield from p.iterate_input(logical_source, 'release',
                                              _focus_generation=focus_generation)))
    return tuple(results)
