import {claimAttackWrites} from './attackOwnership';
import {completionReceiverKey,attackCompletionBindings,attachAttackCompletionTriggers} from './attackCompletionTriggers';
import {AttackCompletionFields} from './AttackCompletionFields';
import {useWorkspaceState} from './workspaceMemory';
import {AttackClipMapping} from './AttackClipMapping';
import {attackPlacement,prepareAttackPresentation,completionReady,validateAttackCompletions} from './attackPresentationFields';
import {useState} from 'react';
import type {Scene,DocumentResult,Command} from './model';
import {attackVisualCommands,attackBindingsNeedRepair} from './attackVisuals';
import {nextId} from './model';
import {objectAttacks,selfAttackDefaults} from './objectAttacks';
import {gridEntities} from './gridAuthoring';
import {actionObjectChoices} from './actionObjectChoices';
import {gameplayGroups,groupInputs} from './gameplayGroups';
import {behaviors} from './behaviorAuthoring';
const directions=['up','down','left','right','up_left','up_right','down_left','down_right'];
export function PresentationDescriptors({scene:s,doc,edit,busy,entityId}:{entityId:string;scene:Scene;doc:DocumentResult;edit:(c:Command[])=>void;busy:boolean}){
 const scope='attack:'+s.scene_id+':'+entityId+':';
 const [draft,setDraft]=useWorkspaceState<any>(scope+'draft',null),[kind,setKind]=useWorkspaceState<'presentation'|'projectile'>(scope+'kind','presentation'),[editingId,setEditingId]=useWorkspaceState<string|null>(scope+'editingId',null),[error,setError]=useWorkspaceState(scope+'error','');
 const [receivers,setReceivers]=useWorkspaceState<Record<string,string>>(scope+'completionReceivers',{});
 const [newEvents,setNewEvents]=useWorkspaceState<{event_id:string;display_name:string}[]>(scope+'newEvents',[]);
 const [newVisuals,setNewVisuals]=useWorkspaceState<Record<string,string>>(scope+'newVisuals',{});
 const [customPlacement,setCustomPlacement]=useWorkspaceState<string|null>(scope+'customPlacement',null);
 const owned=objectAttacks(s,entityId),self=selfAttackDefaults(s,entityId),graph=s.machine_logic as any;
 const patch=(v:any)=>{setError('');setDraft({...draft,...v});};
 const objects=actionObjectChoices(doc,s),actor=gridEntities(s).find(e=>e.entity_id===entityId);
 const bodyId=actor?.visual_ref??actor?.visual_bindings?.[0]?.object_ref;
 const bodyName=(actor?.display_name??'Object')+' body';
 const addPart=(body:boolean)=>{const id=body?bodyId:nextId('attack_visual',[...s.objects.map(o=>o.object_id),...Object.keys(newVisuals)]);if(!id)return;if(!body)setNewVisuals({...newVisuals,[id]:'Additional visual'});patch({members:[...draft.members,{member_id:nextId('member',draft.members.map((m:any)=>m.member_id)),object_ref:id,directional_clips:{},attachment:{forward:body?0:1,right:0},temporary_visible:!body}]});};
 const machines=s.machine_logic.machines.filter(m=>!m.machine_id.startsWith('behavior.')).map(m=>({id:m.machine_id,name:m.display_name}));
 const events=[...(graph.events??[]),...newEvents.filter(e=>!graph.events?.some((existing:any)=>existing.event_id===e.event_id))].map((e:any)=>({id:e.event_id,name:e.display_name??e.event_id}));
 const clips=(doc.document.animations??[]).map(a=>({id:a.animation_id,name:a.display_name??a.animation_id}));
 const pick=(label:string,value:string,choices:{id:string;name:string}[],change:(v:string)=>void)=><label>{label}<select value={value??''} onChange={e=>change(e.target.value)}><option value="">Choose…</option>{value&&!choices.some(c=>c.id===value)&&<option value={value}>Unavailable · {value}</option>}{choices.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>;
 const check=(label:string,value:boolean,change:(v:boolean)=>void)=><label className="check-field"><input type="checkbox" checked={!!value} onChange={e=>change(e.target.checked)}/>{label}</label>;
 const number=(label:string,value:number,change:(v:number)=>void,min=-2147483648,max=2147483647)=><label>{label}<input type="number" min={min} max={max} step="1" value={value??0} onChange={e=>{if(e.target.value&&e.target.checkValidity())change(e.target.valueAsNumber);}}/></label>;
 const createEvent=(name:string)=>{const existing=events.find((e:any)=>e.name.toLowerCase()===name.toLowerCase());if(existing)return existing.id;const id=nextId('event',events.map((e:any)=>e.id));setNewEvents([...newEvents,{event_id:id,display_name:name}]);return id;};
 const completion=(value:any,change:(v:any)=>void)=><AttackCompletionFields value={value} machines={machines} events={events} change={change} createEvent={createEvent} states={(s.states??[]).filter(state=>graph.machines.some((m:any)=>m.machine_id===value?.machine_ref&&m.states?.includes(state.state_id))).map(state=>({id:state.state_id,name:state.display_name}))} receiver={receivers[completionReceiverKey(value)]??''} selectReceiver={id=>{setError('');setReceivers({...receivers,[completionReceiverKey(value)]:id});}} existingReceivers={(s.states??[]).filter(state=>graph.routes.some((r:any)=>r.machine_ref===value?.machine_ref&&r.event_ref===value?.event_ref&&r.from_states.includes(state.state_id))).map(state=>state.display_name)}/>;
 let prepared:any=null,blocking='';
 if(draft)try{validateAttackCompletions(draft,kind);if(!(draft.group_id??draft.projectile_id)?.trim())throw Error('Enter a name.');if(kind==='presentation'&&!draft.members.length)throw Error('Add a body animation or additional visual.');prepared=kind==='presentation'?prepareAttackPresentation(draft,s.joystick_policy==='eight_way'):draft;attachAttackCompletionTriggers(s,{...graph,events:[...graph.events,...newEvents.filter(e=>!graph.events.some((old:any)=>old.event_id===e.event_id))]},attackCompletionBindings(draft,kind),receivers);}catch(e){blocking=(e as Error).message;}
 const matches=(actual:any,expected:any):boolean=>Array.isArray(expected)?Array.isArray(actual)&&actual.length===expected.length&&expected.every((v,i)=>matches(actual[i],v)):expected!==null&&typeof expected==='object'?!!actual&&Object.keys(expected).every(k=>matches(actual[k],expected[k])):actual===expected;
 const bindingRepair=kind==='presentation'&&attackBindingsNeedRepair(actor);
 const ownershipRepair=kind==='presentation'&&draft?.members.some((member:any)=>graph.machines.find((m:any)=>m.machine_id===draft.owner_ref)?.object_writes.some((w:any)=>w.object_ref===member.object_ref&&w.properties.some((p:string)=>p==='x'||p==='y')));
 const applied=!bindingRepair&&!ownershipRepair&&!blocking&&!!prepared&&attackCompletionBindings(draft,kind).every(value=>{const state=receivers[completionReceiverKey(value)];return !state||graph.routes.some((r:any)=>r.machine_ref===value.machine_ref&&r.event_ref===value.event_ref&&r.from_states.includes(state));})&&(kind==='presentation'?owned.attacks:owned.projectiles).some((item:any)=>matches(item,prepared));
 const applyStatus=bindingRepair?'Reapply to remove the duplicate body artwork binding':ownershipRepair?'Reapply to repair conflicting artwork position permissions':busy?'Applying…':applied?'Applied to project · Save project to keep it on disk':blocking?'Not applied · '+blocking:'Unapplied changes · ready to apply';

 const member=(i:number,v:any)=>patch({members:draft.members.map((m:any,j:number)=>i===j?v:m)});
 const create=(type:'presentation'|'projectile')=>{setKind(type);setReceivers({});setNewEvents([]);setNewVisuals({});setEditingId(null);setError('');const end={machine_ref:self.owner_ref,event_ref:''};setDraft(type==='presentation'?{group_id:'',...self,entity_ref:entityId,members:[],completion:end}:{projectile_id:'',...self,actor_ref:entityId,object_ref:'',group_ref:'',search:{direction:'facing',range:8,stop_on_terrain:true},ms_per_step:100,completion:{hit:{...end},miss:{...end},blocked:{...end}}});};
 const save=()=>{try{
  if(blocking)throw Error(blocking);
  validateAttackCompletions(draft,kind);
  const presentation=kind==='presentation'?prepareAttackPresentation(draft,s.joystick_policy==='eight_way'):null;
  let machine_logic=structuredClone(s.machine_logic) as any;const owner=machine_logic.machines.find((m:any)=>m.machine_id===draft.owner_ref);
  if(!owner)throw Error('Choose a controlling machine.');
  for(const event of newEvents){const existing=machine_logic.events.find((e:any)=>e.event_id===event.event_id);if(existing&&existing.display_name!==event.display_name)throw Error('A completion event changed while editing. Choose the event again.');if(!existing)machine_logic.events.push(event);}
  const completed=attachAttackCompletionTriggers(s,machine_logic,attackCompletionBindings(draft,kind),receivers);machine_logic.routes=completed.routes;
  const additions=kind==='presentation'?attackVisualCommands(s,doc,entityId,draft.members,newVisuals):[];
  const visuals=kind==='presentation'?draft.members.map((m:any)=>m.object_ref):[draft.object_ref];
  if(kind==='presentation')machine_logic=claimAttackWrites(s,machine_logic,draft.owner_ref,draft.members);
  else for(const id of visuals){for(const m of machine_logic.machines)if(m.machine_id!==owner.machine_id&&m.object_writes?.some((w:any)=>w.object_ref===id&&w.properties.some((p:string)=>['x','y','visible','visual_ref'].includes(p))))throw Error('Another machine controls this artwork. Choose its controller.');let w=owner.object_writes.find((w:any)=>w.object_ref===id);if(!w)owner.object_writes.push(w={object_ref:id,properties:[]});w.properties=[...new Set([...w.properties,'x','y','visible','visual_ref'])];}
  if(kind==='presentation'){machine_logic.presentation_groups={version:1,groups:[...(graph.presentation_groups?.groups??[]).filter((g:any)=>g.group_id!==draft.group_id),presentation]};edit([...additions,{kind:'scene.machines.set',scene_id:s.scene_id,machine_logic}]);}
  else edit([{kind:'scene.machines.set',scene_id:s.scene_id,machine_logic},{kind:'scene.projectile.set',scene_id:s.scene_id,projectile:draft}]);setError('');
 }catch(e){setError((e as Error).message);}};
 return <details className="object-attacks" open={!!draft}><summary>Attacks and projectiles</summary>{(['presentation','projectile'] as const).map(type=><section key={type}><h3>{type==='presentation'?'Attacks':'Projectiles'}</h3>{(type==='presentation'?owned.attacks:owned.projectiles).map((g:any)=><button key={g.group_id??g.projectile_id} onClick={()=>{setKind(type);setReceivers({});setNewEvents([]);setNewVisuals({});setEditingId(g.group_id??g.projectile_id);setDraft(structuredClone(g));setError('');}}>{g.group_id??g.projectile_id}</button>)}<button onClick={()=>create(type)}>New {type==='presentation'?'attack':'projectile'}</button></section>)}
 {draft&&<fieldset className="attack-editor" disabled={busy}><legend>{kind==='presentation'?'Attack':'Projectile'}</legend><p className="attack-apply-status" role="status">{applyStatus}</p><label>{kind==='presentation'?'Attack name':'Projectile name'}<input disabled={!!editingId} value={draft.group_id??draft.projectile_id} onChange={e=>patch({[kind==='presentation'?'group_id':'projectile_id']:e.target.value})}/></label>
 {kind==='presentation'&&<p className="attack-facing">All artwork below plays together, using Self → Facing. Start this attack with one Play object attack action.</p>}
 {!self.facing_ref&&<p role="status">Enable Facing in this object’s properties.</p>}
 {draft.facing_ref&&draft.facing_ref!==self.facing_ref&&<p>Existing Facing: {draft.facing_ref} <button disabled={!self.facing_ref} onClick={()=>patch({facing_ref:self.facing_ref})}>Use Self Facing</button></p>}
 {kind==='presentation'?<>
 {draft.members.map((m:any,i:number)=><fieldset className="attack-artwork" key={i}><legend>{m.object_ref===bodyId?bodyName:(newVisuals[m.object_ref]??s.objects.find(o=>o.object_id===m.object_ref)?.display_name??'Additional visual')}</legend><p className="attack-facing">{m.object_ref===bodyId?'Animates the owning object’s existing body.':'A separate visual that plays alongside the body, using the owning object’s Facing.'}</p>
 {newVisuals[m.object_ref]!==undefined?<label>Visual name<input value={newVisuals[m.object_ref]} onChange={e=>setNewVisuals({...newVisuals,[m.object_ref]:e.target.value})}/></label>:<p>Visual: {m.object_ref===bodyId?bodyName:(s.objects.find(o=>o.object_id===m.object_ref)?.display_name??m.object_ref)}</p>}
 {check('Different animation per direction',!!m.directional_clips,on=>{const next={...m};if(on){delete next.animation_ref;next.directional_clips={};}else{delete next.directional_clips;next.animation_ref='';}member(i,next);})}
 {m.directional_clips?<AttackClipMapping eightWay={s.joystick_policy==='eight_way'} value={m.directional_clips} clips={clips} change={value=>member(i,{...m,directional_clips:value})}/>:pick('Animation',m.animation_ref,clips,v=>member(i,{...m,animation_ref:v}))}
 {pick('Play at',attackPlacement(m.attachment),[{id:'self',name:'At owning object — body position'},{id:'ahead',name:'One tile ahead — follows Self Facing'},{id:'custom',name:'Custom offset — follows Self Facing'}],v=>{if(v==='custom'){setCustomPlacement(m.member_id);return;}setCustomPlacement(null);member(i,{...m,attachment:{...m.attachment,forward:v==='ahead'?1:0,right:0}});})}
 <details open={customPlacement===m.member_id||attackPlacement(m.attachment)==='custom'}><summary>Adjust placement</summary><p>Forward and right rotate with Self Facing. Pixel anchors adjust artwork alignment.</p><div className="field-pair">{['forward','right','anchor_x','anchor_y'].map(k=><div key={k}>{number(k.startsWith('anchor')?k.replace('_',' ')+' · pixels':k+' · cells',m.attachment?.[k]??0,v=>member(i,{...m,attachment:{...m.attachment,[k]:v}}))}</div>)}</div></details>
 {check('Show only during attack',m.temporary_visible,v=>member(i,{...m,temporary_visible:v}))}
 <details open={!!m.completion&&!completionReady(m.completion)}><summary>When this artwork finishes{m.completion?' · '+(events.find((e:any)=>e.id===m.completion.event_ref)?.name??'Choose event'):''}</summary>{check('Send an event',!!m.completion,on=>{const next={...m};if(on)next.completion={machine_ref:draft.owner_ref,event_ref:''};else delete next.completion;member(i,next);})}{m.completion&&completion(m.completion,v=>member(i,{...m,completion:v}))}</details>
 <button onClick={()=>patch({members:draft.members.filter((_:any,j:number)=>i!==j)})}>Remove artwork</button></fieldset>)}
 <div className="field-pair"><button disabled={!bodyId||draft.members.some((m:any)=>m.object_ref===bodyId)} onClick={()=>addPart(true)}>Add body animation</button><button onClick={()=>addPart(false)}>Add additional visual</button></div><p className="attack-facing">Add a weapon or effect as an additional visual. It starts one tile ahead, relative to Self Facing, and is visible only during this attack. Both parts start together.</p>
 <details open={!completionReady(draft.completion)}><summary>When attack finishes · {events.find((e:any)=>e.id===draft.completion?.event_ref)?.name??'Required: choose event'}</summary><p>The attack sends this event when all its animations finish. Add its response in Logic to decide what happens next.</p>{completion(draft.completion,v=>patch({completion:v}))}</details>
 </>:<>
 {pick('Artwork',draft.object_ref,objects,v=>patch({object_ref:v}))}{pick('Flight animation',draft.animation_ref,clips,v=>{const next={...draft};if(v)next.animation_ref=v;else delete next.animation_ref;setDraft(next);})}
 {pick('Target group',draft.group_ref,gameplayGroups(s).map(g=>({id:g.group_id,name:g.display_name})),v=>patch({group_ref:v}))}
 <div className="field-pair">{number('Range · cells',draft.search.range,v=>patch({search:{...draft.search,range:v}}),1,256)}{number('Time per tile · ms',draft.ms_per_step,v=>patch({ms_per_step:v}),1,8388607)}</div>
 {check('Stop on terrain',draft.search.stop_on_terrain,v=>patch({search:{...draft.search,stop_on_terrain:v}}))}
 <details><summary>Direction · {draft.search.direction==='facing'?'Self → Facing':draft.search.direction.replaceAll('_',' ')}</summary>{pick('Direction',draft.search.direction,['facing',...directions].map(d=>({id:d,name:d==='facing'?'Self → Facing':d.replaceAll('_',' ')})),v=>patch({search:{...draft.search,direction:v}}))}</details>
 <details><summary>On impact{draft.impact?' · Send event':''}</summary>{check('Send an input to the hit object',!!draft.impact,on=>{const next={...draft};if(on)next.impact={input_ref:'',arguments:{}};else delete next.impact;setDraft(next);})}
 {draft.impact&&(()=>{const g=gameplayGroups(s).find(g=>g.group_id===draft.group_ref),inputs=g?groupInputs(s,g):[],all=behaviors(s),first=g?.members[0],def=all.behaviors.find(b=>b.behavior_id===all.instances.find(i=>i.instance_id===first?.instance_ref)?.behavior_ref);return <>{pick('Input',draft.impact.input_ref,inputs.map(i=>({id:i.id,name:i.name})),v=>patch({impact:{input_ref:v,arguments:{}}}))}{Object.entries(def?.interface.input_arguments?.[draft.impact.input_ref]??{}).map(([name,type])=><div key={name}>{type==='boolean'?pick(name,String(draft.impact.arguments[name]??''),[{id:'true',name:'True'},{id:'false',name:'False'}],v=>patch({impact:{...draft.impact,arguments:{...draft.impact.arguments,[name]:v==='true'}}})):number(name,draft.impact.arguments[name],v=>patch({impact:{...draft.impact,arguments:{...draft.impact.arguments,[name]:v}}}))}</div>)}</>;})()}</details>
 <details open={['hit','miss','blocked'].some(k=>!completionReady(draft.completion?.[k]))}><summary>When flight ends · completion events required</summary>{['hit','miss','blocked'].map(k=><section key={k}><h4>{k==='hit'?'On hit':k==='miss'?'On miss':'When blocked'}</h4>{completion(draft.completion[k],v=>patch({completion:{...draft.completion,[k]:v}}))}</section>)}</details>
 </>}
 <details open={!draft.owner_ref}><summary>Controller · {machines.find(m=>m.id===draft.owner_ref)?.name??'Choose controller'}</summary>{pick('Controlling machine',draft.owner_ref,machines,v=>patch({owner_ref:v}))}</details>
 <p className="attack-apply-status" role="status">{applyStatus}</p>{error&&<p role="alert">{error}</p>}<div className="field-pair"><button disabled={applied} onClick={save}>Apply {kind==='presentation'?'attack':'projectile'}</button><button onClick={()=>setDraft(null)}>Close</button></div>
 </fieldset>}
 </details>;
}
