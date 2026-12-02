export const attackCardinals=['up','down','left','right'];
export const attackDiagonals=['up_left','up_right','down_left','down_right'];
/** Four-way compatibility mappings; existing diagonal assignments are never replaced. */
export function fillAttackDiagonals(clips:Record<string,string>){
 const next={...clips};
 for(const direction of attackDiagonals){const source=direction.endsWith('left')?'left':'right';if(!next[direction]&&next[source])next[direction]=next[source];}
 return next;
}
export function attackPlacement(attachment?:Record<string,number>){const f=attachment?.forward??0,r=attachment?.right??0;return f===0&&r===0?'self':f===1&&r===0?'ahead':'custom';}

/** Prepare a public descriptor without mutating the author's in-progress draft. */
export function prepareAttackPresentation<T extends {members:any[]}>(draft:T,eightWay:boolean):T{
 const result=structuredClone(draft);
 for(const member of result.members){
  if(!member.directional_clips)continue;
  const required=eightWay?[...attackCardinals,...attackDiagonals]:attackCardinals;
  const missing=required.filter(direction=>!member.directional_clips[direction]);
  if(missing.length)throw Error(`Choose ${missing.map(d=>d.replaceAll('_',' ')).join(', ')} animation${missing.length===1?'':'s'} for ${member.member_id}.`);
  if(!eightWay)member.directional_clips=fillAttackDiagonals(member.directional_clips);
 }
 return result;
}

export function completionReady(value:any):boolean{
 return !!value?.event_ref?.trim()&&!!(value?.machine_ref?.trim()||value?.instance_ref?.trim());
}
export function validateAttackCompletions(draft:any,kind:'presentation'|'projectile'){
 const requireCompletion=(value:any,label:string)=>{
  if(!value?.event_ref?.trim())throw Error(`${label}: choose a completion event. Choose an existing event or create one below.`);
  if(!value?.machine_ref?.trim()&&!value?.instance_ref?.trim())throw Error(`${label}: choose the receiving machine.`);
 };
 if(kind==='presentation'){
  requireCompletion(draft.completion,'When attack finishes');
  for(const member of draft.members??[])if(member.completion)requireCompletion(member.completion,`When artwork ${member.member_id} finishes`);
 }else for(const outcome of ['hit','miss','blocked'])requireCompletion(draft.completion?.[outcome],`When flight ends (${outcome})`);
}
