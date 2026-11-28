import type {FlowDefinition,Scene} from './model';
import {flowPorts} from './flowGraph';
import {flowTransition} from './flowRoutes';
import {flowNodeLabel} from './flowNodeLabels';

export function FlowTransitionProperties({definition,scene,edgeId,remove}:{definition:FlowDefinition;scene:Scene;edgeId:string;remove?:()=>void}){
 const edge=flowTransition(definition,edgeId);
 if(!edge)return <><h2>Transition</h2><p>This transition is no longer connected.</p></>;
 const source=definition.nodes.find(n=>n.node_id===edge.source),target=definition.nodes.find(n=>n.node_id===edge.target)!;
 const from=edge.source==='entry'?'Entry':edge.source==='join'?'Joined branches':flowNodeLabel(source!,definition,scene);
 const branch=source&&flowPorts(source).find(p=>p.id===edge.port)?.label;
 const to=target.kind==='return'?definition.outputs.find(o=>o.output_id===target.output_ref)?.label??'Exit':flowNodeLabel(target,definition,scene);
 return <section data-flow-transition={edgeId}><h2>Transition</h2><p>{from}{branch?` / ${branch}`:''} → {to}</p>{remove&&<button className="delete-button" onClick={remove}>Delete transition</button>}</section>;
}
