import {TransitionActions} from './TransitionActions';
import {flowTransitionActions,reorderFlowTransitionAction} from './transitionActionOrder';
import {InspectorIdentity} from './InspectorIdentity';
import {DeleteLabel} from './DeleteLabel';
import type {FlowDefinition,Scene} from './model';
import {flowPorts} from './flowGraph';
import {flowTransition} from './flowRoutes';
import {flowNodeLabel} from './flowNodeLabels';

export function FlowTransitionProperties({definition,scene,edgeId,remove,change}:{definition:FlowDefinition;scene:Scene;edgeId:string;remove?:()=>void;change:(value:FlowDefinition)=>void}){
 const edge=flowTransition(definition,edgeId);
 if(!edge)return <><InspectorIdentity icon="transition" kind="Transition"/><p>This transition is no longer connected.</p></>;
 const source=definition.nodes.find(n=>n.node_id===edge.source),target=definition.nodes.find(n=>n.node_id===edge.target)!;
 const from=edge.source==='entry'?'Entry':edge.source==='join'?'Joined branches':flowNodeLabel(source!,definition,scene);
 const branch=source&&flowPorts(source).find(p=>p.id===edge.port)?.label;
 const to=target.kind==='return'?definition.outputs.find(o=>o.output_id===target.output_ref)?.label??'Exit':flowNodeLabel(target,definition,scene);
 return <section data-flow-transition={edgeId}><InspectorIdentity icon="transition" kind="Transition"/><p>{from}{branch?` / ${branch}`:''} → {to}</p><TransitionActions labels={flowTransitionActions(definition,edgeId).map(item=>flowNodeLabel(item.action?{...item.node,actions:[item.action]}:item.node,definition,scene))} move={(index,direction)=>change(reorderFlowTransitionAction(definition,edgeId,index,direction))}/>{remove&&<button className="delete-button" onClick={remove}><DeleteLabel icon="transition">Delete transition</DeleteLabel></button>}</section>;
}
