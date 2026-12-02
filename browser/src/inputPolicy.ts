import type {Scene,Command} from './model';
export const diagonalInputs = [
 {source:'JOY_UP_LEFT',label:'↖'}, {source:'JOY_UP_RIGHT',label:'↗'},
 {source:'JOY_DOWN_LEFT',label:'↙'}, {source:'JOY_DOWN_RIGHT',label:'↘'},
];
export const eightWay = (scene?:Scene|null) => scene?.joystick_policy === 'eight_way';
export function inputSources(scene:Scene){return ['BUTTON_L','BUTTON_R','BUTTON_A','BUTTON_B','JOY_UP','JOY_DOWN','JOY_LEFT','JOY_RIGHT',...(eightWay(scene)?diagonalInputs.map(c=>c.source):[])];}
export function setDirectionPolicy(scene:Scene,policy:'four_way'|'eight_way'):Command{return {kind:'scene.set_joystick_policy',scene_id:scene.scene_id,joystick_policy:policy};}

export const eventLabels:Record<string,string>={press:'Press',short_press:'Short Press',hold:'Long Press',release:'Release',repeat:'Repeat'};
export function inputEvents(scene:Scene,source:string){return source.startsWith('BUTTON_')?['press','short_press','hold','release','repeat']:scene.joystick_profile==='neutral_gesture_v1'?['press']:['press','release','hold','repeat'];}
export function joystickSample(source:string|null,sequence:number,focus_generation:number){
 const direction=source?source.replace('JOY_','').toLowerCase():'none';
 const dx=direction.includes('left')?-1:direction.includes('right')?1:0,dy=direction.includes('up')?-1:direction.includes('down')?1:0;
 const scale=dx&&dy?707:1000;
 return {x:dx*scale,y:dy*scale,direction,dominant:dx?(dx<0?'left':'right'):dy?(dy<0?'up':'down'):'none',sequence,focus_generation};
}
