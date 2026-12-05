import {TransitionActions} from './TransitionActions';
import {transitionActionSlots,reorderTransitionAction} from './transitionActionOrder';
import {moveLabel} from './visualAuthoring';
import type {Command} from './model';
import {InspectorIdentity} from './InspectorIdentity';
import {DeleteLabel} from './DeleteLabel';
import type {Scene} from './model';
import {stateTransition} from './stateTransitions';
import {triggerLabel} from './authoringFeedback';
import {definitionFor} from './flowAuthoring';
import type {DocumentResult} from './model';
import type {Layout} from './layout';
export function StateTransitionProperties({scene,document,layout,edgeId,remove,busy,edit}:{scene:Scene;document:DocumentResult;layout?:Layout;edgeId:string;remove:()=>void;busy:boolean;edit:(build:(s:Scene)=>Command[])=>void}){
 const edge=stateTransition(scene,edgeId);
 if(!edge)return <><InspectorIdentity icon="transition" kind="Transition"/><p>This transition is no longer connected.</p></>;
 const joins=layout?.transitionJoins?.[scene.scene_id]?.joins,sharedSource=!!joins?.[edge.route.route_id],sharedTarget=edge.kind==='ending'&&!!joins?.[String(edge.target.target_state??'')];
 const source=sharedSource?'Shared section':edge.source.startsWith('f:')?definitionFor(document,scene,edge.source.slice(2))?.display_name:scene.states.find(s=>s.state_id===edge.source)?.display_name;
 const to=sharedTarget?'Shared section':edge.kind==='pending'?layout?.goToDrafts?.[scene.scene_id]?.[edge.target.node_id]?.name??'Go to Scene':edge.kind==='input'?edge.target.kind==='call'?definitionFor(document,scene,String(edge.target.flowchart_ref))?.display_name:'Condition':edge.target.scene_exit_ref?(scene.scene_exits as {scene_exit_id:string;display_name:string}[]??[]).find(e=>e.scene_exit_id===edge.target.scene_exit_ref)?.display_name:scene.states.find(s=>s.state_id===edge.target.target_state)?.display_name??'Stay in current State';
 const branch=sharedSource?undefined:edge.output&&edge.source.startsWith('f:')?definitionFor(document,scene,edge.source.slice(2))?.outputs.find(o=>o.output_id===edge.output)?.label:edgeId.startsWith('when_false:')?'False':edgeId.startsWith('when_true:')?'True':triggerLabel(scene,edge.route);
 return <section data-state-transition={edgeId}><InspectorIdentity icon="transition" kind="Transition"/><p>{source??triggerLabel(scene,edge.route)}{branch?` / ${branch}`:''} → {to}</p><TransitionActions busy={busy} labels={transitionActionSlots(scene,edgeId).map(item=>moveLabel(item.action,scene))} move={(index,direction)=>edit(s=>reorderTransitionAction(s,edgeId,index,direction))}/><button className="delete-button" disabled={busy} onClick={remove}><DeleteLabel icon="transition">Delete transition</DeleteLabel></button></section>;
}
