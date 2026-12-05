import {DeleteLabel} from './DeleteLabel';
import {ActionInspector} from './VisualInspector';
import {actionEditingScene,editedStagedAction,type StagedAction} from './stagedActions';
import type {DocumentResult,Scene} from './model';
import {useState} from 'react';
import {ActionValueFields} from './ActionValueFields';
import {hasTransitionFields} from './actionKinds';
export function StagedActionInspector(p:{doc:DocumentResult;scene:Scene;id:string;draft:StagedAction;change:(value:Record<string,unknown>|null)=>void}){
 const [error,setError]=useState('');
 if(p.draft.context==='typed_callable_flow'||!hasTransitionFields(String(p.draft.value.kind))||(p.draft.value.kind==='send_event'&&p.draft.value.machine_ref)){
  return <><h2>Action</h2><ActionValueFields doc={p.doc} scene={p.scene} id={p.id} responseLocal={p.draft.context==='typed_callable_flow'} value={p.draft.value} change={p.change}/><button className="danger" onClick={()=>p.change(null)}><DeleteLabel icon="action">Delete action</DeleteLabel></button></>;
 }
 const view=actionEditingScene(p.scene,p.id,p.draft);
 return <><ActionInspector detached document={p.doc} scene={view.scene} route={view.route} nodeId="action" index={0} selectAction={()=>{}} edit={build=>{try{p.change(editedStagedAction(view.scene,p.id,build(view.scene,p.doc)));setError('');}catch(e){setError((e as Error).message);}}}/>{error&&<p role="alert">{error}</p>}</>;
}
