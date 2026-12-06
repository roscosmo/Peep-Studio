import {DeleteLabel} from './DeleteLabel';
import {ActionInspector} from './VisualInspector';
import {actionEditingScene,editedStagedAction,type StagedAction} from './stagedActions';
import type {DocumentResult,Scene} from './model';
import {useState} from 'react';
export function StagedActionInspector(p:{doc:DocumentResult;scene:Scene;id:string;draft:StagedAction;machineId?:string;change:(value:Record<string,unknown>|null)=>void}){
 const [error,setError]=useState('');
 // Historical placement markers do not override the GUI machine's context.
 const view=actionEditingScene(p.scene,p.id,p.draft,p.machineId);
 return <><ActionInspector detached removeAction={()=>p.change(null)} document={p.doc} scene={view.scene} route={view.route} nodeId="action" index={0} selectAction={()=>{}} edit={build=>{try{p.change(editedStagedAction(view.scene,view.route.route_id,build(view.scene,p.doc)));setError('');}catch(e){setError((e as Error).message);}}}/>{error&&<p role="alert">{error}</p>}</>;
}
