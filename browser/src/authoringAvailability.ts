import type {Scene} from './model';
import {mapBinding} from './mapAuthoring';
import {sceneBackground} from './sceneBackground';
import {firstPassConditionAllowed,targetActionAllowed,behaviorPresentationAllowed} from './targetCapabilities';

/** Scene relevance is independent of resource readiness. Never inspect other Scenes. */
export const mapAuthoringContext=(scene:Scene)=>sceneBackground(scene)==='map'||!!mapBinding(scene);
export const conditionCatalog=[['variable','Variable'],['property','Property'],['cell','Cell clear / blocked'],['facing','Facing'],['distance','Distance'],['probability','Probability'],['machineState','Machine State'],['find','Check group in range']] as const;
const mapConditions=new Set(['property','cell','facing','distance','find']);
export function conditionUnavailableReason(scene:Scene,type:string,context:string):string|undefined{
 if(type==='machineState')return 'This Machine State check is preserved. The current runtime needs a correction before it can run reliably.';
 if(mapConditions.has(type)&&!mapAuthoringContext(scene))return 'This check needs a Map scene. Choose Map as the Game background to use it; its existing configuration is preserved.';
 if(type==='variable'&&context==='shared_behavior')return 'Behaviour checks use owned properties. This existing variable check is preserved.';
 if(!firstPassConditionAllowed(type,context))return 'This check is preserved, but is unavailable in this execution context.';
}
export const availableConditions=(scene:Scene,context:string)=>conditionCatalog.filter(([id])=>!conditionUnavailableReason(scene,id,context));

export const actionCatalog=[
 ['send_input','Send event to object','both'],['send_event','Send event','both'],['emit_output','Send behaviour output','behavior'],
 ['set_variable','Change variable','scene'],['property.set','Set property','behavior'],['property.add','Add to property','behavior'],
 ['facing.set','Set Facing','both'],['destination.move','Move to checked cell','both'],
 ['play_sfx','Play SFX','both'],['object.play_effect','Shake / Invert','both'],['object.play_clip','Play one-shot animation','both'],['object.cancel_clip','Cancel one-shot animation','both'],
 ['object.set_position','Set Scene artwork position · pixels','scene'],['object.move_by','Move Scene artwork · pixels','scene'],['object.set_visibility','Show / hide object','both'],
 ['object.set_frame','Set object artwork','both'],['object.clear_frame','Restore object artwork','both'],['object.set_inversion','Set inversion','both'],
 ['object.select_visual','Select base artwork / animation','both'],
 ['scene.set_inversion','Set Scene inversion','scene'],['presentation.start','Play object attack','scene'],['projectile.launch','Launch projectile','scene'],
 ['start_timer','Start timer','scene'],['restart_timer','Restart timer','scene'],['cancel_timer','Cancel timer','scene'],
 ['world.set','Set world position','scene'],['world.add','Add to world position','scene'],['world.copy','Copy world position','scene'],
 ['world.subtract','Subtract world position','scene'],['world.min','Limit world position maximum','scene'],['world.max','Limit world position minimum','scene'],
 ['camera.follow','Camera follow','scene'],['camera.look_at','Camera position','scene'],
 ['visibility.world','Show / hide world','scene'],['visibility.layer','Show / hide map layer','scene'],['visibility.group','Show / hide visual group','scene'],
 ['interact_ahead','Interact ahead','scene'],['request_render','Redraw','scene'],
 ['movement.start','Animated Move','both'],['studio.group','Send event to group','scene'],['input.apply','Use received value','behavior'],
] as const;
export type ActionSurface='flow'|'transition';
// These existing tools compose a containing transition/State, rather than encode
// an action-array value. Keep that distinction explicit; local Flows are ordinary.
const transitionTools=new Set(['movement.start','studio.group','input.apply']);
export const mapAction=(kind:string)=>kind.startsWith('world.')||kind.startsWith('camera.')||kind.startsWith('visibility.')||kind.startsWith('property.')||['facing.set','destination.move','movement.start','send_input','studio.group','interact_ahead','presentation.start','projectile.launch','emit_output','input.apply'].includes(kind);
export function actionUnavailableReason(scene:Scene,kind:string,context:string,surface:ActionSurface='flow',behavior=false):string|undefined{
 const entry=actionCatalog.find(c=>c[0]===kind),shared=context==='shared_behavior'||behavior;
 if(!entry)return 'This action is preserved. Its editor is unavailable.';
 if(entry[2]!=='both'&&entry[2]!== (shared?'behavior':'scene'))return 'This action belongs to a different owner context. Its configuration is preserved.';
 if(mapAction(kind)&&!mapAuthoringContext(scene))return 'This action needs a Map scene. Choose Map as the Game background to use it; its existing configuration is preserved.';
 if(surface==='flow'&&transitionTools.has(kind))return 'This tool configures a containing transition. Its existing configuration is preserved.';
 if(!targetActionAllowed(kind,context)||shared&&kind.startsWith('object.')&&!behaviorPresentationAllowed(kind,context==='typed_callable_flow'))return 'This action is preserved, but the current target does not support it in this execution context.';
}
export const availableActions=(scene:Scene,context:string,surface:ActionSurface='flow',behavior=false)=>actionCatalog.filter(([kind])=>!actionUnavailableReason(scene,kind,context,surface,behavior));
