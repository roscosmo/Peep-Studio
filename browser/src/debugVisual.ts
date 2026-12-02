import type {DocumentResult,SpriteFrame} from './model';
import type {Preview} from './preview';
import {behaviors} from './behaviorAuthoring';
import {gridDestinations,gridEntities,objectEntity} from './gridAuthoring';
import {directions,facingValues,initialFacing,objectFacing,selectors} from './facingAuthoring';
import {mapBinding} from './mapAuthoring';
import {mapPlacementInput,paintMapPlacement} from './mapPlacement';
import {fromBase64} from './runtime';
import {presentationDuration,debugVariableValue,type Action} from './debugPresentation';
import {systemTextPath} from './fontAuthoring';

type Write={completed?:boolean;before?:{reference:{field:string;property_id?:string};value:number}[];after?:{reference:{field:string;property_id?:string};value:number}[]};
/** Presentation only: recorded successful writes, never evaluation of actions. */
export function debugVisualObjects(doc:DocumentResult,preview:Preview,elapsed:ReadonlyMap<number,number>=new Map()){
 const scene=doc.document.scenes.find(s=>s.scene_id===preview.scene?.scene_id),debug=preview.debugger;
 if(!scene||debug?.outcome!=='pending')return null;
 const objects=new Map((preview.objects??[]).map(o=>[o.object_id,{...o.effective}])),changed=new Set<string>();
 const entities=gridEntities(scene),all=behaviors(scene);
 let sceneInverted=preview.scene_inverted??false,sceneTouched=false;
 const clips=new Map<string,{action:Action;index:number}>(),effects=new Map<string,{action:Action;index:number}>(),textValues=new Map<string,string>();
 const facings=new Map(entities.map(e=>[e.entity_id,initialFacing(e)]));
 for(const entity of entities){
  const ref=objectFacing(scene,entity.entity_id),instance=all.instances.find(i=>i.entity.owner_id===entity.entity_id);
  const value=preview.instances?.find(i=>i.instance_id===instance?.instance_id)?.properties[ref?.target.property_id??'Facing'];
  const recorded=directions.find(d=>facingValues[d]===value);
  if(recorded){facings.set(entity.entity_id,recorded);continue;}
  const object=objects.get(entity.visual_ref??entity.visual_bindings?.[0]?.object_ref??'');
  const matches=selectors(scene).flatMap(s=>s.object_ref===(entity.visual_ref??entity.visual_bindings?.[0]?.object_ref)?s.rules.filter(r=>r.when?.reference_ref===ref?.reference_id&&(r.visual_ref===(object?.static_frame_ref??object?.visual_ref)||doc.document.animations?.find(a=>a.animation_id===r.animation_ref)?.frame_refs.includes(object?.static_frame_ref??object?.visual_ref??''))):[]);
  if(matches.length===1&&matches[0].when)facings.set(entity.entity_id,matches[0].when.direction);
 }
 const groups=new Map<string,{index:number;duration:number;members:{id:string;x:number;y:number;visible:boolean;clip:string}[]}>();
 for(const [index,step] of debug.executed.entries()){
  if(step.scene_id!==scene.scene_id||step.completion!=='completed_pending')continue;
  const received=step.kind==='target'&&step.operation==='apply';
  if(!received&&(step.kind!=='action'||step.result!=='executed_pending'))continue;
  const action=(received?{...step,kind:'input.apply'}:step.action) as Action;if(!action)continue;
  const instance=all.instances.find(i=>i.instance_id===step.instance_id);
  const entityId=action.studio_entity_ref??instance?.entity.owner_id??(action.kind.startsWith('world.')?(action.actor_ref??String(action.reference_ref??'').replace(/\.[xy]$/,'')):action.kind==='destination.move'?gridDestinations(scene).find(d=>d.destination_id===action.destination_ref)?.entity_ref:action.kind==='facing.set'?(scene.machine_logic.world_references as {reference_id:string;target:{owner_id:string}}[]|undefined)?.find(r=>r.reference_id===action.reference_ref)?.target.owner_id:undefined);
  const entity=entities.find(e=>e.entity_id===entityId);
  const writes=(step.spatial_writes??(step.spatial_write?[step.spatial_write]:[])) as Write[];
  if(entity&&(['destination.move','movement.start_checked'].includes(action.kind)||action.kind.startsWith('world.'))){
   const ids=[entity.visual_ref,...(entity.visual_bindings??[]).map(b=>b.object_ref)].filter((v):v is string=>!!v);
   for(const write of writes.filter(w=>w.completed))for(const after of write.after??[]){
    const axis=after.reference.field==='entity_x'?'x':after.reference.field==='entity_y'?'y':null;
    const before=write.before?.find(b=>b.reference.field===after.reference.field);if(!axis||!before)continue;
    for(const id of ids){const object=objects.get(id);if(object){object[axis]+=after.value-before.value;changed.add(id);}}
   }
  }
  if(entity&&['facing.set','property.set','property.add','input.apply'].includes(action.kind)){
   const ref=objectFacing(scene,entity.entity_id);
   const value=writes.filter(w=>w.completed).flatMap(w=>w.after??[]).find(w=>w.reference.field==='property'&&w.reference.property_id===(action.property_ref??ref?.target.property_id))?.value;
   const direction=directions.find(d=>facingValues[d]===value);if(!direction||!ref)continue;
   facings.set(entity.entity_id,direction);
   for(const selector of selectors(scene)){
    if(!selector.rules.some(rule=>rule.when?.reference_ref===ref.reference_id))continue;
    // Editor-authored directional artwork only; do not evaluate custom rules.
    if(selector.rules.some(rule=>rule.when&&(rule.when.kind!=='facing.compare'||rule.when.reference_ref!==ref.reference_id||rule.when.operator!=='eq')))continue;
    const rule=selector.rules.find(rule=>!rule.when||rule.when.direction===direction),object=objects.get(selector.object_ref);
    const frame=rule?.visual_ref??doc.document.animations?.find(a=>a.animation_id===rule?.animation_ref)?.frame_refs[0];
    if(object&&frame){object.visual_ref=frame;object.static_frame_ref=frame;changed.add(selector.object_ref);}
   }
  }
  const before=(step.operands_before as {object?:{object_ref:string;value?:{live?:Record<string,any>}}})?.object;
  const after=(step.operands_after as {object?:{object_ref:string;value?:{live?:Record<string,any>}}})?.object;
  const binding=(instance as typeof instance&{visual_bindings?:{binding_ref:string;object_ref:string}[]})?.visual_bindings?.find(b=>b.binding_ref===action.object_ref);
  const id=objects.has(after?.object_ref??'')?after!.object_ref:binding?.object_ref??(action.object_ref==='self'?(entity?.visual_ref??entity?.visual_bindings?.[0]?.object_ref):action.object_ref);
  const object=objects.get(id),live=after?.value?.live,old=before?.value?.live;
  if(object&&action.kind.startsWith('object.')){
   if(live&&old){
    if(['object.move_by','object.set_position'].includes(action.kind)){object.x+=live.x-old.x;object.y+=live.y-old.y;}
    if(action.kind==='object.set_visibility')object.visible=live.visible;
    if(action.kind==='object.set_inversion')object.inverted=live.inverted??false;
    if(['object.set_frame','object.clear_frame','object.select_visual','object.cancel_clip'].includes(action.kind)){
     object.visual_ref=live.visual_ref;object.static_frame_ref=live.static_frame_ref;
    }
   }
   if(action.kind==='object.play_clip')clips.set(id,{action,index});
   if(action.kind==='object.cancel_clip')clips.delete(id);
   if(action.kind==='object.play_effect')effects.set(id+':'+action.effect,{action:{...action,object_ref:id},index});
   changed.add(id);
  }
  if(action.kind==='scene.set_inversion'){sceneInverted=action.mode==='toggle'?!sceneInverted:action.mode==='inverted';sceneTouched=true;}
  if(action.kind==='presentation.start'){
   const group=(scene.machine_logic.presentation_groups as {groups:Action[]}|undefined)?.groups.find(g=>g.group_id===action.group_ref);
   const actor=entities.find(e=>e.entity_id===group?.entity_ref),map=mapBinding(scene);
   const primary=actor?.visual_ref??actor?.visual_bindings?.[0]?.object_ref,origin=objects.get(primary??'');
   if(group&&actor&&map&&origin){
    const direction=facings.get(actor.entity_id)??'down',vector={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[direction];
    const authored=mapPlacementInput(doc,scene).visuals.find(v=>v.id===primary);
    const originX=origin.x-((authored?.x??actor.position.x*map.cell_width)-actor.position.x*map.cell_width),originY=origin.y-((authored?.y??actor.position.y*map.cell_height)-actor.position.y*map.cell_height);
    const members=(group.members as Action[]).map(member=>{
     const attach=member.attachment??{},forward=attach.forward??0,right=attach.right??0;
     return {id:member.object_ref,clip:member.animation_ref??member.directional_clips?.[direction],x:originX+(vector[0]*forward-vector[1]*right)*map.cell_width+(attach.anchor_x??0),y:originY+(vector[1]*forward+vector[0]*right)*map.cell_height+(attach.anchor_y??0),visible:member.temporary_visible||objects.get(member.object_ref)?.visible||false};
    });
    groups.set(action.group_ref,{index,duration:presentationDuration(doc,action),members});
   }
  }
  if(action.kind==='set_variable'||(action.kind==='input.apply'&&action.variable_ref)){
   for(const source of scene.objects.filter(o=>o.kind==='text'&&Array.isArray(o.text)&&o.text.some(t=>t.kind==='variable'&&t.variable_ref===action.variable_ref&&t.variable_scope===action.variable_scope))){
    const text=(source.text as Record<string,unknown>[]).map(t=>t.kind==='literal'?String(t.text):String(debugVariableValue(debug.pending??debug.committed,String(t.variable_scope),String(t.variable_ref))??'')).join('');
    textValues.set(source.object_id,text);changed.add(source.object_id);
   }
  }

 }
 for(const [id,{action,index}] of clips){
  const object=objects.get(id),clip=doc.document.animations?.find(c=>c.animation_id===action.animation_ref);if(!object||!clip)continue;
  let time=elapsed.get(index)??0,frame=clip.frame_refs.length-1,total=clip.frame_duration_ms.reduce((a,b)=>a+b,0);
  if(time>=total&&action.end_policy!=='hold_last')continue;
  for(let i=0;i<clip.frame_refs.length;i++){if(time<clip.frame_duration_ms[i]){frame=i;break;}time-=clip.frame_duration_ms[i];}
  object.static_frame_ref=clip.frame_refs[frame];changed.add(id);
 }
 for(const {action,index} of effects.values()){
  const object=objects.get(action.object_ref),time=elapsed.get(index)??0;if(!object||time>=action.duration_ms)continue;
  const phase=Math.floor(time/Math.max(1,action.step_ms));
  if(action.effect==='invert')object.inverted=!!object.inverted!==(phase%2===0);
  else if(action.effect==='shake')object.x+=(phase%2===0?1:-1)*action.amplitude;
  changed.add(action.object_ref);
 }
 for(const group of groups.values()){
  const time=elapsed.get(group.index)??0;
  for(const member of group.members){const object=objects.get(member.id),clip=doc.document.animations?.find(c=>c.animation_id===member.clip);if(!object||!clip)continue;changed.add(member.id);if(time>=group.duration)continue;
   let frameTime=time,frame=clip.frame_refs.length-1;for(let i=0;i<clip.frame_refs.length;i++){if(frameTime<clip.frame_duration_ms[i]){frame=i;break;}frameTime-=clip.frame_duration_ms[i];}
   object.x=member.x;object.y=member.y;object.visible=member.visible;object.static_frame_ref=clip.frame_refs[frame];
  }
 }
 return changed.size||sceneTouched?{scene,objects,changed,sceneInverted,textValues}:null;
}

const spriteCache=new WeakMap<SpriteFrame,HTMLCanvasElement>();
function sprite(frame:SpriteFrame){
 const cached=spriteCache.get(frame);if(cached)return cached;
 const canvas=document.createElement('canvas');canvas.width=frame.width;canvas.height=frame.height;
 const ctx=canvas.getContext('2d')!,image=ctx.createImageData(frame.width,frame.height),bits=fromBase64(frame.pixels_base64),mask=fromBase64(frame.mask_base64);
 for(let y=0;y<frame.height;y++)for(let x=0;x<frame.width;x++){
  const b=y*frame.row_stride_bytes+(x>>3),bit=128>>(x%8),i=(y*frame.width+x)*4;
  image.data[i]=image.data[i+1]=image.data[i+2]=bits[b]&bit?15:245;image.data[i+3]=frame.opaque||mask[b]&bit?255:0;
 }
 ctx.putImageData(image,0,0);spriteCache.set(frame,canvas);return canvas;
}

/** Repaint only changed artwork bounds. All other committed pixels stay intact.
 * Camera and animation time are frozen while the author steps. */
export function paintDebugVisual(canvas:HTMLCanvasElement,doc:DocumentResult,preview:Preview,tiles:Record<string,CanvasImageSource>={},elapsed:ReadonlyMap<number,number>=new Map()){
 const visual=debugVisualObjects(doc,preview,elapsed);if(!visual)return false;
 const {scene,objects,changed}=visual,ctx=canvas.getContext('2d')!;
 ctx.save();ctx.beginPath();
 for(const id of changed){const old=preview.objects?.find(o=>o.object_id===id)?.effective,next=objects.get(id);for(const o of [old,next])if(o)ctx.rect(Math.floor(o.x),Math.floor(o.y),Math.ceil(o.width),Math.ceil(o.height));}
 ctx.clip();ctx.imageSmoothingEnabled=false;
 const binding=mapBinding(scene);
 if(binding){
  const input=mapPlacementInput(doc,scene);input.visuals=[];input.camera={...input.camera,...preview.world?.camera};
  const background=document.createElement('canvas'),scratch=document.createElement('canvas');paintMapPlacement(background,scratch,input,tiles,{});ctx.drawImage(background,0,0);
 }else{ctx.fillStyle=scene.background?.mode==='black'?'#0f0f0f':'#f5f5f5';ctx.fillRect(0,0,canvas.width,canvas.height);}
 const ordered=[...objects.entries()].sort(([a,x],[b,y])=>{
  const rank=(id:string)=>{const o=scene.objects.find(o=>o.object_id===id);return o?.layer==='BACKGROUND'?0:objectEntity(scene,id)?1:o?.layer==='UI'?3:2;};
  return rank(a)-rank(b)||(x.z_order??0)-(y.z_order??0);
 });
 for(const [id,o] of ordered){if(!o.visible)continue;const source=scene.objects.find(v=>v.object_id===id);if(!source)continue;
  ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle=ctx.strokeStyle=o.inverted?'#f5f5f5':'#0f0f0f';ctx.lineWidth=1;
  if(source.kind==='sprite'){
   const frame=doc.document.compiled_asset_frames?.find(f=>f.frame_id===(o.static_frame_ref??o.visual_ref));if(frame){ctx.filter=o.inverted?'invert(1)':'none';ctx.drawImage(sprite(frame),0,0);}
  }else if(source.kind==='text')ctx.fill(new Path2D(systemTextPath(visual.textValues.get(id)??(typeof source.text==='string'?source.text:'{text}'),source.scale??1,o.width,source.alignment)));
  else{
   ctx.beginPath();if(source.kind==='line'){ctx.moveTo(.5,source.line_direction==='up_right'?o.height-.5:.5);ctx.lineTo(o.width-.5,source.line_direction==='up_right'?.5:o.height-.5);}
   else if(source.kind.includes('rect'))ctx.rect(.5,.5,o.width-1,o.height-1);
   else ctx.ellipse(o.width/2,o.height/2,Math.max(.5,(o.width-1)/2),Math.max(.5,(o.height-1)/2),0,0,2*Math.PI);
   if(source.kind.startsWith('filled_'))ctx.fill();ctx.stroke();
  }ctx.restore();
 }
 if(preview.scene_inverted){ctx.globalCompositeOperation='difference';ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);}
 ctx.restore();
 // Match the emulator's two ink colours; map canvases use literal black/white.
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<pixels.data.length;i+=4){const black=(pixels.data[i]<128)!==(visual.sceneInverted!==(preview.scene_inverted??false)),ink=black?15:245;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=ink;}
 ctx.putImageData(pixels,0,0);return true;
}
