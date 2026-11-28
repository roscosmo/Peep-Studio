import type {Scene} from './model';
import {stateTransition} from './stateTransitions';
import {triggerLabel} from './authoringFeedback';
import {definitionFor} from './flowAuthoring';
import type {DocumentResult} from './model';
import type {Layout} from './layout';
export function StateTransitionProperties({scene,document,layout,edgeId,remove,busy}:{scene:Scene;document:DocumentResult;layout?:Layout;edgeId:string;remove:()=>void;busy:boolean}){
 const edge=stateTransition(scene,edgeId);
 if(!edge)return <><h2>Transition</h2><p>This transition is no longer connected.</p></>;
 const source=edge.source.startsWith('f:')?definitionFor(document,scene,edge.source.slice(2))?.display_name:scene.states.find(s=>s.state_id===edge.source)?.display_name;
 const to=edge.kind==='pending'?layout?.goToDrafts?.[scene.scene_id]?.[edge.target.node_id]?.name??'Go to Scene':edge.kind==='input'?edge.target.kind==='call'?definitionFor(document,scene,String(edge.target.flowchart_ref))?.display_name:'Condition':edge.target.scene_exit_ref?(scene.scene_exits as {scene_exit_id:string;display_name:string}[]??[]).find(e=>e.scene_exit_id===edge.target.scene_exit_ref)?.display_name:scene.states.find(s=>s.state_id===edge.target.target_state)?.display_name??'Stay in current State';
 const branch=edge.output&&edge.source.startsWith('f:')?definitionFor(document,scene,edge.source.slice(2))?.outputs.find(o=>o.output_id===edge.output)?.label:edgeId.startsWith('when_false:')?'False':edgeId.startsWith('when_true:')?'True':triggerLabel(scene,edge.route);
 return <section data-state-transition={edgeId}><h2>Transition</h2><p>{source??triggerLabel(scene,edge.route)}{branch?` / ${branch}`:''} → {to}</p><button className="delete-button" disabled={busy} onClick={remove}>Delete transition</button></section>;
}
