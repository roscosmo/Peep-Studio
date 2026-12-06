type Support = {author_save?:boolean;strict_preview?:boolean;build_supported?:boolean;installed_runtime?:boolean;hardware_qualification?:string;build_projection?:string};
export type TargetAuthoring = {version:number;target_profile_id:string;contexts:Record<string,Support>;actions:Record<string,Record<string,Support>>;[key:string]:unknown};
let registry:TargetAuthoring|undefined;
export function setTargetAuthoring(value:TargetAuthoring){
 if(![1,2,3].includes(value?.version)||!value.contexts||!value.actions)throw Error('Target authoring discovery is unavailable or unsupported.');
 registry=value;
}
export function targetSupportAllowed(s:Support|undefined){return !!s&&s.author_save===true&&s.strict_preview===true&&s.build_supported===true&&s.installed_runtime===true;}
export function targetContextAllowed(context:string){return targetSupportAllowed(registry?.contexts[context]);}
// The registry describes semantic families; narrower callable binding restrictions
// remain enforced by the existing contextual editor and the public service.
export function targetActionAllowed(kind:string,context:string){
 if(!targetContextAllowed(context))return false;
 if(kind==='exit_to_shell')return false;
 const individual=registry!.actions[kind]??(['send_input','input.apply','studio.group'].includes(kind)?registry!.actions.typed_send_and_input_apply:undefined);
 if(individual)return targetSupportAllowed(individual[context]??individual.all_contexts);
 const family=kind.startsWith('camera.')?'runtime_camera':kind.startsWith('visibility.')?'world_layer_group_visibility':
 kind==='movement.start'?'animated_move':kind==='projectile.launch'?'projectile_launch':
 ['send_input','send_event','emit_output','input.apply','studio.group'].includes(kind)?'send_and_typed_input':
 kind==='play_sfx'||['object.play_effect','object.play_clip','object.cancel_clip'].includes(kind)?'play_sfx_play_clip_and_effects':'variables_objects_world_and_facing';
 const contexts=registry!.actions[family];
 return targetSupportAllowed(contexts?.[context]??contexts?.all_contexts);
}

export function targetConditionAllowed(context='ordinary_response'){
 const conditions=registry?.conditions as Record<string,Record<string,Support>>|undefined;
 return targetContextAllowed(context)&&targetSupportAllowed(conditions?.variable_world_facing_collision_distance_destination?.[context]);
}
/** Local Flow boxes inherit their response context; they are not callable functions. */
export function firstPassConditionAllowed(type:string,context:string){
 const conditions=registry?.conditions as Record<string,any>|undefined;
 if(!targetContextAllowed(context))return false;
 // Advertised by API168, but fresh public-worker qualification returns True for
 // false predicates. See CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md.
 if(type==='machineState')return false;
 if(type==='distance')return context==='ordinary_response'&&targetConditionAllowed(context);
 if(type==='probability')return targetSupportAllowed(conditions?.probability?.[context==='typed_callable_flow'?'ordinary_response':context]);
 return targetConditionAllowed(context==='typed_callable_flow'?'ordinary_response':context);
}

export type BehaviorPresentation = {actions:string[];action_bindings:Record<string,{direct_response:boolean;typed_callable:boolean;completion_input:boolean;selector_compatible:boolean}>;binding_rules:Record<string,unknown>;persistent_visuals:{actions:string[]}};
let presentation:BehaviorPresentation|undefined;
export function setBehaviorPresentation(value:BehaviorPresentation){presentation=value;}
export function behaviorPresentationAllowed(kind:string,callable=false){const binding=presentation?.action_bindings?.[kind];const persistent=['object.set_inversion','object.set_frame','object.clear_frame','object.select_visual'].includes(kind);return !!presentation?.actions?.includes(kind)&&!!binding?.[callable?'typed_callable':'direct_response']&&(!persistent||!!presentation?.persistent_visuals?.actions?.includes(kind));}
export function behaviorPresentationBinding(kind:string){return presentation?.action_bindings?.[kind];}
