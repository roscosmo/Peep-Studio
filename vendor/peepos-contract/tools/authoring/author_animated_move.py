"""Playable eight-way sliding adventure, constructed through public commands.

Builds a separate project from empty using the existing public authoring builders.
Canonical dungeon, combat and coordinated-attack projects are never edited.
"""
from pathlib import Path
import argparse,base64,hashlib,json
from author_coordinated_attack import build as attack_build
from author_dungeon_weapons import DIRECTIONS
from author_combat import command,route,actions,terminal,send_turn
from author_dungeon import state


def build(path):
    a=attack_build(path)
    a.edit('Add the moving State',command('state.add',state=state('moving')))
    graph=a.scene()['machine_logic'];owner=graph['machines'][0]
    owner['states'].append('moving')
    graph['events'].append(dict(event_id='move_arrived',display_name='Move arrived'))
    graph['routes'].append(route('move_arrived','move_arrived',['moving'],[
        actions('turn','ready',send_turn()),terminal('ready',target_state='start')]))
    for direction in DIRECTIONS:
        response=next(r for r in graph['routes'] if r['route_id']==direction)
        response['from_states'].append('moving')
        nodes=response['response']['nodes']
        move=next(n for n in nodes if n['node_id']=='move')
        move['actions']=[dict(kind='movement.start',move_ref='step_'+direction)]
        move['next']='moving'
        nodes.append(terminal('moving',target_state='moving'))
    for r in graph['routes']:
        if any(v.get('kind')=='menu.open' for v in r.get('actions',[])):
            r['from_states']=list(dict.fromkeys(r['from_states']+['moving']))
    a.edit('Commit movement now and take the turn only on arrival',command('scene.machines.set',machine_logic=graph))
    for direction in DIRECTIONS:
        visual='left' if 'left' in direction else 'right' if 'right' in direction else direction
        a.edit('Animate one cell '+direction,command('scene.animated_move.set',move=dict(
            move_id='step_'+direction,owner_ref='main',entity_ref='player',destination_ref=direction,duration_ms=500,
            clip=dict(object_ref='player_art',animation_ref='player.'+visual,timing='fit',repeat=dict(mode='count',count=2)),
            completion=dict(machine_ref='main',event_ref='move_arrived'))))
    animate_enemies(a)
    a.checkpoint(preview_scene='main')
    return a


def animate_enemies(a):
    """Edit the shared Enemy once; placements keep independent state/timelines."""
    graph=a.scene()['machine_logic']
    enemy=next(b for b in graph['instance_behaviors']['behaviors'] if b['behavior_id']=='enemy')
    role=enemy['machine_logic']['machines'][0]
    enemy['machine_logic']['events'].append(dict(event_id='arrived',display_name='Move arrived'))
    enemy['interface']['inputs'].append('arrived')
    for direction in ('right','left'):
        moving='moving_'+direction
        enemy['states'].append(state(moving))
        role['states'].append(moving)
        response=next(r for r in enemy['machine_logic']['routes'] if r['route_id']==direction+'_turn')['response']
        move=next(n for n in response['nodes'] if n['node_id']=='move')
        move['actions']=[dict(kind='movement.start',move_ref='step_'+direction)]
        move['next']='moving'
        response['nodes'].append(terminal('moving',target_state=moving))
        enemy['machine_logic']['routes'].append(route('arrived_'+direction,'arrived',[moving],
            [terminal(target_state=direction)],'self'))
    next(r for r in enemy['machine_logic']['routes'] if r['route_id']=='damage')['from_states']+=['moving_right','moving_left']
    a.edit('Enemy movement finishes through its own arrival input',command('scene.machines.set',machine_logic=graph))
    for direction in ('right','left'):
        a.edit('Slide each Enemy independently',command('scene.animated_move.set',behavior_ref='enemy',move=dict(
            move_id='step_'+direction,destination_ref=direction,duration_ms=250,
            completion=dict(event_ref='arrived'))))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=Path('build/animated-move'))
    args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    a=build(args.output/'animated_move.peepproj')
    data=base64.b64decode(a.call('project.build_package')['package']['blob_base64'])
    egg=args.output/'animated_move.egg';egg.write_bytes(data)
    report=dict(project=str(a.path.resolve()),egg=str(egg.resolve()),bytes=len(data),
        sha256=hashlib.sha256(data).hexdigest(),hardware_tested=False)
    (args.output/'build.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))


if __name__=='__main__':main()
