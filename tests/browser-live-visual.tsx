import React from 'react';
import {createRoot} from 'react-dom/client';
import {ObjectInspector} from '../browser/src/VisualInspector';
import {PreviewHost,visualRestartReason} from '../browser/src/preview';
import {addTrigger,connectRoute} from '../browser/src/model';
import {addMoveAction,updateMoveAction} from '../browser/src/visualAuthoring';
export async function liveVisualCheck(r:any,initial:any){
 let d=initial;const scene=()=>d.document.scenes[0];const apply=async(commands:any)=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
 const frame=d.document.compiled_asset_frames[0];
 await apply([{kind:'object.add',scene_id:'main',object:{object_id:'live_overlay',display_name:'Live overlay',kind:'sprite',width:frame.width,height:frame.height,z_order:50,layer:'SCENE',defaults:{x:0,y:0,visible:true,visual_ref:frame.frame_id}}}]);
 await apply([{kind:'animation.upsert',animation:{animation_id:'live_clip',display_name:'Live clip',frame_refs:[frame.frame_id,frame.frame_id],frame_duration_ms:[250,250],loop_policy:'loop'}},{kind:'object.bind_animation',scene_id:'main',object_id:'live_overlay',animation_ref:'live_clip'}]);
 const input=addTrigger(scene(),'start','BUTTON_A','press');await apply(input.commands);await apply([connectRoute(scene(),input.id,'start')]);const action=addMoveAction(scene(),input.id);await apply(action.commands);await apply(updateMoveAction(scene(),input.id,action.id,0,{kind:'object.play_effect',object_ref:'live_overlay',effect:'invert',duration_ms:3000,step_ms:250}));
 await apply([{kind:'scene.machine.set',scene_id:'main',machine:{...scene().machine_logic.machines.find((m:any)=>m.machine_id==='main'),effect_writes:['live_overlay']}}]);
 if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));
 const preview=new PreviewHost(r);await preview.unlock();await preview.start(d,'main');await preview.input('BUTTON_A',true,preview.snapshot?.scope_input?.generation);await preview.advance(100);
 const container=document.createElement('aside');document.body.append(container);const root=createRoot(container);let pending=Promise.resolve(),error:any;let edits=0;
 const render=()=>root.render(<ObjectInspector doc={d} scene={scene()} object={scene().objects.find((o:any)=>o.object_id==='live_overlay')} edit={build=>{pending=(async()=>{try{d=await preview.applyVisualEdit('project.apply_commands',{project_revision:d.project_revision,commands:build(scene(),d)});edits++;render();}catch(e){error=e;}})();}}/>);
 const settle=async()=>{await pending;await new Promise(resolve=>setTimeout(resolve,60));if(error)throw error;};
 const stable=(before:any)=>{const after:any=preview.snapshot;if(d.preview_update!=='visual_updated'||after.preview_revision!==before.preview_revision)throw Error('Edit restarted preview');for(const key of ['machines','variables','scene_elapsed_ms','object_clips','object_effects'])if(JSON.stringify(before[key])!==JSON.stringify(after[key]))throw Error('Edit changed '+key);const playback=(v:any)=>v.objects.find((o:any)=>o.object_id==='live_overlay').playback;if(JSON.stringify(playback(before))!==JSON.stringify(playback(after)))throw Error('Animation phase changed');};
 try{render();await settle();const before:any=structuredClone(preview.snapshot);const check=Array.from(container.querySelectorAll('label')).find(l=>l.textContent?.trim()==='Inverted')?.querySelector('input');if(!check)throw Error('Missing Inverted control');check.click();await settle();stable(before);if(!preview.snapshot?.objects?.find(o=>o.object_id==='live_overlay')?.effective.inverted)throw Error('Inversion not applied');
 await preview.advance(120);const advanced=structuredClone(preview.snapshot);d=await preview.applyVisualEdit('project.undo',{project_revision:d.project_revision});stable(advanced);d=await preview.applyVisualEdit('project.redo',{project_revision:d.project_revision});stable(advanced);
 const visible=Array.from(container.querySelectorAll('label')).find(l=>l.textContent?.trim()==='Visible')?.querySelector('input');visible?.click();await settle();stable(advanced);
 const savedTime=(preview.snapshot as any)?.scene_elapsed_ms;await preview.advance(100);const continued=structuredClone(preview.snapshot);if((continued as any).scene_elapsed_ms!==savedTime+100)throw Error('Preview did not continue');if(!(continued as any).object_effects.some((e:any)=>e.awake)||!(continued as any).objects.find((o:any)=>o.object_id==='live_overlay').playback)throw Error('Missing active effect/animation');
 const worldObject=scene().world.entities[0].visual_ref;d=await preview.applyVisualEdit('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'object.set_defaults',scene_id:'main',object_id:worldObject,properties:{inverted:true}}]});if(d.preview_update!=='restart_required'||d.preview_update_reason!=='world_object'||preview.snapshot!==null)throw Error('Excluded edit failed: '+JSON.stringify({update:d.preview_update,reason:d.preview_update_reason}));
 return {edits,continued,savedTime,exclusion:visualRestartReason(d.preview_update_reason),document:d};
 }finally{root.unmount();container.remove();await preview.stop();}
}
