import type {ActionSurface} from './authoringAvailability';
import {useState} from 'react';
import {FlowActionFields} from './FlowActionFields';
import {flowActions,resolveFlowAction} from './flowActions';
import type {DocumentResult,FlowDefinition,Scene} from './model';
import {nextId} from './model';
/** Shared value editor adapter. This definition exists only in the inspector;
 * it is never submitted, saved as gameplay source, or given a runtime caller. */
export function ActionValueFields(p:{doc:DocumentResult;scene:Scene;id:string;responseLocal?:boolean;routeId?:string;actionSurface?:ActionSurface;changeKind?:(kind:string)=>void;actionContext?:string;behaviorId?:string;value:Record<string,unknown>;change:(value:Record<string,unknown>)=>void}){
 const [error,setError]=useState(''),editorId=nextId('studio_action_fields',[...p.scene.machine_logic.flowcharts??[],...p.scene.machine_logic.flowchart_links??[]].map(f=>f.flowchart_id).concat(p.scene.machine_logic.routes.flatMap(r=>r.response?.nodes.flatMap(n=>typeof n.flowchart_ref==='string'?[n.flowchart_ref]:[])??[]))),definition:FlowDefinition={flowchart_id:editorId,display_name:'Action',layout:{responseLocal:true},parameters:[],outputs:[{output_id:'out'}],root:'action',nodes:[{node_id:'action',kind:'actions',actions:[p.value],next:'end'},{node_id:'end',kind:'return',output_ref:'out'}]},scene={...p.scene,machine_logic:{...p.scene.machine_logic,flowcharts:[...(p.scene.machine_logic.flowcharts??[]),definition]}};
 return <><FlowActionFields routeId={p.routeId} behaviorId={p.behaviorId} actionContext={p.actionContext} actionSurface={p.actionSurface} changeKind={p.changeKind} definition={definition} nodeId="action" scene={scene} document={p.doc} edit={build=>{try{const commands=build(scene,p.doc),graph=commands.filter(c=>c.kind==='scene.machines.set').at(-1)?.machine_logic as Scene['machine_logic']|undefined,changed=graph?.flowcharts?.find(f=>f.flowchart_id===editorId);if(!changed)throw Error('This setting requires the destination context. Your action is preserved.');p.change(resolveFlowAction(flowActions(changed,'action')[0],changed));setError('');}catch(e){setError((e as Error).message);}}}/>{error&&<p role="alert">{error}</p>}</>;
}
