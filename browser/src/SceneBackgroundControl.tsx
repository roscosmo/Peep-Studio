import {InspectorIdentity} from './InspectorIdentity';
import type {Scene} from './model';
import {sceneBackground,type BackgroundMode} from './sceneBackground';
/** One Scene property, exposed in both Scene properties and the placement toolbar. */
export function SceneBackgroundControl({scene,busy,change,label='Scene background'}:{scene:Scene;busy:boolean;change:(mode:BackgroundMode)=>void;label?:string}){
 const mode=sceneBackground(scene);
 return <InspectorIdentity icon="view_background" kind="Game background"><select aria-label={label} disabled={busy} value={mode} onChange={e=>change(e.target.value as BackgroundMode)}><option value="white">White</option><option value="black">Black</option><option value="map">Map</option></select></InspectorIdentity>;
}
