import {mapBinding} from './mapAuthoring';
import type {Command,Scene} from './model';
export type BackgroundMode='white'|'black'|'map';
export function sceneBackground(scene:Scene):BackgroundMode {
 return scene.background?.mode??(mapBinding(scene)?'map':'white');
}
export function backgroundAuthoringAllowed(hello:unknown){
 const capability=(hello as {authoring_foundation?:{scene_background?:{command?:string;modes?:string[]}}})?.authoring_foundation?.scene_background;
 return capability?.command==='scene.background.set'&&['white','black','map'].every(mode=>capability.modes?.includes(mode));
}
export function setSceneBackground(scene:Scene,mode:BackgroundMode):Command {
 if(!['white','black','map'].includes(mode))throw Error('Choose White, Black or Map.');
 return {kind:'scene.background.set',scene_id:scene.scene_id,mode};
}
export function backgroundGuidance(scene:Scene){
 const mode=sceneBackground(scene),attached=!!mapBinding(scene);
 return mode==='map'&&!attached?'Attach a map, or choose White or Black as the Game background.':mode!=='map'&&attached?'Set Game background to Map in Scene properties. Use View background in Scene for a White/Black editing surface; detach the map only if it should not be part of the game.':'';
}
