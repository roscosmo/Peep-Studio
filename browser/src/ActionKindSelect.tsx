import type {DocumentResult,Scene} from './model';
import {ActionOptions} from './ActionOptions';
import {actionCatalog,availableActions,actionUnavailableReason,mapAction,type ActionSurface} from './authoringAvailability';
import {mapBinding} from './mapAuthoring';
import {gridEntities} from './gridAuthoring';
import {behaviors} from './behaviorAuthoring';
import {propertyChoices} from './objectProperties';
import {gameplayGroups} from './gameplayGroups';

export function actionResourceGuidance(scene:Scene,doc:DocumentResult,kind:string,context:string,behaviorId?:string){
 const notes:string[]=[],shared=context==='shared_behavior',owner=behaviors(scene).behaviors.find(b=>b.behavior_id===behaviorId);
 if(mapAction(kind)&&!mapBinding(scene))notes.push('Attach a map in Scene properties before running this action.');
 if(kind==='play_sfx'&&!doc.document.audio_cues?.length)notes.push('Import a sound in Assets, then choose it here.');
 if(kind==='set_variable'&&!doc.document.project.package_variables?.length&&!(scene.variables as unknown[]|undefined)?.length)notes.push('Create a variable in the Variables workspace, then choose it here.');
 if(kind.startsWith('object.')&&!shared&&!scene.objects.length)notes.push('Add Scene artwork, then choose it here.');
 if(['object.play_clip','object.select_visual'].includes(kind)&&!doc.document.animations?.length)notes.push('Create an animation in Assets to use an animation here.');
 if(kind==='object.set_frame'&&!doc.document.compiled_asset_frames?.length)notes.push('Import sprites in Assets, then choose the artwork here.');
 if(kind.startsWith('property.')&&behaviorId&&!propertyChoices(scene,'behavior.'+behaviorId+'.self').length)notes.push('Add a matching object property to this behaviour’s instances, then choose it here.');
 if(kind==='emit_output'&&!owner?.interface.outputs.length)notes.push('Add an output event to this behaviour, then choose it here.');
 if(kind==='input.apply')notes.push('This action uses a value supplied by its receiving trigger. Choose a trigger with received values to configure it.');
 if(kind==='presentation.start'&&!((scene.machine_logic.presentation_groups as {groups?:unknown[]}|undefined)?.groups?.length))notes.push('Configure an object attack in Map, then choose it here.');
 if(kind==='projectile.launch'&&!((scene.machine_logic.projectiles as {projectiles?:unknown[]}|undefined)?.projectiles?.length))notes.push('Configure a projectile in Map, then choose it here.');
 if(kind==='studio.group'&&!gameplayGroups(scene).length)notes.push('Create a gameplay group in Map, then choose it here.');
 if((kind.startsWith('world.')||['facing.set','interact_ahead'].includes(kind))&&!shared&&!gridEntities(scene).length)notes.push('Add an object in Map, then choose it here.');
 if(kind.endsWith('_timer')&&!(scene.event_bindings as {event_type?:string}[]|undefined)?.some(e=>e.event_type==='time.scene_elapsed'))notes.push('Create a Scene timer trigger, then choose its timer here.');
 if(kind==='destination.move')notes.push('Choose a cell supplied by a preceding Cell check on this path.');
 if(kind==='send_input')notes.push('Choose an object or a matching object supplied by a preceding group check.');
 return notes;
}

/** The same menu is used before and after switching an action's field editor. */
export function ActionKindSelect({scene,document:doc,context,surface='flow',kind,change,behavior=false,behaviorId}:{behaviorId?:string;behavior?:boolean;scene:Scene;document:DocumentResult;context:string;surface?:ActionSurface;kind:string;change:(kind:string)=>void}){
 const choices=availableActions(scene,context,surface,behavior),unconfigured=['unconfigured','studio.unconfigured'].includes(kind),reason=unconfigured?undefined:actionUnavailableReason(scene,kind,context,surface,behavior);
 return <><label>Action<select aria-label="Action" value={unconfigured?'unconfigured':kind} onChange={e=>{if(choices.some(([id])=>id===e.target.value))change(e.target.value);}}><option value="unconfigured" disabled>Choose action…</option>{reason&&<option value={kind} disabled>{actionCatalog.find(c=>c[0]===kind)?.[1]??kind} · preserved</option>}<ActionOptions>{choices.map(([id,label])=><option key={id} value={id}>{label}</option>)}</ActionOptions></select></label>
 {reason&&<p className="condition-readiness" role="note">{reason}</p>}
 {!reason&&actionResourceGuidance(scene,doc,kind,context,behaviorId).map(note=><p className="field-note" key={note}>{note}</p>)}
 </>;
}
