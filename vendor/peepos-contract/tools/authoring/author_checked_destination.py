"""Playable checked-destination qualification using public authoring operations.

Creates a disposable adventure. Never opens or edits a completed dungeon project.
"""
from pathlib import Path
from copy import deepcopy
import argparse, base64, hashlib, json
from PIL import Image, ImageDraw
from author_animated_move import build as movement_build
from author_dungeon_weapons import DIRECTIONS
from author_combat import command, route, actions, terminal, decision, send_turn

OPPOSITE=dict(left='right',right='left',up='down',down='up',up_left='down_right',
              up_right='down_left',down_left='up_right',down_right='up_left')


def parameter(name):return dict(parameter_ref=name)
def checked(name='cell'):return dict(checked_destination_ref=name)
def call(name,flow,args,exits):return dict(node_id=name,kind='call',flowchart_ref=flow,arguments=args,continuations=exits)


def build(path):
    a=movement_build(path)
    graph=a.scene()['machine_logic']
    # The movement slice reuses cardinal sword art for diagonal swings, just
    # like its Player artwork. Targeting and attachment remain eight-way.
    sword=graph['presentation_groups']['groups'][0]['members'][1]
    sword['directional_clips']={d:'swing.'+('left' if 'left' in d else 'right' if 'right' in d else d) for d in DIRECTIONS}
    a.edit('Reuse cardinal sword artwork in the movement fixture',command('scene.machines.set',machine_logic=graph))
    return extend(a)


