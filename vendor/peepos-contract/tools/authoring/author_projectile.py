"""Playable sword and projectile adventure built through public authoring operations.

Canonical dungeon and earlier fixtures remain unchanged. Bow flights capture one
receiver, display travel, then deliver impact and exactly one authored enemy turn.
"""
from pathlib import Path
import argparse,base64,hashlib,json
from PIL import Image,ImageDraw
from author_coordinated_attack import build as attack_build
from author_combat import command,route,actions,terminal,send_turn
from author_dungeon import state


def build(path):
    a=attack_build(path)
    image=Image.new('RGBA',(32,32),(255,255,255,0));draw=ImageDraw.Draw(image)
    draw.polygon([(16,10),(22,16),(16,22),(10,16)],fill='black')
    draw.polygon([(16,13),(19,16),(16,19),(13,16)],fill='white')
    image.save(a.path/'assets/projectile.png')
    a.edit('Import travelling bolt artwork',dict(kind='asset.upsert',asset=dict(
        asset_id='projectile',asset_type='masked_1bpp',source_format='png',source_path='assets/projectile.png',
        frames=[dict(frame_id='bolt',pivot_x=0,pivot_y=0,source_rect=dict(x=0,y=0,width=32,height=32))])))
    a.edit('Add a separate non-colliding projectile visual and flight State',
        command('object.add',object=dict(object_id='projectile_art',kind='sprite',width=32,height=32,layer='SCENE',z_order=9,
            defaults=dict(x=0,y=0,visible=False,visual_ref='bolt'))),
        command('state.add',state=state('shooting')))
    g=a.scene()['machine_logic'];owner=g['machines'][0]
    owner['states'].append('shooting')
    owner['object_writes'].append(dict(object_ref='projectile_art',properties=['x','y','visible','visual_ref']))
    g['events'].append(dict(event_id='shot_finished',display_name='Shot finished'))
    attack=next(r for r in g['routes'] if r['route_id']=='weapon_attack')
    attack['response']['nodes']=[n for n in attack['response']['nodes'] if n['node_id'] not in ('bow','damage_bow','turn','stay')]
    attack['response']['nodes'] += [actions('bow','flying',dict(kind='projectile.launch',projectile_ref='bow')),
        terminal('flying',target_state='shooting')]
    g['routes'].append(route('shot_finished','shot_finished',['shooting'],[
        actions('turn','ready',send_turn()),terminal('ready',target_state='start')]))
    for r in g['routes']:
        aa=r.get('actions',[])+[v for n in r.get('response',{}).get('nodes',[]) for v in n.get('actions',[])]
        if any(v.get('kind')=='menu.open' for v in aa):
            r['from_states']=list(dict.fromkeys(r['from_states']+['shooting']))
    a.edit('Launch at the authored action; take the turn on flight completion',
        command('scene.machines.set',machine_logic=g),
        command('scene.projectile.set',projectile=dict(projectile_id='bow',owner_ref='main',actor_ref='player',
            object_ref='projectile_art',facing_ref='player.facing',group_ref='enemies',
            search=dict(direction='facing',range=8,stop_on_terrain=True),ms_per_step=100,
            impact=dict(input_ref='damage',arguments=dict(amount=1)),
            completion={k:dict(machine_ref='main',event_ref='shot_finished') for k in ('hit','miss','blocked')})))
    a.checkpoint(preview_scene='main')
    return a


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=Path('build/projectile'))
    args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    a=build(args.output/'projectile.peepproj')
    data=base64.b64decode(a.call('project.build_package')['package']['blob_base64'])
    egg=args.output/'projectile.egg';egg.write_bytes(data)
    report=dict(project=str(a.path.resolve()),egg=str(egg.resolve()),bytes=len(data),
        sha256=hashlib.sha256(data).hexdigest(),hardware_tested=False)
    (args.output/'build.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))


if __name__=='__main__':main()
