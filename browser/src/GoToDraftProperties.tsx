import {DeleteLabel} from './DeleteLabel';
import {InspectorIdentity} from './InspectorIdentity';
import {SceneDestinationField,type CreateDestination} from './SceneDestinationField';
import type {DocumentResult} from './model';
import type {GoToDraft} from './layout';
export function GoToDraftProperties(p:{createScene?:CreateDestination;doc:DocumentResult;sceneId:string;id:string;draft:GoToDraft;busy:boolean;rename:(name:string)=>void;configure:(target:string)=>void;remove:()=>void;showNode?:()=>void}){
 return <section data-exit-id={p.id}><InspectorIdentity icon="exit" kind="Go to Scene"><input aria-label="Exit name" key={p.id+p.draft.name} defaultValue={p.draft.name} maxLength={96} disabled={p.busy} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==p.draft.name)p.rename(name);}}/></InspectorIdentity><SceneDestinationField doc={p.doc} sceneId={p.sceneId} value={p.draft.target??''} disabled={p.busy} ariaLabel="Exit destination Scene" create={p.createScene} change={p.configure}/>{p.showNode&&<button onClick={p.showNode}>Show Go to Scene node</button>}<button className="danger" disabled={p.busy} onClick={p.remove}><DeleteLabel icon="exit">Remove Go to Scene</DeleteLabel></button></section>;
}