def extend(a):
    a.edit('Choose Step or Slide without changing weapons',
        dict(kind='package_variable.add',variable=dict(variable_id='slide_mode',value_type='bool',initial=True)),
        command('object.set_text',object_id='help',text='A act B menu L/R move',width=168,height=8,
                font_id='peepshow.system.8x8.basic.v1',scale=1,alignment='left'))
    # Reuse the fixture's tiny selector sheet with explicit movement labels.
    art=Image.new('RGB',(80,8),'white');draw=ImageDraw.Draw(art)
    draw.text((0,-2),'STEP',fill='black');draw.text((40,-2),'SLIDE',fill='black')
    art.convert('1',dither=Image.Dither.NONE).convert('RGB').save(a.path/'assets/checked-mode.png')
    asset=deepcopy(next(x for x in a.document()['assets'] if x['asset_id']=='weapons'))
    asset['source_path']='assets/checked-mode.png'
    a.edit('Show movement mode on the HUD',dict(kind='asset.upsert',asset=asset))
    g=a.scene()['machine_logic'];g['checked_destinations']=dict(version=1)
    g['machines'][0]['variable_writes'].append(dict(scope='package',variable_ref='slide_mode'))
    for name,sliding in [('sword',False),('bow',True)]:
        r=next(r for r in g['routes'] if r['route_id']=='equip_'+name)
        r['response']['nodes'][0]['actions']=[dict(kind='set_variable',variable_scope='package',variable_ref='slide_mode',operation='assign',value=sliding)]
    hud=next(s for s in g['presentation_selectors'] if s['selector_id']=='weapon_hud')
    hud['rules'][0]['when']['variable_ref']='slide_mode'
    g['destinations'].append(dict(destination_id='captured_ahead',entity_ref='player',
        cell=dict(kind='adjacent',direction='facing',facing_ref='player.facing'),include_actors=True))
    probe=dict(flowchart_id='check_step',display_name='Check and capture cell',parameters=[],
        outputs=[dict(output_id='clear',values=[dict(value_id='step',type='checked_destination')]),dict(output_id='blocked')],
        root='check',nodes=[dict(node_id='check',kind='destination.check',destination_ref='captured_ahead',
            when_clear=dict(next='clear',value_id='found'),when_blocked=dict(next='blocked')),
            dict(node_id='clear',kind='return',output_ref='clear',values=dict(step=checked('found'))),
            dict(node_id='blocked',kind='return',output_ref='blocked')])
    consume=dict(flowchart_id='step_to_cell',display_name='Step to checked cell',
        parameters=[dict(parameter_id='cell',type='checked_destination',access='write')],
        outputs=[dict(output_id='done')],root='move',nodes=[
            actions('move','done',dict(kind='destination.move_checked',checked_destination=parameter('cell'))),
            dict(node_id='done',kind='return',output_ref='done')])
    flows=[probe,consume]
    for visual in ('left','right','up','down'):
        flow=deepcopy(consume);flow.update(flowchart_id='slide_'+visual,display_name='Slide '+visual)
        flow['parameters'].append(dict(parameter_id='visual',type='visual',access='write'))
        flow['nodes'][0]['actions']=[dict(kind='movement.start_checked',checked_destination=parameter('cell'),duration_ms=500,
            clip=dict(object_ref=parameter('visual'),animation_ref='player.'+visual,timing='fit',repeat=dict(mode='count',count=2)),
            completion=dict(machine_ref='main',event_ref='move_arrived'))]
        flows.append(flow)
    g['flowcharts']=g.get('flowcharts',[])+flows
    g.pop('animated_moves',None)
    for d in DIRECTIONS:
        visual='left' if 'left' in d else 'right' if 'right' in d else d
        r=next(r for r in g['routes'] if r['route_id']==d)
        r['response']=dict(root='face',nodes=[
            actions('face','probe',dict(kind='facing.set',reference_ref='player.facing',direction=d)),
            call('probe','check_step',{},dict(clear=dict(next='turn_away',bindings=dict(step='cell')),blocked='stay')),
            actions('turn_away','mode',dict(kind='facing.set',reference_ref='player.facing',direction=OPPOSITE[d])),
            decision('mode','Slide?',dict(variable_scope='package',variable_ref='slide_mode',operator='eq',value=True),'slide','step'),
            call('slide','slide_'+visual,dict(cell=checked(),visual='player_art'),dict(done='restore_slide')),
            call('step','step_to_cell',dict(cell=checked()),dict(done='restore_step')),
            actions('restore_slide','moving',dict(kind='facing.set',reference_ref='player.facing',direction=d)),
            actions('restore_step','stay',dict(kind='facing.set',reference_ref='player.facing',direction=d),send_turn()),
            terminal('moving',target_state='moving'),terminal()])
        if d!='left':
            # Keep the playable slice within the existing installed route budget.
            # LEFT covers returned values and both callable consumers; the other
            # directions use the same checked semantics directly.
            nodes=r['response']['nodes']
            nodes[1]=dict(node_id='probe',kind='destination.check',destination_ref='captured_ahead',
                when_clear=dict(next='turn_away',value_id='cell'),when_blocked=dict(next='stay'))
            slide=deepcopy(next(f for f in flows if f['flowchart_id']=='slide_'+visual)['nodes'][0]['actions'][0])
            slide['checked_destination']=checked();slide['clip']['object_ref']='player_art'
            nodes[4]=actions('slide','restore_slide',slide)
            nodes[5]=actions('step','restore_step',dict(kind='destination.move_checked',checked_destination=checked()))
    enemy=next(b for b in g['instance_behaviors']['behaviors'] if b['behavior_id']=='enemy')
    enemy.pop('animated_moves',None)
    eg=enemy['machine_logic'];eg['checked_destinations']=dict(version=1)
    eg['flowcharts']=[dict(flowchart_id='enemy_slide',display_name='Slide Self to checked cell',
        parameters=[dict(parameter_id='cell',type='checked_destination',access='write')],outputs=[dict(output_id='done')],
        root='move',nodes=[actions('move','done',dict(kind='movement.start_checked',checked_destination=parameter('cell'),
            duration_ms=250,completion=dict(event_ref='arrived'))),dict(node_id='done',kind='return',output_ref='done')])]
    for d in ('left','right'):
        r=next(r for r in eg['routes'] if r['route_id']==d+'_turn')
        for i,n in enumerate(r['response']['nodes']):
            if n.get('kind')=='decision' and n.get('condition',{}).get('kind')=='destination.clear':
                r['response']['nodes'][i]=dict(node_id=n['node_id'],kind='destination.check',destination_ref=n['condition']['destination_ref'],
                    when_clear=dict(next=n['when_true']['next'],value_id='cell'),when_blocked=dict(next=n['when_false']['next']))
            elif n['node_id']=='move':
                r['response']['nodes'][i]=call('move','enemy_slide',dict(cell=checked()),dict(done=n['next']))
    a.edit('Use returned checked cells and writable flow consumers for Player and Enemies',command('scene.machines.set',machine_logic=g))
    a.checkpoint(preview_scene='main')
    return a


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=Path('build/checked-destination-hardware'))
    args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    a=build(args.output/'checked_destination.peepproj')
    data=base64.b64decode(a.call('project.build_package')['package']['blob_base64'])
    egg=args.output/'checked_destination.egg';egg.write_bytes(data)
    report=dict(project=str(a.path),egg=str(egg.resolve()),bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),
                service_api_version=a.call('service.hello')['service_api_version'],hardware_tested=False)
    (args.output/'build.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))

if __name__=='__main__':main()
