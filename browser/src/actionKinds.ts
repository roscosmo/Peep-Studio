/** Kinds handled by the original transition fields. Other admitted kinds use
 * the shared general action fields; the API registry remains palette authority. */
export const hasTransitionFields=(kind:string)=>['movement.start','property.set','send_input','input.apply','object.play_effect','object.play_clip','object.cancel_clip','play_sfx','facing.set','studio.group','studio.unconfigured','object.move_by','object.set_position','destination.move','send_event'].includes(kind);
