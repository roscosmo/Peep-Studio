import {nextId,type AnimationClip,type DocumentResult,type Command,type Scene} from './model';
import {objectArtwork} from './mapObjects';
import type {GridEntity} from './gridAuthoring';
export function animationProblem(doc:DocumentResult,clip:AnimationClip):string|null {
 const frames=clip.frame_refs.map(id=>doc.document.compiled_asset_frames?.find(f=>f.frame_id===id));
 if(!frames.length)return 'Select at least one frame.';
 if(frames.length>256)return 'An animation can contain at most 256 steps.';
 if(frames.some(f=>!f))return 'An animation frame is missing.';
 if(frames.some(f=>f!.width!==frames[0]!.width||f!.height!==frames[0]!.height))return 'Choose frames with the same width and height.';
 if(clip.frame_duration_ms.length!==frames.length||clip.frame_duration_ms.some(ms=>!Number.isInteger(ms)||ms<1||ms>60000))return 'Frame timing must be 1–60000 ms.';
 return null;
}
export function newAnimation(doc:DocumentResult,ids:string[]):AnimationClip {
 return {animation_id:nextId('animation',doc.document.animations?.map(a=>a.animation_id)??[]),display_name:'New animation',frame_refs:[...ids],frame_duration_ms:ids.map(()=>250),loop_policy:'loop'};
}
export function animationCommand(doc:DocumentResult,clip:AnimationClip):Command {
 const issue=animationProblem(doc,clip);if(issue)throw Error(issue);
 return {kind:'animation.upsert',animation:clip};
}
export function assignObjectAnimation(doc:DocumentResult,scene:Scene,entity:GridEntity,id:string):Command[]{
 const clip=doc.document.animations?.find(a=>a.animation_id===id);if(!clip)throw Error('Choose an existing animation.');
 const issue=animationProblem(doc,clip);if(issue)throw Error(issue);
 const commands=objectArtwork(doc,scene,entity,clip.frame_refs[0]);
 const visual=entity.visual_ref??entity.visual_bindings?.[0]?.object_ref??(commands.find(c=>c.kind==='object.add')?.object as {object_id:string})?.object_id;
 return [...commands,{kind:'object.bind_animation',scene_id:scene.scene_id,object_id:visual,animation_ref:id}];
}
