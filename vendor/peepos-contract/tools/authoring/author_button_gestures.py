"""Standalone A/B/L/R short/long hardware fixture, built through public commands."""
from argparse import ArgumentParser
import base64
from pathlib import Path
import zipfile
from author_dungeon import Author, command


def build(path):
    a = Author(path, execution_semantics='terminal_order_v1')
    variables = [f'{button}_{event}' for button in 'ablr' for event in ('short', 'long')]
    commands = [dict(kind='package_variable.add', variable=dict(variable_id=v,
        value_type='int32', minimum=0, maximum=999, initial=0)) for v in variables]
    graph = a.scene()['machine_logic']
    graph['machines'][0]['variable_writes'] = [dict(scope='package', variable_ref=v) for v in variables]
    graph['input_receivers'] = {}
    graph['routes'] = []
    for button in 'ablr':
        for label, event in (('short', 'short_press'), ('long', 'hold')):
            ident = f'{button}_{label}'
            commands.append(command('input_action.add', input_action=dict(action_id=ident,
                logical_source='BUTTON_'+button.upper(), event_kind=event)))
            graph['input_receivers'][ident] = 'main'
            graph['routes'].append(dict(route_id=ident, machine_ref='main', event_ref=ident,
                from_states=['start'], response=dict(root='count', nodes=[dict(node_id='count',
                kind='actions', actions=[dict(kind='set_variable', variable_scope='package',
                variable_ref=ident, operation='add', value=1)], next='end'),
                dict(node_id='end', kind='return')])))
    commands.append(command('scene.machines.set', machine_logic=graph))
    def text(ident, value, y):
        return command('object.add', object=dict(object_id=ident, kind='text', layer='UI',
            z_order=0, width=160, height=8, defaults=dict(x=4,y=y,visible=True), text=value,
            font_id='peepshow.system.8x8.basic.v1',scale=1,alignment='left'))
    commands.extend([text('title','BUTTON TEST',4),text('instruction','TAP OR HOLD 1 SEC',18),
                     text('shell','START: SHELL',132)])
    for i, button in enumerate('ablr'):
        commands.append(text('row_'+button, button.upper()+' SHORT 0 LONG 0',38+i*22))
    a.edit('Add independent short/long counters and visible results', *commands)
    a.edit('Bind each visible counter', *[command('object.set_text', object_id='row_'+b,
        text=[dict(kind='literal',text=b.upper()+' S:'),
              dict(kind='variable',variable_scope='package',variable_ref=b+'_short'),
              dict(kind='literal',text=' L:'),
              dict(kind='variable',variable_scope='package',variable_ref=b+'_long')],
        font_id='peepshow.system.8x8.basic.v1',scale=1,alignment='left',width=160,height=8)
        for b in 'ablr'])
    a.checkpoint()
    blob = base64.b64decode(a.call('project.build_package')['package']['blob_base64'])
    path = Path(path)
    path.with_suffix('.egg').write_bytes(blob)
    with zipfile.ZipFile(str(path)+'.zip','w',zipfile.ZIP_DEFLATED) as z:
        for file in sorted(path.rglob('*')):
            if file.is_file(): z.write(file,file.relative_to(path).as_posix())
    return a


if __name__ == '__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    build(args.output)
    print(args.output.with_suffix('.egg'))
