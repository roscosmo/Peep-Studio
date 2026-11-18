"""Playable coordinated sword fixture built with public authoring operations.

The original dungeon and weapons example are never modified.
"""
from pathlib import Path
from copy import deepcopy
import argparse,base64,json,math
from PIL import Image,ImageDraw
from author_dungeon_weapons import build as weapons_build,DIRECTIONS
from author_combat import command,route,actions,terminal,send_turn
from author_dungeon import state


def extend(a):
    image=Image.new('RGBA',(96,256),(255,255,255,0))
    frames=[];animations=[]
    vectors=((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,-1),(-1,1),(1,1))
    for row,(direction,(dx,dy)) in enumerate(zip(DIRECTIONS,vectors)):
        ids=[]
        for frame in range(3):
            draw=ImageDraw.Draw(image);x=frame*32+16;y=row*32+16
            draw.line((x-dx*8,y-dy*8,x+dx*10,y+dy*10),fill='black',width=3)
            draw.line((x-dy*5,y+dx*5,x+dy*5,y-dx*5),fill='black',width=2)
            name=f'swing.{direction}.{frame}';ids.append(name)
            frames.append(dict(frame_id=name,pivot_x=0,pivot_y=0,source_rect=dict(x=frame*32,y=row*32,width=32,height=32)))
        animations.append(dict(animation_id='swing.'+direction,frame_refs=ids,frame_duration_ms=[100,100,100],loop_policy='once'))
    image.save(a.path/'assets/sword-swing.png')
    a.edit('Import sword swing artwork',dict(kind='asset.upsert',asset=dict(asset_id='sword_swing',asset_type='masked_1bpp',source_format='png',source_path='assets/sword-swing.png',frames=frames)),
           *[dict(kind='animation.upsert',animation=v) for v in animations])
    a.edit('Add the hidden sword visual and attacking State',
        command('object.add',object=dict(object_id='sword_art',kind='sprite',width=32,height=32,layer='UI',z_order=9,
            defaults=dict(x=0,y=0,visible=False,visual_ref='swing.right.0'))),
        command('state.add',state=state('attacking')),
        command('scene.entity.set',entity_id='player',changes=dict(visual_bindings=[dict(object_ref='sword_art',offset_x=0,offset_y=0)])))
    g=a.scene()['machine_logic'];owner=g['machines'][0]
    owner['states'].append('attacking')
    for obj,props in [('player_art',['visual_ref']),('sword_art',['visual_ref','visible'])]:
        existing=next((v for v in owner['object_writes'] if v['object_ref']==obj),None)
        if existing:existing['properties']=list(dict.fromkeys(existing['properties']+props))
        else:owner['object_writes'].append(dict(object_ref=obj,properties=props))
    g['events'] += [dict(event_id='swing_hit',display_name='Sword impact'),dict(event_id='attack_finished',display_name='Attack finished')]
    body={d:'player.'+('left' if 'left' in d else 'right' if 'right' in d else d) for d in DIRECTIONS}
    g['presentation_groups']=dict(version=1,groups=[dict(group_id='sword_attack',owner_ref='main',entity_ref='player',facing_ref='player.facing',
        completion=dict(machine_ref='main',event_ref='attack_finished'),members=[
            dict(member_id='body',object_ref='player_art',directional_clips=body),
            dict(member_id='sword',object_ref='sword_art',directional_clips={d:'swing.'+d for d in DIRECTIONS},
                 attachment=dict(forward=1),temporary_visible=True,completion=dict(machine_ref='main',event_ref='swing_hit'))])])
    attack=next(r for r in g['routes'] if r['route_id']=='weapon_attack')
    original=deepcopy(attack['response']['nodes'])
    sword=next(n for n in original if n['node_id']=='sword')
    damage=next(n for n in original if n['node_id']=='damage_sword')
    sword['when_missing']['next']='stay';damage['next']='stay'
    g['routes'].append(route('swing_hit','swing_hit',['attacking'],[sword,damage,terminal()]))
    attack['response']['nodes']=[n for n in attack['response']['nodes'] if n['node_id'] not in ('sword','damage_sword')]
    attack['response']['nodes'] += [actions('sword','busy',dict(kind='presentation.start',group_ref='sword_attack')),terminal('busy',target_state='attacking')]
    g['routes'].append(route('attack_finished','attack_finished',['attacking'],[actions('turn','ready',send_turn()),terminal('ready',target_state='start')]))
    for r in g['routes']:
        route_actions=r.get('actions',[])+[v for n in r.get('response',{}).get('nodes',[]) for v in n.get('actions',[])]
        if any(v.get('kind')=='menu.open' for v in route_actions):
            r['from_states']=list(dict.fromkeys(r['from_states']+['attacking']))
    a.edit('Coordinate body and sword, impact then one enemy turn',command('scene.machines.set',machine_logic=g))
    a.checkpoint(preview_scene='main')
    return a


def build(path):return extend(weapons_build(path))


def main():
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,default=Path('build/coordinated-attack'))
    args=p.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    a=build(args.output/'coordinated_attack.peepproj')
    blob=base64.b64decode(a.call('project.build_package')['package']['blob_base64'])
    (args.output/'coordinated_attack.egg').write_bytes(blob)
    print(json.dumps(dict(project=str(a.path),egg=str(args.output/'coordinated_attack.egg'),bytes=len(blob),hardware_tested=False)))

if __name__=='__main__':main()
