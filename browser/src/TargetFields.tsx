import {InspectorIdentity} from './InspectorIdentity';
import {DirectionField} from './DirectionField';
import {FacingReferencePicker} from './FacingReferencePicker';
import {setObjectCollision} from './mapObjects';
import {collisionOccupancyCount} from './gridAuthoring';
import {addTargetCheck,connectTarget,targetCheck,updateTarget} from './targetAuthoring';
import {linearResponse,type Scene,type Route} from './model';
import {gridEntities} from './gridAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {objectFacing} from './facingAuthoring';
import type {Edit} from './VisualInspector';
export function TargetFields({scene,route,edit}:{scene:Scene;route:Route;edit:Edit}) {
 const node=targetCheck(route),chain=linearResponse(route);
 if(!node)return !route.machine_ref.startsWith('behavior.')&&chain&&!chain.calls.length&&!chain.decision?<button onClick={()=>edit(s=>addTargetCheck(s,route.route_id))}>Add target check</button>:null;
 const search=node.search as {direction:string;range:number;stop_on_terrain:boolean};
 const change=(v:Record<string,unknown>)=>edit(s=>updateTarget(s,route.route_id,v));
 return <section><InspectorIdentity icon="find_object" kind="Check group in range"/><p className="field-note">Checks along the selected direction, up to the range in cells, for an object in the selected group. A matching object can be used by following actions.</p><InspectorIdentity icon="object" kind="Search from"><select aria-label="Search from" value={String(node.actor_ref)} onChange={e=>change({actor_ref:e.target.value})}><option value="unconfigured">Choose object…</option>{gridEntities(scene).map(e=><option key={e.entity_id} value={e.entity_id}>{e.display_name}</option>)}</select></InspectorIdentity>
 {gridEntities(scene).some(e=>e.entity_id===node.actor_ref)&&collisionOccupancyCount(scene,String(node.actor_ref))!==1&&<div className="issue-inline"><p>This object needs Collision enabled for target checks.</p><button onClick={()=>edit(s=>[setObjectCollision(s,String(node.actor_ref),true)])}>Enable Collision</button></div>}
 <InspectorIdentity icon="groups" kind="Search group"><select aria-label="Search group" value={String(node.group_ref)} onChange={e=>change({group_ref:e.target.value})}><option value="unconfigured">Choose group…</option>{gameplayGroups(scene).map(g=><option key={g.group_id} value={g.group_id}>{g.display_name}</option>)}</select></InspectorIdentity>
 <DirectionField value={search.direction} diagonals facing change={direction=>change({search:{...search,direction}})}/>
 {search.direction==='facing'&&<FacingReferencePicker scene={scene} actor={String(node.actor_ref)} value={String(node.facing_ref??'')} change={facing_ref=>change({facing_ref})}/>}
 {search.direction==='facing'&&node.actor_ref!=='unconfigured'&&!objectFacing(scene,String(node.actor_ref))&&<p className="condition-readiness">{gridEntities(scene).find(e=>e.entity_id===node.actor_ref)?.display_name??String(node.actor_ref)} needs Facing enabled in its Map properties before Run. This check reads its current facing when it executes.</p>}
 <InspectorIdentity icon="range" kind="Range · cells"><input aria-label="Range in cells" type="number" min="1" max="256" step="1" key={search.range} defaultValue={search.range} onBlur={e=>{if(e.target.value&&e.target.checkValidity())change({search:{...search,range:Number(e.target.value)}});}}/></InspectorIdentity>
 <label className="check-field"><input type="checkbox" checked={search.stop_on_terrain} onChange={e=>change({search:{...search,stop_on_terrain:e.target.checked}})}/>Stop at collision tiles</label>
 {[true,false].map(found=>{const end=found?chain?.terminal:chain?.blockedTerminal,connected=found?chain?.connected:chain?.blockedConnected;return <label key={String(found)}>{found?'Found':'Nothing found'}<select value={connected?end?.target_state??'stay':'unconnected'} onChange={e=>edit(s=>connectTarget(s,route.route_id,found,e.target.value==='stay'?null:e.target.value))}><option value="unconnected" disabled>Not connected</option><option value="stay">Stay in current State</option>{scene.machine_logic.machines.find(m=>m.machine_id===route.machine_ref)?.states.map(id=><option key={id} value={id}>{scene.states.find(st=>st.state_id===id)?.display_name??id}</option>)}</select></label>;})}
 </section>;
}
