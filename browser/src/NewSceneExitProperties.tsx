import {SceneDestinationField,type CreateDestination} from './SceneDestinationField';
import type {DocumentResult} from './model';
export type NewExitDraft={name:string;target:string;error:string};
export function NewSceneExitProperties(p:{createScene?:CreateDestination;busy?:boolean;doc:DocumentResult;sceneId:string;value:NewExitDraft;change:(value:NewExitDraft)=>void}){
 return <section><h2>New Go to Scene</h2><label>Name<input aria-label="New exit name" disabled={p.busy} maxLength={96} value={p.value.name} onChange={e=>p.change({...p.value,name:e.target.value,error:''})}/></label><SceneDestinationField doc={p.doc} sceneId={p.sceneId} value={p.value.target} disabled={p.busy} ariaLabel="New exit destination" create={p.createScene} change={target=>p.change({...p.value,target,error:''})}/>{p.value.error&&<p role="alert">{p.value.error}</p>}</section>;
}
