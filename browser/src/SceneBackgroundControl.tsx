import {InspectorIdentity} from './InspectorIdentity';
import type {Scene} from './model';
import {mapBinding} from './mapAuthoring';
import {sceneBackground,type BackgroundMode} from './sceneBackground';
/** One Scene property, exposed in both Scene properties and the placement toolbar. */
export function SceneBackgroundControl({scene,busy,change,label='Scene background'}:{scene:Scene;busy:boolean;change:(mode:BackgroundMode)=>void;label?:string}){
 const mode=sceneBackground(scene),map=mapBinding(scene);
 return <InspectorIdentity icon="view_background" kind="Game background"><select aria-label={label} disabled={busy} value={mode} onChange={e=>change(e.target.value as BackgroundMode)}><option value="white" disabled={!!map}>White</option><option value="black" disabled={!!map}>Black</option>{(map||mode==='map')&&<option value="map" disabled={!map}>{map?'Map':'Map (not attached)'}</option>}</select></InspectorIdentity>;
}
