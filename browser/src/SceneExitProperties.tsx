import {DeleteLabel} from './DeleteLabel';
import {InspectorIdentity} from './InspectorIdentity';
import {SceneDestinationField,type CreateDestination} from './SceneDestinationField';
import {useState} from 'react';
import type {Command,DocumentResult,Scene} from './model';
import {sceneExits,exitUses,exitName,type ExitNames,retargetSceneExit,deleteSceneExit,disconnectSceneEnding} from './sceneExits';
export function SceneExitProperties(p:{createScene?:CreateDestination;doc:DocumentResult;scene:Scene;id:string;busy:boolean;names?:ExitNames;rename:(id:string,name:string)=>void;edit:(commands:Command[])=>void;showNode?:()=>void;showUse?:(routeId:string,nodeId?:string)=>void}){
 const [error,setError]=useState('');const exit=sceneExits(p.scene).find(e=>e.scene_exit_id===p.id);if(!exit)return null;
 const uses=exitUses(p.scene,p.id,p.doc),name=exitName(p.scene,exit,p.names);
 return <section data-exit-id={exit.scene_exit_id}><InspectorIdentity icon="exit" kind="Go to Scene"><input aria-label="Exit name" key={exit.scene_exit_id+name} defaultValue={name} maxLength={96} disabled={p.busy} onBlur={e=>{if(e.target.value.trim()!==name)try{p.rename(p.id,e.target.value);setError('');}catch(cause){setError((cause as Error).message);}}}/></InspectorIdentity>
 {error&&<p role="alert">{error}</p>}
 <SceneDestinationField doc={p.doc} sceneId={p.scene.scene_id} value={exit.target_scene} disabled={p.busy} ariaLabel="Exit destination Scene" create={p.createScene} existingRestart change={target=>p.edit([retargetSceneExit(p.doc,p.scene.scene_id,p.id,target)])}/>
 <section><h3>Incoming logic</h3>{p.showNode&&<button onClick={p.showNode}>Show Go to Scene node</button>}{!uses.length&&<p>Not connected</p>}{uses.map(u=><article key={u.path} className="scene-exit-origin"><strong>{u.origin}</strong>{u.branches.map(branch=><p key={branch}>{branch}</p>)}<button disabled={!p.showUse} onClick={()=>p.showUse?.(u.routeId,u.nodeId)}>Show origin</button>{u.nodeId&&<button disabled={p.busy} onClick={()=>p.edit([disconnectSceneEnding(p.scene,u.routeId,u.nodeId!)])}>Disconnect</button>}<details><summary>Authored location</summary><small>{u.path}</small></details></article>)}</section>
 <button className="danger" disabled={p.busy||!!uses.length} onClick={()=>p.edit([deleteSceneExit(p.scene,p.id)])}><DeleteLabel icon="exit">Remove Go to Scene</DeleteLabel></button>
 </section>;
}
